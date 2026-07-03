import { useState } from 'react';

interface SeccionInfoProps {
  icono: string;
  titulo: string;
  children: React.ReactNode;
}

function SeccionInfo({ icono, titulo, children }: SeccionInfoProps) {
  const [expandido, setExpandido] = useState(true);

  return (
    <div className="bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setExpandido(prev => !prev)}
        className="w-full flex items-center justify-between gap-sm px-6 py-4 border-b border-outline-variant bg-surface-container cursor-pointer hover:opacity-90 transition-opacity"
        aria-expanded={expandido}
      >
        <div className="flex items-center gap-sm">
          <span className="material-symbols-outlined text-primary text-[1.5rem]">{icono}</span>
          <h2 className="font-label text-label-md font-bold text-on-surface">{titulo}</h2>
        </div>
        <span
          className={`material-symbols-outlined text-on-surface-variant text-[1.5rem] transition-transform duration-300 ease-in-out ${
            expandido ? 'rotate-180' : ''
          }`}
        >
          expand_more
        </span>
      </button>

      <div
        className={`grid transition-all duration-300 ease-in-out ${
          expandido ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="p-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default SeccionInfo;
