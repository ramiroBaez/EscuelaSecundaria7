import { useState } from 'react';
import './App.css';
import Sidebar, { type MenuItem } from './components/sidebar.tsx';
import PeriodosCarga, { type Periodo } from './components/periodosCarga';
import MetricaCard, { type Metrica } from './components/metricaCard';
import SeccionCard, { type Seccion } from './components/seccionCard';
import AlertasRegularidad from './components/alertasRegularidad.tsx';
import Topbar, { type TopbarProps } from './components/topbar.tsx';

// --- DATOS DE PRUEBA (PROPS) ---  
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
];

const metricasData: Metrica[] = [
  {
    id: 1,
    titulo: "Total Alumnos",
    valor: "1.245",
    icono: "school",
    claseFondo: "bg-primary",
    claseTexto: "text-background",
  },
  {
    id: 2,
    titulo: "Personal Activo",
    valor: 112,
    icono: "badge",
    claseFondo: "bg-secondary-container",
    claseTexto: "text-on-secondary-container",
  },
  {
    id: 3,
    titulo: "Asistencia Promedio",
    valor: "94%",
    icono: "task_alt",
    claseFondo: "bg-secondary-container",
    claseTexto: "text-on-secondary-container",
  },
  {
    id: 4,
    titulo: "Cursos Activos",
    valor: 42,
    icono: "table_rows",
    claseFondo: "bg-surface-container-high",
    claseTexto: "text-on-surface-variant",
  },
];

const seccionesData: Seccion[] = [
  {
    id: 1,
    titulo: "Estructura Institucional",
    descripcion: "Gestiona materias, cursos, divisiones y la configuración de ciclos lectivos.",
    icono: "account_tree"
  },
  {
    id: 2,
    titulo: "Trayectorias Estudiantiles",
    descripcion: "Inscripciones, legajos, estados de alumnos (Regular, Libre) y egresos.",
    icono: "group"
  },
  {
    id: 3,
    titulo: "Seguimiento y Evaluación",
    descripcion: "Carga de calificaciones, control de asistencia y planillas de notas.",
    icono: "checklist"
  },
  {
    id: 4,
    titulo: "Recursos Humanos",
    descripcion: "Gestión de docentes, preceptores, directivos, licencias y asignaciones.",
    icono: "badge"
  },
  {
    id: 5,
    titulo: "Reportes y Estadísticas",
    descripcion: "Emisión de boletines, certificados de alumno regular y métricas de rendimiento.",
    icono: "bar_chart"
  }
];

const topbarProps: Omit<TopbarProps, 'onToggleMenu'> = {
  nombreEscuela: "EES N°7 Che Guevara",
  usuario: "AD",
};

function App() {
  // Estado para controlar la visibilidad de la Sidebar en móviles y tablets
  const [sidebarAbierta, setSidebarAbierta] = useState<boolean>(false);

  return (
    <div className="flex min-h-screen bg-[var(--color-background)]">
      
      <Topbar 
        {...topbarProps} 
        onToggleMenu={() => setSidebarAbierta(prev => !prev)} 
      />
      
      <div className="flex flex-1 pt-16 w-full">
        
        <Sidebar 
          menu={menuData} 
          rol="Administrador" 
          isOpen={sidebarAbierta} 
          onClose={() => setSidebarAbierta(false)} 
        />
        
        <main className="md:ml-[22.5rem] ml-0 w-full flex-1 p-4 md:p-8 flex flex-col gap-8 transition-all duration-300 overflow-x-hidden">

          {/* Encabezado Principal */}
          <div>
            <h1 className="font-headline text-headline-md font-bold text-on-surface">
              Bienvenido al Sistema de Gestión Institucional - EES 7
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              Ciclo Lectivo 2026. Resumen general del estado de la institución.
            </p>
          </div>

          <MetricaCard metricas={metricasData} />

          <div className="flex flex-col gap-4">
            <p className="font-headline text-headline-md font-bold text-on-surface">
              Secciones Principales
            </p>
            <SeccionCard secciones={seccionesData} />
          </div>

          {/* Grid inferior responsivo */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <AlertasRegularidad mas_12_faltas={4} />
            <PeriodosCarga periodos={periodosData} />
          </div>
          
        </main>
      </div>
    </div>
  );
}

export default App;