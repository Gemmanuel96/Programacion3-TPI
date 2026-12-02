import type { ICategorias } from "../../../types/Categorias";
import type { Product } from "../../../types/Product";
import type { UsuarioDTO } from "../../../types/UsuarioDto";
import { checkAuhtUser, logout } from "../../../utils/auth";
import { getUSer } from "../../../utils/localStorage";
import { navigate } from "../../../utils/navigate";


// Obtenemos el usuario desde localStorage de forma segura
let usuario: UsuarioDTO | null;
try {
    const user = getUSer();
    usuario = user ? JSON.parse(user) : null;
} catch {
    usuario = null;
}

// Mostramos el nombre del usuario en la barra superior
const nombreUser = document.querySelector("#usuario");
if (nombreUser && usuario) {
    nombreUser.textContent = String(usuario?.nombre);
}

// Tomamos el botón de cerrar sesión y le agregamos el evento
const btnSesion = document.querySelector<HTMLElement>("#btn-sesion");
if (btnSesion) {
    btnSesion.addEventListener("click", () => {
        logout();
    });
}

// Verificamos si el usuario tiene el rol de cliente, si no lo tiene lo redirigimos a la página correspondiente
const initPage = () => {
    console.log("inicio de pagina");
    checkAuhtUser(
        "/src/pages/auth/login/login.html",
        "/src/pages/admin/adminHome/adminHome.html",
        "client"
    );
};
initPage();

// Traemos los productos y categorías
const resCategorias = await fetch("/data/categorias.json");
const categorias: ICategorias[] = await resCategorias.json();

const resProductos = await fetch("/data/productos.json");
const productosRaw: Product[] = await resProductos.json();

// Solo se muestran productos con disponible = true y eliminado = false
const productos: Product[] = productosRaw.filter(
    (p) => p.disponible === true && p.eliminado === false
);

// Guardamos la lista actualmente visible para ordenar y filtrar sin perder el estado
let productosActuales: Product[] = [...productos];

// Elementos del DOM
const contenedorProductos = document.querySelector<HTMLDivElement>("#items-productos");
const buscador = document.querySelector<HTMLInputElement>("#buscador");
const selectOrden = document.querySelector<HTMLSelectElement>("#Ordenado");
const selectPrecio = document.querySelector<HTMLSelectElement>("#Categoria");
const valorCarrito = document.querySelector<HTMLSpanElement>("#valor-carrito");

// Normaliza texto para comparar categorías sin problemas de mayúsculas o espacios
function normalizar(texto: string): string {
    return texto.trim().toLowerCase();
}

// Filtra productos por nombre de categoría (soporta IDs, objetos o nombres directos)
function filtrarPorCategoria(categoriaFiltro: string): Product[] {
    // Normaliza la categoría buscada (sin mayúsculas ni espacios extra)
    const objetivo = normalizar(categoriaFiltro);

    // Filtra los productos que coincidan con esa categoría
    return productos.filter((p: Product) => {
        const cats = Array.isArray(p.categorias) ? p.categorias : [];

        // Devuelve true si al menos una categoría del producto coincide
        return cats.some((item: any) => {
            // Si la categoría viene como objeto { nombre }
            if (typeof item === "object" && item !== null && "nombre" in item) {
                return normalizar(String(item.nombre)) === objetivo;
            }

            // Si viene como ID, busca su nombre en categorias.json
            const catEncontrada = categorias.find(
                (c) => String(c.id) === String(item)
            );
            if (catEncontrada) {
                return normalizar(String(catEncontrada.nombre)) === objetivo;
            }

            // Si viene directo como texto
            return normalizar(String(item)) === objetivo;
        });
    });
}

