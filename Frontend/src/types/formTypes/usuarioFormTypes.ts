export type FormUsuario = {
  apellido: string;
  nombre:   string;
  dni:      string;
  rol:      string;
};

export type ErroresUsuario = Partial<Record<'rol', string>>;
