"use client";

import { useEffect, useState } from "react";
import type { Cuenta } from "@/app/api/cuenta/route";
import { salirCuenta } from "@/app/(tienda)/cuenta/acciones";
import { CheckoutForm } from "@/components/carrito/checkout-form";
import { avisarCuenta, olvidarCuenta, useHayCuenta } from "@/components/cuenta/use-cuenta";
import { consultarCuenta } from "@/lib/cuenta/consultar";
import { borrarBorrador } from "@/lib/pedidos/borrador";

type DatosCompraProps = Omit<
  React.ComponentProps<typeof CheckoutForm>,
  "cuenta" | "onOtraCuenta"
>;

/**
 * El formulario, con la cuenta iniciada en este equipo si la hay. La página va en caché y no la sabe:
 * se consulta al abrir el carrito. Mientras tanto no hay campos, para que nadie escriba en uno que
 * después desaparece.
 */
export function DatosCompra({ onEnviar, ...props }: DatosCompraProps) {
  const hayCuenta = useHayCuenta();
  const [cuenta, setCuenta] = useState<Cuenta | null | "buscando">(hayCuenta ? "buscando" : null);
  /** Cambia para arrancar con el formulario vacío. */
  const [vez, setVez] = useState(0);
  const buscando = cuenta === "buscando";

  useEffect(() => {
    if (!buscando) return;
    let sigue = true;
    void consultarCuenta().then((encontrada) => {
      if (!sigue) return;
      setCuenta(encontrada);
      // Si la sesión ya no servía, el servidor borró la marca del ícono.
      avisarCuenta();
    });
    return () => {
      sigue = false;
    };
  }, [buscando]);

  if (buscando) return <p role="status">Cargando tus datos…</p>;
  return (
    <CheckoutForm
      key={vez}
      {...props}
      cuenta={cuenta}
      onEnviar={async (cliente) => {
        const envio = await onEnviar(cliente);
        if (envio.faltaIngresar) {
          setCuenta(null);
          // El servidor borra la marca del ícono si la sesión no sirve. Si es de otro mail, queda.
          void consultarCuenta().then(avisarCuenta);
        }
        return envio;
      }}
      onOtraCuenta={async () => {
        // Primero se cierra: sin conexión, la cuenta seguiría abierta en este equipo.
        await salirCuenta();
        borrarBorrador();
        olvidarCuenta();
        setCuenta(null);
        setVez(vez + 1);
      }}
    />
  );
}
