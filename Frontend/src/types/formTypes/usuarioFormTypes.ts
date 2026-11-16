export type FormUsuario = {
  personalId: string;
  apellido: string;
  nombre: string;
  contrasenia: string;
  rolIds: number[];
};

export type ErroresUsuario = Partial<Record<'personalId' | 'contrasenia' | 'rolIds', string>>;
