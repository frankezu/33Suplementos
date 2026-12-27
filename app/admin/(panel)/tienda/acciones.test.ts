import { beforeEach, expect, test, vi } from "vitest";

const { guardarTienda, guardarCategoria } = vi.hoisted(() => ({
  guardarTienda: vi.fn(),
  guardarCategoria: vi.fn(),
}));
vi.mock("@/lib/admin/tienda", () => ({ guardarTienda, guardarCategoria }));
vi.mock("@/lib/admin/sesion", () => ({ leerAdmin: async () => "admin@example.com" }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { guardarCategoriaAdmin, guardarDatosTienda } from "./acciones";

const antes = {
  descuentoTransferencia: 10,
  alias: " alias.viejo ",
  cvu: "",
  titular: "",
  direccionRetiro: "",
  lugarRetiro: "",
  whatsappTienda: "5491112345678",
  instagram: "",
  linkMapa: "",
  correoContacto: "",
};
const entrada = {
  descuentoTransferencia: "10",
  alias: "alias.nuevo",
  cvu: "",
  titular: "",
  direccionRetiro: "",
  lugarRetiro: "",
  whatsappTienda: "11 1234-5678",
  instagram: "",
  linkMapa: "",
  correoContacto: "",
  antes,
};
const validada = { ...entrada, descuentoTransferencia: 10, whatsappTienda: "5491112345678" };

beforeEach(() => vi.clearAllMocks());

test("guarda lo validado, con lo de antes sin tocar, y devuelve lo que quedó", async () => {
  const tienda = { ...validada, antes: undefined };
  const quedo = { ...antes, alias: "alias.nuevo" };
  guardarTienda.mockResolvedValue(quedo);
  expect(await guardarDatosTienda(entrada)).toEqual({ ok: true, datos: quedo });
  expect(guardarTienda).toHaveBeenCalledWith(tienda, antes, "admin@example.com");
});

test("los errores van con el nombre del campo", async () => {
  const respuesta = await guardarDatosTienda({ ...entrada, descuentoTransferencia: "x" });
  expect(respuesta).toMatchObject({
    ok: false,
    campos: { descuentoTransferencia: "Escribí un número entero, de 0 a 100." },
  });
  expect(guardarTienda).not.toHaveBeenCalled();
});

test("sin lo de antes no guarda", async () => {
  const sinAntes = { ...entrada, antes: undefined };
  expect(await guardarDatosTienda(sinAntes)).toMatchObject({ ok: false });
  expect(guardarTienda).not.toHaveBeenCalled();
});

test("guarda la categoría validada", async () => {
  const categoria = { id: null, nombre: " Vitaminas ", orden: "4", gramosScoop: "" };
  expect(await guardarCategoriaAdmin(categoria)).toEqual({ ok: true, datos: null });
  expect(guardarCategoria).toHaveBeenCalledWith({
    id: null,
    nombre: "Vitaminas",
    orden: 4,
    gramosScoop: null,
  });
});
