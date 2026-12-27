import { afterEach, describe, expect, test, vi } from "vitest";
import type { Resultado } from "@/lib/admin/accion";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import { crearGuardadoStock, type ResultadoStock } from "./guardado-stock";

type Respuesta = Resultado<ResultadoStock>;

/** Una acción que se contesta a mano, para tocar mientras está guardando. */
function preparar(inicial = 6) {
  const pendientes: { resolver: (r: Respuesta) => void; rechazar: (e: unknown) => void }[] = [];
  const cambiar = vi.fn<(entrada: { id: number; desde: number; hasta: number }) => Promise<Respuesta>>(
    () => new Promise((resolver, rechazar) => pendientes.push({ resolver, rechazar })),
  );
  const guardado = crearGuardadoStock(1, inicial, cambiar);
  const tocar = (veces: number, delta: 1 | -1 = -1) => {
    for (let i = 0; i < veces; i++) guardado.sumar(delta);
  };
  const esperar = () => new Promise((listo) => setTimeout(listo));
  async function contestar(stock: number, cambiado = true) {
    pendientes.shift()!.resolver({ ok: true, datos: { cambiado, stock } });
    await esperar();
  }
  async function cortar(error: unknown = new TypeError("Failed to fetch")) {
    pendientes.shift()!.rechazar(error);
    await esperar();
  }
  async function fallar(error: string) {
    pendientes.shift()!.resolver({ ok: false, error });
    await esperar();
  }
  return { guardado, cambiar, tocar, contestar, cortar, fallar, ver: () => guardado.leer() };
}

const enviado = (cambiar: ReturnType<typeof preparar>["cambiar"]) =>
  cambiar.mock.calls.map(([{ desde, hasta }]) => [desde, hasta]);

test("cinco toques seguidos bajan 5, en dos guardados y sin saltar para atrás", async () => {
  const { guardado, cambiar, tocar, contestar, ver } = preparar();
  const vistos: number[] = [];
  guardado.suscribir(() => vistos.push(ver().valor));

  tocar(5);
  expect(ver().valor).toBe(1);
  expect(enviado(cambiar)).toEqual([[6, 5]]);

  // La página se actualiza con el primer valor mientras todavía hay toques sin guardar.
  guardado.llego(5);
  await contestar(5);
  expect(enviado(cambiar)).toEqual([
    [6, 5],
    [5, 1],
  ]);
  expect(ver().guardado).toBeNull();

  await contestar(1);
  expect(ver()).toMatchObject({ valor: 1, aviso: null, guardado: 1 });
  expect(cambiar).toHaveBeenCalledTimes(2);
  expect(vistos).toEqual([...vistos].sort((a, b) => b - a));
});

test("si vuelve al mismo número mientras guarda, también lo guarda", async () => {
  const { cambiar, tocar, contestar, ver } = preparar();
  tocar(1);
  tocar(1, 1);
  await contestar(5);
  await contestar(6);
  expect(enviado(cambiar)).toEqual([
    [6, 5],
    [5, 6],
  ]);
  expect(ver().valor).toBe(6);
});

test("si choca, descarta lo pendiente y muestra lo que hay", async () => {
  const { cambiar, tocar, contestar, ver } = preparar();
  tocar(3);
  await contestar(4, false);
  expect(ver()).toMatchObject({
    valor: 4,
    aviso: "El stock cambió recién. Ahora hay 4.",
    guardado: null,
  });
  expect(cambiar).toHaveBeenCalledOnce();

  // El siguiente toque parte del valor real y borra el aviso.
  tocar(1);
  expect(enviado(cambiar).at(-1)).toEqual([4, 3]);
  expect(ver().aviso).toBeNull();
});

test("sin conexión, vuelve al último confirmado y avisa", async () => {
  const { cambiar, tocar, contestar, cortar, ver } = preparar();
  tocar(3);
  await contestar(5);
  await cortar();
  expect(ver()).toMatchObject({
    valor: 5,
    aviso: "No hay conexión. Revisá internet y probá de nuevo.",
    guardado: null,
  });

  tocar(1);
  expect(enviado(cambiar).at(-1)).toEqual([5, 4]);
});

describe("un valor nuevo desde el servidor", () => {
  test("sin nada pendiente, se muestra y de ahí se sigue", () => {
    const { guardado, cambiar, tocar, ver } = preparar();
    guardado.llego(10);
    expect(ver().valor).toBe(10);
    expect(cambiar).not.toHaveBeenCalled();
    tocar(1);
    expect(enviado(cambiar)).toEqual([[10, 9]]);
  });

  test("el mismo que ya se ve no borra el aviso", async () => {
    const { guardado, tocar, contestar, ver } = preparar();
    tocar(1);
    await contestar(4, false);
    guardado.llego(4);
    expect(ver().aviso).not.toBeNull();
  });
});

