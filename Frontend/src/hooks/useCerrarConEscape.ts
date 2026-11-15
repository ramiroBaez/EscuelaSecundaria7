import { useEffect } from 'react';

/** Cierra un diálogo al apretar Esc (los modales se montan solo mientras están abiertos). */
export function useCerrarConEscape(cerrar: () => void) {
  useEffect(() => {
    const alApretar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    document.addEventListener('keydown', alApretar);
    return () => document.removeEventListener('keydown', alApretar);
  }, [cerrar]);
}
