import { afterEach, beforeEach, expect, test, vi } from "vitest";

const { enviarMail, getConfig, getVariantesPorId, leerMailDelCliente } = vi.hoisted(() => ({
  enviarMail: vi.fn(),
  getConfig: vi.fn(),
  getVariantesPorId: vi.fn(),
  leerMailDelCliente: vi.fn(),
}));
vi.mock("@/lib/mail", async (original) => ({
  ...(await original<typeof import("@/lib/mail")>()),
  enviarMail,
}));
vi.mock("@/lib/catalogo", () => ({ getConfig, getVariantesPorId }));
vi.mock("@/lib/admin/pedidos", () => ({ leerMailDelCliente }));

import type { PedidoAdmin } from "@/lib/admin/estados";
import { filaAConfig } from "@/lib/config";
import { avisarPago } from "./aviso-de-pago";

const pedido: PedidoAdmin = {
  id: 12,
  fecha: "25 dic, 23:30",
  nombre: "Ana Prueba",
  whatsapp: "1100000000",
  dni: "12345678",
  subtotal: 50000,
  descuento: 5000,
  total: 45000,
  estado: "pagado",
  notas: "Nota interna",
  stockDescontado: true,
  canceladoPorCliente: false,
  items: [
    {
      varianteId: 7,
      titulo: "Whey",
      producto: "Whey",
      detalle: "",
      cantidad: 2,
      subtotal: 50000,
      descontado: 2,
    },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
  leerMailDelCliente.mockResolvedValue("cliente@example.com");
  getConfig.mockResolvedValue(
    filaAConfig({
      descuento_transferencia: 10,
      alias: "",
      cvu: "",
      titular: "",
      direccion_retiro: "Calle 1",
      whatsapp_tienda: "5491100000000",
    }),
  );
  getVariantesPorId.mockResolvedValue([]);
  enviarMail.mockResolvedValue(undefined);
  vi.stubEnv("SITE_URL", "https://tienda.example.com");
  vi.stubEnv("SUPABASE_URL", "https://base.example.com");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("le escribe a quien hizo el pedido, una sola vez por pedido", async () => {
  await avisarPago(pedido);
  expect(leerMailDelCliente).toHaveBeenCalledExactlyOnceWith(12);
  expect(enviarMail).toHaveBeenCalledExactlyOnceWith({
    para: "cliente@example.com",
    clave: "pago-12",
    asunto: "Recibimos tu pago del pedido #12",
    html: expect.stringContaining("Cantidad: 2"),
  });
});

test("no lleva el DNI ni las notas", async () => {
  await avisarPago(pedido);
  const { asunto, html } = enviarMail.mock.calls[0][0];
  expect(asunto + html).not.toMatch(/12\.?345\.?678/);
  expect(asunto + html).not.toContain("Nota interna");
});

test("si Resend no contesta, deja de esperar", async () => {
  vi.useFakeTimers();
  enviarMail.mockReturnValue(new Promise(() => {}));
  const fin = expect(avisarPago(pedido)).rejects.toMatchObject({ code: "mail sin respuesta" });
  await vi.runAllTimersAsync();
  await fin;
});

const FOTO = "https://base.example.com/storage/v1/object/public/productos/whey.png";

test("lleva la foto de cada producto", async () => {
  getVariantesPorId.mockResolvedValue([{ id: 7, imagen: FOTO }]);
  await avisarPago(pedido);
  expect(getVariantesPorId).toHaveBeenCalledExactlyOnceWith([7]);
  expect(enviarMail.mock.calls[0][0].html).toContain(encodeURIComponent(FOTO));
});

test("si no se pueden leer las fotos, el mail sale igual, con el pote", async () => {
  const registro = vi.spyOn(console, "error").mockImplementation(() => {});
  getVariantesPorId.mockRejectedValue(new Error("caído"));
  await avisarPago(pedido);
  expect(enviarMail).toHaveBeenCalledOnce();
  expect(enviarMail.mock.calls[0][0].html).toContain("/mail/pote.png");
  expect(registro).toHaveBeenCalledOnce();
});

test("si la lectura de las fotos queda colgada, el mail sale igual", async () => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  getVariantesPorId.mockReturnValue(new Promise(() => {}));
  const fin = avisarPago(pedido);
  await vi.advanceTimersByTimeAsync(3000);
  expect(enviarMail).toHaveBeenCalledOnce();
  await fin;
});
