import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { MARCAS } from "./marcas";

test.each(MARCAS)("el logo de $nombre está en public", ({ logo }) => {
  expect(existsSync(`public${logo}`)).toBe(true);
});
