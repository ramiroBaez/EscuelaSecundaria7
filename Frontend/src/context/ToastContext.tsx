import { useState, useRef, useEffect, type ReactNode } from 'react';
import { TOAST } from '../constants/toastMessages';
import { ToastContext } from '../hooks/useToast';

type TipoToast = 'exito' | 'error';

export function ToastProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible]   = useState(false);
  const [fadeOut, setFadeOut]   = useState(false);
  const [mensaje, setMensaje]   = useState<string>(TOAST.CAMBIOS_GUARDADOS);
  const [tipo, setTipo]         = useState<TipoToast>('exito');
  // Ref para guardar los IDs de los timers y poder cancelarlos si el toast
  // se dispara de nuevo antes de que termine la animación anterior.
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Limpieza al desmontar (por buenas prácticas, aunque el Provider vive toda la sesión)
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const mostrar = (msg: string, tipoToast: TipoToast) => {
    // Cancelar cualquier ciclo anterior en curso
    timers.current.forEach(clearTimeout);

    setMensaje(msg);
    setTipo(tipoToast);
    setFadeOut(false);
    setVisible(true);

    // Un error se lee más despacio: dura más que un aviso de éxito.
    const visibleMs = tipoToast === 'error' ? 4000 : 1200;
    const t1 = setTimeout(() => setFadeOut(true), visibleMs);
    const t2 = setTimeout(() => { setVisible(false); setFadeOut(false); }, visibleMs + 1000);
    timers.current = [t1, t2];
  };

  const mostrarToast = (msg: string = TOAST.CAMBIOS_GUARDADOS) => mostrar(msg, 'exito');
  const mostrarError = (msg: string) => mostrar(msg, 'error');

  return (
    <ToastContext.Provider value={{ mostrarToast, mostrarError }}>
      {children}

      {/* ── Toast ── (la región `aria-live` va siempre montada para que los lectores de pantalla anuncien los cambios) */}
      <div
        role={tipo === 'error' ? 'alert' : 'status'}
        aria-live={tipo === 'error' ? 'assertive' : 'polite'}
        className="fixed top-5 left-1/2 -translate-x-1/2 z-[9999] max-w-[calc(100vw-2rem)] pointer-events-none"
      >
        {visible && (
          <div
            style={{
              opacity:    fadeOut ? 0 : 1,
              transition: fadeOut ? 'opacity 1s ease' : 'opacity 0.15s ease',
            }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl backdrop-blur-md border shadow-md font-body text-body-sm ${
              tipo === 'error'
                ? 'bg-error-container/90 border-error text-on-error-container'
                : 'bg-background/75 border-outline-variant text-on-surface'
            }`}
          >
            <span className={`material-symbols-outlined text-[1.1rem] shrink-0 ${tipo === 'error' ? 'text-error' : 'text-primary'}`}>
              {tipo === 'error' ? 'error' : 'check_circle'}
            </span>
            <span className="min-w-0 break-words">{mensaje}</span>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
