import type { MenuItem } from "../components/layout/sidebar";
import type { TopbarProps } from "../components/layout/topbar";

export const menuData: MenuItem[] = [
  { id: 'home', label: 'Inicio', icon: 'home', href: '/' },
  {
    id: 'estructura',
    label: 'Estructura Institucional',
    icon: 'account_tree',
    subItems: [
      { name: 'Materias', href: '/materias' },
      { name: 'Cursos', href: '/cursos' },
      { name: 'Especialidades', href: '/especialidades' },
      { name: 'Aulas', href: '/aulas' },
      { name: 'Ciclos Lectivos', href: '/ciclos-lectivos' },
    ],
    href: '/estructura-institucional'
  },
  {
    id: 'trayectorias',
    label: 'Trayectorias Educativas',
    icon: 'groups',
    subItems: [
      { name: 'Inscripciones', href: '/inscripciones' },
      { name: 'Gestión de Alumnos', href: '/gestion-alumnos' },
      { name: 'Egresados', href: '/egresados' },
    ],
    href: '/trayectorias-estudiantiles'
  },
  {
    id: 'seguimiento',
    label: 'Seguimiento y Evaluación',
    icon: 'checklist',
    subItems: [
      { name: 'Calificaciones', href: '/calificaciones' },
      { name: 'Asistencias', href: '/asistencias' },
      { name: 'Períodos de Carga', href: '/periodos-carga' },
    ],
    href: '/seguimiento-evaluacion'
  },
  {
    id: 'rrhh',
    label: 'Recursos Humanos',
    icon: 'badge',
    subItems: [
      { name: 'Docentes', href: '/docentes' },
      { name: 'Cargos', href: '/cargos' },
      { name: 'Licencias', href: '/licencias' },
    ],
    href: '/recursos-humanos'
  },
  {
    id: 'reportes',
    label: 'Reportes',
    icon: 'bar_chart',
    subItems: [
      { name: 'Boletines', href: '/boletines' },
      { name: 'Certificados', href: '/certificados' },
      { name: 'Métricas', href: '/metricas' },
    ],
    href: '/reportes-estadisticas'
  },
  {
    id: 'configuracion',
    label: 'Roles y Usuarios',
    icon: 'settings',
    subItems: [
      { name: 'Usuarios', href: '/usuarios' },
      { name: 'Permisos', href: '/permisos' },
    ],
    href: '/roles-usuarios'
  },
];

export const topbarProps: Omit<TopbarProps, 'onToggleMenu'> = {
  nombreEscuela: "EES N°7 Che Guevara",
  usuario: "AD",
};