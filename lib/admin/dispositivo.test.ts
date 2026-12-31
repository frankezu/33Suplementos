import { expect, test } from "vitest";
import { dispositivo } from "./dispositivo";

const WEBKIT = "AppleWebKit/605.1.15 (KHTML, like Gecko)";
const CHROME = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0";

test.each([
  [
    `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${WEBKIT} Version/26.1 Mobile/15E148 Safari/604.1`,
    "un iPhone",
  ],
  [
    `Mozilla/5.0 (iPad; CPU OS 18_7 like Mac OS X) ${WEBKIT} CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1`,
    "un iPad",
  ],
  [`Mozilla/5.0 (Linux; Android 10; K) ${CHROME} Mobile Safari/537.36`, "un Android"],
  [
    `Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${CHROME} Safari/537.36`,
    "una computadora con Windows",
  ],
  // El iPad se presenta como Mac.
  [
    `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${WEBKIT} Version/26.1 Safari/605.1.15`,
    "una Mac o un iPad",
  ],
  [null, "un equipo desconocido"],
  ["", "un equipo desconocido"],
  ["<b>x</b>", "un equipo desconocido"],
])("%s → %s", (userAgent, esperado) => expect(dispositivo(userAgent)).toBe(esperado));
