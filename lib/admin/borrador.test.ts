import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { borrarBorrador, guardarBorrador, leerBorrador } from "./borrador";
import { aValores, opcionNueva } from "./formulario";
import type { ProductoConVersion } from "./productos";

const PRODUCTO: ProductoConVersion = {
  id: 7,
  version: "version-1",
  marca: "Star Nutrition",
  submarca: null,
  nombre: "Whey Protein",
  categoriaId: 1,
  categoria: "Proteína",
  descripcion: "",
  imagen: null,
  gramosScoop: null,
  activo: true,
  opciones: [
    {
      id: 12,
      sabor: "Chocolate",
      tamano: "1 kg",
      gramos: 1000,
      precio: 45000,
      precioOferta: null,
      stock: 6,
      imagen: null,
      activo: true,
    },
  ],
};

const escrito = {
  ...aValores(PRODUCTO),
  descripcion: "A medio escribir",
  opciones: [...aValores(PRODUCTO).opciones, { ...opcionNueva("n1"), precio: "50.0" }],
};

let navegador: Map<string, string>;

beforeEach(() => {
  navegador = new Map();
  vi.stubGlobal("sessionStorage", {
    getItem: (clave: string) => navegador.get(clave) ?? null,
    setItem: (clave: string, texto: string) => void navegador.set(clave, texto),
  });
});

afterEach(() => vi.unstubAllGlobals());

/** Cambia lo guardado por otra cosa, como si lo hubiera escrito otra versión del código. */
const alterar = (cambiar: (texto: string) => string) => {
  for (const [clave, texto] of navegador) navegador.set(clave, cambiar(texto));
};

test("sin nada guardado no hay borrador", () => {
  expect(leerBorrador(PRODUCTO)).toBeNull();
  expect(leerBorrador(null)).toBeNull();
});

test("recupera lo escrito tal como estaba, también lo que todavía no es válido", () => {
  guardarBorrador(PRODUCTO, escrito);
  expect(leerBorrador(PRODUCTO)).toEqual(escrito);
});

test("cada producto tiene el suyo, y el que se está creando también", () => {
  const nuevo = { ...aValores(null), nombre: "Nuevo" };
  guardarBorrador(PRODUCTO, escrito);
  guardarBorrador(null, nuevo);
  expect(leerBorrador({ ...PRODUCTO, id: 8 })).toBeNull();
  expect(leerBorrador(null)).toEqual(nuevo);

  borrarBorrador(null);
  expect(leerBorrador(null)).toBeNull();
  expect(leerBorrador(PRODUCTO)).toEqual(escrito);
  borrarBorrador(PRODUCTO.id);
  expect(leerBorrador(PRODUCTO)).toBeNull();
});

test("si se deshace lo escrito, no queda borrador", () => {
  guardarBorrador(PRODUCTO, escrito);
  guardarBorrador(PRODUCTO, aValores(PRODUCTO));
  expect(leerBorrador(PRODUCTO)).toBeNull();

  guardarBorrador(null, { ...aValores(null), nombre: "Nuevo" });
  guardarBorrador(null, aValores(null));
  expect(leerBorrador(null)).toBeNull();
});

test("si el producto cambió, se tira y no vuelve", () => {
  guardarBorrador(PRODUCTO, escrito);
  expect(leerBorrador({ ...PRODUCTO, version: "version-2" })).toBeNull();
  expect(leerBorrador(PRODUCTO)).toBeNull();
});

test("el stock es el de ahora: una venta no cambia la versión", () => {
  guardarBorrador(PRODUCTO, escrito);
  const vendido = { ...PRODUCTO, opciones: [{ ...PRODUCTO.opciones[0], stock: 5 }] };
  expect(leerBorrador(vendido)?.opciones.map((o) => o.stockGuardado)).toEqual([5, null]);
});

test.each([
  ["está roto", () => "{"],
  ["no es un borrador", () => "[1]"],
  ["es null", () => "null"],
  ["le falta un campo", (texto: string) => texto.replaceAll('"gramosScoop"', '"otro"')],
  ["un campo cambió de tipo", (texto: string) => texto.replaceAll('"50.0"', "50")],
  ["una clave no sirve", (texto: string) => texto.replaceAll('"n1"', '"x"')],
])("si %s, se ignora y se puede volver a guardar", (_, cambiar) => {
  guardarBorrador(PRODUCTO, escrito);
  alterar(cambiar);
  expect(leerBorrador(PRODUCTO)).toBeNull();
  guardarBorrador(PRODUCTO, escrito);
  expect(leerBorrador(PRODUCTO)).toEqual(escrito);
});
