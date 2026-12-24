import type { Pregunta } from "./ayuda";

export type Estudio = {
  /** Dónde y cuándo se publicó: "Nutrients, 2024". */
  revista: string;
  /** Qué se revisó, en una línea. */
  que: string;
  url: string;
};

/** En los textos largos: `**negrita**` y `[frase](whatsapp)`, que es un link. */
export type Guia = {
  /** El mismo de la categoría en `/productos`: une la guía con sus productos. */
  ancla: string;
  nombre: string;
  /** Con artículo, para "¿Qué es la creatina?". */
  conArticulo: string;
  bajada: string;
  queEs: string[];
  beneficios: { titulo: string; texto: string; estudio: Estudio }[];
  comoSeToma: string[];
  aTenerEnCuenta: string[];
  dudas: Pregunta[];
  /** Los que respaldan el resto del texto. */
  otrosEstudios: Estudio[];
};

/**
 * Leyenda textual que ANMAT exige en la publicidad de suplementos (Disposición 4059/2025).
 * Esa norma también prohíbe atribuirles efectos terapéuticos: acá no se nombran enfermedades,
 * y cada beneficio lleva el estudio que lo respalda.
 */
export const LEYENDA_ANMAT =
  "SUPLEMENTA DIETAS INSUFICIENTES. CONSULTE A SU MÉDICO Y/O FARMACÉUTICO.";

const CREATINA: Guia = {
  ancla: "creatina",
  nombre: "Creatina",
  conArticulo: "la creatina",
  bajada: "Energía para tus series más pesadas.",
  queEs: [
    "Tus músculos la usan para **reponer energía en los esfuerzos cortos e intensos**: una serie pesada, un pique, un salto.",
    "Tu cuerpo ya la fabrica, y tomarla todos los días aumenta esa reserva. La más estudiada es la **creatina monohidrato**.",
  ],
  beneficios: [
    {
      titulo: "Más fuerza",
      texto:
        "Entrenando fuerza, quienes la tomaron levantaron más que quienes tomaron placebo: unos **4\u00a0kg extra en tren superior y 11\u00a0kg en tren inferior**. La mejora se vio en varones; en mujeres hay pocos estudios.",
      estudio: {
        revista: "Nutrients, 2024",
        que: "23 estudios sobre creatina y fuerza en menores de 50 años",
        url: "https://pubmed.ncbi.nlm.nih.gov/39519498/",
      },
    },
    {
      titulo: "Más masa magra",
      texto:
        "Con entrenamiento de fuerza sumó **1,1\u00a0kg más** que el placebo, en promedio.",
      estudio: {
        revista: "Nutrition, 2022",
        que: "35 estudios sobre creatina y masa magra, con 1.192 personas",
        url: "https://pubmed.ncbi.nlm.nih.gov/35986981/",
      },
    },
    {
      titulo: "Más potencia",
      texto:
        "Mejoró **el salto y el pico de potencia en bicicleta**, y también la sentadilla y el press de banca.",
      estudio: {
        revista: "Nutrients, 2025",
        que: "69 estudios sobre creatina, fuerza y potencia, con 1.937 personas",
        url: "https://pubmed.ncbi.nlm.nih.gov/40944139/",
      },
    },
  ],
  comoSeToma: ["De **3 a 5\u00a0g por día**.", "**Todos los días**, también los que no entrenás."],
  aTenerEnCuenta: [
    "Los primeros días podés pesar un poco más: es **agua dentro del músculo, no grasa**.",
    "Si tenés un problema de salud o tomás medicación, **consultá antes con tu médico**.",
  ],
  dudas: [
    {
      pregunta: "¿Hace falta una fase de carga?",
      respuesta: "No. Con **3 a 5\u00a0g por día** llegás a lo mismo, de a poco y sin complicarte.",
    },
    {
      pregunta: "¿Es un esteroide?",
      respuesta: "No. Tiene una **estructura química totalmente distinta**.",
    },
    {
      pregunta: "¿Hace mal a los riñones?",
      respuesta:
        "En personas sanas y con las dosis recomendadas, los estudios controlados **no encontraron daño**. Si tenés un problema renal, **consultá con tu médico** antes de tomarla.",
    },
    {
      pregunta: "¿Se cae el pelo?",
      respuesta:
        "La duda viene de un solo estudio. Lo que se investigó hasta ahora **no muestra que la creatina cause caída del pelo**.",
    },
  ],
  otrosEstudios: [
    {
      revista: "Journal of the International Society of Sports Nutrition, 2021",
      que: "Revisión de las dudas más comunes sobre la creatina",
      url: "https://pubmed.ncbi.nlm.nih.gov/33557850/",
    },
    {
      revista: "Journal of the International Society of Sports Nutrition, 2017",
      que: "Posición de la sociedad internacional de nutrición deportiva sobre la creatina",
      url: "https://pubmed.ncbi.nlm.nih.gov/28615996/",
    },
  ],
};

