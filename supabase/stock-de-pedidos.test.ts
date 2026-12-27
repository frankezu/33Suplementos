import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, describe, expect, test } from "vitest";
import { crearBase, crearPedidoDePrueba } from "./base-de-prueba";

let db: PGlite;

afterEach(() => db.close());

// Con el seed, la variante 1 tiene stock 6 y la 3, stock 2.
async function stock(): Promise<number[]> {
  const { rows } = await db.query<{ stock: number }>(
    "select stock from variantes where id in (1, 3) order by id",
  );
  return rows.map((fila) => fila.stock);
}

async function estado(id: number, nuevo: string): Promise<void> {
  await db.query("update pedidos set estado = $2 where id = $1", [id, nuevo]);
}

describe("el stock sigue al pedido", () => {
  test("al pagar baja una sola vez, y al cancelar vuelve lo mismo", async () => {
    db = await crearBase();
    const id = await crearPedidoDePrueba(db, [[1, 2], [3, 5]]);
    expect(await stock()).toEqual([6, 2]);
    await estado(id, "pagado");
    expect(await stock()).toEqual([4, 0]); // pedían 5 de la 3 y había 2
    await estado(id, "retirado");
    expect(await stock()).toEqual([4, 0]);
    await estado(id, "cancelado");
    expect(await stock()).toEqual([6, 2]);
  });

  test("directo a retirado también baja, y volver a pendiente lo deshace", async () => {
    db = await crearBase();
    const id = await crearPedidoDePrueba(db, [[1, 2]]);
    await estado(id, "retirado");
    expect(await stock()).toEqual([4, 2]);
    await estado(id, "pendiente de pago");
    expect(await stock()).toEqual([6, 2]);
  });

  test("un segundo ciclo no descuenta ni devuelve de más", async () => {
    db = await crearBase();
    const id = await crearPedidoDePrueba(db, [[1, 2], [3, 5]]);
    await estado(id, "pagado");
    await estado(id, "cancelado");
    await estado(id, "pendiente de pago");
    expect(await stock()).toEqual([6, 2]);
    await estado(id, "pagado");
    expect(await stock()).toEqual([4, 0]);
    await estado(id, "cancelado");
    expect(await stock()).toEqual([6, 2]);
  });

  test("lo cobrado antes de 0009 cuenta como bajado, aunque se corra dos veces", async () => {
    db = await crearBase("0008_orden_categorias.sql");
    const id = await crearPedidoDePrueba(db, [[1, 2], [3, 1]]);
    const sinPagar = await crearPedidoDePrueba(db, [[1, 1]]);
    await estado(id, "pagado");
    // Hasta 0009, quien cobraba bajaba el stock a mano.
    await db.exec("update variantes set stock = 4 where id = 1");
    await db.exec("update variantes set stock = 1 where id = 3");

    const migracion = readFileSync(
      new URL("./migrations/0009_stock_de_pedidos.sql", import.meta.url),
      "utf8",
    );
    await db.exec(migracion);
    await db.exec(migracion);
    expect(await stock()).toEqual([4, 1]);

    await estado(id, "retirado");
    expect(await stock()).toEqual([4, 1]);
    await estado(id, "pendiente de pago");
    await estado(id, "pagado");
    expect(await stock()).toEqual([4, 1]);
    await estado(id, "cancelado");
    expect(await stock()).toEqual([6, 2]);

    // Lo que no estaba cobrado sigue como un pedido cualquiera.
    await estado(sinPagar, "pagado");
    expect(await stock()).toEqual([5, 2]);
  });
});
