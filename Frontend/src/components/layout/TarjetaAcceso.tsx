import type { ReactNode } from 'react';
import LogoEscuela from '../elements/LogoEscuela';

/** Marco de las pantallas públicas de cuenta (olvidé y restablecer la contraseña). */
function TarjetaAcceso({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-container flex items-center justify-center p-4 sm:p-6">
      <main className="w-full max-w-[28rem] bg-background rounded-2xl border border-outline-variant shadow-md p-6 sm:p-10 flex flex-col gap-6">
        <div className="flex items-center gap-2 text-primary">
          <LogoEscuela className="h-8 w-8 shrink-0" />
          <span className="font-headline text-sm">Esc. de Educ. Secundaria N°7</span>
        </div>
        <h1 className="font-headline text-headline-md font-bold text-on-surface">{titulo}</h1>
        {children}
      </main>
    </div>
  );
}

export default TarjetaAcceso;
