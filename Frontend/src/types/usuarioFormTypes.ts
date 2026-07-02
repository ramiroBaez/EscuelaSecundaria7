export type FormUsuario = {
  apellido: string;
  nombre:   string;
  email:    string;
  rol:      string;
  activo:   boolean;
};

// Campos que pueden tener mensaje de error (activo no tiene validación propia)
export type ErroresUsuario = Partial<Record<'apellido' | 'nombre' | 'email' | 'rol', string>>;

