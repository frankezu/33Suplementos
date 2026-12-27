import { expect, test } from "vitest";
import { pareceMail } from "./ingreso";

test.each(["dueno@example.com", " Dueno@Example.com ", "a.b+c@sub.example.com"])(
  "%j parece un mail",
  (mail) => expect(pareceMail(mail)).toBe(true),
);

test.each(["", "  ", "dueno", "dueno@", "dueno@example", "@example.com", "due no@example.com"])(
  "%j no parece un mail",
  (mail) => expect(pareceMail(mail)).toBe(false),
);
