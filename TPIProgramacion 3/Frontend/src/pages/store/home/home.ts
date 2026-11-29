import type { ICategorias } from "../../../types/Categorias";
import type { IUser } from "../../../types/IUsuario";
import type { Product } from "../../../types/Product";
import type { UsuarioDTO } from "../../../types/UsuarioDto";
import { checkAuhtUser, logout } from "../../../utils/auth";
import { getUSer } from "../../../utils/localStorage";

// Iniciamos el carrito desde localStorage de forma segura
let carrito: Product[] = [];

try {
    const guardado = localStorage.getItem("carrito");
    carrito = guardado ? JSON.parse(guardado) : [];
} catch {
    carrito = [];
}

let usuario: UsuarioDTO| null;

try {
    const user = getUSer();
    usuario = user ? JSON.parse(user) : null;
} catch {
    usuario = null;
}

console.log(usuario);

const nombreUser = document.querySelector("#usuario");

if (nombreUser && usuario) {
    nombreUser.textContent = String(usuario?.nombre);

}


// Traemos los productos y categorías
const resCategorias = await fetch("/data/categorias.json");
const categorias: ICategorias[] = await resCategorias.json();

const resProductos = await fetch("/data/productos.json");
const productos: Product[] = await resProductos.json();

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
        mostrarProductos(productos);
    });
}

mostrarCategorias();

function mostrarProductos(listaProductos: Product[]) {
    const contenedorProductos = document.querySelector<HTMLDivElement>("#items-productos");

    if (contenedorProductos) {
        contenedorProductos.innerHTML = "";
    }

    listaProductos.forEach(prod => {
        const art = articulo(prod, categorias);
        contenedorProductos?.appendChild(art);
    });
}

// Mostramos todos los productos al inicio
mostrarProductos(productos);

// Evento de búsqueda en vivo
const buscador = document.querySelector<HTMLInputElement>("#buscador");
const contenedorBusqueda = document.querySelector<HTMLDivElement>("#items-productos");

buscador?.addEventListener("input", () => {
    const texto = buscador.value.toLowerCase();

    const filtrados: Product[] = productos.filter((p: Product) =>
        p.nombre.toLowerCase().includes(texto)
    );

    if (filtrados.length === 0 && contenedorBusqueda) {
        contenedorBusqueda.innerHTML = "";
        const cartel = document.createElement("h2");
        cartel.textContent = "No hay coincidencias en su búsqueda";
        cartel.classList.add("mensaje");
        contenedorBusqueda.appendChild(cartel);
    } else {
        mostrarProductos(filtrados);
    }
});

// Actualizamos el valor del carrito en la barra superior
const valorCarrito = document.querySelector<HTMLSpanElement>("#valor-carrito");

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

function actualizarCarrito(nuevoCarrito?: Product[]): void {
    if (nuevoCarrito) {
        carrito = nuevoCarrito;
    }
    localStorage.setItem("carrito", JSON.stringify(carrito));
    mostrarValorCarrito();
}

mostrarValorCarrito();

// Botón para salir de la sesión
const btnSesion = document.querySelector<HTMLElement>("#btn-sesion");
if (btnSesion) {
    btnSesion.addEventListener("click", () => {
        logout();
    });
}

function renderPrincipal(producto: Product) {
    const contProductos = document.querySelector(".cont-productos") as HTMLElement;
    const contCategorias = document.querySelector(".cont-categorias") as HTMLElement;
    const render = document.querySelector(".render-producto") as HTMLElement;

    contProductos.style.display = 'none';
    contCategorias.style.display = 'none';
    render.style.display = 'flex';

    const renderImagen = document.querySelector<HTMLImageElement>(".render-img");
    const renderInfo = document.querySelector<HTMLDivElement>(".render-info");
    const informacion = document.querySelector<HTMLDivElement>(".informacion") as HTMLDivElement;
    const controles = document.querySelector<HTMLDivElement>(".controles");

    if (renderImagen) {
        renderImagen.innerHTML = "";
        const imagen: HTMLImageElement = crearElemento('img', 'imagen') as HTMLImageElement;
        imagen.src = producto.imagen;
        renderImagen.appendChild(imagen);
    }

    if (informacion && controles) {
        informacion.innerHTML = "";
        const titulo = crearElemento('h3', 'titulo', producto.nombre);
        const descripcion = crearElemento('p', 'descripcion', producto.descripcion);
        const precio = crearElemento('p', 'precio', `$ ${producto.precio}`);
        const disponible = crearElemento('p', 'disponible', producto.disponible ? 'Disponible' : 'No disponible');
        disponible.style.backgroundColor = producto.disponible ? 'green' : 'red';
        informacion.append(titulo, disponible, descripcion, precio);

        controles.innerHTML = "";
        const control = crearControles(producto.disponible);
        const control1 = crearControlesAgregar(producto.disponible, producto);
        controles.append(control, control1);

        renderInfo?.append(informacion, controles);
    }

    if (renderInfo && renderImagen) {
        render?.append(renderImagen, renderInfo);
    }
}

// Funciones auxiliares
function crearCategoria(categoria: ICategorias) {
    const listaCategorias = document.querySelector('#list-categorias');

    const li = crearElemento('li', "", String(categoria.nombre));
    listaCategorias?.append(li);

    li?.addEventListener("click", (event: MouseEvent) => {
        event.preventDefault();

        const todas = document.querySelectorAll("#list-categorias li");
        todas.forEach(c => c.classList.remove("activo"));

        li.classList.add("activo");

        const contenedor = document.querySelector<HTMLDivElement>("#items-productos");
        const categoriaFiltro = categoria.nombre;

        const filtrados = productos.filter((p: Product) =>
            p.categorias.some((catId: any) => {
                const cat = categorias.find(c => c.id === catId);
                return cat?.nombre === categoriaFiltro;
            })
        );

        if (contenedor) {
            contenedor.innerHTML = "";
            mostrarProductos(filtrados);
        }
    });
}

