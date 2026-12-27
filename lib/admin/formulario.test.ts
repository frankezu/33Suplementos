import { describe, expect, test } from "vitest";
import {
  aValores,
  avisoDeFotos,
  avisoVisible,
  fallosTrasGuardar,
  opcionNueva,
  porClave,
  siguienteNueva,
  sinCampo,
  sinError,
  valoresDeTienda,
} from "./formulario";
import type { ProductoAdmin } from "./productos";
import { camposConError, productoSchema, tiendaSchema } from "./validaciones";

const PRODUCTO: ProductoAdmin = {
  id: 7,
  marca: "Star Nutrition",
  submarca: "Platinum",
  nombre: "Whey Protein",
  categoriaId: 1,
  categoria: "Proteína",
  descripcion: "Texto de prueba.\nDos renglones.",
  imagen: "https://abc.supabase.co/storage/v1/object/public/productos/whey.webp",
  gramosScoop: 32.5,
  activo: false,
  opciones: [
    {
      id: 12,
      sabor: "Chocolate",
      tamano: "1 kg",
      gramos: 1000,
      precio: 1250000,
      precioOferta: 45000,
      stock: 12000,
      imagen: null,
      activo: false,
    },
    {
      id: 13,
      sabor: null,
      tamano: null,
      gramos: null,
      precio: 900,
      precioOferta: null,
      stock: 0,
      imagen: null,
      activo: true,
    },
  ],
};

describe("aValores", () => {
  test("guardar sin tocar nada no cambia nada", () => {
    // Fuera quedan la categoría por nombre y el stock, que al guardar no se toca.
    const esperado: Record<string, unknown> = {
      ...PRODUCTO,
      opciones: PRODUCTO.opciones.map((opcion) => ({ ...opcion, stock: 0 })),
    };
    delete esperado.categoria;
    expect(productoSchema.parse(aValores(PRODUCTO))).toEqual(esperado);
  });

  test("escribe los números como los escribiría una persona", () => {
    const valores = aValores(PRODUCTO);
    expect(valores.gramosScoop).toBe("32,5");
    expect(valores.opciones[0]).toMatchObject({
      precio: "1.250.000",
      precioOferta: "45.000",
      stockGuardado: 12000,
    });
    expect(valores.opciones[1]).toMatchObject({ precioOferta: "", gramos: "" });
  });

  test("un producto nuevo empieza visible y con una opción en blanco", () => {
    expect(aValores(null)).toMatchObject({
      id: null,
      activo: true,
      opciones: [{ id: null, precio: "", stock: "", activo: true }],
    });
  });

  test("un producto sin opciones queda sin ninguna", () => {
    expect(aValores({ ...PRODUCTO, opciones: [] }).opciones).toEqual([]);
  });
});

describe("errores", () => {
  const { opciones } = aValores(PRODUCTO);

  test("cada uno va a su opción, aunque después cambie el orden", () => {
    const errores = porClave({ "opciones.1.precio": "Mal.", marca: "Falta." }, opciones);
    expect(errores).toEqual({ "opciones.o13.precio": "Mal.", marca: "Falta." });
  });

  test("los que tienen campo no se repiten abajo", () => {
    const valores = { ...aValores(null), marca: "", categoriaId: "" };
    const resultado = productoSchema.safeParse(valores);
    const errores = porClave(camposConError(resultado.error!), valores.opciones);
    expect(Object.keys(errores)).toEqual([
      "marca",
      "nombre",
      "categoriaId",
      "opciones.n0.precio",
      "opciones.n0.stock",
    ]);
    expect(sinCampo(errores, valores.opciones)).toEqual([]);
  });

  test("ninguno queda oculto", () => {
    const errores = porClave(
      {
        id: "a",
        imagen: "b",
        opciones: "c",
        "opciones.0.imagen": "d",
        // El stock de una opción guardada no tiene campo.
        "opciones.1.stock": "e",
        "opciones.9.precio": "f",
      },
      opciones,
    );
    expect(sinCampo(errores, opciones)).toEqual([
      "a",
      "c",
      "Opción 2: e",
      "f",
    ]);
  });
});

test("una opción nueva no repite la clave de una recuperada, aunque se haya sacado otra", () => {
  const { opciones } = aValores(PRODUCTO);
  expect(siguienteNueva(opciones)).toBe(1);
  expect(siguienteNueva(aValores(null).opciones)).toBe(1);
  expect(siguienteNueva([...opciones, opcionNueva("n3"), opcionNueva("n2")])).toBe(4);
});

describe("fotos que no se subieron", () => {
  const { opciones } = aValores(PRODUCTO);

  test("después de guardar, cada error sigue en su opción, aunque recién ahora tenga id", () => {
    const antes = [
      { ...opcionNueva("n0"), sabor: " Vainilla ", tamano: "1 kg" },
      { ...opcionNueva("n1"), sabor: "", tamano: "" },
      opciones[0],
    ];
    const despues = [
      { ...opciones[0], sabor: "Frutilla" },
      { ...opciones[1], clave: "o20", id: 20 },
      { ...opciones[1], clave: "o21", id: 21, sabor: "Vainilla", tamano: "1 kg" },
    ];
    const fallos = {
      imagen: "a",
      "opciones.n0.imagen": "b",
      "opciones.n1.imagen": "c",
      "opciones.o12.imagen": "d",
      // Se sacó mientras subía su foto.
      "opciones.n9.imagen": "e",
    };
    expect(fallosTrasGuardar(fallos, antes, despues)).toEqual({
      imagen: "a",
      "opciones.o21.imagen": "b",
      "opciones.o20.imagen": "c",
      "opciones.o12.imagen": "d",
    });
  });

  test("se dice al guardar", () => {
    expect(avisoDeFotos({})).toBeNull();
    expect(avisoDeFotos({ imagen: "a" })).toBe("La foto no se cambió.");
    expect(avisoDeFotos({ imagen: "a", "opciones.o12.imagen": "b" })).toBe(
      "2 fotos no se cambiaron.",
    );
  });
});

describe("valoresDeTienda", () => {
  const config = {
    descuentoTransferencia: 10,
    alias: "tienda.de.prueba",
    cvu: "",
    titular: "Persona de Prueba",
    direccionRetiro: "Calle Falsa 123",
    lugarRetiro: "Gimnasio de Prueba",
    whatsappTienda: "5491112345678",
    instagram: "",
    linkMapa: "",
    correoContacto: "",
  };

  test("muestra el WhatsApp como lo muestra la tienda", () => {
    expect(valoresDeTienda(config)).toEqual({
      ...config,
      descuentoTransferencia: "10",
      whatsappTienda: "+54 9 11 1234-5678",
    });
  });

  test.each(["5491112345678", "541112345678", "56912345678", "5492914123456"])(
    "guardar sin tocar no cambia el número %s",
    (whatsappTienda) => {
      const valores = valoresDeTienda({ ...config, whatsappTienda });
      expect(tiendaSchema.parse(valores).whatsappTienda).toBe(whatsappTienda);
    },
  );
});

test("sinError borra solo el del campo que se tocó", () => {
  expect(sinError({ alias: "a", cvu: "b" }, "alias")).toEqual({ cvu: "b" });
});

test("el aviso de revisar se va cuando no queda nada marcado", () => {
  const revisa = "Revisá los datos marcados.";
  expect(avisoVisible(revisa, { alias: "a" })).toBe(revisa);
  expect(avisoVisible(revisa, {})).toBeNull();
  expect(avisoVisible("Otro error.", {})).toBe("Otro error.");
  expect(avisoVisible(null, {})).toBeNull();
});
