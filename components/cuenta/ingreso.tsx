"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { SobreElCodigo } from "@/components/carrito/checkout-form";
import { consultarCuenta } from "@/lib/cuenta/consultar";
import { BotonPaso } from "./boton-paso";
import { MailVerificado } from "./mail-verificado";
import { avisarCuenta, useHayCuenta } from "./use-cuenta";
import { useVerificacion } from "./use-verificacion";

type IngresoProps = {
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkWhatsApp: string | null;
};

const TEXTOS = {
  "sin verificar": { quieto: "Enviar código", ocupado: "Enviando código…" },
  "esperando código": { quieto: "Ingresar", ocupado: "Ingresando…" },
};

const nunca = () => () => {};

/** Para entrar a "Mi cuenta" sin comprar. */
export function Ingreso(props: IngresoProps) {
  const router = useRouter();
  const hayCuenta = useHayCuenta();
  const enElNavegador = useSyncExternalStore(
    nunca,
    () => true,
    () => false,
  );

  // La página se dibujó sin sesión y el ícono dice que hay una: se entró en otra pestaña, o ya no sirve.
  useEffect(() => {
    if (!hayCuenta) return;
    let sigue = true;
    void consultarCuenta().then((cuenta) => {
      if (!sigue) return;
      // Si no servía, el servidor ya borró la marca.
      if (cuenta) router.refresh();
      else avisarCuenta();
    });
    return () => {
      sigue = false;
    };
  }, [hayCuenta, router]);

  // Al recargar en el celular sigue donde estaba, pero eso se sabe recién en el navegador.
  return <Formulario key={String(enElNavegador)} conBorrador={enElNavegador} {...props} />;
}

function Formulario({ linkWhatsApp, conBorrador }: IngresoProps & { conBorrador: boolean }) {
  const verificacion = useVerificacion({ verificado: null, conBorrador });
  // Ya entró: `Ingreso` pide la página de nuevo, y ahí van los pedidos.
  const entro = verificacion.estado === "verificado";
  const estado = entro ? "esperando código" : verificacion.estado;
  const ocupado = entro || verificacion.ocupado;
  const texto = TEXTOS[estado as keyof typeof TEXTOS];
  return (
    <form
      noValidate
      onSubmit={(evento) => {
        evento.preventDefault();
        if (!ocupado) void verificacion.avanzar();
      }}
      className="flex max-w-3xl flex-col gap-6 placa px-5 py-6 shadow-panel sm:px-8 sm:py-8"
    >
      <MailVerificado
        verificacion={{ ...verificacion, ocupado }}
        linkWhatsApp={linkWhatsApp}
        textoWhatsApp="Escribinos por WhatsApp"
      />
      <div className="flex flex-col gap-4">
        <BotonPaso
          estado={estado}
          texto={ocupado ? texto.ocupado : texto.quieto}
          ocupado={ocupado}
          disabled={verificacion.sugerencia !== null}
          aria-describedby={estado === "sin verificar" ? "sobre-el-codigo" : undefined}
        />
        {estado === "sin verificar" && <SobreElCodigo />}
      </div>
    </form>
  );
}
