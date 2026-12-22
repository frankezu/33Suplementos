import { describe, expect, test } from "vitest";
import { filaAConfig } from "./config";

const vacia = {
  descuentoTransferencia: 0,
  alias: "",
  cvu: "",
  titular: "",
  direccionRetiro: "",
  horarioRetiro: "",
  whatsappTienda: "",
};

const fila = {
  id: 1,
  descuento_transferencia: 10,
  alias: "alias.de.prueba",
  cvu: "0000000000000000000000",
  titular: "Titular de prueba",
  direccion_retiro: "Dirección de prueba 123",
  horario_retiro: "Lunes a viernes de 8 a 22 h",
  whatsapp_tienda: "",
};

describe("filaAConfig", () => {
  test("fila válida → ConfigTienda", () => {
    expect(filaAConfig(fila)).toEqual({
      descuentoTransferencia: 10,
      alias: "alias.de.prueba",
      cvu: "0000000000000000000000",
      titular: "Titular de prueba",
      direccionRetiro: "Dirección de prueba 123",
      horarioRetiro: "Lunes a viernes de 8 a 22 h",
      whatsappTienda: "",
    });
  });

  test("config null → descuento 0", () => {
    expect(filaAConfig(null)).toEqual(vacia);
  });

  test("descuento fuera de 0 a 100 → config vacía", () => {
    expect(filaAConfig({ ...fila, descuento_transferencia: 150 })).toEqual(vacia);
  });
});
