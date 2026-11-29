import { saveUser } from "../../../utils/localStorage";
import { navigate } from "../../../utils/navigate";
import type { IUser } from "../../../types/IUsuario";
import type { UsuarioDTO } from "../../../types/UsuarioDto";

// Traemos los usuarios desde el JSON estático
const respUsuario = await fetch("/data/usuarios.json");
const usuarios: IUser[] = await respUsuario.json();

const form = document.querySelector<HTMLFormElement>("#formulario");

form?.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();

  // Capturamos los datos del formulario
  const formElement = event.currentTarget as HTMLFormElement;
  const formData = new FormData(formElement);

  const inputEmail = (formData.get("email") as string | null)?.trim() ?? "";
  const inputContrasenia = (formData.get("contrasenia") as string | null) ?? "";

  const usuarioEncontrado = usuarios.find(
    (u: IUser) => u.email === inputEmail && u.contrasenia === inputContrasenia
  );

  if (usuarioEncontrado) {
    // Mapeamos al DTO excluyendo la contraseña antes de persistir la sesión
    const user: UsuarioDTO = {
      nombre: usuarioEncontrado.nombreCompleto,
      email: usuarioEncontrado.email,
      rol: usuarioEncontrado.rol,
    };

    saveUser(user);

    if (user.rol === "admin") {
      alert("Iniciando sesión");
      navigate("/src/pages/admin/home/home.html");
    } else if (user.rol === "client") {
      alert("Iniciando sesión");
      navigate("/src/pages/store/home/home.html");
    } else {
      alert("Rol de usuario no reconocido");
    }
  } else {
    alert("Email o contraseña incorrecta");
    formElement.reset();
  }
});