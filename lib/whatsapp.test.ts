import { expect, test } from "vitest";
import {
  linkWhatsApp,
  textoAlCliente,
  textoAyudaElegir,
  textoComprobante,
  textoConsulta,
  textoConsultaPedido,
  textoConsultaProducto,
  textoConsultaStock,
  textoEntrega,
  textoCompraSinCodigo,
} from "./whatsapp";

test("linkWhatsApp limpia el número y codifica el texto", () => {
  expect(linkWhatsApp("+54 9 11 0000-0000", "Hola, ¿pedido #12 & más?")).toBe(
    "https://wa.me/5491100000000?text=Hola%2C%20%C2%BFpedido%20%2312%20%26%20m%C3%A1s%3F",
  );
});

test.each(["", "   ", "sin número"])("número vacío (%j) → null", (numero) => {
  expect(linkWhatsApp(numero, "Hola")).toBeNull();
});

test("textoConsulta usa el nombre completo de la tienda", () => {
  expect(textoConsulta()).toBe("Hola, tengo una consulta sobre 33 Suplementos.");
});

test("textoAyudaElegir pide ayuda para elegir", () => {
  expect(textoAyudaElegir()).toBe("Hola, ¿me ayudan a elegir un suplemento?");
});

test("textoConsultaProducto nombra el producto", () => {
  expect(textoConsultaProducto("Star Nutrition Pump V8")).toBe(
    "Hola, tengo una consulta sobre Star Nutrition Pump V8.",
  );
});

test("textoConsultaPedido dice el número", () => {
  expect(textoConsultaPedido(12)).toBe("Hola, tengo una consulta sobre mi pedido #12.");
});

test("textoConsultaStock pregunta por el producto, sin dar por hecho que vuelve", () => {
  expect(textoConsultaStock("Star Nutrition Pump V8")).toBe(
    "Hola, quería consultar por el stock de Star Nutrition Pump V8.",
  );
});

test("textoComprobante usa #id y formato es-AR", () => {
  expect(textoComprobante(12, 63000)).toBe(
    "Hola, te envío el comprobante del pedido #12 por $63.000.",
  );
});

test("textoEntrega usa #id y formato es-AR", () => {
  expect(textoEntrega(12, 63000)).toBe(
    "Hola, quiero coordinar la entrega del pedido #12 por $63.000.",
  );
});

test.each(["Juan", "Juan Pérez", "  Juan   Pérez "])(
  "textoAlCliente saluda con la primera palabra de «%s»",
  (nombre) => {
    expect(textoAlCliente(nombre, 12)).toBe(
      "Hola Juan, te escribimos de 33 Suplementos por tu pedido #12.",
    );
  },
);

test("sin el código, la compra se pide por WhatsApp con los productos ya escritos", () => {
  expect(textoCompraSinCodigo(["1 × Creatina 300 g", "2 × Whey 1 kg"])).toBe(
    "Hola, quiero hacer un pedido y no me llega el código: 1 × Creatina 300 g, 2 × Whey 1 kg.",
  );
  expect(textoCompraSinCodigo([])).toBe("Hola, quiero hacer un pedido y no me llega el código.");
});
