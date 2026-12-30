import { describe, expect, test } from "vitest";
import {
  adelantar,
  antesDeGuardar,
  aValores,
  avisoDeFotos,
  avisoVisible,
  categoriasCambiadas,
  categoriasEnForm,
  cambioLaTienda,
  fallosTrasGuardar,
  opcionNueva,
  porCategoria,
  porClave,
  siguienteNueva,
  sinCampo,
  sinError,
  sumarSinConfirmar,
  valoresDeTienda,
} from "./formulario";
import type { ConfigTienda } from "@/lib/config";
import type { ProductoAdmin } from "./productos";
import type { CategoriaAdmin } from "./tienda";
import { camposCambiados, camposConError, categoriasSchema, productoSchema, tiendaSchema } from "./validaciones";

const PRODUCTO: ProductoAdmin = {
  id: 7,
  marca: "Star Nutrition",
  submarca: "Platinum",
  nombre: "Whey Protein",
  categoriaId: 1,
  categoria: "Proteína",
  descripcion: "Texto de prueba.\nDos renglones.",
  imagen: "https://abc.supabase.co/storage/v1/object/public/productos/whey.webp",
  fotos: ["https://abc.supabase.co/storage/v1/object/public/productos/dorso.webp"],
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
      fotos: [],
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
        fotos: "b",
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

test("adelantar cambia la foto de lugar con la anterior", () => {
  expect(adelantar(["a", "b", "c"], "c")).toEqual(["a", "c", "b"]);
  expect(adelantar(["a", "b"], "a")).toEqual(["a", "b"]);
  // Se eliminó mientras tanto.
  expect(adelantar(["a", "b"], "z")).toEqual(["a", "b"]);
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
      fotos: "a",
      "opciones.n0.imagen": "b",
      "opciones.n1.imagen": "c",
      "opciones.o12.imagen": "d",
      // Se sacó mientras subía su foto.
      "opciones.n9.imagen": "e",
    };
    expect(fallosTrasGuardar(fallos, antes, despues)).toEqual({
      imagen: "a",
      fotos: "a",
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

  test("hay cambios si algo está escrito distinto, y deshacerlo a mano los saca", () => {
    const valores = valoresDeTienda(config);
    expect(cambioLaTienda(config, valores)).toBe(false);
    expect(cambioLaTienda(config, { ...valores, descuentoTransferencia: "15" })).toBe(true);
    expect(cambioLaTienda(config, { ...valores, instagram: "@usuario" })).toBe(true);
    expect(cambioLaTienda(config, { ...valores, descuentoTransferencia: "10" })).toBe(false);
  });

  describe("cuando se corta la respuesta de un guardado", () => {
    const otro = { ...config, whatsappTienda: "5491187654321" };
    const sinConfirmar = sumarSinConfirmar(config, {}, otro);
    /** Los campos que el servidor va a escribir. */
    const seEscribe = (pendientes: Partial<ConfigTienda>, datos: ConfigTienda) =>
      camposCambiados(antesDeGuardar(config, pendientes, datos), datos);

    test("deshacer el cambio lo vuelve a escribir", () => {
      expect(seEscribe(sinConfirmar, config)).toEqual(["whatsappTienda"]);
    });

    test("reintentar lo mismo, también", () => {
      expect(seEscribe(sinConfirmar, otro)).toEqual(["whatsappTienda"]);
    });

    test("sigue pendiente aunque también se corte al deshacerlo", () => {
      const despues = sumarSinConfirmar(config, sinConfirmar, config);
      expect(seEscribe(despues, config)).toEqual(["whatsappTienda"]);
    });

    test("lo que no se había tocado no se escribe", () => {
      expect(seEscribe({}, config)).toEqual([]);
      expect(seEscribe(sinConfirmar, { ...config, titular: "Otra persona" })).toEqual([
        "titular",
        "whatsappTienda",
      ]);
    });

    test("la cuenta va como estaba: el servidor la compara con la de la base", () => {
      const cuenta = { ...config, alias: "otro.alias", cvu: "1", titular: "Otra persona" };
      const pendientes = sumarSinConfirmar(config, {}, cuenta);
      expect(pendientes).not.toEqual({});
      expect(antesDeGuardar(config, pendientes, config)).toEqual(config);
    });
  });
});

describe("categorías", () => {
  const CATEGORIAS: CategoriaAdmin[] = [
    { id: 4, nombre: "Proteína", orden: 1, gramosScoop: 32.5 },
    { id: 2, nombre: "Creatina", orden: 2, gramosScoop: 5 },
    { id: 9, nombre: "Vitaminas", orden: null, gramosScoop: null },
  ];

  test("muestra lo guardado, con lo escrito encima", () => {
    expect(categoriasEnForm(CATEGORIAS, { 2: { orden: "7" }, 9: { gramosScoop: "1" } })).toEqual([
      { id: 4, nombre: "Proteína", orden: "1", gramosScoop: "32,5" },
      { id: 2, nombre: "Creatina", orden: "7", gramosScoop: "5" },
      { id: 9, nombre: "Vitaminas", orden: "", gramosScoop: "1" },
    ]);
  });

  test("solo las que cambiaron", () => {
    expect(categoriasCambiadas(CATEGORIAS, {})).toEqual([]);
    expect(
      categoriasCambiadas(CATEGORIAS, { 2: { orden: "" }, 9: { gramosScoop: "1" } }),
    ).toEqual([
      { id: 2, nombre: "Creatina", orden: "", gramosScoop: "5" },
      { id: 9, nombre: "Vitaminas", orden: "", gramosScoop: "1" },
    ]);
  });

  test("lo que se deshizo a mano no cuenta, ni lo de una que ya no está", () => {
    const escrito = { 4: { orden: "1", gramosScoop: "32,5" }, 77: { orden: "3" } };
    expect(categoriasCambiadas(CATEGORIAS, escrito)).toEqual([]);
  });

  test("las que quedaron sin confirmar se envían aunque se haya deshecho el cambio", () => {
    // El guardado falló a la mitad: lo que hay en la base puede no ser lo que se ve.
    expect(categoriasCambiadas(CATEGORIAS, { 4: { orden: "1" } }, [4, 77])).toEqual([
      { id: 4, nombre: "Proteína", orden: "1", gramosScoop: "32,5" },
    ]);
    expect(
      categoriasCambiadas(CATEGORIAS, { 2: { orden: "7" } }, [4, 2]).map(({ id }) => id),
    ).toEqual([4, 2]);
  });

  test("cada error va a su categoría: su lugar en lo enviado no es el de la tabla", () => {
    const nueva = { id: null, nombre: "", orden: "", gramosScoop: "" };
    const enviadas = [
      ...categoriasCambiadas(CATEGORIAS, { 2: { orden: "3" }, 9: { orden: "0" } }),
      nueva,
    ];
    const campos = camposConError(categoriasSchema.safeParse(enviadas).error!);
    expect(campos).toHaveProperty(["1.orden"]);
    expect(porCategoria(campos, enviadas)).toEqual({
      "9.orden": "Escribí un número entero, de 1 a 999.",
      "nueva.nombre": "Completá este dato.",
    });
  });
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
