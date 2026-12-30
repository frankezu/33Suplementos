// Sin `server-only`: lo usan los formularios de producto y de ajustes, en el navegador.
import { escribirNumero } from "@/lib/admin/numeros";
import type { ProductoAdmin } from "@/lib/admin/productos";
import type { CategoriaAdmin } from "@/lib/admin/tienda";
import type { ConfigTienda } from "@/lib/config";
import { camposCambiados, REVISA_LOS_DATOS } from "@/lib/admin/validaciones";
import { textoTelefono } from "@/lib/contacto";

export type OpcionEnForm = {
  /** No cambia mientras la opción está en pantalla, aunque se reordenen o se saque otra. */
  clave: string;
  /** Null: todavía no se guardó. */
  id: number | null;
  sabor: string;
  tamano: string;
  gramos: string;
  precio: string;
  precioOferta: string;
  /** Lo que se escribe en una opción nueva. */
  stock: string;
  /** El de una opción guardada: se cambia en la lista. */
  stockGuardado: number | null;
  imagen: string | null;
  activo: boolean;
};

export const CAMPOS_OPCION = [
  "sabor",
  "tamano",
  "gramos",
  "precio",
  "precioOferta",
  "stock",
  "imagen",
] as const;

export type CampoOpcion = (typeof CAMPOS_OPCION)[number];

const CAMPOS_PRODUCTO = [
  "marca",
  "submarca",
  "nombre",
  "categoriaId",
  "descripcion",
  "gramosScoop",
  "imagen",
  "fotos",
];

/** Un mensaje por campo; las opciones van por su clave: `opciones.o12.precio`. */
export type Errores = Record<string, string>;

/** Los errores sin el del campo que se está corrigiendo. */
export function sinError(errores: Errores, campo: string): Errores {
  return Object.fromEntries(Object.entries(errores).filter(([ruta]) => ruta !== campo));
}

/** El aviso general. "Revisá los datos marcados" sobra cuando ya no queda nada marcado. */
export function avisoVisible(error: string | null, errores: Errores): string | null {
  return error === REVISA_LOS_DATOS && Object.keys(errores).length === 0 ? null : error;
}

/** Copia el tamaño, los gramos y el precio de la anterior. */
export const opcionNueva = (clave: string, anterior?: OpcionEnForm): OpcionEnForm => ({
  clave,
  id: null,
  sabor: "",
  tamano: anterior?.tamano ?? "",
  gramos: anterior?.gramos ?? "",
  precio: anterior?.precio ?? "",
  precioOferta: "",
  stock: "",
  stockGuardado: null,
  imagen: null,
  activo: true,
});

/** El número de la próxima opción nueva (`n4`), más alto que el de todas las que ya hay. */
export function siguienteNueva(opciones: OpcionEnForm[]): number {
  const numeros = opciones.map(({ clave }) => Number(clave.match(/^n(\d+)$/)?.[1] ?? 0));
  return Math.max(0, ...numeros) + 1;
}

/** 32.5 → "32,5"; sin número, vacío. */
const decimal = (numero: number | null) => numero?.toString().replace(".", ",") ?? "";

/** Lo que muestra el formulario: los números van como texto. Null: producto nuevo. */
export function aValores(producto: ProductoAdmin | null) {
  const numero = (valor: number | null) => (valor === null ? "" : escribirNumero(valor));
  return {
    id: producto?.id ?? null,
    marca: producto?.marca ?? "",
    submarca: producto?.submarca ?? "",
    nombre: producto?.nombre ?? "",
    categoriaId: producto ? String(producto.categoriaId) : "",
    descripcion: producto?.descripcion ?? "",
    imagen: producto?.imagen ?? null,
    fotos: producto?.fotos ?? [],
    gramosScoop: decimal(producto?.gramosScoop ?? null),
    activo: producto?.activo ?? true,
    opciones: producto
      ? producto.opciones.map((opcion): OpcionEnForm => ({
          clave: `o${opcion.id}`,
          id: opcion.id,
          sabor: opcion.sabor ?? "",
          tamano: opcion.tamano ?? "",
          gramos: numero(opcion.gramos),
          precio: numero(opcion.precio),
          precioOferta: numero(opcion.precioOferta),
          stock: "",
          stockGuardado: opcion.stock,
          imagen: opcion.imagen,
          activo: opcion.activo,
        }))
      : [opcionNueva("n0")],
  };
}

