import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const {
  avisarPago,
  buscarPedidos,
  cambiarEstado,
  guardarNotas,
  leerAdmin,
  leerPedido,
  revalidatePath,
} = vi.hoisted(() => ({
  avisarPago: vi.fn(),
  buscarPedidos: vi.fn(),
  cambiarEstado: vi.fn(),
  guardarNotas: vi.fn(),
  leerAdmin: vi.fn(),
  leerPedido: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("@/lib/admin/pedidos", () => ({
  buscarPedidos,
  cambiarEstado,
  guardarNotas,
  leerPedido,
}));
vi.mock("@/lib/admin/aviso-de-pago", () => ({ avisarPago }));
vi.mock("@/lib/admin/sesion", () => ({ leerAdmin }));
vi.mock("next/cache", () => ({ revalidatePath }));

import { ESTADOS, PASOS_PEDIDO } from "@/lib/admin/estados";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import { buscarPedidosAdmin, cambiarEstadoPedido, guardarNotasPedido } from "./acciones";

const paso = { id: 12, desde: "pendiente de pago", hasta: "pagado" };

let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  leerAdmin.mockResolvedValue("dueno@example.com");
  cambiarEstado.mockResolvedValue(true);
  leerPedido.mockResolvedValue({ stockDescontado: true, items: [] });
  avisarPago.mockResolvedValue(undefined);
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

describe("cambiarEstadoPedido", () => {
  test("cambia el estado y devuelve lo que no alcanzó", async () => {
    leerPedido.mockResolvedValue({
      stockDescontado: true,
      items: [{ titulo: "Whey Chocolate", producto: "Whey", cantidad: 5, descontado: 2 }],
    });
    expect(await cambiarEstadoPedido(paso)).toEqual({
      ok: true,
      datos: {
        faltantes: [{ titulo: "Whey Chocolate", producto: "Whey", faltan: 3 }],
        mail: "enviado",
      },
    });
    expect(cambiarEstado).toHaveBeenCalledExactlyOnceWith(paso);
    expect(leerPedido).toHaveBeenCalledExactlyOnceWith(12);
  });

  const pares = ESTADOS.flatMap((desde) =>
    PASOS_PEDIDO[desde].map(({ hasta }) => ({ desde, hasta })),
  );

  test.each(pares)("acepta pasar de $desde a $hasta", async ({ desde, hasta }) => {
    expect(await cambiarEstadoPedido({ id: 12, desde, hasta })).toMatchObject({ ok: true });
    expect(cambiarEstado).toHaveBeenCalledExactlyOnceWith({ id: 12, desde, hasta });
  });

  test.each([
    { ...paso, hasta: "pendiente de pago" },
    { id: 12, desde: "retirado", hasta: "cancelado" },
    { id: 12, desde: "cancelado", hasta: "pagado" },
    { ...paso, hasta: "regalado" },
    { ...paso, id: 0 },
    { ...paso, id: "12" },
    null,
  ])("no acepta %j", async (entrada) => {
    expect(await cambiarEstadoPedido(entrada)).toMatchObject({ ok: false });
    expect(cambiarEstado).not.toHaveBeenCalled();
  });

  test("si el pedido ya cambió, lo dice y no hace nada más", async () => {
    cambiarEstado.mockResolvedValue(false);
    expect(await cambiarEstadoPedido(paso)).toEqual({
      ok: false,
      error: "Este pedido ya cambió. Actualizá la página para ver cómo quedó.",
    });
    expect(leerPedido).not.toHaveBeenCalled();
    expect(avisarPago).not.toHaveBeenCalled();
  });

  test("al marcar pagado un pendiente, le avisa al cliente", async () => {
    const pedido = { id: 12, stockDescontado: true, items: [] };
    leerPedido.mockResolvedValue(pedido);
    await cambiarEstadoPedido(paso);
    expect(avisarPago).toHaveBeenCalledExactlyOnceWith(pedido);
  });

  test.each(pares.filter(({ desde, hasta }) => desde !== paso.desde || hasta !== paso.hasta))(
    "de $desde a $hasta no manda nada",
    async ({ desde, hasta }) => {
      expect(await cambiarEstadoPedido({ id: 12, desde, hasta })).toMatchObject({
        datos: { mail: null },
      });
      expect(avisarPago).not.toHaveBeenCalled();
    },
  );

  test("si el mail falla, el pedido queda pagado y lo dice", async () => {
    avisarPago.mockRejectedValue(Object.assign(new Error("x"), { code: "application_error" }));
    expect(await cambiarEstadoPedido(paso)).toEqual({
      ok: true,
      datos: { faltantes: [], mail: "falló" },
    });
    expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "application_error");
    expect(revalidatePath).toHaveBeenCalled();
  });

  test("si falla la relectura, el cambio igual quedó hecho", async () => {
    leerPedido.mockRejectedValue(Object.assign(new Error("dni 12345678"), { code: "57014" }));
    expect(await cambiarEstadoPedido(paso)).toEqual({
      ok: true,
      datos: { faltantes: [], mail: "falló" },
    });
    expect(avisarPago).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "57014");
    expect(revalidatePath).toHaveBeenCalled();
  });
});

describe("buscarPedidosAdmin", () => {
  test.each([
    ["#42", { id: 42 }],
    [" gomez ", { nombre: "gomez" }],
  ])("busca «%s» sin actualizar la tienda", async (texto, busqueda) => {
    buscarPedidos.mockResolvedValue([{ id: 42 }]);
    expect(await buscarPedidosAdmin(texto)).toEqual({ ok: true, datos: [{ id: 42 }] });
    expect(buscarPedidos).toHaveBeenCalledExactlyOnceWith(busqueda);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  test("sin sesión no busca", async () => {
    leerAdmin.mockResolvedValue(null);
    expect(await buscarPedidosAdmin("gomez")).toEqual({ ok: false, error: SIN_SESION });
    expect(buscarPedidos).not.toHaveBeenCalled();
  });

  test.each(["a", "%%", "a".repeat(101), 42, null])("no busca %j", async (texto) => {
    expect(await buscarPedidosAdmin(texto)).toMatchObject({ ok: false });
    expect(buscarPedidos).not.toHaveBeenCalled();
  });
});

describe("guardarNotasPedido", () => {
  test("guarda las notas sin espacios de más", async () => {
    expect(await guardarNotasPedido({ id: 12, notas: "  Pasa el lunes " })).toEqual({
      ok: true,
      datos: null,
    });
    expect(guardarNotas).toHaveBeenCalledExactlyOnceWith(12, "Pasa el lunes");
  });

  test("acepta hasta 1000 letras", async () => {
    expect(await guardarNotasPedido({ id: 12, notas: "a".repeat(1000) })).toMatchObject({ ok: true });
    expect(await guardarNotasPedido({ id: 12, notas: "a".repeat(1001) })).toMatchObject({
      ok: false,
      campos: { notas: "Hasta 1000 letras." },
    });
    expect(guardarNotas).toHaveBeenCalledOnce();
  });
});
