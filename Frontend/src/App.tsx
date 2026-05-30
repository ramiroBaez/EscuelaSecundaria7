import './App.css'; 
import Sidebar, {type MenuItem} from './sidebar.tsx'; 

// --- PROPS ---
const menuData: MenuItem[] = [
  { id: 'home', label: 'Inicio', icon: 'dashboard', href: '#' },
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
    icon: 'grading',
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
    icon: 'analytics',
    subItems: [
      { name: 'Boletines', href: '#' },
      { name: 'Certificados', href: '#' },
      { name: 'Métricas', href: '#' },
    ],
  },
  {
    id: 'configuracion',
    label: 'Configuración',
    icon: 'settings',
    subItems: [
      { name: 'Usuarios', href: '#' },
      { name: 'Permisos', href: '#' },
    ],
  },
];

function App() {
  return (
      <Sidebar menu={menuData} rol="Administrador" />
  );
}

export default App;