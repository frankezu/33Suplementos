import "server-only";
import type { Cuenta } from "@/lib/admin/validaciones";
import { textoTelefono } from "@/lib/contacto";
import { escapar, type Mail } from "@/lib/mail";

/** El código para entrar al panel. Va en el asunto para verlo sin abrir el mail. */
export function mailCodigo(codigo: string): Mail {
  const legible = `${codigo.slice(0, 4)} ${codigo.slice(4)}`;
  return {
    asunto: `${legible} es tu código para entrar`,
    html: `<h1>${legible}</h1>\n<p>Vence en 10 minutos. Si no lo pediste, no hagas nada.</p>`,
  };
}

/**
 * Aviso a todos los que entran al panel. Si alguien se metiera, esto es lo primero que cambiaría:
 * a dónde transfieren los clientes, o a quién le escriben. Null: eso no cambió.
 */
export function mailCambioDeTienda(p: {
  cuenta: Cuenta | null;
  whatsapp: string | null;
  quien: string;
}): Mail {
  const lista = (filas: string[][]) =>
    `<ul>${filas
      .map(
        ([etiqueta, valor]) =>
          `<li>${etiqueta}: <strong>${escapar(valor || "sin cargar")}</strong></li>`,
      )
      .join("")}</ul>`;
  const { cuenta, whatsapp } = p;

  const html: string[] = [];
  if (cuenta) {
    html.push(
      "<p>Desde ahora los clientes de 33 Suplementos transfieren a esta cuenta:</p>",
      lista([
        ["Alias", cuenta.alias],
        ["CVU", cuenta.cvu],
        ["Titular", cuenta.titular],
      ]),
    );
  }
  if (whatsapp) {
    html.push(
      "<p>Desde ahora los clientes de 33 Suplementos escriben a este número:</p>",
      lista([["WhatsApp", textoTelefono(whatsapp)]]),
    );
  }
  html.push(
    `<p>Lo cambió ${escapar(p.quien)}.</p>`,
    "<p>Si no fue nadie de confianza, corregilo en el panel, en Ajustes, y avisale enseguida a " +
      "quien administra la página: hay que cerrar todas las sesiones, porque quien lo cambió " +
      "puede seguir adentro.</p>",
  );

  return {
    asunto: cuenta
      ? `Cambiaron los datos para transferir${whatsapp ? " y el WhatsApp de la tienda" : ""}`
      : "Cambió el WhatsApp de la tienda",
    html: html.join("\n"),
  };
}
