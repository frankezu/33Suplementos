import { beforeEach, expect, test, vi } from "vitest";

const { guardarTienda, guardarCategorias } = vi.hoisted(() => ({
  guardarTienda: vi.fn(),
  guardarCategorias: vi.fn(),
}));
vi.mock("@/lib/admin/tienda", () => ({ guardarTienda, guardarCategorias }));
vi.mock("@/lib/admin/sesion", () => ({ leerAdmin: async () => "admin@example.com" }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { guardarCategoriasAdmin, guardarDatosTienda } from "./acciones";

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

test("guarda las categorías validadas", async () => {
  const lista = [
    { id: 2, nombre: "Creatina", orden: "1", gramosScoop: "5" },
    { id: null, nombre: " Vitaminas ", orden: "4", gramosScoop: "" },
  ];
  expect(await guardarCategoriasAdmin(lista)).toEqual({ ok: true, datos: null });
  expect(guardarCategorias).toHaveBeenCalledWith([
    { id: 2, nombre: "", orden: 1, gramosScoop: 5 },
    { id: null, nombre: "Vitaminas", orden: 4, gramosScoop: null },
  ]);
});

test("si una categoría está mal, no guarda ninguna y dice cuál", async () => {
  const lista = [
    { id: 2, nombre: "Creatina", orden: "1", gramosScoop: "5" },
    { id: 3, nombre: "Pre-entreno", orden: "x", gramosScoop: "" },
  ];
  expect(await guardarCategoriasAdmin(lista)).toMatchObject({
    ok: false,
    campos: { "1.orden": "Escribí un número entero, de 1 a 999." },
  });
  expect(guardarCategorias).not.toHaveBeenCalled();
});
