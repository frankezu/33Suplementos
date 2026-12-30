// Sin `server-only`: el formulario avisa los errores antes de enviar. El servidor valida siempre.
import { z } from "zod";
import { cambioRaro, cvuValido, leerDecimal, leerPesos, MAXIMO_STOCK } from "@/lib/admin/numeros";
import { FOTO_DE_SUPABASE } from "@/lib/catalogo/modelo";
import type { ConfigTienda } from "@/lib/config";
import { abreChat, completarNumero, linkCorreo, textoTelefono } from "@/lib/contacto";
import { formatearPesos } from "@/lib/formato";
import { linkInstagram } from "@/lib/instagram";
import { linkMaps } from "@/lib/maps";

export const REVISA_LOS_DATOS = "Revisá los datos marcados.";

export const GUARDADO_SIN_LEER =
  "Se guardó, pero no pudimos volver a cargarlo. Volvé a la lista y abrilo de nuevo antes de seguir.";

export const PRODUCTO_REPETIDO =
  "Ya hay un producto con esa marca, línea y nombre. Buscalo en la lista.";

export const CATEGORIA_REPETIDA = "Ya hay una categoría con ese nombre.";

export const SIN_CAMBIOS = "Sin cambios.";

export const MAXIMO_OPCIONES = 50;

/** Además de la principal. Es el mismo tope que tiene la base. */
export const MAXIMO_FOTOS = 4;

/** La base guarda `integer`: con este tope ningún número se pasa. */
const MAXIMO_NUMERO = 99_999_999;

const COMPLETA = "Completá este dato.";
const PRECIO = "Escribí el precio en pesos, sin centavos. Ejemplo: 45.000";
const GRAMOS = "Escribí los gramos, sin decimales. Ejemplo: 1.000";
const SCOOP = "Escribí los gramos de un scoop. Ejemplo: 32,5";
const STOCK = `Escribí un número entero, de 0 a ${MAXIMO_STOCK}.`;

/** Un mensaje por campo, con la ruta como clave (`opciones.0.precio`). */
export function camposConError(error: z.ZodError): Record<string, string> {
  const campos: Record<string, string> = {};
  for (const { path, message } of error.issues) campos[path.join(".")] ??= message;
  return campos;
}

const id = z.int().positive().nullable();

// Los números llegan como texto, tal como se escriben.
export const entradaSchema = z.object({
  id,
  marca: z.string(),
  submarca: z.string(),
  nombre: z.string(),
  categoriaId: z.string(),
  descripcion: z.string(),
  imagen: z.string().nullable(),
  fotos: z.array(z.string()),
  gramosScoop: z.string(),
  activo: z.boolean(),
  opciones: z.array(
    z.object({
      id,
      sabor: z.string(),
      tamano: z.string(),
      gramos: z.string(),
      precio: z.string(),
      precioOferta: z.string(),
      stock: z.string(),
      imagen: z.string().nullable(),
      activo: z.boolean(),
    }),
  ),
});

type Ruta = (string | number)[];

