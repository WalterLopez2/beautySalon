// Lo que la duena escribe en "Mi salon". Inmutable, como los otros borradores.

import type { InformacionDelSalonDTO } from '../../../compartido/tipos/api.ts'
import {
  LARGO_DE_USUARIO,
  REDES_SOCIALES,
  esUsuarioValido,
  limpiarUsuario,
  usuarioInvalido,
  type RedSocial,
} from '../../../compartido/utils/redesSociales.ts'
import { TELEFONO_INVALIDO, esTelefonoValido } from '../../../compartido/utils/telefono.ts'

export interface CamposDelSalon {
  nombre: string
  marca: string
  eslogan: string
  descripcion: string
  telefono: string
  esencia: string
  direccion: string
  instagram: string
  facebook: string
  tiktok: string
}

export interface CampoDeSalon {
  campo: keyof CamposDelSalon
  etiqueta: string
  ayuda: string
  maximo: number // igual que el backend
  multilinea?: boolean // texto largo: se escribe en un cuadro, no en una linea
  prefijo?: string // se ve dentro del campo, antes de lo escrito (el @ de las redes)
}

export interface GrupoDeCamposDelSalon {
  titulo: string
  campos: readonly CampoDeSalon[]
}

const AYUDA_DE_RED = 'Opcional. Solo tu usuario, sin el enlace.'

function campoDeRed(red: RedSocial, ejemplo: string): CampoDeSalon {
  return { campo: red, etiqueta: ejemplo, ayuda: AYUDA_DE_RED, maximo: LARGO_DE_USUARIO[red], prefijo: '@' }
}

// En el orden y los grupos en que se muestran en "Mi salon".
export const GRUPOS_DEL_SALON: readonly GrupoDeCamposDelSalon[] = [
  {
    titulo: 'Lo que dice tu pagina',
    campos: [
      { campo: 'nombre', etiqueta: 'Nombre del salon', ayuda: 'Sale al pie de la pagina y en la pestana.', maximo: 80 },
      { campo: 'marca', etiqueta: 'Nombre corto', ayuda: 'Sale arriba, junto al menu. Si lo dejas vacio se usa el nombre.', maximo: 24 },
      { campo: 'eslogan', etiqueta: 'Eslogan', ayuda: 'Es el titulo grande de la pagina.', maximo: 120 },
      { campo: 'descripcion', etiqueta: 'Descripcion', ayuda: 'El texto debajo del eslogan.', maximo: 300, multilinea: true },
    ],
  },
  {
    titulo: 'Nuestra esencia',
    campos: [
      {
        campo: 'esencia',
        etiqueta: 'Quienes son',
        ayuda: 'Opcional. Cuenta como empezo el salon y que las hace distintas. Si lo dejas vacio, la seccion no sale.',
        maximo: 1500,
        multilinea: true,
      },
    ],
  },
  {
    titulo: 'Contacto',
    campos: [
      { campo: 'telefono', etiqueta: 'WhatsApp del salon', ayuda: 'Opcional. Es publico: ahi te escriben las clientas.', maximo: 30 },
      {
        campo: 'direccion',
        etiqueta: 'Direccion',
        ayuda: 'Opcional. Como llegar: colonia, calle y una referencia.',
        maximo: 200,
        multilinea: true,
      },
    ],
  },
  {
    titulo: 'Redes sociales',
    campos: [campoDeRed('instagram', 'Instagram'), campoDeRed('facebook', 'Facebook'), campoDeRed('tiktok', 'TikTok')],
  },
]

// Lo que la pagina publica mostraria con lo escrito hasta ahora, aplicando
// los mismos reemplazos que ella cuando un campo opcional queda vacio.
export interface VistaPreviaDelSalon {
  marca: string
  titulo: string
  descripcion: string
  telefono: string
}

// Mismo texto que la portada cuando el salon todavia no tiene nombre.
const TITULO_SIN_INFORMACION = 'Reservas en linea'

export class BorradorDeSalon {
  readonly campos: CamposDelSalon

  constructor(campos: CamposDelSalon) {
    this.campos = campos
  }

  static desdeDTO(dto: InformacionDelSalonDTO | null): BorradorDeSalon {
    return new BorradorDeSalon({
      nombre: dto?.nombre ?? '',
      marca: dto?.marca ?? '',
      eslogan: dto?.eslogan ?? '',
      descripcion: dto?.descripcion ?? '',
      telefono: dto?.telefono ?? '',
      esencia: dto?.esencia ?? '',
      direccion: dto?.direccion ?? '',
      instagram: dto?.instagram ?? '',
      facebook: dto?.facebook ?? '',
      tiktok: dto?.tiktok ?? '',
    })
  }

  // El @ ya se ve dentro del campo: si la duena tambien lo escribe, se quita.
  con(cambios: Partial<CamposDelSalon>): BorradorDeSalon {
    const campos = { ...this.campos, ...cambios }
    for (const red of REDES_SOCIALES) {
      campos[red] = limpiarUsuario(campos[red])
    }
    return new BorradorDeSalon(campos)
  }

  errores(): string[] {
    const errores: string[] = []
    const telefono = this.campos.telefono.trim()

    if (!this.campos.nombre.trim()) {
      errores.push('Escribi el nombre del salon.')
    }
    if (telefono && !esTelefonoValido(telefono)) {
      errores.push(TELEFONO_INVALIDO)
    }
    for (const red of REDES_SOCIALES) {
      const usuario = this.campos[red]
      if (usuario && !esUsuarioValido(red, usuario)) {
        errores.push(usuarioInvalido(red))
      }
    }
    return errores
  }

  vistaPrevia(): VistaPreviaDelSalon {
    const nombre = this.campos.nombre.trim()
    return {
      marca: this.campos.marca.trim() || nombre,
      titulo: this.campos.eslogan.trim() || nombre || TITULO_SIN_INFORMACION,
      descripcion: this.campos.descripcion.trim(),
      telefono: this.campos.telefono.trim(),
    }
  }

  aDTO(): InformacionDelSalonDTO {
    const opcional = (texto: string) => texto.trim() || null
    const { nombre, marca, eslogan, descripcion, telefono, esencia, direccion, instagram, facebook, tiktok } =
      this.campos
    return {
      nombre: nombre.trim(),
      marca: opcional(marca),
      eslogan: opcional(eslogan),
      descripcion: opcional(descripcion),
      telefono: opcional(telefono),
      esencia: opcional(esencia),
      direccion: opcional(direccion),
      instagram: opcional(instagram),
      facebook: opcional(facebook),
      tiktok: opcional(tiktok),
    }
  }
}
