import type { Nivel } from './Curso';

// Si se dicta como curricular o extracurricular lo define cada Cursada (`tipo`), no la Materia.
export interface Materia {
  id: number;
  nombre: string;
  nivel: Nivel;
  activo: boolean;
}
