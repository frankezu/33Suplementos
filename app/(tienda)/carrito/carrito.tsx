"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CheckoutForm } from "@/components/carrito/checkout-form";
import { LineaCarrito } from "@/components/carrito/linea-carrito";
import { ResumenCompra } from "@/components/carrito/resumen-compra";
import { useCarrito } from "@/components/carrito/use-carrito";
import { BotonLink } from "@/components/layout/boton-link";
import { titulo, type Variante } from "@/lib/catalogo/variante";
import { erroresCliente, type ErroresCliente } from "@/lib/errores-cliente";
import { calcularPedido } from "@/lib/pedidos/calculo";
import {
  conPrecios,
  enviarPedido,
  mensajeDeError,
  type CambioDePrecio,
} from "@/lib/pedidos/enviar";
import { siguienteIntento, type Intento } from "@/lib/pedidos/intento";
import { guardarUltimoPedido } from "@/lib/pedidos/ultimo";
import type { Cliente, ItemCarrito } from "@/lib/validaciones";

type CarritoProps = {
  variantes: Variante[];
  descuentoPct: number;
};

/**
 * Los precios son informativos: al confirmar, el servidor vuelve a calcular todo. Si el total no
 * es el que se ve acá, avisa, y el carrito pasa a mostrar los precios nuevos.
 */
export function Carrito(props: CarritoProps) {
  const router = useRouter();
  const { items, cargado, quitar, cambiarCantidad, vaciar } = useCarrito();
  const [estado, setEstado] = useState<"editando" | "enviando" | "confirmado">("editando");
  const [error, setError] = useState<string | null>(null);
  const [cambio, setCambio] = useState<CambioDePrecio | null>(null);
  const variantes = cambio ? conPrecios(props.variantes, cambio.precios) : props.variantes;
  const descuentoPct = cambio?.descuentoPct ?? props.descuentoPct;
  const intento = useRef<Intento | null>(null);

  if (estado === "confirmado") return <p role="status">Pedido confirmado. Un momento…</p>;
  if (!cargado) {
    return (
      <p role="status" className="text-lg">
        Cargando tu carrito…
      </p>
    );
  }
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
    intento.current = siguienteIntento(intento.current, { items, cliente });
    const resultado = await enviarPedido({
      items,
      cliente,
      intento: intento.current.id,
      totalVisto: pedido.ok ? pedido.total : undefined,
    });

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
      if (Object.keys(errores).length > 0) return errores;
    }
    if (resultado.error === "precio_cambiado") setCambio(resultado);
    setError(mensajeDeError(resultado, variantes));
    return {};
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
      <ul className="flex flex-col gap-3">
        {items.map((item) => {
          const variante = porId.get(item.id);
          return (
            <LineaCarrito
              key={item.id}
              titulo={nombre(item.id)}
              foto={variante?.imagen ?? null}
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
              ? mensajeDeError({ error: "items_invalidos", ids: [...invalidos] }, variantes)
              : error
          }
          onEnviar={enviar}
        />
      </div>
    </div>
  );
}
