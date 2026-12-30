import { afterEach, describe, expect, test, vi } from "vitest";

const { cambiarStock, guardarProducto, leerProducto, revalidatePath, subirFoto } = vi.hoisted(() => ({
  subirFoto: vi.fn(),
  cambiarStock: vi.fn(),
  guardarProducto: vi.fn(),
  leerProducto: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/admin/foto", () => ({ subirFoto }));
vi.mock("@/lib/admin/productos", () => ({ cambiarStock, guardarProducto, leerProducto }));
vi.mock("@/lib/admin/sesion", () => ({ leerAdmin: async () => "admin@example.com" }));
vi.mock("next/cache", () => ({ revalidatePath }));

import { GUARDADO_SIN_LEER } from "@/lib/admin/validaciones";
import {
  cambiarStockOpcion,
  guardarProductoAdmin,
  subirFotoProducto,
} from "./acciones";

afterEach(() => vi.clearAllMocks());

describe("cambiarStockOpcion", () => {
  test.each([0, 9999])("guarda %i y actualiza la tienda", async (hasta) => {
    cambiarStock.mockResolvedValue({ cambiado: true, stock: hasta });
    expect(await cambiarStockOpcion({ id: 1, desde: 6, hasta })).toEqual({
      ok: true,
      datos: { cambiado: true, stock: hasta },
    });
    expect(cambiarStock).toHaveBeenCalledExactlyOnceWith({ id: 1, desde: 6, hasta });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  test.each([-1, 2.5, "3", null])("rechaza hasta = %s", async (hasta) => {
    expect(await cambiarStockOpcion({ id: 1, desde: 6, hasta })).toMatchObject({ ok: false });
    expect(cambiarStock).not.toHaveBeenCalled();
  });

  test("con más de 9999 dice qué hacer", async () => {
    expect(await cambiarStockOpcion({ id: 1, desde: 12000, hasta: 11999 })).toEqual({
      ok: false,
      error: "El stock va de 0 a 9999. Escribí un número en ese rango.",
    });
    expect(cambiarStock).not.toHaveBeenCalled();
  });
});

describe("guardarProductoAdmin", () => {
  const entrada = {
    id: null,
    marca: "Star Nutrition",
    submarca: "",
    nombre: "Whey Protein",
    categoriaId: "1",
    descripcion: "",
    imagen: null,
    fotos: [],
    gramosScoop: "",
    activo: true,
    version: null,
    opciones: [
      {
        id: null,
        sabor: "Chocolate",
        tamano: "1 kg",
        gramos: "",
        precio: "45.000",
        precioOferta: "",
        stock: "6",
        imagen: null,
        activo: true,
      },
    ],
  };

  test("guarda y devuelve el producto como quedó en la base", async () => {
    guardarProducto.mockResolvedValue(7);
    leerProducto.mockResolvedValue({ id: 7 });
    expect(await guardarProductoAdmin(entrada)).toEqual({ ok: true, datos: { id: 7 } });
    expect(guardarProducto.mock.calls[0][0]).toMatchObject({ opciones: [{ precio: 45000 }] });
    expect(leerProducto).toHaveBeenCalledExactlyOnceWith(7);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  test("con datos que no sirven no guarda nada", async () => {
    expect(
      await guardarProductoAdmin({ ...entrada, opciones: [{ ...entrada.opciones[0], precio: "" }] }),
    ).toMatchObject({ ok: false, campos: { "opciones.0.precio": expect.any(String) } });
    expect(guardarProducto).not.toHaveBeenCalled();
  });

  test("sin la versión no guarda", async () => {
    const { version, ...sinVersion } = entrada;
    expect(version).toBeNull();
    expect(await guardarProductoAdmin(sinVersion)).toMatchObject({ ok: false });
    expect(guardarProducto).not.toHaveBeenCalled();
  });

  test("al editar, si no se puede comparar con lo que hay, no guarda", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    leerProducto.mockResolvedValue(null);
    expect(await guardarProductoAdmin({ ...entrada, id: 7, version: "a" })).toEqual({
      ok: false,
      error: "No se pudo guardar. Probá de nuevo.",
    });
    expect(guardarProducto).not.toHaveBeenCalled();
  });

  test.each([
    ["no se puede leer", () => leerProducto.mockResolvedValue(null)],
    ["falla la lectura", () => leerProducto.mockRejectedValue({ code: "57014" })],
  ])("si se guardó y %s, no dice que no se guardó", async (_, preparar) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    guardarProducto.mockResolvedValue(7);
    preparar();
    expect(await guardarProductoAdmin(entrada)).toEqual({ ok: false, error: GUARDADO_SIN_LEER });
    // La tienda se actualiza igual: el cambio está hecho.
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });
});

describe("subirFotoProducto", () => {
  const foto = new File(["x"], "a.webp");
  const datos = (...campos: [string, string | File][]) => {
    const formulario = new FormData();
    for (const [nombre, valor] of campos) formulario.append(nombre, valor);
    return formulario;
  };

  test("sube la foto y devuelve su dirección", async () => {
    subirFoto.mockResolvedValue("https://example.com/a.webp");
    expect(await subirFotoProducto(datos(["foto", foto]))).toEqual({
      ok: true,
      datos: { url: "https://example.com/a.webp" },
    });
    expect(subirFoto.mock.calls[0][0].name).toBe("a.webp");
  });

  test.each([
    ["nada", undefined],
    ["un texto", "foto"],
    ["un formulario vacío", datos()],
    ["un texto en el campo", datos(["foto", "a.webp"])],
    ["un archivo vacío", datos(["foto", new File([], "a.webp")])],
    ["dos fotos", datos(["foto", foto], ["foto", foto])],
    ["otro campo", datos(["archivo", foto])],
    ["un campo de más", datos(["foto", foto], ["id", "1"])],
  ])("con %s da un mensaje y no sube", async (_, entrada) => {
    expect(await subirFotoProducto(entrada as FormData)).toMatchObject({
      ok: false,
      campos: {
        foto: "No pudimos abrir esa foto. Probá con otra o usá una captura de pantalla.",
      },
    });
    expect(subirFoto).not.toHaveBeenCalled();
  });
});
