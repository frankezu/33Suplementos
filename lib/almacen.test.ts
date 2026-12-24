import { afterEach, expect, test, vi } from "vitest";
import { crearAlmacen } from "./almacen";

const CLAVE = "prueba";

/** Storage de verdad en lo que se usa: guarda y devuelve texto. */
function almacenamiento(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: (clave: string) => datos.get(clave) ?? null,
    setItem: (clave: string, texto: string) => void datos.set(clave, texto),
  };
}

function bloquear(tipo: "localStorage" | "sessionStorage") {
  vi.stubGlobal(tipo, undefined);
  Object.defineProperty(globalThis, tipo, {
    configurable: true,
    get() {
      throw new DOMException("Acceso denegado", "SecurityError");
    },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("guarda en el navegador y lo vuelve a leer", () => {
  const navegador = almacenamiento();
  vi.stubGlobal("localStorage", navegador);
  const almacen = crearAlmacen("localStorage", CLAVE);

  expect(almacen.leer()).toBeNull();
  almacen.guardar("hola");
  expect(almacen.leer()).toBe("hola");
  expect(navegador.datos.get(CLAVE)).toBe("hola");
});

test("con el almacenamiento bloqueado no lanza y recuerda en memoria", () => {
  bloquear("localStorage");
  const almacen = crearAlmacen("localStorage", CLAVE);

  expect(almacen.leer()).toBeNull();
  almacen.guardar("hola");
  expect(almacen.leer()).toBe("hola");
});

test("si se puede leer pero no guardar, vale lo último y no lo que quedó guardado antes", () => {
  vi.stubGlobal("localStorage", {
    ...almacenamiento({ [CLAVE]: "viejo" }),
    setItem: () => {
      throw new DOMException("Sin espacio", "QuotaExceededError");
    },
  });
  const almacen = crearAlmacen("localStorage", CLAVE);

  expect(almacen.leer()).toBe("viejo");
  almacen.guardar("nuevo");
  expect(almacen.leer()).toBe("nuevo");
});

test("cuando se puede volver a guardar, deja de usar la memoria", () => {
  const navegador = almacenamiento();
  const guardar = navegador.setItem;
  navegador.setItem = () => {
    throw new DOMException("Sin espacio", "QuotaExceededError");
  };
  vi.stubGlobal("localStorage", navegador);
  const almacen = crearAlmacen("localStorage", CLAVE);

  almacen.guardar("en memoria");
  navegador.setItem = guardar;
  almacen.guardar("guardado");
  // Otra pestaña lo cambia: se lee el valor del navegador.
  navegador.datos.set(CLAVE, "desde otra pestaña");
  expect(almacen.leer()).toBe("desde otra pestaña");
});
