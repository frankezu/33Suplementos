import { expect, test } from "vitest";
import { corregirMail } from "./corregir-mail";

test.each([
  ["juan@gmial.com", "juan@gmail.com"],
  ["juan@gmail.con", "juan@gmail.com"],
  [" Juan@Gmail.co ", "juan@gmail.com"],
  ["juan@gmail.com.ar", "juan@gmail.com"],
  ["juan@gamil.con", "juan@gmail.com"],
  ["juan@hotmial.com", "juan@hotmail.com"],
  ["juan@hotmail.con", "juan@hotmail.com"],
  ["juan@outlok.com", "juan@outlook.com"],
  ["juan@yaho.com.ar", "juan@yahoo.com.ar"],
  ["juan@gmail.com", null],
  ["juan@hotmail.com.ar", null],
  ["juan@yahoo.com.ar", null],
  ["juan@mail.com", null], // existe
  ["juan@ymail.com", null], // existe
  ["juan@example.com", null],
  ["juan@example.con", null], // solo los que se conocen
  ["juan", null],
  ["", null],
])("corregirMail(%s)", (mail, esperado) => expect(corregirMail(mail)).toBe(esperado));
