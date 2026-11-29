import type { DetallePedido } from "./DetallePedido";
import type { IUser } from "./IUsuario";

export interface Pedido {
    id: number;
    fecha: string;
    estado: string;
    total: number;
    formaPago: string;
    detalles: DetallePedido[];
    usuarioDto?: IUser;
}