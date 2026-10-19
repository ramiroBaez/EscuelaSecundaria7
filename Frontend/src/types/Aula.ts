export interface Aula {
  id: number;
  nombre: string;
  capacidad: number;
  /** Un aula deshabilitada no se ofrece para nuevas cursadas. */
  habilitada: boolean;
}
