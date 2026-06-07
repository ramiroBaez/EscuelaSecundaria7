import { Routes, Route } from 'react-router-dom';
import './assets/App.css';
import Layout from './components/layout/layout.tsx';
import Home from './pages/Home.tsx';
import Reportes from './pages/Reportes.tsx';
import Seguimiento from './pages/Seguimiento.tsx';
import Trayectorias from './pages/Trayectorias.tsx';
import RolesYUsuarios from './pages/RolesYUsuarios';
import RecursosHumanos from './pages/RecursosHumanos';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/reportes-estadisticas" element={<Reportes />} />
        <Route path="/seguimiento-evaluacion" element={<Seguimiento />} />
        <Route path="/trayectorias-estudiantiles" element={<Trayectorias />} />
        <Route path="/roles-usuarios" element={<RolesYUsuarios />} />
        <Route path="/recursos-humanos" element={<RecursosHumanos />} />
      </Routes>
    </Layout>
  );
}
export default App;