import { describe, expect, test } from "vitest";
import { filaAConfig } from "./config";

const vacia = {
  descuentoTransferencia: 0,
  alias: "",
  cvu: "",
  titular: "",
  direccionRetiro: "",
  lugarRetiro: "",
  whatsappTienda: "",
  instagram: "",
  linkMapa: "",
  correoContacto: "",
};

const fila = {
  id: 1,
  descuento_transferencia: 10,
  alias: "alias.de.prueba",
  cvu: "0000000000000000000000",
  titular: "Titular de prueba",
  direccion_retiro: "Dirección de prueba 123",
  lugar_retiro: "Gimnasio de prueba",
  whatsapp_tienda: "",
  instagram: "@tienda.de_prueba",
  link_mapa: "https://maps.app.goo.gl/AbC123",
  correo_contacto: "contacto@ejemplo.test",
};

describe("filaAConfig", () => {
  test("fila válida → ConfigTienda", () => {
    expect(filaAConfig(fila)).toEqual({
      descuentoTransferencia: 10,
      alias: "alias.de.prueba",
      cvu: "0000000000000000000000",
      titular: "Titular de prueba",
      direccionRetiro: "Dirección de prueba 123",
      lugarRetiro: "Gimnasio de prueba",
      whatsappTienda: "",
      instagram: "@tienda.de_prueba",
      linkMapa: "https://maps.app.goo.gl/AbC123",
      correoContacto: "contacto@ejemplo.test",
    });
  });

  test("base sin las columnas agregadas después → el resto de la config se lee igual", () => {
    const filaVieja = {
      ...fila,
      instagram: undefined,
      link_mapa: undefined,
      lugar_retiro: undefined,
      correo_contacto: undefined,
    };
    expect(filaAConfig(filaVieja)).toMatchObject({
      alias: "alias.de.prueba",
      instagram: "",
      linkMapa: "",
      lugarRetiro: "",
      correoContacto: "",
    });
  });

  test("config null → descuento 0", () => {
    expect(filaAConfig(null)).toEqual(vacia);
  });

  test("descuento fuera de 0 a 100 → config vacía", () => {
    expect(filaAConfig({ ...fila, descuento_transferencia: 150 })).toEqual(vacia);
  });
});
