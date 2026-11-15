import { useRef, useState } from 'react';

/**
 * Envuelve una acción asíncrona (guardar, eliminar) para que no se ejecute dos veces a la vez:
 * un doble clic en "Guardar" mandaría dos POST y crearía el registro duplicado. Mientras la
 * acción está en curso `enCurso` es `true` (para deshabilitar el botón) y los clics extra se
 * ignoran. Se usa una ref además del estado porque dos clics pueden llegar antes del re-render.
 */
export function useAccionUnica(accion: () => unknown) {
  const [enCurso, setEnCurso] = useState(false);
  const bloqueada = useRef(false);

  const ejecutar = async () => {
    if (bloqueada.current) return;
    bloqueada.current = true;
    setEnCurso(true);
    try {
      await accion();
    } finally {
      bloqueada.current = false;
      setEnCurso(false);
    }
  };

  return { enCurso, ejecutar };
}
