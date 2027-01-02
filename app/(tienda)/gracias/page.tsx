import type { Metadata } from "next";
import { Gracias } from "./gracias";

export const metadata: Metadata = { title: "Gracias", robots: { index: false } };

export default function PaginaGracias() {
  return <Gracias />;
}
