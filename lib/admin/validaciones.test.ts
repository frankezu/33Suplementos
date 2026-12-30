import { describe, expect, test } from "vitest";
import {
  camposCambiados,
  camposConError,
  categoriaSchema,
  categoriasSchema,
  preguntasDePrecio,
  preguntasDeTienda,
  productoSchema,
  tiendaSchema,
} from "./validaciones";

const FOTO = "https://abc.supabase.co/storage/v1/object/public/productos/whey.webp";
const PRECIO = "Escribí el precio en pesos, sin centavos. Ejemplo: 45.000";
const GRAMOS = "Escribí los gramos, sin decimales. Ejemplo: 1.000";
const SCOOP = "Escribí los gramos de un scoop. Ejemplo: 32,5";
const STOCK = "Escribí un número entero, de 0 a 9999.";

const OPCION = {
  id: null as number | null,
  sabor: "Chocolate",
  tamano: "1 kg",
  gramos: "1.000",
  precio: "45.000",
  precioOferta: "",
  stock: "6",
  imagen: null as string | null,
  activo: true,
};

const PRODUCTO = {
  id: null as number | null,
  marca: "Star Nutrition",
  submarca: "Platinum",
  nombre: "Whey Protein",
  categoriaId: "1",
  descripcion: "",
  imagen: null as string | null,
  fotos: [] as string[],
  gramosScoop: "",
  activo: true,
  opciones: [OPCION],
};

const errores = (cambios: object) => {
  const resultado = productoSchema.safeParse({ ...PRODUCTO, ...cambios });
  return resultado.success ? {} : camposConError(resultado.error);
};
const conOpcion = (cambios: object) => errores({ opciones: [{ ...OPCION, ...cambios }] });
const validar = (cambios: object = {}) => productoSchema.parse({ ...PRODUCTO, ...cambios });

