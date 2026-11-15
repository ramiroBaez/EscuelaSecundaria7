import { createContext, useContext } from 'react';

export interface ToastContextType {
  /** Aviso de éxito (ícono de check). */
  mostrarToast: (mensaje?: string) => void;
  /** Aviso de error (ícono de advertencia, color de error). */
  mostrarError: (mensaje: string) => void;
}

export const ToastContext = createContext<ToastContextType | null>(null);

export function useToast(): ToastContextType {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>');
  return ctx;
}
