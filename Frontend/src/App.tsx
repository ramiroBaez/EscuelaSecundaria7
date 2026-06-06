import { Routes, Route } from 'react-router-dom';
import './assets/App.css';
import Layout from './components/layout/layout.tsx';
import Home from './pages/Home.tsx';
import Reportes from './pages/Reportes.tsx';
import Seguimiento from './pages/Seguimiento.tsx';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/reportes-estadisticas" element={<Reportes />} />
        <Route path="/seguimiento-evaluacion" element={<Seguimiento />} />
      </Routes>
    </Layout>
  );
}
export default App;