import type { MenuItem } from "../../components/layout/sidebar";
import type { TopbarProps } from "../../components/layout/topbar";
import { ACCESO } from "../../constants/accesos";

export const menuData: MenuItem[] = [
  { id: 'home', label: 'Inicio', icon: 'home', href: '/' },
  {
    id: 'estructura',
    label: 'Estructura Institucional',
    icon: 'account_tree',
    roles: ACCESO.ESTRUCTURA_INSTITUCIONAL,
    subItems: [
      { name: 'Materias', href: '/estructura-institucional/materias' },
      { name: 'Cursos', href: '/estructura-institucional/cursos' },
      { name: 'Orientaciones', href: '/estructura-institucional/orientaciones' },
      { name: 'Aulas', href: '/estructura-institucional/aulas' },
      { name: 'Ciclos Lectivos', href: '/estructura-institucional/ciclos-lectivos' },
    ],
    href: '/estructura-institucional'
  },
  {
    id: 'trayectorias',
    label: 'Trayectorias Estudiantiles',
    icon: 'groups',
    roles: ACCESO.TRAYECTORIAS,
    subItems: [
      { name: 'Estudiantes', href: '/trayectorias-estudiantiles/estudiantes', roles: ACCESO.TRAYECTORIAS_ESTUDIANTES },
      { name: 'Mesas de Examen', href: '/trayectorias-estudiantiles/mesas-examen', roles: ACCESO.TRAYECTORIAS_MESAS_EXAMEN },
    ],
    href: '/trayectorias-estudiantiles'
  },
  {
    id: 'seguimiento',
    label: 'Seguimiento y Evaluación',
    icon: 'checklist',
    roles: ACCESO.SEGUIMIENTO,
    subItems: [
      { name: 'Mis Cursadas', href: '/seguimiento-evaluacion/cursadas', roles: ACCESO.SEGUIMIENTO_CURSADAS },
      { name: 'Mis Cursos', href: '/seguimiento-evaluacion/mis-cursos', roles: ACCESO.SEGUIMIENTO_MIS_CURSOS },
      { name: 'Períodos de Carga', href: '/seguimiento-evaluacion/periodos-carga', roles: ACCESO.SEGUIMIENTO_PERIODOS_CARGA },
      { name: 'Intensificaciones', href: '/seguimiento-evaluacion/intensificaciones', roles: ACCESO.SEGUIMIENTO_INTENSIFICACIONES }
    ],
    href: '/seguimiento-evaluacion'
  },
  {
    id: 'rrhh',
    label: 'Recursos Humanos',
    icon: 'badge',
    roles: ACCESO.RECURSOS_HUMANOS,
    subItems: [
      { name: 'Personal', href: '/recursos-humanos/personal' },
    ],
    href: '/recursos-humanos'
  },
  /*{
    id: 'reportes',
    label: 'Reportes y Estadísticas',
    icon: 'bar_chart',
    roles: ACCESO.REPORTES,
    subItems: [
      { name: 'Boletines', href: '/reportes-estadisticas/boletines' },
      { name: 'Certificados', href: '/reportes-estadisticas/certificados' },
      { name: 'Métricas', href: '/reportes-estadisticas/metricas' },
    ],
    href: '/reportes-estadisticas'
  },*/
  {
    id: 'configuracion',
    label: 'Roles y Usuarios',
    icon: 'settings',
    roles: ACCESO.ROLES_USUARIOS,
    href: '/roles-usuarios'
  },
];

export const topbarProps: Omit<TopbarProps, 'onToggleMenu'> = {
  nombreEscuela: "EES N°7 Che Guevara",
};