const MASA_Y_FUERZA: Estudio = {
  revista: "British Journal of Sports Medicine, 2018",
  que: "49 estudios sobre proteína y entrenamiento de fuerza, con 1.863 personas",
  url: "https://pubmed.ncbi.nlm.nih.gov/28698222/",
};

const POSICION_PROTEINA: Estudio = {
  revista: "Journal of the International Society of Sports Nutrition, 2017",
  que: "Posición de la sociedad internacional de nutrición deportiva sobre proteína y ejercicio",
  url: "https://pubmed.ncbi.nlm.nih.gov/28642676/",
};

const PROTEINA: Guia = {
  ancla: "proteina",
  nombre: "Proteína",
  conArticulo: "la proteína en polvo",
  bajada: "La forma práctica de llegar a tu proteína del día.",
  queEs: [
    "La más común es el whey: la proteína del suero de la leche, en polvo. Trae **todos los aminoácidos esenciales**, que el músculo usa para repararse y crecer.",
    "**Se prepara rápido y la llevás a donde quieras.** Completa lo que te falta cubrir con carne, huevos, lácteos o legumbres.",
  ],
  beneficios: [
    {
      titulo: "Más fuerza y masa magra",
      texto:
        "Sumar proteína al entrenamiento de fuerza dio, en promedio, **2,5\u00a0kg más en la repetición máxima** y **0,3\u00a0kg más de masa magra**.",
      estudio: MASA_Y_FUERZA,
    },
    {
      titulo: "Rinde más si ya entrenás",
      texto:
        "En personas con experiencia, la diferencia en masa magra llegó a **0,75\u00a0kg**.",
      estudio: MASA_Y_FUERZA,
    },
    {
      titulo: "Es práctica",
      texto:
        "Un batido te ayuda a **llegar a la proteína del día** sin sumar muchas calorías.",
      estudio: POSICION_PROTEINA,
    },
  ],
  comoSeToma: [
    "Lo que importa es el total del día, contando la comida: de **1,4 a 2\u00a0g por kilo** si entrenás. Con 70\u00a0kg, son de 98 a 140\u00a0g.",
    "De **20 a 40\u00a0g por toma**, repartidos en el día.",
  ],
  aTenerEnCuenta: [
    "El whey viene de la leche: **no es para alérgicos**. Si te cae mal la lactosa, mirá la etiqueta.",
    "Si tenés un problema de salud o tomás medicación, **consultá antes con tu médico**.",
  ],
  dudas: [
    {
      pregunta: "¿Cómo sé si me falta proteína?",
      respuesta:
        "**Multiplicá tu peso por 1,4**: esos son los gramos por día desde los que conviene arrancar si entrenás. Lo que no cubras con la comida, lo completás con batidos.",
    },
    {
      pregunta: "¿Hay que tomarla apenas termino de entrenar?",
      respuesta:
        "Tomala **cuando te quede cómodo**, antes o después: el efecto del entrenamiento sobre el músculo dura muchas horas.",
    },
  ],
  otrosEstudios: [],
};