describe("productoSchema", () => {
  test("lee los números y deja en null lo opcional vacío", () => {
    expect(
      validar({
        marca: "  Star Nutrition ",
        submarca: "  ",
        gramosScoop: "32,5",
        imagen: "",
        opciones: [{ ...OPCION, sabor: " ", tamano: "", gramos: "", precioOferta: "$40.000" }],
      }),
    ).toEqual({
      id: null,
      marca: "Star Nutrition",
      submarca: null,
      nombre: "Whey Protein",
      categoriaId: 1,
      // La columna no admite NULL.
      descripcion: "",
      imagen: null,
      fotos: [],
      gramosScoop: 32.5,
      activo: true,
      opciones: [
        {
          id: null,
          sabor: null,
          tamano: null,
          gramos: null,
          precio: 45000,
          precioOferta: 40000,
          stock: 6,
          imagen: null,
          activo: true,
        },
      ],
    });
  });

  test("fotos extra: hasta 4, sin repetir y solo de la tienda", () => {
    const url = (n: number) => FOTO.replace("whey", `whey-${n}`);
    expect(validar({ fotos: [url(2), ` ${url(1)} `, url(2)] }).fotos).toEqual([url(2), url(1)]);
    expect(errores({ fotos: [1, 2, 3, 4].map(url) })).toEqual({});
    expect(errores({ fotos: [1, 2, 3, 4, 5].map(url) })).toEqual({
      fotos: "Podés cargar hasta 4 fotos más.",
    });
    expect(errores({ fotos: [url(1), "https://example.com/a.jpg"] })).toEqual({
      fotos: "Subí la foto desde acá.",
    });
  });

  test.each(["45,000", "", "0", "100.000.000"])("precio %j", (precio) => {
    expect(conOpcion({ precio })).toEqual({ "opciones.0.precio": PRECIO });
  });

  test("el precio más alto que entra es 99.999.999", () => {
    expect(conOpcion({ precio: "99.999.999" })).toEqual({});
  });

  test.each(["40,5", "0", "100000000"])("oferta %j que no se entiende", (precioOferta) => {
    expect(conOpcion({ precioOferta })).toEqual({ "opciones.0.precioOferta": PRECIO });
  });

  test.each(["45.000", "50.000"])("oferta %s con precio 45.000", (precioOferta) => {
    expect(conOpcion({ precioOferta })).toEqual({
      "opciones.0.precioOferta": "La oferta tiene que ser menor que el precio.",
    });
  });

  test.each(["1,5", "0", "100.000.000", "1 kg"])("gramos %j", (gramos) => {
    expect(conOpcion({ gramos })).toEqual({ "opciones.0.gramos": GRAMOS });
  });

  test.each(["1.000", "0", "mucho", "100000000"])("gramos por scoop %j", (gramosScoop) => {
    expect(errores({ gramosScoop })).toEqual({ gramosScoop: SCOOP });
  });

  test.each(["", "-1", "1,5", "10000", "1.000"])("stock %j en una opción nueva", (stock) => {
    expect(conOpcion({ stock })).toEqual({ "opciones.0.stock": STOCK });
  });

  test("en una opción guardada el stock no se mira", () => {
    expect(conOpcion({ id: 3, stock: "" })).toEqual({});
  });

  test("dos opciones con el mismo sabor y tamaño", () => {
    expect(
      errores({ opciones: [OPCION, { ...OPCION, sabor: "chocolate", tamano: "1 kg " }] }),
    ).toEqual({ "opciones.1.sabor": "Ya hay otra opción con ese sabor y tamaño." });
  });

  test.each([
    ["marca", { marca: " " }],
    ["nombre", { nombre: "" }],
    ["categoriaId", { categoriaId: "" }],
  ])("sin %s", (campo, cambios) => {
    expect(errores(cambios)).toEqual({ [campo]: "Completá este dato." });
  });

  test.each([
    ["marca", 60],
    ["submarca", 60],
    ["nombre", 80],
    ["descripcion", 1000],
  ])("%s admite hasta %i letras", (campo, largo) => {
    expect(errores({ [campo]: "a".repeat(largo) })).toEqual({});
    expect(errores({ [campo]: "a".repeat(largo + 1) })).toEqual({
      [campo]: `Usá hasta ${largo} letras.`,
    });
  });

  test.each(["sabor", "tamano"])("%s admite hasta 40 letras", (campo) => {
    expect(conOpcion({ [campo]: "a".repeat(40) })).toEqual({});
    expect(conOpcion({ [campo]: "a".repeat(41) })).toEqual({
      [`opciones.0.${campo}`]: "Usá hasta 40 letras.",
    });
  });

  test("la foto de Supabase vale y la de otro sitio no", () => {
    expect(errores({ imagen: FOTO })).toEqual({});
    expect(errores({ imagen: "https://example.com/foto.png" })).toEqual({
      imagen: "Subí la foto desde acá.",
    });
    expect(conOpcion({ imagen: "https://example.com/foto.png" })).toEqual({
      "opciones.0.imagen": "Subí la foto desde acá.",
    });
  });

  test("de 1 a 50 opciones", () => {
    const opciones = (cuantas: number) =>
      Array.from({ length: cuantas }, (_, i) => ({ ...OPCION, sabor: `Sabor ${i}` }));
    expect(errores({ opciones: [] })).toEqual({ opciones: "Agregá al menos una opción." });
    expect(errores({ opciones: opciones(50) })).toEqual({});
    expect(errores({ opciones: opciones(51) })).toEqual({
      opciones: "Podés cargar hasta 50 opciones.",
    });
  });

  test("junta todos los errores de una vez", () => {
    expect(
      Object.keys(errores({ marca: "", opciones: [{ ...OPCION, precio: "x", gramos: "x" }] })),
    ).toEqual(["marca", "opciones.0.gramos", "opciones.0.precio"]);
  });

  test("sin la clave del id es un error, no un producto nuevo", () => {
    expect(errores({ id: undefined })).toHaveProperty("id");
    expect(conOpcion({ id: undefined })).toHaveProperty(["opciones.0.id"]);
  });
});

describe("preguntasDePrecio", () => {
  const guardada = { id: 3, precio: 45000, precioOferta: null as number | null };
  const preguntar = (cambios: object, antes = [guardada]) =>
    preguntasDePrecio(antes, validar({ opciones: [{ ...OPCION, id: 3, ...cambios }] }).opciones);

  test("un cero de menos", () => {
    expect(preguntar({ precio: "4.500" })).toEqual([
      "Chocolate 1 kg pasa de $45.000 a $4.500.",
    ]);
  });

  test("una oferta a menos de la mitad del precio", () => {
    expect(preguntar({ precioOferta: "4.500" })).toEqual([
      "La oferta de Chocolate 1 kg queda en $4.500 y el precio es $45.000.",
    ]);
  });

  test("un cambio normal no pregunta", () => {
    expect(preguntar({ precio: "50.000", precioOferta: "25.000" })).toEqual([]);
  });

  test("lo que ya estaba guardado así no se vuelve a preguntar", () => {
    const antes = [{ id: 3, precio: 45000, precioOferta: 4500 }];
    expect(preguntar({ precioOferta: "4.500" }, antes)).toEqual([]);
  });

  test("en una opción nueva solo mira la oferta", () => {
    expect(preguntar({ id: null, precio: "100", precioOferta: "10", sabor: "", tamano: "" })).toEqual(
      ["La oferta de Opción 1 queda en $10 y el precio es $100."],
    );
  });

  test("junta todos los cambios raros", () => {
    const opciones = validar({
      opciones: [
        { ...OPCION, id: 3, precio: "4.500" },
        { ...OPCION, id: 4, sabor: "Vainilla", precio: "450.000" },
      ],
    }).opciones;
    expect(preguntasDePrecio([guardada, { ...guardada, id: 4 }], opciones)).toEqual([
      "Chocolate 1 kg pasa de $45.000 a $4.500.",
      "Vainilla 1 kg pasa de $45.000 a $450.000.",
    ]);
  });
});

