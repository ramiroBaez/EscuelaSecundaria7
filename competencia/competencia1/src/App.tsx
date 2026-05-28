import { useState, useEffect } from 'react';
import './App.css';

import pou_normal from './assets/pou_normal.png';
import pou_hambre from './assets/pou_hambre.png';
import pou_comiendo from './assets/pou_comiendo.png';
import pou_muerto from './assets/pou_muerto.png';

import pou_comiendo_sonido from './assets/pou_comiendo_sonido.mp3';
import pou_no_sonido from './assets/pou_no_sonido.mp3';

interface PouProps {
  nombre?: string;             
  velocidadMetabolismo?: number; 
}

function Pou({ nombre, velocidadMetabolismo}: PouProps) {

  const [hambre, setHambre] = useState<number>(100);
  const [comiendo, setComiendo] = useState<boolean>(false);
  const corazones ="❤❤❤❤❤❤❤❤❤❤";

  const sonido_comer = new Audio(pou_comiendo_sonido);
  const sonido_no = new Audio( pou_no_sonido);

  useEffect(() => {

    const intervalo = setInterval(() => {

      setHambre((hambreActual) => {
        const nuevoHambre = hambreActual - 10;

        return nuevoHambre < 0 ? 0 : nuevoHambre;
      });

    }, velocidadMetabolismo * 100 / hambre);
    
    return () => clearInterval(intervalo);

  }, []);

  function comer() {

    if (hambre < 95 && hambre > 0){
      sonido_comer.play();

      setHambre(hambre+5);

      setComiendo(true);

      setTimeout(() => {
        setComiendo(false);
      }, 1000);
    }

    if (hambre >= 95) {
      sonido_no.play();
    }
  }

  function revivir() {
    if (hambre <= 0){
      setHambre(100);
    }
  }
  
  let imagen = pou_normal;


  if (hambre <= 60) {
    imagen = pou_hambre;
  }

  if (hambre <= 0) {
    imagen = pou_muerto;
  }

  if (comiendo) {
    imagen = pou_comiendo;
  }

  return (
    <>
    <div style={{ textAlign: 'center', margin: '20px' }}>
      <h2>{nombre}</h2> 
      
      <img
        onClick={comer}
        src={imagen}
        alt={nombre}
        style={{ cursor: hambre > 0 ? 'pointer' : 'not-allowed' }}
        height="500px"
      />
      <p className="corazones">
        {corazones.slice(0,(hambre / 10))}
      </p>

      <button style={{ cursor: hambre > 0 ? 'not-allowed' : 'pointer' }} onClick={revivir}>Revivir</button>
    </div>
    </>
  );
}

function App() {

  return (
    <>
    <div style={{ display: 'flex', justifyContent: 'center', flexDirection: 'column'}}>
      <Pou nombre="Pou Clásico" velocidadMetabolismo={3000} />
      <Pou nombre="Pou Glotón (Modo Difícil)" velocidadMetabolismo={1000} />
    </div>
    </>
  );
}

export default App;