// Todo se revisa en una sola pasada, para que los errores aparezcan juntos.
export const productoSchema = entradaSchema.transform((entrada, contexto) => {
  const error = (path: Ruta, message: string) =>
    contexto.addIssue({ code: "custom", path, message });

  const texto = (valor: string, largo: number, path: Ruta) => {
    const limpio = valor.trim();
    if (limpio.length > largo) error(path, `Usá hasta ${largo} letras.`);
    return limpio;
  };

  const obligatorio = (valor: string, largo: number, path: Ruta) => {
    const limpio = texto(valor, largo, path);
    if (!limpio) error(path, COMPLETA);
    return limpio;
  };

  /** Vacío es null; lo que no se entiende o se sale de rango, error. */
  const numero = (
    valor: string,
    leer: (texto: string) => number | null,
    path: Ruta,
    mensaje: string,
  ) => {
    if (!valor.trim()) return null;
    const leido = leer(valor);
    if (leido !== null && leido > 0 && leido <= MAXIMO_NUMERO) return leido;
    error(path, mensaje);
    return null;
  };

  const foto = (url: string | null, path: Ruta) => {
    const limpia = url?.trim() || null;
    if (limpia && !FOTO_DE_SUPABASE.test(limpia)) error(path, "Subí la foto desde acá.");
    return limpia;
  };

  const marca = obligatorio(entrada.marca, 60, ["marca"]);
  const submarca = texto(entrada.submarca, 60, ["submarca"]) || null;
  const nombre = obligatorio(entrada.nombre, 80, ["nombre"]);
  const categoriaId = Number(entrada.categoriaId);
  if (!Number.isSafeInteger(categoriaId) || categoriaId <= 0) error(["categoriaId"], COMPLETA);
  const descripcion = texto(entrada.descripcion, 1000, ["descripcion"]);
  const imagen = foto(entrada.imagen, ["imagen"]);
  const fotos = [...new Set(entrada.fotos.map((url) => url.trim()).filter(Boolean))];
  if (fotos.length > MAXIMO_FOTOS) error(["fotos"], `Podés cargar hasta ${MAXIMO_FOTOS} fotos más.`);
  for (const url of fotos) foto(url, ["fotos"]);
  const gramosScoop = numero(entrada.gramosScoop, leerDecimal, ["gramosScoop"], SCOOP);

  if (entrada.opciones.length === 0) error(["opciones"], "Agregá al menos una opción.");
  if (entrada.opciones.length > MAXIMO_OPCIONES) {
    error(["opciones"], `Podés cargar hasta ${MAXIMO_OPCIONES} opciones.`);
  }

  const vistas = new Set<string>();
  const opciones = entrada.opciones.map((opcion, i) => {
    const ruta = (campo: string) => ["opciones", i, campo];
    const sabor = texto(opcion.sabor, 40, ruta("sabor")) || null;
    const tamano = texto(opcion.tamano, 40, ruta("tamano")) || null;

    const clave = JSON.stringify([sabor?.toLowerCase(), tamano?.toLowerCase()]);
    if (vistas.has(clave)) error(ruta("sabor"), "Ya hay otra opción con ese sabor y tamaño.");
    vistas.add(clave);

    const gramos = numero(opcion.gramos, leerPesos, ruta("gramos"), GRAMOS);
    const precio = numero(opcion.precio, leerPesos, ruta("precio"), PRECIO);
    if (!opcion.precio.trim()) error(ruta("precio"), PRECIO);
    const precioOferta = numero(opcion.precioOferta, leerPesos, ruta("precioOferta"), PRECIO);
    if (precio !== null && precioOferta !== null && precioOferta >= precio) {
      error(ruta("precioOferta"), "La oferta tiene que ser menor que el precio.");
    }

    // En las opciones guardadas la base no toca el stock: se cambia desde la lista.
    let stock = 0;
    if (opcion.id === null) {
      const escrito = opcion.stock.trim();
      if (/^\d+$/.test(escrito) && Number(escrito) <= MAXIMO_STOCK) stock = Number(escrito);
      else error(ruta("stock"), STOCK);
    }

    return {
      id: opcion.id,
      sabor,
      tamano,
      gramos,
      // Sin precio ya hay un error, y este valor no llega a usarse.
      precio: precio ?? 0,
      precioOferta,
      stock,
      imagen: foto(opcion.imagen, ruta("imagen")),
      activo: opcion.activo,
    };
  });

  return {
    id: entrada.id,
    marca,
    submarca,
    nombre,
    categoriaId,
    descripcion,
    imagen,
    fotos,
    gramosScoop,
    activo: entrada.activo,
    opciones,
  };
});

export type ProductoValidado = z.infer<typeof productoSchema>;

type Precios = { id: number; precio: number; precioOferta: number | null };

/**
 * Lo que conviene confirmar antes de guardar, comparando con los precios guardados. Solo mira
 * las opciones en las que cambió el precio o la oferta.
 */
export function preguntasDePrecio(
  guardadas: Precios[],
  opciones: ProductoValidado["opciones"],
): string[] {
  return opciones.flatMap(({ id, sabor, tamano, precio, precioOferta }, i) => {
    const antes = guardadas.find((guardada) => guardada.id === id);
    if (antes && antes.precio === precio && antes.precioOferta === precioOferta) return [];
    const nombre = [sabor, tamano].filter(Boolean).join(" ") || `Opción ${i + 1}`;
    const preguntas = [];
    if (antes && cambioRaro(antes.precio, precio)) {
      preguntas.push(
        `${nombre} pasa de ${formatearPesos(antes.precio)} a ${formatearPesos(precio)}.`,
      );
    }
    if (precioOferta !== null && precioOferta < precio / 2) {
      preguntas.push(
        `La oferta de ${nombre} queda en ${formatearPesos(precioOferta)} y el precio es ${formatearPesos(precio)}.`,
      );
    }
    return preguntas;
  });
}

