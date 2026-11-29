import type { Pedido } from "../../../types/Pedido";
import type { IUser } from "../../../types/IUsuario";
import { logout } from "../../../utils/auth";

// Botón de cerrar sesión del encabezado
const btnSesion = document.querySelector<HTMLButtonElement>("#btn-sesion");

// Cierra la sesión actual al hacer clic
btnSesion?.addEventListener("click", () => {
  logout();
});

// Referencias a los elementos principales de la vista de pedidos
const ordersList = document.querySelector<HTMLElement>("#orders-list");
const ordersEmpty = document.querySelector<HTMLElement>("#orders-empty");
const filtroEstado = document.querySelector<HTMLSelectElement>("#filtro-estado");

// Referencias al modal de detalle del pedido
const modalDetalle = document.querySelector<HTMLElement>("#order-detail-modal");
const modalTitulo = document.querySelector<HTMLElement>("#modal-order-title");
const modalCuerpo = document.querySelector<HTMLElement>("#modal-order-body");
const btnCerrarModal = document.querySelector<HTMLButtonElement>("#btn-close-order-modal");

// Cache en memoria de los pedidos correspondientes al usuario actual
let pedidos: Pedido[] = [];

// Recupera y parsea los datos del usuario guardado en localStorage
function obtenerUsuario(): IUser | null {
  const raw = localStorage.getItem("userData");
  if (!raw) return null;

  try {
    return JSON.parse(raw) as IUser;
  } catch {
    return null;
  }
}

// Devuelve la clase CSS del badge según el estado del pedido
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

// Obtiene los pedidos desde el JSON local y los filtra por el email del usuario en sesión
async function cargarPedidos() {
  const res = await fetch("/data/pedidos.json");
  if (!res.ok) return;

  const data: Pedido[] = await res.json();
  const usuario = obtenerUsuario();
  const correo = usuario?.email?.trim().toLowerCase() ?? "";

  // Filtra por correo si hay usuario logueado; si no hay coincidencia, muestra los del JSON de prueba
  const filtrados = correo
    ? data.filter((p) => (p.usuarioDto?.email ?? "").trim().toLowerCase() === correo)
    : data;

  pedidos = filtrados.length > 0 ? filtrados : data;
  mostrarPedidos();
}

// Renderiza las tarjetas de pedidos aplicando el filtro de estado seleccionado
function mostrarPedidos() {
  if (!ordersList) return;

  // Limpia el contenedor antes de volver a pintar
  ordersList.innerHTML = "";

  const estadoSeleccionado = filtroEstado?.value ?? "todos";
  const lista =
    estadoSeleccionado === "todos"
      ? pedidos
      : pedidos.filter((p) => p.estado.toUpperCase() === estadoSeleccionado.toUpperCase());

  // Muestra el bloque vacío si no hay pedidos para el filtro elegido
  if (lista.length === 0) {
    if (ordersEmpty) {
      ordersEmpty.style.display = "block";
    }
    return;
  }

  if (ordersEmpty) {
    ordersEmpty.style.display = "none";
  }

  // Crea y agrega una tarjeta por cada pedido filtrado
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

    // Muestra como máximo los primeros 3 productos en la vista resumida de la tarjeta
    const listaDetalle = crearElemento("ul", "pedido-detalles");
    pedido.detalles.slice(0, 3).forEach((det) => {
      const item = crearElemento(
        "li",
        "detalle-item",
        "• " + det.producto.nombre + " (x" + det.cantidad + ")"
      );
      listaDetalle.appendChild(item);
    });

    // Calcula la cantidad total de unidades y muestra el importe total
    const pie = crearElemento("div", "pedido-pie");
    const totalCant = pedido.detalles.reduce((acc, d) => acc + d.cantidad, 0);
    const cantidadTexto = crearElemento("span", "pedido-cantidad", totalCant + " producto(s)");
    const totalTexto = crearElemento("span", "pedido-total", "$ " + pedido.total);
    pie.append(cantidadTexto, totalTexto);

    card.append(cabecera, listaDetalle, pie);

    // Abre el modal con el desglose completo al hacer clic en la tarjeta
    card.addEventListener("click", () => {
      abrirModalDetalle(pedido);
    });

    ordersList.appendChild(card);
  });
}

// Completa y abre el modal con toda la información del pedido seleccionado
function abrirModalDetalle(pedido: Pedido) {
  if (!modalDetalle || !modalTitulo || !modalCuerpo) return;

  modalTitulo.textContent = "Detalle del Pedido #ORD-" + pedido.id;
  modalCuerpo.innerHTML = "";

  // Datos generales del pedido
  const estadoFila = crearElemento("p", "modal-dato", "Estado: " + pedido.estado);
  const fechaFila = crearElemento("p", "modal-dato", "Fecha: " + pedido.fecha);
  const pagoFila = crearElemento("p", "modal-dato", "Forma de pago: " + pedido.formaPago);

  modalCuerpo.append(estadoFila, fechaFila, pagoFila);

  // Agrega el nombre del cliente si está disponible en el pedido
  if (pedido.usuarioDto?.nombreCompleto) {
    const clienteFila = crearElemento(
      "p",
      "modal-dato",
      "Cliente: " + pedido.usuarioDto.nombreCompleto
    );
    modalCuerpo.appendChild(clienteFila);
  }

  // Listado completo de productos con cantidad y subtotal
  const subtituloProd = crearElemento("h3", "modal-subtitulo", "Productos");
  const ulProductos = crearElemento("ul", "modal-lista-productos");

  pedido.detalles.forEach((det) => {
    const li = crearElemento(
      "li",
      "modal-producto-item",
      det.producto.nombre + " x" + det.cantidad + " - $ " + det.subtotal
    );
    ulProductos.appendChild(li);
  });

  // Desglose de subtotal, envío y total final
  const subtotal = pedido.detalles.reduce((acc, det) => acc + det.subtotal, 0);
  const envio = Math.max(0, Number(pedido.total) - subtotal);

  const subtotalFila = crearElemento("p", "modal-dato", "Subtotal: $ " + subtotal);
  const envioFila = crearElemento("p", "modal-dato", "Envío: $ " + envio);
  const totalFila = crearElemento("p", "modal-total-final", "Total: $ " + pedido.total);

  modalCuerpo.append(subtituloProd, ulProductos, subtotalFila, envioFila, totalFila);
  modalDetalle.classList.add("activo");
}

// Oculta el modal de detalle del pedido
function cerrarModalDetalle() {
  modalDetalle?.classList.remove("activo");
}

// Cierra el modal al pulsar el botón de cerrar (×)
btnCerrarModal?.addEventListener("click", () => {
  cerrarModalDetalle();
});

// Cierra el modal si se hace clic sobre el fondo oscuro (fuera de la tarjeta)
modalDetalle?.addEventListener("click", (e) => {
  if (e.target === modalDetalle) {
    cerrarModalDetalle();
  }
});

// Vuelve a renderizar los pedidos cada vez que cambia el selector de estado
filtroEstado?.addEventListener("change", () => {
  mostrarPedidos();
});

// Helper para crear elementos HTML con clase y texto opcionales
function crearElemento(tag: string, clase?: string, texto?: string): HTMLElement {
  const elemento = document.createElement(tag);
  if (clase) elemento.classList.add(clase);
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Carga inicial de pedidos al abrir la pantalla
cargarPedidos();