const PRE_ENTRENO: Guia = {
  ancla: "pre-entreno",
  nombre: "Pre-entreno",
  conArticulo: "el pre-entreno",
  bajada: "Una mezcla pensada para rendir más al entrenar.",
  queEs: [
    "Suele combinar **cafeína, beta-alanina, creatina y aminoácidos** en una sola toma, antes de entrenar.",
    "Cada marca arma su fórmula. **Mirá la etiqueta** para elegir la tuya y, si dudás, [escribinos por WhatsApp](whatsapp).",
  ],
  beneficios: [
    {
      titulo: "Cafeína: mejor rendimiento",
      texto:
        "Es el ingrediente con más respaldo. Puede mejorar **tu resistencia, tu fuerza y tu velocidad**.",
      estudio: {
        revista: "Journal of the International Society of Sports Nutrition, 2021",
        que: "Posición de la sociedad internacional de nutrición deportiva sobre la cafeína",
        url: "https://pubmed.ncbi.nlm.nih.gov/33388079/",
      },
    },
    {
      titulo: "Beta-alanina: esfuerzos de 1 a 4 minutos",
      texto:
        "Ayuda en esfuerzos intensos de esa duración. El efecto llega con la constancia: de **4 a 6\u00a0g por día** durante al menos 2 a 4 semanas.",
      estudio: {
        revista: "Journal of the International Society of Sports Nutrition, 2015",
        que: "Posición de la sociedad internacional de nutrición deportiva sobre la beta-alanina",
        url: "https://pubmed.ncbi.nlm.nih.gov/26175657/",
      },
    },
    {
      titulo: "La mezcla: más repeticiones",
      texto:
        "Puede mejorar **la resistencia muscular y el ánimo para entrenar**.",
      estudio: {
        revista: "Journal of the International Society of Sports Nutrition, 2018",
        que: "Revisión sobre pre-entrenos con varios ingredientes: rendimiento y seguridad",
        url: "https://pubmed.ncbi.nlm.nih.gov/30089501/",
      },
    },
  ],
  comoSeToma: [
    "La cantidad **que indica el envase**, sin pasarte.",
    "La cafeína se suele tomar **una hora antes** de entrenar.",
  ],
  aTenerEnCuenta: [
    "En adultos sanos, hasta **200\u00a0mg de cafeína por vez y 400\u00a0mg por día** no generan preocupación. Contá también el café, el mate y los energizantes.",
    "Si entrenás de noche, **te puede sacar el sueño**.",
    "Si competís, **revisá los ingredientes**: algunas fórmulas traen sustancias prohibidas.",
    "Si tenés un problema de salud o tomás medicación, **consultá antes con tu médico**.",
  ],
  dudas: [
    {
      pregunta: "¿Por qué me hormiguea la piel?",
      respuesta:
        "Es la **beta-alanina**. Es el único efecto secundario que se le conoce, y se nota menos con dosis más chicas.",
    },
    {
      pregunta: "¿Es lo mismo que un café?",
      respuesta:
        "No. Además de cafeína, suele traer **beta-alanina, creatina y aminoácidos**.",
    },
  ],
  otrosEstudios: [
    {
      revista: "EFSA Journal, 2015",
      que: "Opinión de la autoridad europea de alimentos sobre la seguridad de la cafeína",
      url: "https://doi.org/10.2903/j.efsa.2015.4102",
    },
  ],
};

export const GUIAS: Guia[] = [CREATINA, PROTEINA, PRE_ENTRENO];

/** Null si esa categoría todavía no tiene guía. */
export function linkGuia(ancla: string): { texto: string; href: string } | null {
  const guia = GUIAS.find((g) => g.ancla === ancla);
  return guia ? { texto: `¿Qué es ${guia.conArticulo}?`, href: `/guia/${guia.ancla}` } : null;
}

/** Todos los de una guía, sin repetir. */
export function estudiosDe({ beneficios, otrosEstudios }: Guia): Estudio[] {
  return [...new Set([...beneficios.map((b) => b.estudio), ...otrosEstudios])];
}
