import { Routes, Route } from 'react-router-dom';
import './assets/App.css';
import Layout from './components/layout/layout.tsx';
import PrivateRoute, { RutaPublica } from './components/layout/PrivateRoute.tsx';
import Home from './pages/Home.tsx';
import Reportes from './pages/Reportes.tsx';
import ReporteBoletines from './pages/ReporteBoletines.tsx';
import ReporteCertificados from './pages/ReporteCertificados.tsx';
import ReporteMetricas from './pages/ReporteMetricas.tsx';
import Seguimiento from './pages/Seguimiento.tsx';
import Trayectorias from './pages/Trayectorias.tsx';
import RolesYUsuarios from './pages/RolesYUsuarios';
import RecursosHumanos from './pages/RecursosHumanos';
import EstructuraInstitucional from './pages/EstructuraInstitucional';
import GestionEstudiantes from './pages/GestionEstudiantes';
import DetalleEstudiante from './pages/DetalleEstudiante';
import GestionOrientaciones from './pages/GestionOrientaciones';
import GestionMaterias from './pages/GestionMaterias';
import GestionCursos from './pages/GestionCursos';
import CursadasCurso from './pages/CursadasCurso';
import MatriculadosCurso from './pages/MatriculadosCurso';
import DetalleMatriculadoCurso from './pages/DetalleMatriculadoCurso';
import TotalizadoraCurso from './pages/TotalizadoraCurso';
import MisCursos from './pages/MisCursos';
import DetalleMiCurso from './pages/DetalleMiCurso';
import DetalleEstudianteMiCurso from './pages/DetalleEstudianteMiCurso';
import PasarListaCurso from './pages/PasarListaCurso';
import GestionCursadas from './pages/GestionCursadas';
import GestionInscripcionesCursada from './pages/GestionInscripcionesCursada';
import InscriptosCursada from './pages/InscriptosCursada';
import Intensificaciones from './pages/Intensificaciones';
import GestionAulas from './pages/GestionAulas';
import GestionCiclosLectivos from './pages/GestionCiclosLectivos';
import GestionPersonal from './pages/GestionPersonal';
import DetallePersonal from './pages/DetallePersonal';
import GestionMesasExamen from './pages/GestionMesasExamen';
import InscriptosMesaExamen from './pages/InscriptosMesaExamen';
import GestionPeriodosCarga from './pages/GestionPeriodosCarga';
import MiPerfil from './pages/MiPerfil';
import SinPermiso from './pages/SinPermiso.tsx';
import NoEncontrada from './pages/NoEncontrada.tsx';
import Login from './pages/Login.tsx';
import OlvideContrasenia from './pages/OlvideContrasenia';
import RestablecerContrasenia from './pages/RestablecerContrasenia';
import { TemaProvider } from './context/TemaContext';
import { TamanioTextoProvider } from './context/TamanioTextoContext';
import { BusquedaProvider } from './context/BusquedaContext';
import { ToastProvider } from './context/ToastContext';
import { CicloLectivoProvider } from './context/CicloLectivoContext';
import { AuthProvider } from './context/AuthContext';
import { ACCESO } from './constants/accesos';

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<RutaPublica><Login /></RutaPublica>} />
      <Route path="/olvide-contrasenia" element={<RutaPublica><OlvideContrasenia /></RutaPublica>} />
      {/* Sin guarda: el enlace del correo tiene que abrir aunque haya una sesión iniciada. */}
      <Route path="/restablecer-contrasenia" element={<RestablecerContrasenia />} />

      {/* Layout Route: exige sesión (sin restricción de rol) y monta el chrome (Topbar/Sidebar). */}
      <Route element={<PrivateRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/mi-perfil" element={<MiPerfil />} />
          <Route path="/sin-permiso" element={<SinPermiso />} />
          <Route path="*" element={<NoEncontrada />} />

          <Route element={<PrivateRoute roles={ACCESO.REPORTES} />}>
            <Route path="/reportes-estadisticas" element={<Reportes />} />
            <Route path="/reportes-estadisticas/boletines" element={<ReporteBoletines />} />
            <Route path="/reportes-estadisticas/certificados" element={<ReporteCertificados />} />
            <Route path="/reportes-estadisticas/metricas" element={<ReporteMetricas />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.SEGUIMIENTO} />}>
            <Route path="/seguimiento-evaluacion" element={<Seguimiento />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.TRAYECTORIAS} />}>
            <Route path="/trayectorias-estudiantiles" element={<Trayectorias />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.ROLES_USUARIOS} />}>
            <Route path="/roles-usuarios" element={<RolesYUsuarios />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.RECURSOS_HUMANOS} />}>
            <Route path="/recursos-humanos" element={<RecursosHumanos />} />
            <Route path="/recursos-humanos/personal" element={<GestionPersonal />} />
            <Route path="/recursos-humanos/personal/:id" element={<DetallePersonal />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.ESTRUCTURA_INSTITUCIONAL} />}>
            <Route path="/estructura-institucional" element={<EstructuraInstitucional />} />
            <Route path="/estructura-institucional/orientaciones" element={<GestionOrientaciones />} />
            <Route path="/estructura-institucional/materias" element={<GestionMaterias />} />
            <Route path="/estructura-institucional/cursos" element={<GestionCursos />} />
            <Route path="/estructura-institucional/cursos/:id/cursadas" element={<CursadasCurso />} />
            <Route path="/estructura-institucional/cursos/:id/matriculados" element={<MatriculadosCurso />} />
            <Route path="/estructura-institucional/cursos/:id/totalizadora" element={<TotalizadoraCurso />} />
            <Route path="/estructura-institucional/cursos/:cursoId/matriculados/:id" element={<DetalleMatriculadoCurso />} />
            <Route path="/estructura-institucional/cursos/:cursoId/cursadas/:cursadaId/inscripciones" element={<GestionInscripcionesCursada />} />
            <Route path="/estructura-institucional/aulas" element={<GestionAulas />} />
            <Route path="/estructura-institucional/ciclos-lectivos" element={<GestionCiclosLectivos />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.TRAYECTORIAS_ESTUDIANTES} />}>
            <Route path="/trayectorias-estudiantiles/estudiantes" element={<GestionEstudiantes />} />
            <Route path="/trayectorias-estudiantiles/estudiantes/:id" element={<DetalleEstudiante />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.TRAYECTORIAS_MESAS_EXAMEN} />}>
            <Route path="/trayectorias-estudiantiles/mesas-examen" element={<GestionMesasExamen />} />
            <Route path="/trayectorias-estudiantiles/mesas-examen/:id" element={<InscriptosMesaExamen />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.SEGUIMIENTO_CURSADAS} />}>
            <Route path="/seguimiento-evaluacion/cursadas" element={<GestionCursadas />} />
            <Route path="/seguimiento-evaluacion/cursadas/:cursadaId/inscriptos" element={<InscriptosCursada />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.SEGUIMIENTO_INTENSIFICACIONES} />}>
            <Route path="/seguimiento-evaluacion/intensificaciones" element={<Intensificaciones />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.SEGUIMIENTO_PERIODOS_CARGA} />}>
            <Route path="/seguimiento-evaluacion/periodos-carga" element={<GestionPeriodosCarga />} />
          </Route>

          <Route element={<PrivateRoute roles={ACCESO.SEGUIMIENTO_MIS_CURSOS} />}>
            <Route path="/seguimiento-evaluacion/mis-cursos" element={<MisCursos />} />
            <Route path="/seguimiento-evaluacion/mis-cursos/:id" element={<DetalleMiCurso />} />
            <Route path="/seguimiento-evaluacion/mis-cursos/:cursoId/estudiantes/:id" element={<DetalleEstudianteMiCurso />} />
            <Route path="/seguimiento-evaluacion/mis-cursos/:id/pasar-lista" element={<PasarListaCurso />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <TemaProvider>
    <TamanioTextoProvider>
    <ToastProvider>
    <BusquedaProvider>
    <AuthProvider>
    <CicloLectivoProvider>
      <AppRoutes />
    </CicloLectivoProvider>
    </AuthProvider>
    </BusquedaProvider>
    </ToastProvider>
    </TamanioTextoProvider>
    </TemaProvider>
  );
}

export default App;
