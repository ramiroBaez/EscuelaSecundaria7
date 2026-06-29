export interface Permiso {
  id: string;
  modulo: string;
  descripcion: string;
}

export const PERMISOS: Permiso[] = [
  { id: 'p1', modulo: 'Trayectorias Educativas',  descripcion: 'Modificar legajos y estados de alumnos' },
  { id: 'p2', modulo: 'Seguimiento y Evaluación', descripcion: 'Carga de calificaciones y asistencia' },
  { id: 'p3', modulo: 'Roles y Usuarios',          descripcion: 'Gestión total de usuarios y asignación de roles' },
  { id: 'p4', modulo: 'Estructura Institucional',  descripcion: 'Configuración de ciclos lectivos, cursos y divisiones' },
  { id: 'p5', modulo: 'Recursos Humanos',           descripcion: 'Administración de licencias, asistencias y asignaciones docentes' },
];
