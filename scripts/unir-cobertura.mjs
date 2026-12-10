// Une la cobertura del backend y del frontend en coverage/lcov.info, en la
// raiz del repositorio, con rutas relativas a la raiz (backend/src/...,
// frontend/src/...). Lo leen SonarCloud y el verificador del curso.
//
//   pnpm cobertura

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)))
const PAQUETES = ['backend', 'frontend']

function aRutaDeLaRaiz(paquete, ruta) {
  const absoluta = isAbsolute(ruta) ? ruta : resolve(RAIZ, paquete, ruta)
  return relative(RAIZ, absoluta).split(sep).join('/')
}

let lineas = 0
let cubiertas = 0
const partes = []

for (const paquete of PAQUETES) {
  const lcov = await readFile(resolve(RAIZ, paquete, 'coverage', 'lcov.info'), 'utf-8')
  for (const linea of lcov.split(/\r?\n/)) {
    if (linea.startsWith('LF:')) lineas += Number(linea.slice(3))
    if (linea.startsWith('LH:')) cubiertas += Number(linea.slice(3))
  }
  partes.push(lcov.replace(/^SF:(.*)$/gm, (_, ruta) => `SF:${aRutaDeLaRaiz(paquete, ruta)}`))
}

await mkdir(resolve(RAIZ, 'coverage'), { recursive: true })
await writeFile(resolve(RAIZ, 'coverage', 'lcov.info'), partes.join('\n'))
console.log(`coverage/lcov.info: ${((cubiertas / lineas) * 100).toFixed(2)} % de lineas cubiertas (${cubiertas} de ${lineas}).`)