// Aplica el orden elegido en #Categoria (precio) o en #Ordenado (A-Z / Z-A)
function aplicarOrdenActual(lista: Product[]): Product[] {
    const copia = [...lista];
    const ordenPrecio = selectPrecio?.value ?? "#";
    const ordenAlfabetico = selectOrden?.value ?? "a-z";

    if (ordenPrecio === "precio-asc") {
        return copia.sort((a, b) => a.precio - b.precio);
    }
    if (ordenPrecio === "precio-desc") {
        return copia.sort((a, b) => b.precio - a.precio);
    }

    if (ordenAlfabetico === "z-a") {
        return copia.sort((a, b) => b.nombre.localeCompare(a.nombre, "es"));
    }
    return copia.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

// Evento para mostrar todas las categorías y filtrar productos por categoría
function mostrarCategorias() {
    categorias.forEach(categoria => {
        crearCategoria(categoria);
    });

    const allProductos = document.querySelector<HTMLLIElement>("#all");
    allProductos?.addEventListener("click", () => {
        const todas = document.querySelectorAll("#list-categorias li");
        todas.forEach(c => c.classList.remove("activo"));

        allProductos.classList.add("activo");
        productosActuales = [...productos];
        mostrarProductos(aplicarOrdenActual(productosActuales));
    });
}

mostrarCategorias();

function mostrarProductos(listaProductos: Product[]) {
    if (contenedorProductos) {
        contenedorProductos.innerHTML = "";
    }

    listaProductos.forEach(prod => {
        const art = articulo(prod, categorias);
        contenedorProductos?.appendChild(art);
    });
}

// Mostramos todos los productos al inicio
mostrarProductos(aplicarOrdenActual(productosActuales));

// Evento de búsqueda en vivo
buscador?.addEventListener("input", () => {
    const texto = buscador.value.toLowerCase();

    const filtrados: Product[] = productos.filter((p: Product) =>
        p.nombre.toLowerCase().includes(texto)
    );
    productosActuales = filtrados;

    if (filtrados.length === 0 && contenedorProductos) {
        contenedorProductos.innerHTML = "";
        const cartel = document.createElement("h2");
        cartel.textContent = "No hay coincidencias en su búsqueda";
        cartel.classList.add("mensaje");
        contenedorProductos.appendChild(cartel);
    } else {
        mostrarProductos(aplicarOrdenActual(filtrados));
    }
});

// Ordenamiento alfabético con <select id="Ordenado">
selectOrden?.addEventListener("change", () => {
    if (selectPrecio && selectPrecio.value !== "#") {
        selectPrecio.value = "#";
    }
    mostrarProductos(aplicarOrdenActual(productosActuales));
});

// Ordenamiento por precio con el segundo <select id="Categoria">
selectPrecio?.addEventListener("change", () => {
    mostrarProductos(aplicarOrdenActual(productosActuales));
});

// Función para crear un elemento de categoría y agregarlo a la lista
function crearCategoria(categoria: ICategorias) {
    const listaCategorias = document.querySelector("#list-categorias");

    const li = crearElemento("li", "", String(categoria.nombre));
    listaCategorias?.append(li);

    li?.addEventListener("click", (event: MouseEvent) => {
        event.preventDefault();

        const todas = document.querySelectorAll("#list-categorias li");
        todas.forEach(c => c.classList.remove("activo"));

        li.classList.add("activo");

        const filtrados = filtrarPorCategoria(String(categoria.nombre));
        productosActuales = filtrados;

        if (contenedorProductos) {
            contenedorProductos.innerHTML = "";
            mostrarProductos(aplicarOrdenActual(filtrados));
        }
    });
}

// Actualizamos el valor del carrito en la barra superior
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

mostrarValorCarrito();

// Función para crear un artículo de producto
function articulo(producto: Product, categorias: ICategorias[]): HTMLElement {
    const articulo = crearElemento("article", "card");

    const boxImagen = crearElemento("div", "box-imagen");
    articulo.appendChild(boxImagen);
    const imagen: HTMLImageElement = crearElemento("img", "imagen") as HTMLImageElement;
    imagen.src = producto.imagen;
    boxImagen.appendChild(imagen);

    const boxCaracteristicas = crearElemento("div", "box-caracteristicas");
    const textoCategoria = (Array.isArray(producto.categorias) ? producto.categorias : [])
        .map((catId: any) => {
            if (typeof catId === "object" && catId !== null && "nombre" in catId) {
                return catId.nombre;
            }
            const cat = categorias.find(c => String(c.id) === String(catId));
            return cat?.nombre;
        })
        .filter(Boolean)
        .join(", ");

    const categoria = crearElemento("p", "categoria", textoCategoria);
    const titulo = crearElemento("h3", "titulo", producto.nombre);
    const descripcion = crearElemento("p", "descripcion", producto.descripcion);
    boxCaracteristicas.append(categoria, titulo, descripcion);

    const boxDetalles = crearElemento("div", "box-detalles");
    const textoPrecio = `$${producto.precio}`;
    const precio = crearElemento("p", "precio", textoPrecio);

    const disponible = crearElemento("p", "disponible", "Disponible") as HTMLElement;
    disponible.style.backgroundColor = "green";

    boxDetalles.append(precio, disponible);
    articulo.append(boxImagen, boxCaracteristicas, boxDetalles);

    // Click en la tarjeta redirige al detalle pasando el id por URL
    articulo.addEventListener("click", () => {
        navigate(`/src/pages/store/home/productDetail.html?id=${producto.id}`);
    });

    return articulo;
}

// Función para crear un elemento HTML con clase y texto opcionales
function crearElemento(tag: string, clase?: string, texto?: string): HTMLElement {
    const elemento = document.createElement(tag);
    if (clase) elemento.classList.add(clase);
    if (texto) elemento.textContent = texto;
    return elemento;
}