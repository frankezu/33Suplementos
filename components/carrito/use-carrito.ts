"use client";

import { useSyncExternalStore } from "react";
import { crearAlmacen } from "@/lib/almacen";
import * as carrito from "@/lib/carrito";
import type { ItemCarrito } from "@/lib/validaciones";

const almacen = crearAlmacen("localStorage", "33s-carrito");
const VACIO: ItemCarrito[] = [];
/** Distinto de VACIO: en el servidor todavía no se sabe qué hay en el carrito. */
const SIN_LEER: ItemCarrito[] = [];

// El carrito vive en localStorage: todos los componentes y pestañas leen el mismo.
const oyentes = new Set<() => void>();
let ultimoTexto: string | null = null;
let ultimosItems = VACIO;

function leer(): ItemCarrito[] {
  const texto = almacen.leer();
  if (texto !== ultimoTexto) {
    ultimoTexto = texto;
    ultimosItems = carrito.leerCarrito(texto);
  }
  return ultimosItems;
}

function guardar(items: ItemCarrito[]) {
  almacen.guardar(JSON.stringify(items));
  oyentes.forEach((avisar) => avisar());
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  window.addEventListener("storage", avisar);
  return () => {
    oyentes.delete(avisar);
    window.removeEventListener("storage", avisar);
  };
}

const acciones = {
  agregar: (id: number, cantidad?: number) => guardar(carrito.agregar(leer(), id, cantidad)),
  quitar: (id: number) => guardar(carrito.quitar(leer(), id)),
  cambiarCantidad: (id: number, cantidad: number) =>
    guardar(carrito.cambiarCantidad(leer(), id, cantidad)),
  vaciar: () => guardar(VACIO),
};

/** Carrito del navegador. Hasta que carga la página, `items` está vacío y `cargado` es false. */
export function useCarrito() {
  const items = useSyncExternalStore(suscribir, leer, () => SIN_LEER);
  return { items, cargado: items !== SIN_LEER, ...acciones };
}
