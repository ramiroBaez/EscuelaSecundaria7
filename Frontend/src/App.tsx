import { Routes, Route } from 'react-router-dom';
import './assets/App.css';
import Layout from './components/layout/layout';
import Home from './pages/home';

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </Layout>
  );
}
export default App;