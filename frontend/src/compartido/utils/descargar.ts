// Adaptador del navegador: entrega un archivo armado en la pagina para que la
// persona lo guarde o lo abra (por ejemplo, un .ics que abre su calendario).
// No se sube nada a ningun servidor.

export function descargarArchivo(contenido: string, nombre: string, tipo: string): void {
  const direccion = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const enlace = document.createElement('a')
  enlace.href = direccion
  enlace.download = nombre
  enlace.click()
  // Se libera en el siguiente turno: algunos navegadores todavia lo estan leyendo.
  setTimeout(() => URL.revokeObjectURL(direccion), 0)
}
