import "server-only";
import type { Cuenta } from "@/lib/admin/validaciones";
import { textoTelefono } from "@/lib/contacto";
import type { Mail } from "@/lib/mail";
import {
  avisoDeCodigo,
  codigoGrande,
  datos,
  encabezado,
  escapar,
  parrafo,
  plantilla,
} from "@/lib/plantilla-mail";

const PIE = "Panel de 33 Suplementos.";

/** El código para entrar al panel. Va en el asunto para verlo sin abrir el mail. */
export function mailCodigo(codigo: string): Mail {
  const { asunto, previa } = avisoDeCodigo(codigo);
  return {
    asunto,
    html: plantilla({
      previa,
      cuerpo: [
        encabezado("Tu código de verificación"),
        codigoGrande(codigo),
        parrafo("<strong>Vence en 10 minutos.</strong>"),
        parrafo("Si no lo pediste, no hagas nada.", "suave"),
      ].join("\n"),
      pie: PIE,
    }),
  };
}

/**
 * Aviso a todos los que entran al panel, en cada ingreso. Si solo le llegara a quien entró, un
 * intruso lo borraría.
 */
export function mailIngreso(p: { quien: string; cuando: string; dispositivo: string }): Mail {
  const asunto = "Entraron al panel de 33 Suplementos";
  const ingreso = `${p.quien} entró el ${p.cuando}, desde ${p.dispositivo}.`;
  return {
    asunto,
    html: plantilla({
      previa: ingreso,
      cuerpo: [
        encabezado(asunto),
        parrafo(escapar(ingreso)),
        parrafo(
          "Si no fue nadie de confianza, entrá al panel y, en Ajustes, tocá Cerrar las demás " +
            "sesiones. Después cambiá la contraseña de ese mail.",
        ),
      ].join("\n"),
      pie: PIE,
    }),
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
  const { cuenta, whatsapp } = p;
  const asunto = cuenta
    ? `Cambiaron los datos para transferir${whatsapp ? " y el WhatsApp de la tienda" : ""}`
    : "Cambió el WhatsApp de la tienda";
  const oSinCargar = (valor: string) => valor || "sin cargar";

  const cuerpo = [encabezado(asunto)];
  if (cuenta) {
    cuerpo.push(
      parrafo("Desde ahora los clientes de 33 Suplementos transfieren a esta cuenta:"),
      datos(
        [
          ["Alias", oSinCargar(cuenta.alias)],
          ["CVU", oSinCargar(cuenta.cvu)],
          ["Titular", oSinCargar(cuenta.titular)],
        ],
        { caja: true },
      ),
    );
  }
  if (whatsapp) {
    cuerpo.push(
      parrafo("Desde ahora los clientes de 33 Suplementos escriben a este número:"),
      datos([["WhatsApp", textoTelefono(whatsapp)]], { caja: true }),
    );
  }
  cuerpo.push(
    parrafo(`Lo cambió ${escapar(p.quien)}.`),
    parrafo(
      "Si no fue nadie de confianza, corregilo en el panel, en Ajustes, y ahí mismo tocá Cerrar " +
        "las demás sesiones: quien lo cambió puede seguir adentro.",
    ),
  );

  return {
    asunto,
    html: plantilla({
      previa: `Lo cambió ${p.quien}.`,
      cuerpo: cuerpo.join("\n"),
      pie: PIE,
    }),
  };
}