export type Valores = ReturnType<typeof aValores>;

/** La foto cambia de lugar con la anterior. La primera, o una que ya no está, deja todo igual. */
export function adelantar(fotos: string[], foto: string): string[] {
  const lugar = fotos.indexOf(foto);
  if (lugar < 1) return fotos;
  const otras = fotos.filter((_, i) => i !== lugar);
  return [...otras.slice(0, lugar - 1), foto, ...otras.slice(lugar - 1)];
}

/** `opciones.0.precio` → `opciones.o12.precio`: el lugar puede cambiar, la clave no. */
export function porClave(campos: Errores, opciones: OpcionEnForm[]): Errores {
  return Object.fromEntries(
    Object.entries(campos).map(([ruta, mensaje]) => [
      ruta.replace(/^opciones\.(\d+)/, (todo, i) => {
        const opcion = opciones[Number(i)];
        return opcion ? `opciones.${opcion.clave}` : todo;
      }),
      mensaje,
    ]),
  );
}

/** Los errores que no tienen un campo en la pantalla: van arriba del botón. */
export function sinCampo(errores: Errores, opciones: OpcionEnForm[]): string[] {
  const conCampo = new Set(CAMPOS_PRODUCTO);
  for (const { clave, id } of opciones) {
    for (const campo of CAMPOS_OPCION) {
      if (campo !== "stock" || id === null) conCampo.add(`opciones.${clave}.${campo}`);
    }
  }
  return Object.entries(errores).flatMap(([ruta, mensaje]) => {
    if (conCampo.has(ruta)) return [];
    const i = opciones.findIndex(({ clave }) => ruta.startsWith(`opciones.${clave}.`));
    return [i < 0 ? mensaje : `Opción ${i + 1}: ${mensaje}`];
  });
}

/**
 * Los errores de las fotos que no se subieron, con la clave que tiene cada opción después de
 * guardar. Las nuevas recién ahí tienen id: se encuentran por sabor y tamaño, que no se repiten.
 */
export function fallosTrasGuardar(
  fallos: Errores,
  antes: OpcionEnForm[],
  despues: OpcionEnForm[],
): Errores {
  return Object.fromEntries(
    Object.entries(fallos).flatMap(([ruta, mensaje]) => {
      if (ruta === "imagen" || ruta === "fotos") return [[ruta, mensaje]];
      const opcion = antes.find(({ clave }) => ruta === `opciones.${clave}.imagen`);
      const guardada =
        opcion &&
        despues.find((o) =>
          opcion.id === null
            ? o.sabor === opcion.sabor.trim() && o.tamano === opcion.tamano.trim()
            : o.id === opcion.id,
        );
      // Sin opción: se sacó mientras subía su foto.
      return guardada ? [[`opciones.${guardada.clave}.imagen`, mensaje]] : [];
    }),
  );
}

/** Para sumar al aviso de guardado: el error de cada foto está arriba, lejos del botón. */
export function avisoDeFotos(fallos: Errores): string | null {
  const cuantas = Object.keys(fallos).length;
  if (cuantas === 0) return null;
  return cuantas === 1 ? "La foto no se cambió." : `${cuantas} fotos no se cambiaron.`;
}

/** Lo que muestra el formulario de la tienda. El WhatsApp, escrito como lo muestra la tienda. */
export function valoresDeTienda(tienda: ConfigTienda) {
  return {
    ...tienda,
    descuentoTransferencia: String(tienda.descuentoTransferencia),
    whatsappTienda: textoTelefono(tienda.whatsappTienda),
  };
}

