import { llamar } from "@/components/admin/llamar";
import type { Resultado } from "@/lib/admin/accion";
import { MAXIMO_STOCK } from "@/lib/admin/numeros";
import { SIN_SESION, SIN_SESION_STOCK } from "@/lib/admin/sin-sesion";

/** Con buena señal se guarda antes, y no llega a avisar nada. */
const DEMORA_MS = 500;

export type ResultadoStock = { cambiado: boolean; stock: number };

export type CambiarStock = (entrada: {
  id: number;
  desde: number;
  hasta: number;
}) => Promise<Resultado<ResultadoStock>>;

export type EstadoStock = {
  /** El número que se ve. */
  valor: number;
  /** Por qué no quedó lo que se pidió. */
  aviso: string | null;
  /** El último valor guardado, para anunciarlo cuando ya no queda nada pendiente. */
  guardado: number | null;
  /** Hay algo sin confirmar hace rato: para decirlo en la pantalla. */
  demorado: boolean;
};

/**
 * El stock de una opción, fuera de React para poder probarlo. Se guarda de a un pedido por vez:
 * los toques que caen mientras tanto van juntos en el siguiente, desde el valor que confirmó la
 * base. Así no se pisan entre ellos y el número no salta para atrás.
 */
export function crearGuardadoStock(id: number, inicial: number, cambiar: CambiarStock) {
  let confirmado = inicial;
  let guardando = false;
  let estado: EstadoStock = {
    valor: inicial,
    aviso: null,
    guardado: null,
    demorado: false,
  };
  const oyentes = new Set<() => void>();
  // Una por opción: con la misma función para todas, la primera en terminar sacaría el freno.
  const frenarSalida = (evento: Event) => evento.preventDefault();

  function publicar(cambios: Partial<EstadoStock>) {
    estado = { ...estado, ...cambios };
    oyentes.forEach((avisar) => avisar());
  }

  async function guardar() {
    if (guardando || estado.valor === confirmado) return;
    guardando = true;
    const demora = setTimeout(() => publicar({ demorado: true }), DEMORA_MS);
    // Va acá y no en el componente: se sigue guardando aunque se cambie de pantalla.
    if (typeof window !== "undefined") window.addEventListener("beforeunload", frenarSalida);
    try {
      while (estado.valor !== confirmado) {
        const entrada = { id, desde: confirmado, hasta: estado.valor };
        const resultado = await llamar(() => cambiar(entrada));
        if (!resultado.ok) {
          const { error } = resultado;
          publicar({ aviso: error === SIN_SESION ? SIN_SESION_STOCK : error });
          break;
        }
        const { cambiado, stock } = resultado.datos;
        confirmado = stock;
        if (!cambiado) {
          publicar({ valor: stock, aviso: `El stock cambió recién. Ahora hay ${stock}.` });
          break;
        }
        if (estado.valor === stock) publicar({ guardado: stock });
      }
    } finally {
      clearTimeout(demora);
      if (typeof window !== "undefined") window.removeEventListener("beforeunload", frenarSalida);
      guardando = false;
      // Si no se llegó a guardar, se vuelve a ver lo confirmado.
      publicar({ valor: confirmado, demorado: false });
    }
  }

  function pedir(valor: number) {
    publicar({ valor, aviso: null, guardado: null });
    return guardar();
  }

  return {
    leer: () => estado,

    suscribir(oyente: () => void) {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },

    sumar(delta: 1 | -1) {
      const valor = estado.valor + delta;
      // Desde Supabase se puede cargar más del máximo: ahí el − resta de a uno igual.
      if (valor < 0 || (delta > 0 && valor > MAXIMO_STOCK)) return;
      return pedir(valor);
    },

    /** Lo escrito a mano. Si no sirve, se queda el valor que estaba. */
    escribir(texto: string) {
      const limpio = texto.trim();
      if (/^\d+$/.test(limpio) && Number(limpio) <= MAXIMO_STOCK) return pedir(Number(limpio));
      else {
        publicar({
          aviso: `Escribí un número entero, de 0 a ${MAXIMO_STOCK}.`,
          guardado: null,
        });
      }
    },

    /** La página trajo el stock. Mientras se guarda no se mira: puede ser uno ya viejo. */
    llego(stock: number) {
      if (guardando || stock === confirmado) return;
      confirmado = stock;
      publicar({ valor: stock, aviso: null, guardado: null });
    },
  };
}
