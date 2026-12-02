import type { IUser } from "../../../types/IUsuario";
import type { Product } from "../../../types/Product";
import { logout } from "../../../utils/auth";
import { getUSer } from "../../../utils/localStorage";

// Constante fija de envío (documentar su valor en el README)
const ENVIO = 500;

// Traemos del localStorage el carrito de forma segura
let productosCarrito: Product[] = [];
try {
    const carrito = localStorage.getItem("carrito");
    productosCarrito = carrito ? JSON.parse(carrito) : [];
} catch {
    productosCarrito = [];
}

console.log(productosCarrito);

// Agrupación de productos por id
const agrupados: Product[] = agruparProductos(productosCarrito);

// Obtenemos el nombre del usuario
let usuario: IUser | null;
try {
    const user = getUSer();
    usuario = user ? JSON.parse(user) : null;
} catch {
    usuario = null;
}

console.log(usuario);

const nombreUser = document.querySelector("#usuario");
if (nombreUser && usuario) {
    nombreUser.textContent = usuario.nombreCompleto;
}

// ------------------------------------------------------------------------------
// Función para mostrar el carrito en pantalla
function mostrarCarrito() {
    const container1 = document.querySelector<HTMLElement>(".container-uno");
    const container2 = document.querySelector<HTMLElement>(".container-dos");
    const mensaje = document.querySelector<HTMLElement>(".mensaje");

    // Sincroniza agrupados con el carrito actual
    const actualizados = agruparProductos(productosCarrito);
    agrupados.length = 0;
    agrupados.push(...actualizados);

    // Si el carrito está vacío, mostramos mensaje y ocultamos cajas
    if (productosCarrito.length === 0) {
        if (mensaje) mensaje.style.display = "flex";
        if (container1) container1.style.display = "none";
        if (container2) container2.style.display = "none";
        mostrarTotal();
        return;
    }

    if (mensaje) mensaje.style.display = "none";
    if (container1) container1.style.display = "block";
    if (container2) container2.style.display = "block";

    const carritoBox = document.querySelector<HTMLElement>(".carrito-box");
    if (!carritoBox) return;
    carritoBox.innerHTML = "";

    agrupados.forEach((producto: any) => {
        const cantActual = contadorProductos(producto.id);
        const subtotalItem = producto.precio * cantActual;

        // Contenedores
        const productoItem = crearElemento("div", "producto");
        const imagen = crearElemento("div", "imagen");
        const detalle = crearElemento("div", "detalle");
        const controles = crearElemento("div", "controles");

        // Descripción del producto
        const img = document.createElement("img") as HTMLImageElement;
        img.src = producto.imagen;
        img.alt = producto.nombre;
        imagen.append(img);

        const nombre = crearElemento("h2", "nombre", producto.nombre);
        const descripcion = crearElemento("p", "descripcion", producto.descripcion);
        const precioUnit = crearElemento("p", "precio", `$ ${producto.precio}`);
        const totalProducto = crearElemento("p", "total-producto", `Total: $ ${subtotalItem}`);

        detalle.append(nombre, descripcion, precioUnit, totalProducto);

        // Botones de control
        const btnMenos = document.createElement("button");
        btnMenos.type = "button";
        btnMenos.textContent = "-";

        const cantidad = document.createElement("span");
        cantidad.textContent = cantActual.toString();

        const btnMas = document.createElement("button");
        btnMas.type = "button";
        btnMas.textContent = "+";
        btnMas.disabled = cantActual >= producto.stock;

        const btnEliminarTodo = crearElemento("button", "btn-eliminar", "Eliminar") as HTMLButtonElement;
        btnEliminarTodo.type = "button";

        controles.append(btnMenos, cantidad, btnMas, btnEliminarTodo);
        productoItem.append(imagen, detalle, controles);
        carritoBox.appendChild(productoItem);

        // Sumar respetando el stock disponible
        btnMas.addEventListener("click", () => {
            if (contadorProductos(producto.id) >= producto.stock) {
                alert(`No hay más stock disponible para ${producto.nombre} (máx: ${producto.stock}).`);
                return;
            }
            agregarProducto(producto);
            mostrarCarrito();
            mostrarTotal();
            console.log("Agregando 1 + de " + producto.nombre);
        });

        // Restar 1 unidad
        btnMenos.addEventListener("click", () => {
            eliminarProducto(producto);
            console.log("Eliminando 1 - de " + producto.nombre);
        });

        // Eliminar todas las unidades de este producto
        btnEliminarTodo.addEventListener("click", () => {
            eliminarProductoCompleto(producto.id);
        });
    });

    mostrarTotal();
}

function agruparProductos(productos: Product[]): Product[] {
    const agrupadosMap: Product[] = Object.values(
        productos.reduce((acc: any, prod: Product) => {
            if (!acc[prod.id]) {
                acc[prod.id] = { ...prod, cantidad: 1 };
            } else {
                acc[prod.id].cantidad += 1;
            }
            return acc;
        }, {})
    );

    return agrupadosMap;
}

// Funciones auxiliares para manejar el carrito
function agregarProducto(prod: Product) {
    productosCarrito.push(prod);
    localStorage.setItem("carrito", JSON.stringify(productosCarrito));
}

function eliminarProducto(prod: Product) {
    const index = productosCarrito.findIndex(p => p.id === prod.id);
    if (index !== -1) {
        productosCarrito.splice(index, 1);
        localStorage.setItem("carrito", JSON.stringify(productosCarrito));

        const actualizados = agruparProductos(productosCarrito);
        agrupados.length = 0;
        agrupados.push(...actualizados);
    }

    mostrarCarrito();
    mostrarTotal();
}

