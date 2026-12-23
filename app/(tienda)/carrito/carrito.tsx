"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ErrorCheckout, PedidoConfirmado } from "@/app/api/checkout/route";
import { CheckoutForm } from "@/components/carrito/checkout-form";
import { LineaCarrito } from "@/components/carrito/linea-carrito";
import { ResumenCompra } from "@/components/carrito/resumen-compra";
import { useCarrito } from "@/components/carrito/use-carrito";
import { BotonLink } from "@/components/layout/boton-link";
import { envaseConNombre } from "@/lib/catalogo/envase";
import { titulo, type Variante } from "@/lib/catalogo/variante";
import { erroresCliente, type ErroresCliente } from "@/lib/errores-cliente";
import { calcularPedido } from "@/lib/pedidos/calculo";
import { guardarUltimoPedido } from "@/lib/pedidos/ultimo";
import type { Cliente, ItemCarrito } from "@/lib/validaciones";

type CarritoProps = {
  variantes: Variante[];
  descuentoPct: number;
};

const NO_DISPONIBLE = "No pudimos tomar el pedido. Probá de nuevo en unos minutos.";
const CARRITO_INVALIDO =
  "Hay un problema con los productos del carrito. Quitalos y volvé a agregarlos.";

/** Los precios son informativos: al confirmar, el servidor vuelve a calcular todo. */
export function Carrito({ variantes, descuentoPct }: CarritoProps) {
  const router = useRouter();
  const { items, quitar, cambiarCantidad, vaciar } = useCarrito();
  const [estado, setEstado] = useState<"editando" | "enviando" | "confirmado">("editando");
  const [error, setError] = useState<string | null>(null);

  if (estado === "confirmado") return <p role="status">Pedido confirmado. Un momento…</p>;
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-7">
        <p className="text-lg">Tu carrito está vacío.</p>
        <BotonLink href="/productos">Ver productos</BotonLink>
      </div>
    );
  }

  const porId = new Map(variantes.map((v) => [v.id, v]));
  const nombre = (id: number) => {
    const variante = porId.get(id);
    return variante ? titulo(variante) : `Producto #${id}`;
  };

  const revision = calcularPedido(items, variantes, descuentoPct);
  const invalidos = new Set(revision.ok ? [] : revision.idsInvalidos);
  const comprables = items.filter((item) => !invalidos.has(item.id));
  const pedido = calcularPedido(comprables, variantes, descuentoPct);
  const subtotales = new Map(
    pedido.ok ? pedido.lineas.map((linea) => [linea.variante.id, linea.subtotal]) : [],
  );

  function aviso({ id }: ItemCarrito): string | null {
    if (!invalidos.has(id)) return null;
    return porId.get(id)?.stock ? "No hay tantas unidades disponibles." : "Ya no está disponible.";
  }

  function modificar(cambio: () => void) {
    setError(null);
    cambio();
  }

  async function enviar(cliente: Cliente): Promise<ErroresCliente> {
    setError(null);
    setEstado("enviando");
    const resultado = await pedir(items, cliente);

    if ("pedidoId" in resultado) {
      guardarUltimoPedido(resultado);
      setEstado("confirmado");
      vaciar();
      router.push("/gracias");
      return {};
    }

    setEstado("editando");
    if (resultado.error === "datos_invalidos") {
      const errores = erroresCliente(resultado.campos);
      if (Object.keys(errores).length === 0) setError(CARRITO_INVALIDO);
      return errores;
    }
    if (resultado.error === "items_invalidos") {
      const titulos = resultado.ids.map(nombre).join(", ");
      setError(`Algunos productos ya no están disponibles: ${titulos}. Quitalos para continuar.`);
    } else {
      setError(NO_DISPONIBLE);
    }
    return {};
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
      <ul className="flex flex-col gap-3">
        {items.map((item) => {
          const variante = porId.get(item.id);
          return (
            <LineaCarrito
              key={item.id}
              titulo={nombre(item.id)}
              foto={variante?.imagen ?? null}
              envase={variante ? envaseConNombre(variante, variante.productoId) : null}
              cantidad={item.cantidad}
              subtotal={subtotales.get(item.id) ?? null}
              aviso={aviso(item)}
              puedeSumar={item.cantidad < (variante?.stock ?? 0)}
              onCambiar={(cantidad) => modificar(() => cambiarCantidad(item.id, cantidad))}
              onQuitar={() => modificar(() => quitar(item.id))}
            />
          );
        })}
      </ul>
      <div className="flex flex-col gap-7 placa px-5 py-6 shadow-panel sm:px-8 sm:py-8">
        {pedido.ok && comprables.length > 0 && (
          <div className="border-b border-texto-suave/30 pb-7">
            <ResumenCompra
              subtotal={pedido.subtotal}
              descuentoPct={descuentoPct}
              descuento={pedido.descuento}
              total={pedido.total}
            />
          </div>
        )}
        <CheckoutForm
          enviando={estado === "enviando"}
          bloqueado={invalidos.size > 0}
          error={
            invalidos.size > 0
              ? `Algunos productos ya no están disponibles: ${[...invalidos].map(nombre).join(", ")}. Quitalos para continuar.`
              : error
          }
          onEnviar={enviar}
        />
      </div>
    </div>
  );
}

async function pedir(
  items: ItemCarrito[],
  cliente: Cliente,
): Promise<PedidoConfirmado | ErrorCheckout> {
  try {
    const respuesta = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, cliente }),
    });
    return await respuesta.json();
  } catch {
    return { error: "no_disponible" };
  }
}