const CVU = "0000003100012345678907";

const TIENDA = {
  descuentoTransferencia: "10",
  alias: "tienda.de.prueba",
  cvu: CVU,
  titular: "Persona de Prueba",
  direccionRetiro: "Calle Falsa 123",
  lugarRetiro: "Gimnasio de Prueba",
  whatsappTienda: "11 1234-5678",
  instagram: "@usuario",
  linkMapa: "https://maps.app.goo.gl/abc",
  correoContacto: "hola@example.com",
};

const erroresTienda = (cambios: object) => {
  const resultado = tiendaSchema.safeParse({ ...TIENDA, ...cambios });
  return resultado.success ? {} : camposConError(resultado.error);
};
const tienda = (cambios: object = {}) => tiendaSchema.parse({ ...TIENDA, ...cambios });

describe("tiendaSchema", () => {
  test("recorta los textos y deja el WhatsApp completo y solo con números", () => {
    expect(
      tienda({ alias: " tienda.de.prueba ", titular: " Persona de Prueba ", instagram: " " }),
    ).toEqual({
      ...TIENDA,
      descuentoTransferencia: 10,
      whatsappTienda: "5491112345678",
      instagram: "",
    });
  });

  test.each(["0", "100"])("descuento %j", (descuentoTransferencia) => {
    expect(erroresTienda({ descuentoTransferencia })).toEqual({});
  });

  test.each(["", "101", "-1", "10,5", "diez", "10 %"])("descuento %j no vale", (valor) => {
    expect(erroresTienda({ descuentoTransferencia: valor })).toEqual({
      descuentoTransferencia: "Escribí un número entero, de 0 a 100.",
    });
  });

  test("el CVU se puede pegar con espacios o guiones", () => {
    expect(tienda({ cvu: " 00000031-00012345 678907 " }).cvu).toBe(CVU);
  });

  test.each([CVU.slice(1), `${CVU}1`, `a${CVU.slice(1)}`])("CVU %j no vale", (cvu) => {
    expect(erroresTienda({ cvu })).toEqual({ cvu: "El CVU o CBU tiene 22 números." });
  });

  test("alcanza con el alias o con el CVU", () => {
    expect(erroresTienda({ cvu: "" })).toEqual({});
    expect(erroresTienda({ alias: "" })).toEqual({});
    expect(erroresTienda({ alias: " ", cvu: "" })).toEqual({
      alias: "Cargá el alias o el CVU: sin eso nadie puede transferir.",
    });
  });

  test.each([
    "",
    "1234567",
    "1234567890123456",
    "sin número",
    "1234-5678",
    "011 1234-5678",
    "15 1234-5678",
    "11 15 1234-5678",
    "351 15 123-4567",
    "54 011 1234-5678",
    "+54 15 1234-5678",
    "+54 9 11 15 1234-5678",
    "+0 1234 5678",
  ])("WhatsApp %j no vale", (valor) => {
    expect(erroresTienda({ whatsappTienda: valor })).toEqual({
      whatsappTienda: "Escribí el número con código de área. Ejemplo: 11 1234-5678",
    });
  });

  test.each([
    ["11 1234-5678", "5491112345678"],
    ["291 412-3456", "5492914123456"],
    ["+54 9 11 1234-5678", "5491112345678"],
    ["54 11 1234-5678", "541112345678"],
    ["+56 9 1234 5678", "56912345678"],
  ])("WhatsApp %j se guarda como %s", (escrito, guardado) => {
    expect(tienda({ whatsappTienda: escrito }).whatsappTienda).toBe(guardado);
  });

  test("Instagram, Maps y correo pueden quedar vacíos", () => {
    expect(erroresTienda({ instagram: "", linkMapa: "", correoContacto: "" })).toEqual({});
  });

  test("lo que la tienda no mostraría es un error", () => {
    expect(
      erroresTienda({
        instagram: "dos palabras",
        linkMapa: "https://example.com/mapa",
        correoContacto: "hola@",
      }),
    ).toEqual({
      instagram: "Escribí el usuario de Instagram. Ejemplo: @usuario",
      linkMapa: "Pegá el link que da Google Maps en Compartir.",
      correoContacto: "Escribí un correo válido.",
    });
  });

  test.each([
    ["alias", 40],
    ["titular", 120],
    ["lugarRetiro", 120],
    ["direccionRetiro", 120],
  ])("%s tiene un tope de %i letras", (campo, tope) => {
    expect(erroresTienda({ [campo]: "a".repeat(tope) })).toEqual({});
    expect(erroresTienda({ [campo]: "a".repeat(tope + 1) })).toEqual({
      [campo]: `Usá hasta ${tope} letras.`,
    });
  });
});

