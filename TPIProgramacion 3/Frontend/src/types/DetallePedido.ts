import type { Product } from "./Product";

export interface DetallePedido {
    cantidad: number;
    subtotal: number;
    producto: Product;
}
