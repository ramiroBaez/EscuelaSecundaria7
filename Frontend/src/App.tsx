import { Routes, Route } from 'react-router-dom';
import './assets/App.css';
import Layout from './components/layout/layout.tsx';
import Home from './pages/Home.tsx';
import Reportes from './pages/Reportes.tsx';
import RolesYUsuarios from './pages/RolesYUsuarios';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/reportes-estadisticas" element={<Reportes />} />
        <Route path="/roles-usuarios" element={<RolesYUsuarios />} />
      </Routes>
    </Layout>
  );
}
export default App;