function crearElemento(tag: string, clase?: string, texto?: string): HTMLElement {
    const elemento = document.createElement(tag);
    if (clase) elemento.classList.add(clase);
    if (texto) elemento.textContent = texto;
    return elemento;
}

// Función de agregar o eliminar cantidad
function crearControles(disponible: boolean): HTMLElement {
    const box = crearElemento('div', 'boxControles');
    const btnSub = crearElemento('button', 'btnControl', '-') as HTMLButtonElement;
    const valor = crearElemento('span', 'valor', '0');
    const btnAdd = crearElemento('button', 'btnControl', '+') as HTMLButtonElement;

    let num = 0;

    const actualizarEstado = () => {
        valor.textContent = String(num);
        btnAdd.disabled = !disponible;
        btnSub.disabled = !disponible || num <= 0;
    };

    btnAdd.addEventListener('click', () => {
        if (!disponible) return;
        num += 1;
        actualizarEstado();
    });

    btnSub.addEventListener('click', () => {
        if (!disponible || num <= 0) return;
        num -= 1;
        actualizarEstado();
    });

    // Reinicia el contador interno y actualiza el DOM
    box.addEventListener('resetear-contador', () => {
        num = 0;
        actualizarEstado();
    });

    actualizarEstado();
    box.append(btnSub, valor, btnAdd);
    return box;
}

function crearControlesAgregar(disponible: boolean, producto: Product): HTMLElement {
    const box = crearElemento('div', 'boxControlesAgregar');
    const btnAgregar = crearElemento('button', 'btnAgregar', 'Agregar a carrito') as HTMLButtonElement;
    const btnVolver = crearElemento('button', 'btnVolver', 'Volver') as HTMLButtonElement;

    const mensajeDiv = crearElemento('div', 'mensaje-agregado', 'agregado al carrito');
    mensajeDiv.style.display = 'none';
    mensajeDiv.style.backgroundColor = 'green';
    mensajeDiv.style.color = 'white';

    if (!disponible) {
        btnAgregar.disabled = true;
    }

    box.append(btnAgregar, btnVolver, mensajeDiv);

    let timeoutId: number | undefined;

    btnAgregar.addEventListener("click", () => {
        if (!disponible) return;

        const boxControles = document.querySelector(".render-producto .boxControles") as HTMLElement | null;
        const valorSpan = boxControles?.querySelector(".valor") as HTMLElement | null;
        const cantidad = valorSpan ? Number(valorSpan.textContent) : 1;

        if (cantidad > 0) {
            for (let i = 0; i < cantidad; i++) {
                carrito.push(producto);
            }
            actualizarCarrito();

            // Reinicia `num = 0`, el texto y los botones `-` y `+`
            boxControles?.dispatchEvent(new Event("resetear-contador"));

            // Muestra el div verde
            mensajeDiv.textContent = '✅ Agregado al carrito';
            mensajeDiv.style.display = 'block';

            window.clearTimeout(timeoutId);
            timeoutId = window.setTimeout(() => {
                mensajeDiv.style.display = 'none';
            }, 2000);
        }
    });

    btnVolver.addEventListener("click", () => {
        const contProductos = document.querySelector(".cont-productos") as HTMLElement;
        const contCategorias = document.querySelector(".cont-categorias") as HTMLElement;
        const render = document.querySelector(".render-producto") as HTMLElement;

        contProductos.style.display = 'flex';
        contCategorias.style.display = 'block';
        render.style.display = 'none';
    });

    return box;
}

function articulo(producto: Product, categorias: ICategorias[]): HTMLElement {
    const articulo = crearElemento('article', 'card');

    const boxImagen = crearElemento('div', 'box-imagen');
    articulo.appendChild(boxImagen);
    const imagen: HTMLImageElement = crearElemento('img', 'imagen') as HTMLImageElement;
    imagen.src = producto.imagen;
    boxImagen.appendChild(imagen);

    const boxCaracteristicas = crearElemento('div', 'box-caracteristicas');
    const textoCategoria = producto.categorias
        .map((catId: any) => {
            const cat = categorias.find(c => c.id === catId);
            return cat?.nombre;
        })
        .join(", ");

    const categoria = crearElemento('p', 'categoria', textoCategoria);
    const titulo = crearElemento('h3', 'titulo', producto.nombre);
    const descripcion = crearElemento('p', 'descripcion', producto.descripcion);
    boxCaracteristicas.append(categoria, titulo, descripcion);

    const boxDetalles = crearElemento('div', 'box-detalles');
    const textoPrecio = `$${producto.precio}`;
    const precio = crearElemento('p', 'precio', textoPrecio);

    let disponible: HTMLElement;

    if (producto.disponible) {
        disponible = crearElemento('p', 'disponible', 'Disponible') as HTMLElement;
        disponible.style.backgroundColor = 'green';
    } else {
        disponible = crearElemento('p', 'disponible', 'No disponible') as HTMLElement;
        disponible.style.backgroundColor = 'red';
    }

    boxDetalles.append(precio, disponible);
    articulo.append(boxImagen, boxCaracteristicas, boxDetalles);

    imagen.addEventListener('click', () => {
        renderPrincipal(producto);
    });

    return articulo;
}



const initPage = ()  => {
    console.log("inicio de pagina");
    checkAuhtUser(
        "/src/pages/auth/login/login.html",
        "/src/pages/admin/adminHome/adminHome.html",
        "client"
    );
};
initPage();