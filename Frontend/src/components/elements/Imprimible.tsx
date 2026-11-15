import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

/**
 * Contenido que solo se ve al imprimir (`window.print()`). Se monta fuera de `#root` (en el
 * `body`) para que la hoja impresa contenga únicamente este documento, sin el menú, la barra
 * superior ni el resto de la pantalla. Los estilos `@media print` están en `assets/App.css`.
 */
function Imprimible({ children }: { children: ReactNode }) {
  return createPortal(<div className="solo-impresion">{children}</div>, document.body);
}

export default Imprimible;