test("si la acción responde con un error, vuelve al último confirmado y lo muestra", async () => {
  const { tocar, fallar, ver } = preparar();
  tocar(2);
  await fallar("No se pudo guardar. Probá de nuevo.");
  expect(ver()).toMatchObject({
    valor: 6,
    aviso: "No se pudo guardar. Probá de nuevo.",
  });
});

test("con la sesión vencida no dice que lo escrito sigue ahí", async () => {
  const { tocar, fallar, ver } = preparar();
  tocar(1);
  await fallar(SIN_SESION);
  expect(ver().aviso).toBe("Se cerró tu sesión. Entrá de nuevo y repetí el cambio.");
});

test("si la llamada relanza, no queda trabado", async () => {
  const { guardado, cambiar, cortar, tocar, ver } = preparar();
  // Una redirección de Next: `llamar` la deja seguir.
  const redireccion = Object.assign(new Error("NEXT_REDIRECT"), {
    digest: "NEXT_REDIRECT;replace;/admin/entrar;307;",
  });
  const relanzada = expect(guardado.sumar(-1)).rejects.toBe(redireccion);
  await cortar(redireccion);
  await relanzada;
  expect(ver().valor).toBe(6);
  tocar(1);
  expect(cambiar).toHaveBeenCalledTimes(2);
});

describe("mientras se guarda", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("recién pasado medio segundo se avisa", async () => {
    vi.useFakeTimers();
    const { guardado, cambiar, tocar } = preparar();
    tocar(2);
    expect(guardado.leer().demorado).toBe(false);
    await vi.advanceTimersByTimeAsync(499);
    expect(guardado.leer().demorado).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(guardado.leer().demorado).toBe(true);
    expect(cambiar).toHaveBeenCalledOnce();
  });

  test("con buena señal, el aviso no llega a aparecer", async () => {
    vi.useFakeTimers();
    const pendientes: ((r: Respuesta) => void)[] = [];
    const guardado = crearGuardadoStock(1, 6, () => new Promise((r) => pendientes.push(r)));
    guardado.sumar(-1);
    pendientes[0]({ ok: true, datos: { cambiado: true, stock: 5 } });
    await vi.advanceTimersByTimeAsync(2000);
    expect(guardado.leer().demorado).toBe(false);
  });

  test("frena el cierre de la pestaña, y deja de hacerlo al terminar", async () => {
    const ventana = new EventTarget();
    vi.stubGlobal("window", ventana);
    const frenaSalida = () => !ventana.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    const { tocar, contestar } = preparar();

    expect(frenaSalida()).toBe(false);
    tocar(2);
    expect(frenaSalida()).toBe(true);
    await contestar(5);
    expect(frenaSalida()).toBe(true);
    await contestar(4);
    expect(frenaSalida()).toBe(false);
  });

  test("con dos opciones guardando, sigue frenando hasta que terminan las dos", async () => {
    const ventana = new EventTarget();
    vi.stubGlobal("window", ventana);
    const frenaSalida = () => !ventana.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    const chocolate = preparar();
    const vainilla = preparar();

    chocolate.tocar(1);
    vainilla.tocar(1);
    await chocolate.contestar(5);
    expect(frenaSalida()).toBe(true);
    await vainilla.contestar(5);
    expect(frenaSalida()).toBe(false);
  });
});

test("con más de 9999, el + no hace nada y el − resta uno de verdad", () => {
  const { cambiar, tocar, ver } = preparar(12000);
  tocar(1, 1);
  expect(cambiar).not.toHaveBeenCalled();
  tocar(1);
  expect(ver().valor).toBe(11999);
  expect(enviado(cambiar)).toEqual([[12000, 11999]]);
});

test("el − en 0 y el + en 9999 no hacen nada", () => {
  const cero = preparar(0);
  cero.tocar(1);
  const tope = preparar(9999);
  tope.tocar(1, 1);
  expect(cero.cambiar).not.toHaveBeenCalled();
  expect(tope.cambiar).not.toHaveBeenCalled();
});

describe("lo escrito a mano", () => {
  test.each([
    ["0", 0],
    [" 12 ", 12],
    ["9999", 9999],
  ])("guarda «%s»", (texto, hasta) => {
    const { guardado, cambiar, ver } = preparar();
    guardado.escribir(texto);
    expect(enviado(cambiar)).toEqual([[6, hasta]]);
    expect(ver().valor).toBe(hasta);
  });

  test.each(["", " ", "-1", "2,5", "2.5", "1e3", "10000", "seis"])("no guarda «%s»", (texto) => {
    const { guardado, cambiar, ver } = preparar();
    guardado.escribir(texto);
    expect(cambiar).not.toHaveBeenCalled();
    expect(ver()).toMatchObject({
      valor: 6,
      aviso: "Escribí un número entero, de 0 a 9999.",
      guardado: null,
    });
  });
});
