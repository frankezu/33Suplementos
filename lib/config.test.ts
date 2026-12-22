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
    });
  });

  test("base sin las columnas agregadas después → el resto de la config se lee igual", () => {
    expect(filaAConfig({ ...fila, instagram: undefined, link_mapa: undefined, lugar_retiro: undefined })).toMatchObject({
      alias: "alias.de.prueba",
      instagram: "",
      linkMapa: "",
      lugarRetiro: "",
    });
  });

  test("config null → descuento 0", () => {
    expect(filaAConfig(null)).toEqual(vacia);
  });

  test("descuento fuera de 0 a 100 → config vacía", () => {
    expect(filaAConfig({ ...fila, descuento_transferencia: 150 })).toEqual(vacia);
  });
});
