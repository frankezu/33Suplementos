import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { filaAConfig, tieneDatosDePago } from "./config";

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

let registro: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  registro = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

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

  test("número de WhatsApp sin código de país → completo", () => {
    expect(filaAConfig({ ...fila, whatsapp_tienda: "1112345678" }).whatsappTienda).toBe(
      "5491112345678",
    );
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

  test("una fila válida no registra nada", () => {
    filaAConfig(fila);
    expect(registro).not.toHaveBeenCalled();
  });

  test.each([
    ["falta la fila", null, ""],
    ["un dato no es válido", { ...fila, descuento_transferencia: 150 }, "descuento_transferencia"],
  ])("%s → queda registrado, sin los valores", (_, mala, campo) => {
    filaAConfig(mala);
    const logs = JSON.stringify(registro.mock.calls);
    expect(registro).toHaveBeenCalledOnce();
    expect(logs).toContain(campo);
    expect(logs).not.toContain("alias.de.prueba");
  });
});

describe("tieneDatosDePago", () => {
  const cargada = { ...vacia, alias: "alias.de.prueba", cvu: "0000000000000000000000" };

  test.each([
    ["alias y CVU", cargada, true],
    ["solo alias", { ...cargada, cvu: "" }, true],
    ["solo CVU", { ...cargada, alias: "" }, true],
    ["ninguno", vacia, false],
    ["solo espacios", { ...vacia, alias: "  ", cvu: " " }, false],
  ])("%s → %s", (_, config, esperado) => {
    expect(tieneDatosDePago(config)).toBe(esperado);
  });
});
