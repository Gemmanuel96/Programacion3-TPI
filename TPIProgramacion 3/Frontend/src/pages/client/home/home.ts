import type { Pedido } from "../../../types/Pedido";
import type { IUser } from "../../../types/IUser";
import { logout } from "../../../utils/auth";


const buttonLogout = document.getElementById("btn-sesion") as HTMLButtonElement | null;

buttonLogout?.addEventListener("click", () => {
  logout();
});

const ordersBox = document.querySelector<HTMLElement>(".orders-box");
const filtroEstado = document.querySelector<HTMLSelectElement>("#filtro-estado");

let pedidos: Pedido[] = [];

function obtenerUsuario(): IUser | null {
  const raw = localStorage.getItem("userData");
  if (!raw) return null;

  try {
    return JSON.parse(raw) as IUser;
  } catch {
    return null;
  }
}

function obtenerClaseEstado(estado: string): string {
  switch (estado.toUpperCase()) {
    case "ENTREGADO":
    case "TERMINADO":
      return "estado-terminado";
    case "CONFIRMADO":
      return "estado-confirmado";
    case "CANCELADO":
      return "estado-cancelado";
    default:
      return "estado-pendiente";
  }
}

async function cargarPedidos() {
  const res = await fetch("/data/pedidos.json");
  if (!res.ok) return;

  const data: Pedido[] = await res.json();
  const usuario = obtenerUsuario();
  const correo = usuario?.email?.trim().toLowerCase() ?? "";

  const filtrados = correo
    ? data.filter((p) => (p.usuarioDto?.email ?? "").trim().toLowerCase() === correo)
    : data;

  pedidos = filtrados.length > 0 ? filtrados : data;
  mostrarPedidos();
}

function mostrarPedidos() {
  if (!ordersBox) return;

  ordersBox.innerHTML = "";

  const estadoSeleccionado = filtroEstado?.value ?? "todos";
  const lista =
    estadoSeleccionado === "todos"
      ? pedidos
      : pedidos.filter((p) => p.estado.toUpperCase() === estadoSeleccionado.toUpperCase());

  if (lista.length === 0) {
    const vacio = crearElemento("p", "sin-pedidos", "No hay pedidos para mostrar.");
    ordersBox.appendChild(vacio);
    return;
  }

  lista.forEach((pedido) => {
    const card = crearElemento("div", "pedido-card");
    const cabecera = crearElemento("div", "pedido-cabecera");
    const info = crearElemento("div", "pedido-info");

    const titulo = crearElemento("h2", "pedido-numero", "Pedido #ORD-" + pedido.id);
    const fecha = crearElemento("p", "pedido-fecha", pedido.fecha);
    info.append(titulo, fecha);

    const estado = crearElemento("span", "pedido-estado", pedido.estado);
    estado.classList.add(obtenerClaseEstado(pedido.estado));

    cabecera.append(info, estado);

    const listaDetalle = crearElemento("ul", "pedido-detalles");
    pedido.detalles.slice(0, 3).forEach((det) => {
      const item = crearElemento(
        "li",
        "detalle-item",
        "• " + det.producto.nombre + " (x" + det.cantidad + ")"
      );
      listaDetalle.appendChild(item);
    });

    const pie = crearElemento("div", "pedido-pie");
    const totalCant = pedido.detalles.reduce((acc, d) => acc + d.cantidad, 0);
    const cantidadTexto = crearElemento("span", "pedido-cantidad", totalCant + " producto(s)");
    const totalTexto = crearElemento("span", "pedido-total", "$ " + pedido.total);
    pie.append(cantidadTexto, totalTexto);

    card.append(cabecera, listaDetalle, pie);
    ordersBox.appendChild(card);
  });
}

function crearElemento(tag: string, clase?: string, texto?: string): HTMLElement {
  const elemento = document.createElement(tag);
  if (clase) elemento.classList.add(clase);
  if (texto) elemento.textContent = texto;
  return elemento;
}

filtroEstado?.addEventListener("change", () => {
  mostrarPedidos();
});

cargarPedidos();