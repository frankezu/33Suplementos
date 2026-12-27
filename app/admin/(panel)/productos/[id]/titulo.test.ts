import { afterEach, expect, test, vi } from "vitest";

const { exigirAdmin, leerProducto } = vi.hoisted(() => ({
  exigirAdmin: vi.fn(),
  leerProducto: vi.fn(),
}));

vi.mock("@/lib/admin/productos", () => ({ leerProducto, opcionesDelFormulario: vi.fn() }));
vi.mock("@/lib/admin/sesion", () => ({ exigirAdmin }));
vi.mock("@/app/admin/(panel)/productos/acciones", () => ({}));
vi.mock("@/components/admin/formulario-producto", () => ({}));

import { generateMetadata } from "./page";

afterEach(() => vi.resetAllMocks());

const titulo = async (id: string) =>
  (await generateMetadata({ params: Promise.resolve({ id }) })).title;

test("el título de la pestaña lleva la línea y el nombre", async () => {
  leerProducto.mockResolvedValue({ submarca: "True Made", nombre: "Whey Protein" });
  expect(await titulo("3")).toBe("True Made Whey Protein");
  expect(leerProducto).toHaveBeenCalledExactlyOnceWith(3);
});

test("si no existe, el título es el de siempre", async () => {
  leerProducto.mockResolvedValue(null);
  expect(await titulo("999")).toBe("Editar producto");
  expect(await titulo("abc")).toBe("Editar producto");
  expect(leerProducto).toHaveBeenCalledTimes(1);
});

test("sin sesión no lee el producto", async () => {
  exigirAdmin.mockRejectedValue(new Error("a la entrada"));
  await expect(titulo("3")).rejects.toThrow("a la entrada");
  expect(leerProducto).not.toHaveBeenCalled();
});