const DESCUENTO = "Escribí un número entero, de 0 a 100.";
const CVU = "El CVU o CBU tiene 22 números.";
const SIN_CUENTA = "Cargá el alias o el CVU: sin eso nadie puede transferir.";
const WHATSAPP = "Escribí el número con código de área. Ejemplo: 11 1234-5678";
const INSTAGRAM = "Escribí el usuario de Instagram. Ejemplo: @usuario";
const MAPA = "Pegá el link que da Google Maps en Compartir.";
const CORREO = "Escribí un correo válido.";

/** El CVU se suele pegar con espacios o guiones. */
const soloCvu = (cvu: string) => cvu.replace(/[\s-]/g, "");

/** Solo números y completo, como se guarda. */
const soloWhatsapp = (numero: string) => completarNumero(numero).replace(/\D/g, "");

export const tiendaSchema = z
  .object({
    descuentoTransferencia: z.string(),
    alias: z.string(),
    cvu: z.string(),
    titular: z.string(),
    direccionRetiro: z.string(),
    lugarRetiro: z.string(),
    whatsappTienda: z.string(),
    instagram: z.string(),
    linkMapa: z.string(),
    correoContacto: z.string(),
  })
  .transform((entrada, contexto): ConfigTienda => {
    const error = (campo: keyof ConfigTienda, message: string) =>
      contexto.addIssue({ code: "custom", path: [campo], message });

    const texto = (campo: "alias" | "titular" | "lugarRetiro" | "direccionRetiro", largo: number) => {
      const limpio = entrada[campo].trim();
      if (limpio.length > largo) error(campo, `Usá hasta ${largo} letras.`);
      return limpio;
    };

    /** Se valida con lo mismo que usa la tienda: si no lo mostraría, es un error. */
    const enlace = (
      campo: "instagram" | "linkMapa" | "correoContacto",
      link: (valor: string) => string | null,
      mensaje: string,
    ) => {
      const limpio = entrada[campo].trim();
      if (limpio && !link(limpio)) error(campo, mensaje);
      return limpio;
    };

    const descuento = entrada.descuentoTransferencia.trim();
    if (!/^\d+$/.test(descuento) || Number(descuento) > 100) {
      error("descuentoTransferencia", DESCUENTO);
    }

    const alias = texto("alias", 40);
    const cvu = soloCvu(entrada.cvu);
    if (cvu && !/^\d{22}$/.test(cvu)) error("cvu", CVU);
    if (!alias && !cvu) error("alias", SIN_CUENTA);

    if (!abreChat(entrada.whatsappTienda)) error("whatsappTienda", WHATSAPP);
    const whatsappTienda = soloWhatsapp(entrada.whatsappTienda);

    return {
      descuentoTransferencia: Number(descuento),
      alias,
      cvu,
      titular: texto("titular", 120),
      direccionRetiro: texto("direccionRetiro", 120),
      lugarRetiro: texto("lugarRetiro", 120),
      whatsappTienda,
      instagram: enlace("instagram", linkInstagram, INSTAGRAM),
      linkMapa: enlace("linkMapa", (link) => linkMaps("", link), MAPA),
      correoContacto: enlace("correoContacto", linkCorreo, CORREO),
    };
  });

export type Cuenta = Pick<ConfigTienda, "alias" | "cvu" | "titular">;

/** Lo que se cambió en el formulario respecto de cuando se abrió. Cómo está escrito no cuenta. */
export function camposCambiados(antes: ConfigTienda, nueva: ConfigTienda): (keyof ConfigTienda)[] {
  const normal = (campo: keyof ConfigTienda, tienda: ConfigTienda) => {
    if (campo === "cvu") return soloCvu(tienda.cvu);
    if (campo === "whatsappTienda") return soloWhatsapp(tienda.whatsappTienda);
    const valor = tienda[campo];
    return typeof valor === "string" ? valor.trim() : valor;
  };
  return (Object.keys(nueva) as (keyof ConfigTienda)[]).filter(
    (campo) => normal(campo, antes) !== normal(campo, nueva),
  );
}

const sinEspaciosDeMas = (texto: string) => texto.trim().replace(/\s+/g, " ");

