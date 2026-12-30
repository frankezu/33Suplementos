import { describe, expect, test } from "vitest";
import { filaAVariante } from "./modelo";
import { titulo } from "./variante";

const FOTOS = "https://proyecto.supabase.co/storage/v1/object/public/productos";

// Forma de select("*, productos(*, marcas(nombre), categorias(*))") sobre variantes.
function fila(variante: object = {}, producto: object = {}) {
  return {
    id: 1,
    producto_id: 7,
    sabor: "Chocolate",
    tamano: "1 kg",
    gramos: 1000,
    precio: 50000,
    precio_oferta: null,
    stock: 6,
    imagen: null,
    activo: true,
    creado_en: "2026-12-21T00:00:00+00:00",
    productos: {
      id: 7,
      marca_id: 5,
      submarca: "Platinum",
      nombre: "Whey Protein",
      categoria_id: 1,
      descripcion: "Texto de prueba.",
      imagen: `${FOTOS}/producto.jpg`,
      activo: true,
      creado_en: "2026-12-21T00:00:00+00:00",
      marcas: { nombre: "Star Nutrition" },
      gramos_scoop: null,
      categorias: { nombre: "Proteína", gramos_scoop: 30 },
      ...producto,
    },
    ...variante,
  };
}

describe("filaAVariante", () => {
  test("fila válida → Variante plana", () => {
    expect(filaAVariante(fila())).toEqual({
      id: 1,
      productoId: 7,
      marca: "Star Nutrition",
      submarca: "Platinum",
      nombre: "Whey Protein",
      categoria: "Proteína",
      ordenCategoria: null,
      sabor: "Chocolate",
      tamano: "1 kg",
      precio: 50000,
      precioOferta: null,
      precioVigente: 50000,
      stock: 6,
      visible: true,
      imagen: `${FOTOS}/producto.jpg`,
      fotosExtra: [],
      descripcion: "Texto de prueba.",
      gramos: 1000,
      gramosScoop: 30,
    });
  });

  test("el scoop del producto manda sobre el de la categoría", () => {
    expect(filaAVariante(fila({}, { gramos_scoop: 31 }))).toMatchObject({ gramosScoop: 31 });
  });

  test("gramos o scoop vacíos, inválidos o sin la columna → null, y el producto se ve igual", () => {
    const sinDatos = { gramos: null, gramosScoop: null };
    const categorias = { nombre: "Vitaminas", gramos_scoop: null };
    expect(filaAVariante(fila({ gramos: null }, { categorias }))).toMatchObject(sinDatos);
    expect(
      filaAVariante(fila({ gramos: 0 }, { categorias: { ...categorias, gramos_scoop: -1 } })),
    ).toMatchObject(sinDatos);
    expect(
      filaAVariante(
        fila({ gramos: undefined }, { gramos_scoop: undefined, categorias: { nombre: "Vitaminas" } }),
      ),
    ).toMatchObject(sinDatos);
  });

  test("oferta menor → precioVigente = oferta", () => {
    expect(filaAVariante(fila({ precio_oferta: 45000 }))).toMatchObject({
      precio: 50000,
      precioOferta: 45000,
      precioVigente: 45000,
    });
  });

  test.each([50000, 60000])("oferta mayor o igual (%i) → se ignora", (oferta) => {
    expect(filaAVariante(fila({ precio_oferta: oferta }))).toMatchObject({
      precioOferta: null,
      precioVigente: 50000,
    });
  });

  // El editor de Supabase puede guardar un texto vacío en lugar de NULL.
  test.each([null, "", "  "])("variante sin imagen (%j) usa la del producto", (imagen) => {
    expect(filaAVariante(fila({ imagen }))?.imagen).toBe(`${FOTOS}/producto.jpg`);
  });

  test.each([
    ["sin la columna", undefined, []],
    ["null", null, []],
    ["algo que no es una lista", "foto", []],
    [
      "se saltea lo que no es una foto de la tienda",
      ["https://example.com/a.jpg", "", null, 7, `${FOTOS}/b.jpg`],
      [`${FOTOS}/b.jpg`],
    ],
    ["en su orden", [`${FOTOS}/b.jpg`, `${FOTOS}/a.jpg`], [`${FOTOS}/b.jpg`, `${FOTOS}/a.jpg`]],
  ])("fotos extra: %s", (_, fotos, esperadas) => {
    expect(filaAVariante(fila({}, { fotos }))?.fotosExtra).toEqual(esperadas);
  });

  test("variante con imagen reemplaza la del producto", () => {
    const imagen = `${FOTOS}/variante.jpg`;
    expect(filaAVariante(fila({ imagen }))?.imagen).toBe(imagen);
  });

  // next/image tira error con fotos de otro sitio: un link mal pegado no puede romper la tienda.
  test.each([
    "https://cdn.discordapp.com/attachments/1/2/foto.png",
    "http://proyecto.supabase.co/storage/v1/object/public/productos/foto.png",
    "https://proyecto.supabase.co/storage/v1/object/sign/productos/foto.png",
    "https://supabase.co.ejemplo.test/storage/v1/object/public/foto.png",
    "foto.png",
  ])("ignora la foto que no es de Supabase Storage: %s", (imagen) => {
    expect(filaAVariante(fila({ imagen }))?.imagen).toBe(`${FOTOS}/producto.jpg`);
    expect(filaAVariante(fila({}, { imagen }))).toMatchObject({ id: 1, imagen: null });
  });

  test("producto inactivo → visible false", () => {
    expect(filaAVariante(fila({}, { activo: false }))?.visible).toBe(false);
  });

  test("variante inactiva → visible false", () => {
    expect(filaAVariante(fila({ activo: false }))?.visible).toBe(false);
  });

  test("fila sin producto → null", () => {
    expect(filaAVariante(fila({ productos: null }))).toBeNull();
  });
});

describe("titulo", () => {
  test("titulo completo", () => {
    expect(titulo(filaAVariante(fila())!)).toBe(
      "Star Nutrition Platinum Whey Protein Chocolate 1 kg",
    );
  });

  test("titulo omite submarca y sabor vacíos", () => {
    const v = filaAVariante(fila({ sabor: "" }, { submarca: null }))!;
    expect(titulo(v)).toBe("Star Nutrition Whey Protein 1 kg");
  });
});
