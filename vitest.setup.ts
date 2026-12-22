import { vi } from "vitest";

// `server-only` lanza un error fuera de un Server Component; en los tests se neutraliza.
vi.mock("server-only", () => ({}));
