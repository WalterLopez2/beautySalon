// Para una direccion que no existe (un enlace viejo o mal escrito). El
// servidor ya respondio 404; aqui se le ofrece a la persona volver al inicio.

export function PaginaNoEncontrada() {
  return (
    <main className="pantalla-de-error">
      <h1>No encontramos esta pagina</h1>
      <p>Puede que el enlace este mal escrito o que la pagina ya no exista.</p>
      <a className="pantalla-de-error__enlace" href="/">
        Ir al inicio
      </a>
    </main>
  )
}
