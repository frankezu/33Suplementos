import { expect, test } from "vitest";
import { MARCA, tieneMarca } from "./marca";

test.each([
  [`${MARCA}=1`, true],
  [`otra=2; ${MARCA}=1; una=3`, true],
  ["", false],
  [`${MARCA}=`, false],
  [`x${MARCA}=1`, false],
  [`otra=${MARCA}=1`, false],
])("tieneMarca(%j) → %j", (cookies, esperado) => expect(tieneMarca(cookies)).toBe(esperado));
