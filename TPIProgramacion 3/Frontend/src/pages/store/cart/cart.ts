import type { Product } from "../../../types/Product";

// Iniciamos el carrito desde localStorage de forma segura
let carrito: Product[] = [];

try {
    const guardado = localStorage.getItem("carrito");
    carrito = guardado ? JSON.parse(guardado) : [];
} catch {
    carrito = []
}

console.log(carrito);

const mensaje = document.querySelector(".mensaje") as HTMLDivElement;
const msj = crearElemento("h1","titulo","📛 No hay productos en su carrito.")

mensaje.append(msj);

if(carrito.length == 0){
    mensaje.style.display = "flex";
}



function crearElemento(tag: string, clase?: string, texto?: string): HTMLElement {
    const elemento = document.createElement(tag);
    if (clase) elemento.classList.add(clase);
    if (texto) elemento.textContent = texto;
    return elemento;
}