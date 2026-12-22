import type { Metadata } from "next";
import { Gracias } from "./gracias";

export const metadata: Metadata = { title: "Gracias" };

export default function PaginaGracias() {
  return <Gracias />;
}
