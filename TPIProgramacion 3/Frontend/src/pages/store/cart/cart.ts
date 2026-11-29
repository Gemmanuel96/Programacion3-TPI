
import type { IUser } from "../../../types/IUsuario";
import type { Product } from "../../../types/Product";
import { logout } from "../../../utils/auth";
import { getUSer } from "../../../utils/localStorage";

//Traemos del localStorage el carrito
const carrito = localStorage.getItem("carrito");
const productosCarrito: Product[] = carrito ? JSON.parse(carrito) : [];

console.log(productosCarrito);

// 🔹 Agrupación de productos por id usando reduce
const agrupados: Product[] = agruparProductos(productosCarrito);

const mensaje = document.querySelector(".mensaje") as HTMLElement;
const main = document.querySelector(".main")

if (productosCarrito.length === 0 && mensaje && main) {
    mostrarCarrito();
}

//Obtenemos el nombre del usuario 
let usuario:IUser|null;

try{
    const user = getUSer();
    usuario = user ? JSON.parse(user) : null;
}catch{
    usuario = null;
}

console.log(usuario);

const nombreUser = document.querySelector("#usuario");

if (nombreUser && usuario){
    nombreUser.textContent = usuario?.nombreCompleto;

} 

//------------------------------------------------------------------------------
// 🔹 Función para mostrar el carrito en pantalla
function mostrarCarrito() {

    // Si el carrito está vacío, mostramos mensaje y ocultamos cajas
    if (productosCarrito.length === 0) {
        const main = document.querySelector<HTMLElement>(".main");
        const container1 = document.querySelector<HTMLElement>(".container-uno");
        const container2 = document.querySelector<HTMLElement>(".container-dos");
        const mensaje = document.querySelector<HTMLElement>(".mensaje");

        if (mensaje && container1 && container2 && main) {
            main.innerHTML = "";
            main.append(mensaje);
            mensaje.style.display = "flex";
            container1.style.display = "none";
            container2.style.display = "none";
        }

    } else {
        // Si hay productos, los renderizamos uno por uno
        const carritoBox = document.querySelector<HTMLElement>(".carrito-box");
        if (carritoBox) {
            carritoBox.innerHTML = "";
        }

        agrupados.forEach(producto => {
            // Contenedores
            const productoItem = crearElemento("div", "producto");
            const imagen = crearElemento("div", "imagen")
            const detalle = crearElemento("p", "detalle");
            const controles = crearElemento("div", "controles");

            //Descripcion del producto
            const img = document.createElement("img") as HTMLImageElement;
            img.src = producto.imagen
            imagen.append(img);
            const nombre = crearElemento("h2", "nombre", producto.nombre)
            const descripcion = crearElemento("p", "descripcion", producto.descripcion);
            const precio = crearElemento("p", "precio", String("$ " + producto.precio));

            // Armamos detalle
            detalle.append(nombre, descripcion, precio);

            productoItem.append(imagen, detalle, controles);

            if (carritoBox)
                carritoBox.appendChild(productoItem);

            // 🔹 Botones de control
            const btnMenos = document.createElement("button");
            btnMenos.textContent = "-";

            const cantidad = document.createElement("span");
            cantidad.textContent = contadorProductos(producto.id).toString();

            const btnMas = document.createElement("button");
            btnMas.textContent = "+";

            controles.appendChild(btnMenos);
            controles.appendChild(cantidad);
            controles.appendChild(btnMas);

            // Eventos de los botones
            btnMas.addEventListener("click", () => {
                agregarProducto(producto); // agrega al carrito
                cantidad.textContent = contadorProductos(producto.id).toString(); // actualiza contador
                console.log("Agregando 1 + de " + producto.nombre);
                mostrarTotal(); // recalcula total
            });

            btnMenos.addEventListener("click", () => {
                eliminarProducto(producto); // elimina del carrito
                cantidad.textContent = contadorProductos(producto.id).toString(); // actualiza contador
                console.log("Eliminando 1 - de " + producto.nombre);
                mostrarTotal(); // recalcula total
            });
        })
    }
}

mostrarCarrito();



