import { describe, expect, test } from "vitest";
import { aValores } from "./formulario";
import type { ProductoAdmin } from "./productos";
import { productoSchema } from "./validaciones";
import { versionDe, yaEstaGuardado } from "./version";

const FOTOS = "https://abc.supabase.co/storage/v1/object/public/productos/";

const OPCION = {
  id: 12,
  sabor: "Chocolate",
  tamano: "1 kg",
  gramos: 1000,
  precio: 45000,
  precioOferta: null,
  stock: 6,
  imagen: null,
  activo: true,
};

const PRODUCTO: ProductoAdmin = {
  id: 7,
  marca: "Star Nutrition",
  submarca: null,
  nombre: "Whey Protein",
  categoriaId: 1,
  categoria: "Proteína",
  descripcion: "",
  imagen: null,
  fotos: [FOTOS + "b.webp", FOTOS + "a.webp"],
  gramosScoop: 32.5,
  activo: true,
  opciones: [OPCION, { ...OPCION, id: 13, sabor: "Vainilla" }],
};

const conOpcion = (cambios: object) => ({
  ...PRODUCTO,
  opciones: [{ ...OPCION, ...cambios }, PRODUCTO.opciones[1]],
});

describe("versionDe", () => {
  test.each([
    ["la marca", { ...PRODUCTO, marca: "Otra" }],
    ["la línea", { ...PRODUCTO, submarca: "Platinum" }],
    ["el nombre", { ...PRODUCTO, nombre: "Otro" }],
    ["la categoría", { ...PRODUCTO, categoriaId: 2 }],
    ["la descripción", { ...PRODUCTO, descripcion: "Otra" }],
    ["la foto", { ...PRODUCTO, imagen: "otra" }],
    ["una foto extra", { ...PRODUCTO, fotos: [...PRODUCTO.fotos, "otra"] }],
    ["el orden de las fotos extra", { ...PRODUCTO, fotos: PRODUCTO.fotos.toReversed() }],
    ["el scoop", { ...PRODUCTO, gramosScoop: null }],
    ["si se ve", { ...PRODUCTO, activo: false }],
    ["el sabor", conOpcion({ sabor: "Frutilla" })],
    ["el tamaño", conOpcion({ tamano: null })],
    ["los gramos", conOpcion({ gramos: null })],
    ["el precio", conOpcion({ precio: 50000 })],
    ["la oferta", conOpcion({ precioOferta: 40000 })],
    ["la foto de una opción", conOpcion({ imagen: "otra" })],
    ["si se ve una opción", conOpcion({ activo: false })],
    ["las opciones", { ...PRODUCTO, opciones: [OPCION] }],
  ])("cambia si cambia %s", (_, otro) => {
    expect(versionDe(otro)).not.toBe(versionDe(PRODUCTO));
  });

  test("no cambia con el stock ni con el orden de las opciones", () => {
    expect(versionDe(conOpcion({ stock: 5 }))).toBe(versionDe(PRODUCTO));
    expect(versionDe({ ...PRODUCTO, opciones: PRODUCTO.opciones.toReversed() })).toBe(
      versionDe(PRODUCTO),
    );
  });
});

describe("yaEstaGuardado", () => {
  // Lo que manda el formulario, ya validado: la segunda opción todavía no tenía id.
  const enviado = productoSchema.parse({
    ...aValores(PRODUCTO),
    opciones: aValores(PRODUCTO).opciones.map((opcion, i) =>
      i === 1 ? { ...opcion, id: null, stock: "10" } : opcion,
    ),
  });

  test("sí, aunque una opción nueva no tenga id y ya se haya vendido", () => {
    expect(yaEstaGuardado(PRODUCTO, enviado)).toBe(true);
  });

  test("sí, aunque la marca se haya escrito con otras mayúsculas: la base deja la que tenía", () => {
    expect(yaEstaGuardado(PRODUCTO, { ...enviado, marca: "star nutrition" })).toBe(true);
  });

  test("no, si hay otra opción o algún dato distinto", () => {
    const { opciones } = enviado;
    expect(yaEstaGuardado(PRODUCTO, { ...enviado, opciones: [opciones[0]] })).toBe(false);
    expect(yaEstaGuardado({ ...PRODUCTO, opciones: [OPCION] }, enviado)).toBe(false);
    expect(yaEstaGuardado(PRODUCTO, { ...enviado, marca: "Otra" })).toBe(false);
    expect(
      yaEstaGuardado(PRODUCTO, { ...enviado, opciones: [opciones[0], { ...opciones[1], precio: 1 }] }),
    ).toBe(false);
  });
});
