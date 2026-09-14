// El backend no tiene un endpoint para reasignar roles a un usuario ya creado
// (los roles solo se fijan una vez, al crear, vía POST /auth/register): por eso
// este formulario, pese a llamarse "editar usuario", solo permite restablecer
// la contraseña — lo único que PUT /usuarios/:id realmente acepta cambiar acá.
export type FormUsuario = {
  apellido: string;
  nombre:   string;
  contrasenia: string;
};

export type ErroresUsuario = Partial<Record<'contrasenia', string>>;
