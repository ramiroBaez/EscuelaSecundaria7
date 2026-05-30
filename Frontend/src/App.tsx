import './App.css';
import Sidebar, { type MenuItem } from './components/sidebar.tsx';
import PeriodosCarga, { type Periodo } from './components/periodosCarga';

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

const periodosData: Periodo[] = [
  {
    id: 1,
    nombre: "Carga de Calificaciones - 1er Trimestre",
    descripcion: "Habilitado para todos los docentes.",
    tipo: "cierre",
    fechaCierre: "30 de Mayo"
  },
  {
    id: 2,
    nombre: "Asistencia Diaria",
    descripcion: "Carga de inasistencias en curso.",
    tipo: "abierto"
  }
]

function App() {
  return (
    <div className="flex min-h-screen bg-[var(--color-background)]">
      <Sidebar menu={menuData} rol="Administrador" />
      <main className="ml-[360px] flex-1 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/*Por ahora pongo solo mi componente, vayan poniendo los suyos a medida que los tienen */}
          <PeriodosCarga periodos={periodosData} />
        </div>
      </main>
    </div>
  );
}

export default App;