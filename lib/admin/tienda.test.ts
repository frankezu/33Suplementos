import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Una respuesta por consulta, en orden.
const respuestas = vi.hoisted(() => [] as { data: unknown; error: unknown }[]);
const { from, select, insert, update, eq, enviarMail } = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  enviarMail: vi.fn(),
}));

// Cliente falso: cada método devuelve la misma consulta, que se resuelve con la próxima respuesta.
vi.mock("@/lib/supabase", () => {
  const consulta: Record<string, unknown> = {
    maybeSingle: () => consulta,
    then: (resolver: (r: unknown) => unknown) =>
      Promise.resolve(respuestas.shift() ?? { data: [], error: null }).then(resolver),
  };
  for (const [nombre, espia] of Object.entries({ select, insert, update, eq })) {
    consulta[nombre] = (...valores: unknown[]) => (espia(...valores), consulta);
  }
  return { getSupabase: () => ({ from: (tabla: string) => (from(tabla), consulta) }) };
});
vi.mock("@/lib/mail", async (original) => ({
  ...(await original<typeof import("@/lib/mail")>()),
  enviarMail,
}));

import { ErrorParaMostrar } from "./accion";
import { guardarCategorias, guardarTienda, leerTienda, listarCategorias } from "./tienda";

const fila = {
  id: 1,
  descuento_transferencia: 10,
  alias: "tienda.de.prueba",
  cvu: "0000003100012345678907",
  titular: "Persona de Prueba",
  direccion_retiro: "Calle Falsa 123",
  lugar_retiro: "Gimnasio de Prueba",
  whatsapp_tienda: "5491112345678",
  instagram: "@usuario",
  link_mapa: "",
  correo_contacto: "hola@example.com",
};

const tienda = {
  descuentoTransferencia: 10,
  alias: "tienda.de.prueba",
  cvu: "0000003100012345678907",
  titular: "Persona de Prueba",
  direccionRetiro: "Calle Falsa 123",
  lugarRetiro: "Gimnasio de Prueba",
  whatsappTienda: "5491112345678",
  instagram: "@usuario",
  linkMapa: "",
  correoContacto: "hola@example.com",
};

const QUIEN = "uno@example.com";

const responder = (data: unknown, error: unknown = null) => respuestas.push({ data, error });

