export type FormUsuario = {
  apellido: string;
  nombre:   string;
  email:    string;
  dni:      string;
  cuil:     string;
  telefono: string;
  rol:      string;
};

export type ErroresUsuario = Partial<Record<'apellido' | 'nombre' | 'email' | 'dni' | 'cuil' | 'telefono' | 'rol', string>>;

