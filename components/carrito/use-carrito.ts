"use client";

import { useSyncExternalStore } from "react";
import * as carrito from "@/lib/carrito";
import type { ItemCarrito } from "@/lib/validaciones";

const CLAVE = "33s-carrito";
const VACIO: ItemCarrito[] = [];

// El carrito vive en localStorage: todos los componentes y pestañas leen el mismo.
const oyentes = new Set<() => void>();
let ultimoTexto: string | null = null;
let ultimosItems = VACIO;

function leer(): ItemCarrito[] {
  const texto = localStorage.getItem(CLAVE);
  if (texto !== ultimoTexto) {
    ultimoTexto = texto;
    ultimosItems = carrito.leerCarrito(texto);
  }
  return ultimosItems;
}

function guardar(items: ItemCarrito[]) {
  localStorage.setItem(CLAVE, JSON.stringify(items));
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

/** Carrito del navegador. En el servidor y hasta que carga la página, está vacío. */
export function useCarrito() {
  const items = useSyncExternalStore(suscribir, leer, () => VACIO);
  return { items, ...acciones };
}
