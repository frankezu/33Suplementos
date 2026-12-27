/**
 * Mientras responde el servidor. Aparece recién a los 300 ms: con buena señal no llega a verse, y
 * así no parpadea. Con menos movimiento espera lo mismo, pero aparece de golpe.
 */
export default function Cargando() {
  return (
    <p
      role="status"
      className="animate-in text-texto-suave fade-in fill-mode-backwards animation-delay-300 motion-reduce:animation-duration-0"
    >
      Cargando…
    </p>
  );
}