export type ValoresDeTienda = ReturnType<typeof valoresDeTienda>;

/** Si lo escrito es distinto de lo que está guardado. */
export function cambioLaTienda(tienda: ConfigTienda, valores: ValoresDeTienda): boolean {
  const guardados = valoresDeTienda(tienda);
  return (Object.keys(guardados) as (keyof ValoresDeTienda)[]).some(
    (campo) => guardados[campo] !== valores[campo],
  );
}

const elegir = (tienda: ConfigTienda, campos: (keyof ConfigTienda)[]): Partial<ConfigTienda> =>
  Object.fromEntries(campos.map((campo) => [campo, tienda[campo]]));

/** Suma lo que cambiaba un guardado que falló: pudo escribirse y perderse la respuesta. */
export function sumarSinConfirmar(
  base: ConfigTienda,
  sinConfirmar: Partial<ConfigTienda>,
  datos: ConfigTienda,
): Partial<ConfigTienda> {
  return { ...sinConfirmar, ...elegir(datos, camposCambiados(base, datos)) };
}

/**
 * El `antes` que se envía: el servidor escribe solo lo que es distinto de eso. Lo que quedó sin
 * confirmar y se deshizo va con el valor que pudo quedar en la base, para que se vuelva a escribir.
 * La cuenta va siempre como estaba: si en la base ya es otra, el servidor no guarda y lo dice.
 */
export function antesDeGuardar(
  base: ConfigTienda,
  sinConfirmar: Partial<ConfigTienda>,
  datos: ConfigTienda,
): ConfigTienda {
  const cambiados = elegir(base, camposCambiados(base, datos));
  const { alias, cvu, titular } = base;
  return { ...base, ...sinConfirmar, ...cambiados, alias, cvu, titular };
}

/** Una fila de la tabla de categorías. Id null: la que se está agregando. */
export type CategoriaEnForm = {
  id: number | null;
  nombre: string;
  orden: string;
  gramosScoop: string;
};

/** Lo que se tocó en la tabla, por el id de la categoría. */
export type EscritoEnCategorias = Record<
  number,
  Partial<Pick<CategoriaEnForm, "orden" | "gramosScoop">>
>;

/** Lo guardado, con lo escrito encima. */
export function categoriasEnForm(
  categorias: CategoriaAdmin[],
  escrito: EscritoEnCategorias,
): CategoriaEnForm[] {
  return categorias.map(({ id, nombre, orden, gramosScoop }) => ({
    id,
    nombre,
    orden: decimal(orden),
    gramosScoop: decimal(gramosScoop),
    ...escrito[id],
  }));
}

/**
 * Las que se escribieron distinto de lo guardado: son las que se envían. `sinConfirmar`: los ids de
 * un guardado que falló. Alguna pudo escribirse igual, así que van aunque se haya deshecho el cambio.
 */
export function categoriasCambiadas(
  categorias: CategoriaAdmin[],
  escrito: EscritoEnCategorias,
  sinConfirmar: (number | null)[] = [],
): CategoriaEnForm[] {
  const guardadas = categoriasEnForm(categorias, {});
  return categoriasEnForm(categorias, escrito).filter(
    ({ id, orden, gramosScoop }, i) =>
      sinConfirmar.includes(id) ||
      orden !== guardadas[i].orden ||
      gramosScoop !== guardadas[i].gramosScoop,
  );
}

/** `1.orden` → `9.orden` o `nueva.orden`: del lugar en lo enviado al id de la categoría. */
export function porCategoria(campos: Errores, enviadas: CategoriaEnForm[]): Errores {
  return Object.fromEntries(
    Object.entries(campos).map(([ruta, mensaje]) => [
      ruta.replace(/^\d+/, (i) => String(enviadas[Number(i)]?.id ?? "nueva")),
      mensaje,
    ]),
  );
}
