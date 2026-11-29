import type { Rol } from "./Rol";

export interface UsuarioDTO {
    nombre?: string;
    email: string;
    rol: Rol;
}