beforeEach(() => {
  respuestas.length = 0;
  vi.stubEnv("ADMIN_MAILS", "uno@example.com, dos@example.com");
  enviarMail.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("leerTienda", () => {
  test("lee la fila", async () => {
    responder(fila);
    expect(await leerTienda()).toEqual(tienda);
    expect(from).toHaveBeenCalledWith("config");
    expect(eq).toHaveBeenCalledWith("id", 1);
  });

  test("la cuenta va tal como está en la base: se compara al guardar", async () => {
    responder({ ...fila, alias: " alias.viejo " });
    expect((await leerTienda()).alias).toBe(" alias.viejo ");
  });

  test.each([
    ["no está la fila", null, null],
    ["la fila no es válida", { ...fila, descuento_transferencia: null }, null],
    ["falla la base", null, { code: "42501" }],
  ])("si %s es un error, no un formulario vacío", async (_, data, error) => {
    responder(data, error);
    await expect(leerTienda()).rejects.toThrow("No se pudo leer los datos de la tienda");
  });
});

describe("guardarTienda", () => {
  const CUENTA_CAMBIADA = new ErrorParaMostrar(
    "Los datos para transferir cambiaron desde otro teléfono. Recargá la página.",
  );

  /** La fila como queda después de guardar. */
  const quedo = (cambios: object = {}) => responder([{ ...fila, ...cambios }]);

  test("escribe solo lo que cambió, si la cuenta sigue siendo la de antes", async () => {
    // Otro teléfono cambió el descuento: acá no se tocó, así que no se pisa.
    quedo({ descuento_transferencia: 30, lugar_retiro: "Otro" });
    const guardada = await guardarTienda({ ...tienda, lugarRetiro: "Otro" }, tienda, QUIEN);
    expect(update).toHaveBeenCalledWith({ lugar_retiro: "Otro" });
    expect(eq.mock.calls).toEqual([
      ["id", 1],
      ["alias", tienda.alias],
      ["cvu", tienda.cvu],
      ["titular", tienda.titular],
    ]);
    expect(guardada).toEqual({ ...tienda, descuentoTransferencia: 30, lugarRetiro: "Otro" });
  });

  test("cada campo va a su columna", async () => {
    quedo();
    const antes = {
      descuentoTransferencia: 0,
      alias: "a",
      cvu: "",
      titular: "b",
      direccionRetiro: "c",
      lugarRetiro: "d",
      whatsappTienda: "5491100000000",
      instagram: "",
      linkMapa: "x",
      correoContacto: "",
    };
    await guardarTienda(tienda, antes, QUIEN);
    const columnas = { ...fila, id: undefined };
    expect(update).toHaveBeenCalledWith(columnas);
  });

  test("sin cambios no escribe y devuelve lo que hay", async () => {
    responder({ ...fila, descuento_transferencia: 30 });
    expect(await guardarTienda(tienda, tienda, QUIEN)).toEqual({
      ...tienda,
      descuentoTransferencia: 30,
    });
    expect(update).not.toHaveBeenCalled();
    expect(enviarMail).not.toHaveBeenCalled();
  });

  test("sin cambios, si la cuenta ya es otra, no la muestra como guardada", async () => {
    responder({ ...fila, alias: "otro.alias" });
    await expect(guardarTienda(tienda, tienda, QUIEN)).rejects.toThrow(CUENTA_CAMBIADA);
  });

  test("sin cambios y sin la fila, es un error", async () => {
    responder(null);
    await expect(guardarTienda(tienda, tienda, QUIEN)).rejects.toThrow("sin fila");
  });

  test("si la cuenta cambió desde otro teléfono, no guarda ni avisa", async () => {
    responder([]);
    responder({ id: 1 });
    const guardado = guardarTienda({ ...tienda, alias: "otro.alias" }, tienda, QUIEN);
    await expect(guardado).rejects.toThrow(CUENTA_CAMBIADA);
    expect(enviarMail).not.toHaveBeenCalled();
  });

  test("si no está la fila, es un error", async () => {
    responder([]);
    responder(null);
    const guardado = guardarTienda({ ...tienda, alias: "otro.alias" }, tienda, QUIEN);
    await expect(guardado).rejects.toThrow("No se pudo guardar los datos de la tienda");
    await expect(guardado).rejects.not.toBeInstanceOf(ErrorParaMostrar);
  });

  test("si falla la base, es un error y no avisa", async () => {
    responder(null, { code: "42501" });
    await expect(
      guardarTienda({ ...tienda, alias: "otro.alias" }, tienda, QUIEN),
    ).rejects.toThrow("42501");
    expect(enviarMail).not.toHaveBeenCalled();
  });

  test.each(["alias", "cvu", "titular"] as const)("si cambia %s, avisa a todos", async (campo) => {
    quedo({ [campo]: "nuevo" });
    await guardarTienda({ ...tienda, [campo]: "nuevo" }, tienda, QUIEN);
    expect(enviarMail.mock.calls.map(([mail]) => mail.para)).toEqual([
      "uno@example.com",
      "dos@example.com",
    ]);
    expect(enviarMail.mock.calls[0][0].asunto).toBe("Cambiaron los datos para transferir");
    expect(enviarMail.mock.calls[0][0].html).toContain("nuevo");
    expect(enviarMail.mock.calls[0][0].html).toContain(QUIEN);
  });

  test("si cambia el WhatsApp, avisa a todos con el número nuevo", async () => {
    quedo({ whatsapp_tienda: "5491187654321" });
    await guardarTienda({ ...tienda, whatsappTienda: "5491187654321" }, tienda, QUIEN);
    expect(enviarMail.mock.calls.map(([mail]) => mail.para)).toEqual([
      "uno@example.com",
      "dos@example.com",
    ]);
    expect(enviarMail.mock.calls[0][0].asunto).toBe("Cambió el WhatsApp de la tienda");
    expect(enviarMail.mock.calls[0][0].html).toContain("+54 9 11 8765-4321");
  });

  test("si cambian la cuenta y el WhatsApp, sale un solo mail a cada uno", async () => {
    const cambios = { alias: "otro.alias", whatsappTienda: "5491187654321" };
    quedo({ alias: "otro.alias", whatsapp_tienda: "5491187654321" });
    await guardarTienda({ ...tienda, ...cambios }, tienda, QUIEN);
    expect(enviarMail).toHaveBeenCalledTimes(2);
    expect(enviarMail.mock.calls[0][0].html).toContain("otro.alias");
    expect(enviarMail.mock.calls[0][0].html).toContain("+54 9 11 8765-4321");
  });

  test("si cambia otra cosa, un espacio o cómo está escrito el número, no avisa", async () => {
    quedo();
    await guardarTienda(
      { ...tienda, descuentoTransferencia: 90, lugarRetiro: "Otro" },
      { ...tienda, alias: `${tienda.alias} `, whatsappTienda: "+54 9 11 1234-5678" },
      QUIEN,
    );
    expect(enviarMail).not.toHaveBeenCalled();
  });

  test("si un mail falla, los demás salen, el cambio queda y el log no lleva datos", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    quedo({ alias: "otro.alias" });
    enviarMail.mockRejectedValueOnce(
      Object.assign(new Error("uno@example.com rechazado"), { code: "rate_limit_exceeded" }),
    );
    await expect(
      guardarTienda({ ...tienda, alias: "otro.alias" }, tienda, QUIEN),
    ).resolves.toMatchObject({ alias: "otro.alias" });
    expect(enviarMail).toHaveBeenCalledTimes(2);
    expect(log.mock.calls).toEqual([["[panel]", "rate_limit_exceeded"]]);
  });

  test("un mail sin respuesta no frena al otro, y se corta a los 5 segundos", async () => {
    vi.useFakeTimers();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    quedo({ alias: "otro.alias" });
    enviarMail.mockReturnValueOnce(new Promise(() => {}));
    const terminado = vi.fn();
    void guardarTienda({ ...tienda, alias: "otro.alias" }, tienda, QUIEN).then(terminado);
    await vi.advanceTimersByTimeAsync(4999);
    expect(enviarMail).toHaveBeenCalledTimes(2);
    expect(terminado).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(terminado).toHaveBeenCalled();
    expect(log.mock.calls).toEqual([["[panel]", "mail sin respuesta"]]);
    vi.useRealTimers();
  });
});

describe("listarCategorias", () => {
  test("en el orden de la tienda: los vacíos al final, por nombre", async () => {
    responder([
      { id: 4, nombre: "Vitaminas", orden: null, gramos_scoop: null },
      { id: 2, nombre: "Creatina", orden: 2, gramos_scoop: 5 },
      { id: 3, nombre: "Aminoácidos", orden: null, gramos_scoop: null },
      { id: 1, nombre: "Proteína", orden: 1, gramos_scoop: 30 },
    ]);
    expect(await listarCategorias()).toEqual([
      { id: 1, nombre: "Proteína", orden: 1, gramosScoop: 30 },
      { id: 2, nombre: "Creatina", orden: 2, gramosScoop: 5 },
      { id: 3, nombre: "Aminoácidos", orden: null, gramosScoop: null },
      { id: 4, nombre: "Vitaminas", orden: null, gramosScoop: null },
    ]);
  });

  test("si falla la base, es un error", async () => {
    responder(null, { code: "42501" });
    await expect(listarCategorias()).rejects.toThrow("42501");
  });
});

describe("guardarCategorias", () => {
  const nueva = { id: null, nombre: "Vitaminas", orden: 4, gramosScoop: null };
  const guardada = { id: 2, nombre: "", orden: null, gramosScoop: 5 };
  const REPETIDA = new ErrorParaMostrar("Ya hay una categoría con ese nombre.");

  test("crea una", async () => {
    responder([{ nombre: "Proteína" }]);
    responder(null);
    await guardarCategorias([nueva]);
    expect(insert).toHaveBeenCalledWith({ nombre: "Vitaminas", orden: 4, gramos_scoop: null });
  });

  test("al editar cambia solo el orden y los gramos, sin leer los nombres", async () => {
    responder([{ id: 2 }]);
    await guardarCategorias([{ ...guardada, nombre: "Otro nombre" }]);
    expect(update.mock.calls).toEqual([[{ orden: null, gramos_scoop: 5 }]]);
    expect(eq).toHaveBeenCalledWith("id", 2);
    expect(from).toHaveBeenCalledTimes(1);
    expect(insert).not.toHaveBeenCalled();
  });

  test("primero las que ya existen y al final la nueva, aunque llegue antes", async () => {
    responder([{ nombre: "Proteína" }]);
    responder([{ id: 2 }]);
    responder([{ id: 3 }]);
    responder(null);
    await guardarCategorias([nueva, guardada, { ...guardada, id: 3, orden: 1 }]);
    expect(update.mock.calls.map(([cambios]) => cambios.orden)).toEqual([null, 1]);
    expect(eq.mock.calls).toEqual([
      ["id", 2],
      ["id", 3],
    ]);
    expect(insert.mock.invocationCallOrder[0]).toBeGreaterThan(update.mock.invocationCallOrder[1]);
  });

  test("con un nombre repetido no escribe nada: ni mayúsculas ni espacios de más lo cambian", async () => {
    responder([{ nombre: " vitaminas " }]);
    await expect(guardarCategorias([guardada, nueva])).rejects.toThrow(REPETIDA);
    expect(update).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  test("dos nuevas con el mismo nombre tampoco", async () => {
    responder([]);
    const lista = [nueva, { ...nueva, nombre: "VITAMINAS" }];
    await expect(guardarCategorias(lista)).rejects.toThrow(REPETIDA);
    expect(insert).not.toHaveBeenCalled();
  });

  test("si la base dice que está repetida, el mismo mensaje", async () => {
    responder([]);
    responder(null, { code: "23505" });
    await expect(guardarCategorias([nueva])).rejects.toThrow(REPETIDA);
  });

  test("si una falla, corta ahí y ese es el error", async () => {
    responder([{ nombre: "Proteína" }]);
    responder(null, { code: "42501" });
    await expect(guardarCategorias([guardada, { ...guardada, id: 3 }, nueva])).rejects.toThrow(
      "42501",
    );
    expect(update).toHaveBeenCalledTimes(1);
    expect(insert).not.toHaveBeenCalled();
  });

  test("editar una que no existe es un error", async () => {
    responder([]);
    await expect(guardarCategorias([{ ...guardada, id: 99 }])).rejects.toThrow(
      new ErrorParaMostrar("Esa categoría ya no existe. Recargá la página."),
    );
  });
});
