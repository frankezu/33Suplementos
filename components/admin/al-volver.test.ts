import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { alVolver } from "./al-volver";

let pagina: EventTarget & { visibilityState: string };

function mostrar(visibilityState: "visible" | "hidden") {
  pagina.visibilityState = visibilityState;
  pagina.dispatchEvent(new Event("visibilitychange"));
}
function irseYVolver() {
  mostrar("hidden");
  mostrar("visible");
}

beforeEach(() => {
  vi.useFakeTimers();
  pagina = Object.assign(new EventTarget(), { visibilityState: "visible" });
  vi.stubGlobal("document", pagina);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("actualiza al volver, y no al irse", () => {
  const actualizar = vi.fn();
  alVolver(actualizar);
  mostrar("hidden");
  expect(actualizar).not.toHaveBeenCalled();
  mostrar("visible");
  expect(actualizar).toHaveBeenCalledOnce();
});

test("no más de una vez cada 10 segundos", () => {
  const actualizar = vi.fn();
  alVolver(actualizar);
  irseYVolver();
  vi.advanceTimersByTime(9_999);
  irseYVolver();
  expect(actualizar).toHaveBeenCalledOnce();
  vi.advanceTimersByTime(1);
  irseYVolver();
  expect(actualizar).toHaveBeenCalledTimes(2);
});

test("al salir de la página deja de actualizar", () => {
  const actualizar = vi.fn();
  const cortar = alVolver(actualizar);
  cortar();
  irseYVolver();
  expect(actualizar).not.toHaveBeenCalled();
});
