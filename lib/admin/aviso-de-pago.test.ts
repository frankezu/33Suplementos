import { afterEach, beforeEach, expect, test, vi } from "vitest";

const { enviarMail, getConfig, leerMailDelCliente } = vi.hoisted(() => ({
  enviarMail: vi.fn(),
  getConfig: vi.fn(),
  leerMailDelCliente: vi.fn(),
}));
vi.mock("@/lib/mail", async (original) => ({
  ...(await original<typeof import("@/lib/mail")>()),
  enviarMail,
}));
vi.mock("@/lib/catalogo", () => ({ getConfig }));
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
  enviarMail.mockResolvedValue(undefined);
});

afterEach(() => vi.useRealTimers());

test("le escribe a quien hizo el pedido, una sola vez por pedido", async () => {
  await avisarPago(pedido);
  expect(leerMailDelCliente).toHaveBeenCalledExactlyOnceWith(12);
  expect(enviarMail).toHaveBeenCalledExactlyOnceWith({
    para: "cliente@example.com",
    clave: "pago-12",
    asunto: "Recibimos tu pago del pedido #12",
    html: expect.stringContaining("Whey ×2"),
  });
});

test("no lleva el DNI ni las notas", async () => {
  await avisarPago(pedido);
  const { asunto, html } = enviarMail.mock.calls[0][0];
  expect(asunto + html).not.toContain("12345678");
  expect(asunto + html).not.toContain("Nota interna");
});

test("si Resend no contesta, deja de esperar", async () => {
  vi.useFakeTimers();
  enviarMail.mockReturnValue(new Promise(() => {}));
  const fin = expect(avisarPago(pedido)).rejects.toMatchObject({ code: "mail sin respuesta" });
  await vi.runAllTimersAsync();
  await fin;
});
