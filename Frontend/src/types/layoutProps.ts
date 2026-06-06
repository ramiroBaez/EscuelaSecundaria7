import type { MenuItem } from "../components/layout/sidebar";
import type { TopbarProps } from "../components/layout/topbar";

export const menuData: MenuItem[] = [
  { id: 'home', label: 'Inicio', icon: 'home', href: '/' },
  {
    id: 'estructura',
    label: 'Estructura Institucional',
    icon: 'account_tree',
    subItems: [
      { name: 'Materias', href: '/estructura-institucional/materias' },
      { name: 'Cursos', href: '/estructura-institucional/cursos' },
      { name: 'Especialidades', href: '/estructura-institucional/especialidades' },
      { name: 'Aulas', href: '/estructura-institucional/aulas' },
      { name: 'Ciclos Lectivos', href: '/estructura-institucional/ciclos-lectivos' },
    ],
    href: '/estructura-institucional'
  },
  {
    id: 'trayectorias',
    label: 'Trayectorias Estudiantiles',
    icon: 'groups',
    subItems: [
      { name: 'Inscripciones', href: '/trayectorias-estudiantiles/inscripciones' },
      { name: 'Gestión de Alumnos', href: '/trayectorias-estudiantiles/gestion-alumnos' },
      { name: 'Egresados', href: '/trayectorias-estudiantiles/egresados' },
    ],
    href: '/trayectorias-estudiantiles'
  },
  {
    id: 'seguimiento',
    label: 'Seguimiento y Evaluación',
    icon: 'checklist',
    subItems: [
      { name: 'Calificaciones', href: '/seguimiento-evaluacion/calificaciones' },
      { name: 'Asistencias', href: '/seguimiento-evaluacion/asistencias' },
      { name: 'Períodos de Carga', href: '/seguimiento-evaluacion/periodos-carga' },
    ],
    href: '/seguimiento-evaluacion'
  },
  {
    id: 'rrhh',
    label: 'Recursos Humanos',
    icon: 'badge',
    subItems: [
      { name: 'Docentes', href: '/recursos-humanos/docentes' },
      { name: 'Cargos', href: '/recursos-humanos/cargos' },
      { name: 'Licencias', href: '/recursos-humanos/licencias' },
    ],
    href: '/recursos-humanos'
  },
  {
    id: 'reportes',
    label: 'Reportes y Estadísticas',
    icon: 'bar_chart',
    subItems: [
      { name: 'Boletines', href: '/reportes-estadisticas/boletines' },
      { name: 'Certificados', href: '/reportes-estadisticas/certificados' },
      { name: 'Métricas', href: '/reportes-estadisticas/metricas' },
    ],
    href: '/reportes-estadisticas'
  },
  {
    id: 'configuracion',
    label: 'Roles y Usuarios',
    icon: 'settings',
    subItems: [
      { name: 'Usuarios', href: '/roles-usuarios/usuarios' },
      { name: 'Permisos', href: '/roles-usuarios/permisos' },
    ],
    href: '/roles-usuarios'
  },
];

export const topbarProps: Omit<TopbarProps, 'onToggleMenu'> = {
  nombreEscuela: "EES N°7 Che Guevara",
  usuario: "AD",
};