function agruparProductos(productos: Product[]): Product[] {

    const agrupados: Product[] = Object.values(
        productos.reduce((acc: any, prod: Product) => {

            //Sino existe la lista de ese producto id, la crea con cantidad 0
            if (!acc[prod.id]) {
                acc[prod.id] = { ...prod, cantidad: 0 };
            } else {
                //Si existe, suma 1
                acc[prod.id].cantidad += 1;
            }
            return acc;
        }, {})
    );

    return agrupados;
}






// 🔹 Funciones auxiliares para manejar el carrito
function agregarProducto(prod: Product) {
    productosCarrito.push(prod);
    localStorage.setItem("carrito", JSON.stringify(productosCarrito));
}

function eliminarProducto(prod: Product) {
    const index = productosCarrito.findIndex(p => p.id === prod.id);
    if (index !== -1) {
        productosCarrito.splice(index, 1);
        localStorage.setItem("carrito", JSON.stringify(productosCarrito));

        // Sincroniza agrupados con el array actualizado
        const actualizados = agruparProductos(productosCarrito);
        agrupados.length = 0;
        agrupados.push(...actualizados);
    }

    mostrarCarrito();
    mostrarTotal();
}

// Devuelve la cantidad de un producto específico
function contadorProductos(id: number): number {
    return productosCarrito.filter(p => p.id === id).length;
}

// 🔹 Función para mostrar subtotal y total
// Calcula el total sumando precios
function calcularTotal(): number {
    let total: number = 0;
    productosCarrito.forEach(p => {
        total += p.precio;
    })
    return total;
}


function mostrarTotal() {
    const subtotal = document.querySelector<HTMLElement>("#subtotal");
    const total = document.querySelector<HTMLElement>("#total");

    if (subtotal && total) {
        // Limpiamos antes de renderizar
        subtotal.innerHTML = "";
        total.innerHTML = "";

        // Subtotal
        const sub = calcularTotal();
        subtotal.textContent = String("$ " + sub);


        // Total
        const totalPrecio = calcularTotal() + 500;
        total.textContent = String("$ " + totalPrecio);
    }
}


function crearElemento(tag: string, clase?: string, texto?: string): HTMLElement {
    const elemento = document.createElement(tag);
    if (clase) elemento.classList.add(clase);
    if (texto) elemento.textContent = texto;
    return elemento;
}

mostrarTotal();


//FUnciones de los botones de la pagina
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
    console.log("Carrito vacio.")
    vaciarCarrito();
})



const modalPedido = document.querySelector<HTMLElement>("#modal-pedido");
const btnProcederPago = document.querySelector<HTMLButtonElement>("#btn-proceder");
const btnCerrarModal = document.querySelector<HTMLButtonElement>("#btn-cerrar-modal");
const formPedido = document.querySelector<HTMLFormElement>("#form-pedido");
const modalTotalMonto = document.querySelector<HTMLElement>("#modal-total-monto");

function abrirModalPedido() {
    if (!modalPedido || productosCarrito.length === 0) return;

    const sub = calcularTotal();
    const totalPrecio = sub === 0 ? 0 : sub + 500;

    if (modalTotalMonto) {
        modalTotalMonto.textContent = `$${totalPrecio.toFixed(2)}`;
    }

    modalPedido.classList.add("activo");
}

function cerrarModalPedido() {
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

    const telefono = (document.querySelector<HTMLInputElement>("#telefono")?.value ?? "").trim();
    const direccion = (document.querySelector<HTMLTextAreaElement>("#direccion")?.value ?? "").trim();
    const metodoPago = document.querySelector<HTMLSelectElement>("#metodo-pago")?.value ?? "";
    const notas = (document.querySelector<HTMLTextAreaElement>("#notas")?.value ?? "").trim();

    if (!telefono || !direccion || !metodoPago) return;

    const sub = calcularTotal();
    const total = sub === 0 ? 0 : sub + 500;

    const nuevoPedido = {
        id: Date.now(),
        fecha: new Date().toISOString(),
        productos: agrupados,
        subtotal: sub,
        envio: 500,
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