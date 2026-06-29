export type FormUsuario = {
  apellido: string;
  nombre:   string;
  email:    string;
  rol:      string;
  estado:   'activo' | 'inactivo';
};

// Campos que pueden tener mensaje de error (estado no tiene validación propia)
export type ErroresUsuario = Partial<Record<'apellido' | 'nombre' | 'email' | 'rol', string>>;

export const FORM_USUARIO_VACIO: FormUsuario = {
  apellido: '',
  nombre:   '',
  email:    '',
  rol:      '',
  estado:   'activo',
};
