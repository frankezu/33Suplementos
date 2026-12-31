import type { Metadata } from "next";
import { CerrarSesion } from "@/components/cuenta/cerrar-sesion";
import { Ingreso } from "@/components/cuenta/ingreso";
import { MiPedido } from "@/components/cuenta/mi-pedido";
import { BotonLink } from "@/components/layout/boton-link";
import { Pagina } from "@/components/layout/pagina";
import { getConfig } from "@/lib/catalogo";
import type { ConfigTienda } from "@/lib/config";
import { listarMisPedidos } from "@/lib/cuenta/pedidos";
import { leerCliente } from "@/lib/cuenta/sesion";
import { linkWhatsApp, textoConsultaPedido, textoEntrega, textoSinCodigo } from "@/lib/whatsapp";
import { cancelarPedido, salirCuenta } from "./acciones";

// Propio, para que siga así cuando la tienda abra.
export const metadata: Metadata = { title: "Mi cuenta", robots: { index: false } };

const TITULO = { fuerte: "Mi", fino: "cuenta" };

/** Los pedidos salen de la sesión, nunca de la dirección: no hay número para cambiar y ver lo de otro. */
export default async function PaginaCuenta() {
  const [mail, config] = await Promise.all([leerCliente(), getConfig()]);
  if (mail) return <MisPedidos mail={mail} config={config} />;
  return (
    <Pagina
      titulo={TITULO}
      bajada={
        <>
          <strong>No hace falta crear una cuenta:</strong> ingresás directamente con tu mail. Si ya
          compraste antes, usá el mismo para ver tus pedidos.
        </>
      }
    >
      <Ingreso linkWhatsApp={linkWhatsApp(config.whatsappTienda, textoSinCodigo())} />
    </Pagina>
  );
}

async function MisPedidos({ mail, config }: { mail: string; config: ConfigTienda }) {
  const pedidos = await listarMisPedidos(mail);
  const { alias, cvu, titular, whatsappTienda } = config;
  return (
    <Pagina titulo={TITULO}>
      <div className="flex max-w-3xl flex-col gap-6">
        <div className="flex flex-col justify-between gap-x-4 sm:flex-row sm:items-center">
          <p>
            Ingresaste con <strong className="wrap-anywhere">{mail}</strong>
          </p>
          <CerrarSesion salir={salirCuenta} />
        </div>
        {pedidos.length === 0 && (
          <div className="flex flex-col gap-6">
            <p className="text-lg">Todavía no hay pedidos con este mail.</p>
            <BotonLink href="/productos">Ir a comprar</BotonLink>
          </div>
        )}
        {pedidos.map((pedido) => (
          <MiPedido
            key={pedido.id}
            pedido={pedido}
            cuenta={{ alias, cvu, titular }}
            linkEntrega={linkWhatsApp(whatsappTienda, textoEntrega(pedido.id, pedido.total))}
            linkConsulta={linkWhatsApp(whatsappTienda, textoConsultaPedido(pedido.id))}
            cancelar={cancelarPedido}
          />
        ))}
      </div>
    </Pagina>
  );
}
