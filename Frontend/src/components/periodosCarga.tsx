import { useState } from 'react'

export interface Periodo {
  id: number;
  nombre: string;
  descripcion: string;
  tipo: 'cierre' | 'abierto';
  fechaCierre?: string;
}

// Props que recibe el componente desde afuera
export interface PeriodosCargaProps {
  periodos: Periodo[];
  titulo?: string;
}

function PeriodosCarga({ periodos, titulo = "Períodos de Carga Activos" }: PeriodosCargaProps) {
  const [expandido, setExpandido] = useState(true)

  return (
    <div className="bg-[var(--color-surface-container-lowest)] rounded-xl border border-[var(--color-outline-variant)] shadow-sm overflow-hidden flex flex-col">

      {/* ── Header ── */}
      <div className="p-md border-b border-[var(--color-outline-variant)] bg-[var(--color-secondary-container)] flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm">
          <span className="material-symbols-outlined text-[var(--color-on-secondary-container)]">
            calendar_clock
          </span>
          <h3 className="font-headline-md text-headline-md text-[var(--color-on-secondary-container)]">
            {titulo}
          </h3>
        </div>

        {/* Botón para colapsar/expandir*/}
        <button
          onClick={() => setExpandido(prev => !prev)}
          className="text-[var(--color-on-secondary-container)] hover:opacity-70 transition-opacity"
        >
          <span className="material-symbols-outlined">
            {expandido ? 'expand_less' : 'expand_more'}
          </span>
        </button>
      </div>

      {/* ── Lista — solo se muestra si expandido es true ── */}
      {expandido && (
        <ul className="divide-y divide-[var(--color-outline-variant)] flex-1 bg-[var(--color-surface-container-lowest)]">
          {periodos.map(periodo => (
            <li
              key={periodo.id}
              className="p-md flex justify-between items-center hover:bg-[var(--color-surface-bright)] transition-colors"
            >
              <div>
                <p className="font-label-md text-label-md text-[var(--color-on-surface)]">
                  {periodo.nombre}
                </p>
                <p className="font-body-sm text-body-sm text-[var(--color-on-surface-variant)]">
                  {periodo.descripcion}
                </p>
              </div>

              <div className="text-right">
                {periodo.tipo === 'cierre' ? (
                  <>
                    <p className="font-label-sm text-label-sm text-[var(--color-on-surface)]">
                      Cierra el
                    </p>
                    <p className="font-label-md text-label-md text-[var(--color-secondary)]">
                      {periodo.fechaCierre}
                    </p>
                  </>
                ) : (
                  <p className="font-label-md text-label-md text-[var(--color-secondary)]">
                    Abierto
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* ── Footer ── */}
      <div className="p-sm bg-[var(--color-surface-container-low)] border-t border-[var(--color-outline-variant)] text-center">
        <button className="text-[var(--color-primary)] font-label-md text-label-md hover:underline">
          Gestionar períodos
        </button>
      </div>

    </div>
  )
}

export default PeriodosCarga