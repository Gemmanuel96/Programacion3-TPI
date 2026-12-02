import type { Product } from "../../../types/Product";
import { navigate } from "../../../utils/navigate";

// Iniciamos el carrito desde localStorage de forma segura
let carrito: Product[] = [];

try {
    const guardado = localStorage.getItem("carrito");
    carrito = guardado ? JSON.parse(guardado) : [];
} catch {
    carrito = [];
}

// Mostramos la cantidad inicial del carrito en el encabezado
let valorCarrito: HTMLSpanElement | null = document.querySelector("#valor-carrito");
if (valorCarrito) {
    const guardadoLocal = localStorage.getItem("carrito");
    let carritoProdu: Product[] = [];

    try {
        carritoProdu = guardadoLocal ? JSON.parse(guardadoLocal) : [];
    } catch {
        carritoProdu = [];
    }

    valorCarrito.textContent = carritoProdu.length.toString();
}

// Obtenemos el ID del producto desde la URL (?id=...)
const params = new URLSearchParams(window.location.search);
const idParam = params.get("id");

async function cargarDetalleProducto() {
    if (!idParam) {
        navigate("/src/pages/store/home/home.html");
        return;
    }

    const res = await fetch("/data/productos.json");
    const productos: Product[] = await res.json();

    // Buscamos el producto por ID y verificamos que no esté eliminado
    const productoEncontrado = productos.find(
        (p) => p.id === Number(idParam) && !p.eliminado
    );

    if (!productoEncontrado) {
        console.error("Producto no encontrado");
        return;
    }

    renderDetalle(productoEncontrado);
}

cargarDetalleProducto();

// Renderiza la información del producto y sus controles en el detalle
function renderDetalle(producto: Product) {
    const contenedor = document.querySelector<HTMLElement>("#detalle-producto");
    if (!contenedor) return;

    contenedor.innerHTML = "";

    const puedeComprar = producto.disponible === true && !producto.eliminado && producto.stock > 0;

    // Imagen grande del producto
    const boxImagen = crearElemento("div", "detalle-imagen");
    const imagen = crearElemento("img", "imagen-grande") as HTMLImageElement;
    imagen.src = producto.imagen;
    imagen.alt = producto.nombre;
    boxImagen.appendChild(imagen);

    // Datos del producto: nombre, precio, stock, estado y descripción
    const boxInfo = crearElemento("div", "detalle-info");
    const nombre = crearElemento("h1", "detalle-nombre", producto.nombre);
    const precio = crearElemento("p", "detalle-precio", `$${producto.precio}`);
    const stockTexto = crearElemento("p", "detalle-stock", `Stock disponible: ${producto.stock}`);
    const estado = crearElemento(
        "span",
        puedeComprar ? "estado-disponible" : "estado-no-disponible",
        puedeComprar ? "Disponible" : "No disponible"
    );
    estado.style.backgroundColor = puedeComprar ? "green" : "red";
    estado.style.color = "white";

    const descripcion = crearElemento("p", "detalle-descripcion", producto.descripcion);

    // Controles de cantidad y botones de agregar / volver
    const controlesCantidad = crearControles(puedeComprar, producto.stock);
    const controlesAccion = crearControlesAgregar(puedeComprar, producto);

    boxInfo.append(nombre, precio, estado, stockTexto, descripcion, controlesCantidad, controlesAccion);
    contenedor.append(boxImagen, boxInfo);
}

// Función de agregar o eliminar cantidad
function crearControles(disponible: boolean, stockMax: number): HTMLElement {
    const box = crearElemento("div", "boxControles");
    const btnSub = crearElemento("button", "btnControl", "-") as HTMLButtonElement;
    const valor = crearElemento("span", "valor", "0");
    const btnAdd = crearElemento("button", "btnControl", "+") as HTMLButtonElement;

    let num = 0;

    const actualizarEstado = () => {
        valor.textContent = String(num);
        btnAdd.disabled = !disponible || num >= stockMax;
        btnSub.disabled = !disponible || num <= 0;
    };

    btnAdd.addEventListener("click", () => {
        if (!disponible || num >= stockMax) return;
        num += 1;
        actualizarEstado();
    });

    btnSub.addEventListener("click", () => {
        if (!disponible || num <= 0) return;
        num -= 1;
        actualizarEstado();
    });

    // Reinicia el contador interno y actualiza el DOM
    box.addEventListener("resetear-contador", () => {
        num = 0;
        actualizarEstado();
    });

    actualizarEstado();
    box.append(btnSub, valor, btnAdd);
    return box;
}

// Función para agregar al carrito o volver al catálogo
function crearControlesAgregar(disponible: boolean, producto: Product): HTMLElement {
    const box = crearElemento("div", "boxControlesAgregar");
    const btnAgregar = crearElemento("button", "btnAgregar", "Agregar a carrito") as HTMLButtonElement;
    const btnVolver = crearElemento("button", "btnVolver", "Volver") as HTMLButtonElement;

    const mensajeDiv = crearElemento("div", "mensaje-agregado", "agregado al carrito");
    mensajeDiv.style.display = "none";
    mensajeDiv.style.backgroundColor = "green";
    mensajeDiv.style.color = "white";

    if (!disponible) {
        btnAgregar.disabled = true;
    }

    box.append(btnAgregar, btnVolver, mensajeDiv);

    let timeoutId: number | undefined;

    btnAgregar.addEventListener("click", () => {
        if (!disponible) return;

        const boxControles = document.querySelector(".boxControles") as HTMLElement | null;
        const valorSpan = boxControles?.querySelector(".valor") as HTMLElement | null;
        const cantidad = valorSpan ? Number(valorSpan.textContent) : 0;

        if (cantidad > 0 && cantidad <= producto.stock) {
            for (let i = 0; i < cantidad; i++) {
                carrito.push(producto);
            }
            actualizarCarrito();

            // Reinicia `num = 0`, el texto y los botones `-` y `+`
            boxControles?.dispatchEvent(new Event("resetear-contador"));

            // Muestra el div verde
            mensajeDiv.textContent = "✅ Agregado al carrito";
            mensajeDiv.style.display = "block";

            window.clearTimeout(timeoutId);
            timeoutId = window.setTimeout(() => {
                mensajeDiv.style.display = "none";
            }, 2000);
        }
    });

    // Redirige de vuelta al catálogo
    btnVolver.addEventListener("click", () => {
        navigate("/src/pages/store/home/home.html");
    });

    return box;
}

function actualizarCarrito(nuevoCarrito?: Product[]): void {
    if (nuevoCarrito) {
        carrito = nuevoCarrito;
    }
    localStorage.setItem("carrito", JSON.stringify(carrito));
    mostrarValorCarrito();
}

function crearElemento(tag: string, clase?: string, texto?: string): HTMLElement {
    const elemento = document.createElement(tag);
    if (clase) elemento.classList.add(clase);
    if (texto) elemento.textContent = texto;
    return elemento;
}

function mostrarValorCarrito() {
    const spanCarrito = valorCarrito ?? document.querySelector<HTMLSpanElement>("#valor-carrito");
    const guardadoLocal = localStorage.getItem("carrito");
    let carritoProdu: Product[] = [];

    try {
        carritoProdu = guardadoLocal ? JSON.parse(guardadoLocal) : [];
    } catch {
        carritoProdu = [];
    }

    if (spanCarrito) {
        spanCarrito.textContent = carritoProdu.length.toString();
    }
}