/** Si cambia a dónde va la plata. Un espacio de más no cuenta. */
export function cambioLaCuenta(antes: Cuenta, despues: Cuenta): boolean {
  return (
    sinEspaciosDeMas(antes.alias) !== sinEspaciosDeMas(despues.alias) ||
    soloCvu(antes.cvu) !== soloCvu(despues.cvu) ||
    sinEspaciosDeMas(antes.titular) !== sinEspaciosDeMas(despues.titular)
  );
}

type Whatsapp = Pick<ConfigTienda, "whatsappTienda">;

/** Si cambia a quién le escriben los clientes: desde ese chat se les puede dar otra cuenta. */
export function cambioElWhatsapp(antes: Whatsapp, despues: Whatsapp): boolean {
  return soloWhatsapp(antes.whatsappTienda) !== soloWhatsapp(despues.whatsappTienda);
}

/** Los renglones de la pregunta antes de guardar los datos de la tienda. Vacío: no se pregunta. */
export function preguntasDeTienda(antes: ConfigTienda, nueva: ConfigTienda): string[] {
  const { alias, cvu, titular, descuentoTransferencia: descuento } = nueva;
  const saltoDeDescuento =
    descuento > 50 && descuento !== antes.descuentoTransferencia
      ? `El descuento por transferencia pasa de ${antes.descuentoTransferencia}\u00a0% a ${descuento}\u00a0%.`
      : null;
  const cuenta = cambioLaCuenta(antes, nueva) && [
    "Los clientes van a transferir a esta cuenta:",
    `Alias: ${alias || "sin cargar"}`,
    `CVU: ${cvu || "sin cargar"}`,
    `Titular: ${titular || "sin cargar"}`,
    // Son avisos: se puede guardar igual.
    cvu && !cvuValido(cvu) && "Ese CVU no parece correcto. Revisalo número por número.",
    alias &&
      !/^[a-z0-9.-]{6,20}$/i.test(alias) &&
      "Ese alias no parece correcto. Revisalo letra por letra.",
  ];
  const whatsapp = cambioElWhatsapp(antes, nueva) && [
    "Los clientes van a escribir a este WhatsApp:",
    textoTelefono(nueva.whatsappTienda),
  ];
  if (!cuenta && !whatsapp) {
    return saltoDeDescuento ? [`¿Confirmás el cambio? ${saltoDeDescuento}`] : [];
  }
  return [...(cuenta || []), ...(whatsapp || []), saltoDeDescuento].filter(
    (renglon): renglon is string => !!renglon,
  );
}

const NOMBRE_DE_CATEGORIA = 40;
const MAXIMO_CATEGORIAS = 50;
const ORDEN = "Escribí un número entero, de 1 a 999.";

export const categoriaSchema = z
  .object({ id, nombre: z.string(), orden: z.string(), gramosScoop: z.string() })
  .transform((entrada, contexto) => {
    const error = (campo: string, message: string) =>
      contexto.addIssue({ code: "custom", path: [campo], message });

    // Solo se usa al crear: de él salen los links de la guía.
    const nombre = entrada.id === null ? sinEspaciosDeMas(entrada.nombre) : "";
    if (entrada.id === null && !nombre) error("nombre", COMPLETA);
    if (nombre.length > NOMBRE_DE_CATEGORIA) {
      error("nombre", `Usá hasta ${NOMBRE_DE_CATEGORIA} letras.`);
    }

    const textoOrden = entrada.orden.trim();
    const orden = textoOrden ? Number(textoOrden) : null;
    if (textoOrden && (!/^\d{1,3}$/.test(textoOrden) || orden === 0)) error("orden", ORDEN);

    const textoScoop = entrada.gramosScoop.trim();
    const gramosScoop = textoScoop ? leerDecimal(textoScoop) : null;
    if (textoScoop && !(gramosScoop !== null && gramosScoop > 0 && gramosScoop <= MAXIMO_NUMERO)) {
      error("gramosScoop", SCOOP);
    }

    return { id: entrada.id, nombre, orden, gramosScoop };
  });

export type CategoriaValidada = z.infer<typeof categoriaSchema>;

/** Las que cambiaron, juntas. La ruta de un error empieza por su lugar en la lista: `1.orden`. */
export const categoriasSchema = z
  .array(categoriaSchema)
  .min(1, SIN_CAMBIOS)
  .max(MAXIMO_CATEGORIAS, `Podés guardar hasta ${MAXIMO_CATEGORIAS} categorías.`);
