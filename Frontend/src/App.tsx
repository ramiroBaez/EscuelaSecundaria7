import { Routes, Route } from 'react-router-dom';
import './assets/App.css';
import Layout from './components/layout/layout.tsx';
import Home from './pages/Home.tsx';
import Reportes from './pages/Reportes.tsx';
import Seguimiento from './pages/Seguimiento.tsx';
import Trayectorias from './pages/Trayectorias.tsx';
import RolesYUsuarios from './pages/RolesYUsuarios';
import RecursosHumanos from './pages/RecursosHumanos';
import EstructuraInstitucional from './pages/EstructuraInstitucional';
import Login from './pages/Login.tsx';

function App() {
  return (
    <Routes>
      {/* Ruta pública, sin sidebar ni topbar */}
      <Route path="/login" element={<Login />} />

      {/* Todo lo demás se renderiza dentro del Layout */}
      <Route
        path="/*"
        element={
          <Layout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/reportes-estadisticas" element={<Reportes />} />
              <Route path="/seguimiento-evaluacion" element={<Seguimiento />} />
              <Route path="/trayectorias-estudiantiles" element={<Trayectorias />} />
              <Route path="/roles-usuarios" element={<RolesYUsuarios />} />
              <Route path="/recursos-humanos" element={<RecursosHumanos />} />
              <Route path="/estructura-institucional" element={<EstructuraInstitucional />} />
            </Routes>
          </Layout>
        }
      />
    </Routes>
  );
}

export default App;
