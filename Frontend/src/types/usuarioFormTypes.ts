export type FormUsuario = {
  apellido: string;
  nombre:   string;
  email:    string;
  dni:      string;
  telefono: string;
  rol:      string;
};

export type ErroresUsuario = Partial<Record<'apellido' | 'nombre' | 'email' | 'dni' | 'telefono' | 'rol', string>>;

