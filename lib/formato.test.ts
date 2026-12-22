import { expect, test } from "vitest";
import { formatearPesos } from "./formato";

test.each([
  [900, "$900"],
  [4500, "$4.500"],
  [63000, "$63.000"],
  [1250000, "$1.250.000"],
])("formatearPesos(%i) → %s", (monto, texto) => {
  expect(formatearPesos(monto)).toBe(texto);
});
