import type { MenuItem } from "../components/layout/sidebar";
import type { TopbarProps } from "../components/layout/topbar";

export const menuData: MenuItem[] = [
  { id: 'home', label: 'Inicio', icon: 'home', href: '#' },
  {
    id: 'estructura',
    label: 'Estructura Institucional',
    icon: 'account_tree',
    subItems: [
      { name: 'Materias', href: '#' },
      { name: 'Cursos', href: '#' },
      { name: 'Especialidades', href: '#' },
      { name: 'Aulas', href: '#' },
      { name: 'Ciclos Lectivos', href: '#' },
    ],
  },
  {
    id: 'trayectorias',
    label: 'Trayectorias Educativas',
    icon: 'groups',
    subItems: [
      { name: 'Inscripciones', href: '#' },
      { name: 'Gestión de Alumnos', href: '#' },
      { name: 'Egresados', href: '#' },
    ],
  },
  {
    id: 'seguimiento',
    label: 'Seguimiento y Evaluación',
    icon: 'checklist',
    subItems: [
      { name: 'Calificaciones', href: '#' },
      { name: 'Asistencias', href: '#' },
      { name: 'Períodos de Carga', href: '#' },
    ],
  },
  {
    id: 'rrhh',
    label: 'Recursos Humanos',
    icon: 'badge',
    subItems: [
      { name: 'Docentes', href: '#' },
      { name: 'Cargos', href: '#' },
      { name: 'Licencias', href: '#' },
    ],
  },
  {
    id: 'reportes',
    label: 'Reportes',
    icon: 'bar_chart',
    subItems: [
      { name: 'Boletines', href: '#' },
      { name: 'Certificados', href: '#' },
      { name: 'Métricas', href: '#' },
    ],
  },
  {
    id: 'configuracion',
    label: 'Roles y Usuarios',
    icon: 'settings',
    subItems: [
      { name: 'Usuarios', href: '#' },
      { name: 'Permisos', href: '#' },
    ],
  },
];

export const topbarProps: Omit<TopbarProps, 'onToggleMenu'> = {
  nombreEscuela: "EES N°7 Che Guevara",
  usuario: "AD",
};