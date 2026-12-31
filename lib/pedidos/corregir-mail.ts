/** Cómo se escribe mal cada correo conocido. Una lista y no un parecido: "mail.com" existe. */
const MAL_ESCRITOS: Record<string, string[]> = {
  gmail: ["gmial", "gmai", "gmal", "gmil", "gamil", "gnail", "gmaill", "gmeil", "gimail", "gmsil", "gmaul"],
  hotmail: ["hotmial", "hotmal", "hotmil", "hotmai", "hormail", "hotamil", "hotmeil", "homail", "hotmaill", "otmail"],
  outlook: ["outlok", "outloock", "outllok", "outlock", "outlool", "autlook", "oulook", "outluk"],
  yahoo: ["yaho", "yahooo", "yhaoo", "yahho", "llahoo"],
  icloud: ["iclud", "iclou", "icoud"],
  live: [],
};
const NOMBRES = new Map(
  Object.entries(MAL_ESCRITOS).flatMap(([bien, mal]) => [bien, ...mal].map((n) => [n, bien])),
);
const FINALES_MAL = ["con", "co", "cm", "om", "cim", "vom", "xom", "comm", "ocm", "cop", "clm"];

/** El mail corregido si el dominio es un error conocido, o null. Es una pregunta: puede estar bien. */
export function corregirMail(mail: string): string | null {
  const [, usuario, nombre, final] = /^([^@\s]+)@([^@.\s]+)\.([^@\s]+)$/.exec(mail.trim().toLowerCase()) ?? [];
  const bien = NOMBRES.get(nombre);
  if (!bien) return null;
  // Gmail no tiene ".com.ar"; Hotmail y Yahoo, sí.
  const finalBien = FINALES_MAL.includes(final) || (bien === "gmail" && final === "com.ar") ? "com" : final;
  return bien === nombre && finalBien === final ? null : `${usuario}@${bien}.${finalBien}`;
}