describe("preguntasDeTienda", () => {
  const preguntar = (cambios: object, antes: object = {}) =>
    preguntasDeTienda({ ...tienda(), ...antes }, tienda(cambios));

  test("sin cambios no pregunta", () => {
    expect(preguntar({})).toEqual([]);
  });

  test("lo que no mueve la plata no pregunta", () => {
    expect(preguntar({ lugarRetiro: "Otro", descuentoTransferencia: "20" })).toEqual([]);
  });

  test("un espacio de más no cuenta como cambio", () => {
    const antes = {
      alias: "tienda.de.prueba ",
      cvu: "00000031 00012345678907",
      titular: "Persona  de Prueba ",
    };
    expect(preguntar({}, antes)).toEqual([]);
  });

  test("si cambia la cuenta, la muestra entera", () => {
    expect(preguntar({ titular: "Otra Persona" })).toEqual([
      "Los clientes van a transferir a esta cuenta:",
      "Alias: tienda.de.prueba",
      `CVU: ${CVU}`,
      "Titular: Otra Persona",
    ]);
  });

  test("si cambia el WhatsApp, muestra el nuevo como se lee", () => {
    expect(preguntar({ whatsappTienda: "11 8765-4321" })).toEqual([
      "Los clientes van a escribir a este WhatsApp:",
      "+54 9 11 8765-4321",
    ]);
  });

  test("escribir distinto el mismo WhatsApp no pregunta", () => {
    expect(preguntar({ whatsappTienda: "11 1234-5678" })).toEqual([]);
    expect(preguntar({ whatsappTienda: "+54 9 11 1234 5678" })).toEqual([]);
    expect(preguntar({}, { whatsappTienda: "+54 9 11 1234-5678" })).toEqual([]);
  });

  test("cuenta, WhatsApp y descuento van en la misma pregunta", () => {
    const lineas = preguntar({
      alias: "otro.alias",
      whatsappTienda: "11 8765-4321",
      descuentoTransferencia: "90",
    });
    expect(lineas[0]).toBe("Los clientes van a transferir a esta cuenta:");
    expect(lineas.slice(-3)).toEqual([
      "Los clientes van a escribir a este WhatsApp:",
      "+54 9 11 8765-4321",
      "El descuento por transferencia pasa de 10\u00a0% a 90\u00a0%.",
    ]);
  });

  test("lo vacío se dice", () => {
    expect(preguntar({ alias: "" })).toContain("Alias: sin cargar");
  });

  test("avisa si el CVU o el alias no parecen correctos", () => {
    expect(preguntar({ alias: "con ñ", cvu: `${CVU.slice(0, 21)}8` }).slice(4)).toEqual([
      "Ese CVU no parece correcto. Revisalo número por número.",
      "Ese alias no parece correcto. Revisalo letra por letra.",
    ]);
  });

  test.each(["abc12", "a".repeat(21), "con espacio"])("alias raro: %j", (alias) => {
    expect(preguntar({ alias })).toContain(
      "Ese alias no parece correcto. Revisalo letra por letra.",
    );
  });

  test("un descuento de más de 50 % que cambió, solo", () => {
    expect(preguntar({ descuentoTransferencia: "90" })).toEqual([
      "¿Confirmás el cambio? El descuento por transferencia pasa de 10\u00a0% a 90\u00a0%.",
    ]);
    expect(preguntar({ descuentoTransferencia: "50" })).toEqual([]);
    expect(preguntar({ descuentoTransferencia: "90" }, { descuentoTransferencia: 90 })).toEqual([]);
  });

  test("con la cuenta, va en la misma pregunta", () => {
    const lineas = preguntar({ alias: "otro.alias", descuentoTransferencia: "90" });
    expect(lineas[0]).toBe("Los clientes van a transferir a esta cuenta:");
    expect(lineas.at(-1)).toBe("El descuento por transferencia pasa de 10\u00a0% a 90\u00a0%.");
  });
});

