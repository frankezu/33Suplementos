"use client";

import { useRef, useState } from "react";
import { entrarCuenta, pedirCodigoCuenta } from "@/app/(tienda)/cuenta/acciones";
import {
  completarBorrador,
  estadoDelMail,
  leerBorrador,
  type EstadoDelMail,
} from "@/lib/pedidos/borrador";
import { corregirMail } from "@/lib/pedidos/corregir-mail";
import { avisarCuenta } from "./use-cuenta";

type Revision = "seguir" | "verificado" | "frenar";

type Opciones = {
  /** El mail de la cuenta iniciada, o null. */
  verificado: string | null;
  /** Lo que se comprueba antes de enviar el código. `verificado`: ese mail no lo necesita. */
  revisar?: (mail: string) => Promise<Revision>;
  /** `false` mientras se dibuja lo mismo que en el servidor, que no sabe qué quedó en el borrador. */
  conBorrador?: boolean;
};

// No se sabe si llegó a salir el código o a comprobarse.
const SIN_CONEXION = "Se cortó la conexión. Probá de nuevo.";

export type Verificacion = {
  estado: EstadoDelMail;
  mail: string;
  /** Se está escribiendo el mail, aunque ya esté verificado: el campo no desaparece bajo el dedo. */
  editando: boolean;
  codigo: string;
  /** El mail corregido, si el escrito parece un error. Espera una respuesta. */
  sugerencia: string | null;
  /** Lo que está mal en el mail. */
  errorMail: string | null;
  /** No se pudo enviar el código. */
  error: string | null;
  errorCodigo: string | null;
  /** Se envió otro código. */
  aviso: string | null;
  ocupado: boolean;
  cambiar: (mail: string) => void;
  escribirCodigo: (codigo: string) => void;
  /** El paso que toca: enviar el código o verificarlo. */
  avanzar: () => Promise<void>;
  otroCodigo: () => Promise<void>;
  cambiarMail: () => void;
  aceptarSugerencia: () => Promise<void>;
  dejarComoEsta: () => Promise<void>;
  /** La sesión ya no sirve: hay que verificar de nuevo el mismo mail. */
  empezarDeNuevo: () => void;
};

const SIN_ERRORES = { errorMail: null, error: null, errorCodigo: null, aviso: null };
type Mensajes = Record<keyof typeof SIN_ERRORES, string | null>;

/**
 * Los pasos para comprobar un mail, en el carrito y en "Mi cuenta". La casilla del código aparece recién
 * cuando se envió: nadie espera un código que no pidió. Arranca con lo que haya quedado en el borrador.
 */
export function useVerificacion({
  verificado: deLaCuenta,
  revisar,
  conBorrador = true,
}: Opciones): Verificacion {
  const [inicial] = useState(() => ({
    borrador: conBorrador ? leerBorrador() : null,
    ahora: Date.now(),
  }));
  const [mail, setMail] = useState(deLaCuenta ?? inicial.borrador?.mail ?? "");
  const [verificado, setVerificado] = useState(deLaCuenta);
  const [pedido, setPedido] = useState(inicial.borrador?.codigo ?? null);
  const [codigo, setCodigo] = useState("");
  const [editando, setEditando] = useState(false);
  const [sugerencia, setSugerencia] = useState<string | null>(null);
  const [mensajes, setMensajes] = useState<Mensajes>(SIN_ERRORES);
  const [ocupado, setOcupado] = useState(false);
  // Además del estado: dos toques pueden llegar antes de que se vuelva a dibujar.
  const trabajando = useRef(false);

  const estado = estadoDelMail({ mail, verificado, codigo: pedido, ahora: inicial.ahora });
  const decir = (mensaje: Partial<Mensajes>) => setMensajes({ ...SIN_ERRORES, ...mensaje });

  async function trabajar(tarea: () => Promise<void>, sinConexion: Partial<Mensajes>) {
    if (trabajando.current) return;
    trabajando.current = true;
    setOcupado(true);
    decir({});
    try {
      await tarea();
    } catch {
      decir(sinConexion);
    } finally {
      trabajando.current = false;
      setOcupado(false);
    }
  }

  function anotarPedido(para: string) {
    const nuevo = { mail: para, pedidoEn: Date.now() };
    setPedido(nuevo);
    setCodigo("");
    setEditando(false);
    completarBorrador({ mail: para, codigo: nuevo });
  }

  function quedaVerificado(cual: string) {
    setVerificado(cual);
    setPedido(null);
    setCodigo("");
    setEditando(false);
    completarBorrador({ mail: cual, codigo: null });
    avisarCuenta();
  }

  const enviar = (para: string) =>
    trabajar(
      async () => {
        setSugerencia(null);
        const revision = revisar ? await revisar(para) : "seguir";
        if (revision === "frenar") return;
        if (revision === "verificado") return quedaVerificado(para);
        const respuesta = await pedirCodigoCuenta(para);
        if (respuesta.ok) return anotarPedido(para);
        const { campos, error } = respuesta;
        if (campos?.codigo) {
          // Ya tiene uno de hace un rato: puede usarlo.
          anotarPedido(para);
          decir({ errorCodigo: campos.codigo });
        } else decir(campos?.mail ? { errorMail: campos.mail } : { error });
      },
      { error: SIN_CONEXION },
    );

  const verificar = () =>
    trabajar(
      async () => {
        if (!codigo.trim()) return decir({ errorCodigo: "Escribí el código que te enviamos." });
        const respuesta = await entrarCuenta(mail, codigo);
        if (respuesta.ok) quedaVerificado(mail);
        else decir({ errorCodigo: respuesta.error });
      },
      { errorCodigo: SIN_CONEXION },
    );

  return {
    estado,
    mail,
    editando,
    codigo,
    sugerencia,
    ...mensajes,
    ocupado,
    cambiar(nuevo) {
      setMail(nuevo);
      setSugerencia(null);
      decir({});
    },
    escribirCodigo(nuevo) {
      setCodigo(nuevo);
      decir({});
    },
    async avanzar() {
      if (estado === "esperando código") return verificar();
      const corregido = corregirMail(mail);
      // Se pregunta antes de enviar: uno mal escrito gastaría un código y no llegaría nunca.
      if (corregido) return setSugerencia(corregido);
      return enviar(mail);
    },
    otroCodigo: () =>
      trabajar(
        async () => {
          const respuesta = await pedirCodigoCuenta(mail);
          if (!respuesta.ok) return decir({ errorCodigo: respuesta.error });
          anotarPedido(mail);
          decir({ aviso: "Te enviamos otro código. El anterior ya no sirve." });
        },
        { errorCodigo: SIN_CONEXION },
      ),
    cambiarMail() {
      setEditando(true);
      // El código que se envió era para el mail que se está por cambiar.
      setPedido(null);
      completarBorrador({ codigo: null });
      decir({});
    },
    async aceptarSugerencia() {
      if (!sugerencia) return;
      setMail(sugerencia);
      await enviar(sugerencia);
    },
    dejarComoEsta: () => enviar(mail),
    empezarDeNuevo() {
      setVerificado(null);
      setPedido(null);
      setEditando(false);
      completarBorrador({ mail, codigo: null });
      decir({});
    },
  };
}