function eliminarProductoCompleto(id: number) {
    for (let i = productosCarrito.length - 1; i >= 0; i--) {
        if (productosCarrito[i].id === id) {
            productosCarrito.splice(i, 1);
        }
    }
    localStorage.setItem("carrito", JSON.stringify(productosCarrito));
    mostrarCarrito();
    mostrarTotal();
}

// Devuelve la cantidad de un producto específico
function contadorProductos(id: number): number {
    return productosCarrito.filter(p => p.id === id).length;
}

// Calcula el subtotal sumando precios
function calcularTotal(): number {
    let total: number = 0;
    productosCarrito.forEach(p => {
        total += p.precio;
    });
    return total;
}

function mostrarTotal() {
    const subtotal = document.querySelector<HTMLElement>("#subtotal");
    const envioSpan = document.querySelector<HTMLElement>("#envio");
    const total = document.querySelector<HTMLElement>("#total");

    const sub = calcularTotal();
    const envioAplicado = sub === 0 ? 0 : ENVIO;
    const totalPrecio = sub + envioAplicado;

    if (subtotal) {
        subtotal.textContent = `$ ${sub}`;
    }
    if (envioSpan) {
        envioSpan.textContent = `$ ${ENVIO}`;
    }
    if (total) {
        total.textContent = `$ ${totalPrecio}`;
    }
}

function crearElemento(tag: string, clase?: string, texto?: string): HTMLElement {
    const elemento = document.createElement(tag);
    if (clase) elemento.classList.add(clase);
    if (texto) elemento.textContent = texto;
    return elemento;
}

// Funciones de los botones de la página
const btnSesion = document.querySelector<HTMLButtonElement>("#btn-sesion");
btnSesion?.addEventListener("click", () => {
    logout();
});

const btnVaciar = document.querySelector<HTMLButtonElement>("#btn-vaciar");

function vaciarCarrito() {
    productosCarrito.length = 0;
    agrupados.length = 0;

    localStorage.setItem("carrito", JSON.stringify([]));

    const carritoBox = document.querySelector(".carrito-box");
    if (carritoBox) {
        carritoBox.innerHTML = "";
    }

    mostrarCarrito();
    mostrarTotal();
}

btnVaciar?.addEventListener("click", () => {
    console.log("Carrito vacio.");
    vaciarCarrito();
});

// Modal de checkout
const modalPedido = document.querySelector<HTMLElement>("#modal-pedido");
const btnProcederPago = document.querySelector<HTMLButtonElement>("#btn-proceder");
const btnCerrarModal = document.querySelector<HTMLButtonElement>("#btn-cerrar-modal");
const formPedido = document.querySelector<HTMLFormElement>("#form-pedido");
const modalTotalMonto = document.querySelector<HTMLElement>("#modal-total-monto");
const errorPedido = document.querySelector<HTMLElement>("#error-pedido");

function mostrarErrorPedido(msg: string) {
    if (!errorPedido) return;
    errorPedido.textContent = msg;
    errorPedido.style.display = "block";
}

function limpiarErrorPedido() {
    if (!errorPedido) return;
    errorPedido.textContent = "";
    errorPedido.style.display = "none";
}

function abrirModalPedido() {
    if (!modalPedido || productosCarrito.length === 0) return;

    limpiarErrorPedido();
    const sub = calcularTotal();
    const totalPrecio = sub === 0 ? 0 : sub + ENVIO;

    if (modalTotalMonto) {
        modalTotalMonto.textContent = `$${totalPrecio.toFixed(2)}`;
    }

    modalPedido.classList.add("activo");
}

function cerrarModalPedido() {
    limpiarErrorPedido();
    modalPedido?.classList.remove("activo");
}

btnProcederPago?.addEventListener("click", abrirModalPedido);
btnCerrarModal?.addEventListener("click", cerrarModalPedido);

modalPedido?.addEventListener("click", (e) => {
    if (e.target === modalPedido) {
        cerrarModalPedido();
    }
});

formPedido?.addEventListener("submit", (e) => {
    e.preventDefault();
    limpiarErrorPedido();

    if (productosCarrito.length === 0) {
        mostrarErrorPedido("Tu carrito está vacío.");
        return;
    }

    // Verifica que ninguna cantidad supere el stock disponible
    const excedeStock = agrupados.some((prod: any) => contadorProductos(prod.id) > prod.stock);
    if (excedeStock) {
        mostrarErrorPedido("Uno o más productos superan el stock disponible.");
        return;
    }

    const telefono = (document.querySelector<HTMLInputElement>("#telefono")?.value ?? "").trim();
    const direccion = (document.querySelector<HTMLTextAreaElement>("#direccion")?.value ?? "").trim();
    const metodoPago = document.querySelector<HTMLSelectElement>("#metodo-pago")?.value ?? "";
    const notas = (document.querySelector<HTMLTextAreaElement>("#notas")?.value ?? "").trim();

    if (!telefono || !direccion || !metodoPago) {
        mostrarErrorPedido("Completá teléfono, dirección y método de pago.");
        return;
    }

    const sub = calcularTotal();
    const total = sub === 0 ? 0 : sub + ENVIO;

    const nuevoPedido = {
        id: Date.now(),
        fecha: new Date().toISOString(),
        productos: agrupados,
        subtotal: sub,
        envio: ENVIO,
        total,
        cliente: { telefono, direccion, metodoPago, notas },
    };

    const pedidosGuardados = JSON.parse(localStorage.getItem("pedidos") || "[]");
    pedidosGuardados.push(nuevoPedido);
    localStorage.setItem("pedidos", JSON.stringify(pedidosGuardados));

    formPedido.reset();
    cerrarModalPedido();
    vaciarCarrito();
});

// Inicialización
mostrarCarrito();
mostrarTotal();