describe("categoriaSchema", () => {
  const nueva = { id: null as number | null, nombre: "Vitaminas", orden: "", gramosScoop: "" };
  const erroresCategoria = (cambios: object) => {
    const resultado = categoriaSchema.safeParse({ ...nueva, ...cambios });
    return resultado.success ? {} : camposConError(resultado.error);
  };

  test("lee los números y deja en null lo vacío", () => {
    expect(categoriaSchema.parse({ ...nueva, nombre: "  Vitaminas   y  más " })).toEqual({
      id: null,
      nombre: "Vitaminas y más",
      orden: null,
      gramosScoop: null,
    });
    expect(categoriaSchema.parse({ ...nueva, orden: " 999 ", gramosScoop: "32,5" })).toMatchObject(
      { orden: 999, gramosScoop: 32.5 },
    );
  });

  test("al crear, el nombre es obligatorio y de hasta 40 letras", () => {
    expect(erroresCategoria({ nombre: "  " })).toEqual({ nombre: "Completá este dato." });
    expect(erroresCategoria({ nombre: "a".repeat(41) })).toEqual({
      nombre: "Usá hasta 40 letras.",
    });
  });

  test("al editar, el nombre se ignora", () => {
    expect(categoriaSchema.parse({ ...nueva, id: 3, nombre: "" })).toEqual({
      id: 3,
      nombre: "",
      orden: null,
      gramosScoop: null,
    });
  });

  test.each(["0", "1000", "1,5", "-1", "uno"])("orden %j no vale", (orden) => {
    expect(erroresCategoria({ orden })).toEqual({ orden: "Escribí un número entero, de 1 a 999." });
  });

  test.each(["0", "1.000", "30 g"])("gramos por scoop %j no vale", (gramosScoop) => {
    expect(erroresCategoria({ gramosScoop })).toEqual({
      gramosScoop: "Escribí los gramos de un scoop. Ejemplo: 32,5",
    });
  });
});

describe("categoriasSchema", () => {
  const fila = (cambios: object = {}) => ({
    id: 1,
    nombre: "Proteína",
    orden: "1",
    gramosScoop: "",
    ...cambios,
  });
  const erroresDeLista = (lista: unknown) => {
    const resultado = categoriasSchema.safeParse(lista);
    return resultado.success ? {} : camposConError(resultado.error);
  };

  test("valida cada una como siempre", () => {
    expect(categoriasSchema.parse([fila(), fila({ id: null, nombre: " Vitaminas " })])).toEqual([
      { id: 1, nombre: "", orden: 1, gramosScoop: null },
      { id: null, nombre: "Vitaminas", orden: 1, gramosScoop: null },
    ]);
  });

  test("el error lleva el lugar de la fila", () => {
    expect(erroresDeLista([fila(), fila({ id: 2, orden: "0" })])).toEqual({
      "1.orden": "Escribí un número entero, de 1 a 999.",
    });
  });

  test("de 1 a 50", () => {
    const lista = (cuantas: number) => Array.from({ length: cuantas }, (_, i) => fila({ id: i + 1 }));
    expect(erroresDeLista([])).toEqual({ "": "Sin cambios." });
    expect(erroresDeLista(lista(50))).toEqual({});
    expect(erroresDeLista(lista(51))).toEqual({ "": "Podés guardar hasta 50 categorías." });
  });
});

describe("camposCambiados", () => {
  test("nada si solo cambia cómo está escrito", () => {
    const antes = {
      ...tienda(),
      alias: "tienda.de.prueba ",
      cvu: "00000031 00012345678907",
      whatsappTienda: "+54 9 11 1234-5678",
    };
    expect(camposCambiados(antes, tienda())).toEqual([]);
  });

  test("solo los que cambiaron", () => {
    const nueva = tienda({ descuentoTransferencia: "20", lugarRetiro: "Otro" });
    expect(camposCambiados(tienda(), nueva)).toEqual(["descuentoTransferencia", "lugarRetiro"]);
  });
});
