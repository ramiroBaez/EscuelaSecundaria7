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
    <div className="bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden flex flex-col">

      {/* ── Header ── */}
      <div className="p-md border-b border-outline-variant bg-secondary-container flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm">
          <span className="material-symbols-outlined text-on-secondary-container">
            calendar_clock
          </span>
          <h3 className="font-headline text-headline-md text-on-secondary-container">
            {titulo}
          </h3>
        </div>

        {/* Botón para colapsar/expandir */}
        <button
          onClick={() => setExpandido(prev => !prev)}
          className="text-on-secondary-container hover:opacity-70 transition-opacity cursor-pointer flex items-center"
        >
          <span className="material-symbols-outlined">
            {expandido ? 'expand_less' : 'expand_more'}
          </span>
        </button>
      </div>

      {/* ── Lista ── */}
      {expandido && (
        <ul className="divide-y divide-outline-variant flex-1 bg-background">
          {periodos.map(periodo => (
            <li
              key={periodo.id}
              className="p-md flex justify-between items-center hover:bg-surface-container transition-colors"
            >
              <div>
                <p className="font-label text-label-md text-on-surface">
                  {periodo.nombre}
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {periodo.descripcion}
                </p>
              </div>

              <div className="text-right">
                {periodo.tipo === 'cierre' ? (
                  <>
                    <p className="font-body text-body-sm text-on-surface">
                      Cierra el
                    </p>
                    <p className="font-label text-label-md text-primary">
                      {periodo.fechaCierre}
                    </p>
                  </>
                ) : (
                  <p className="font-label text-label-md text-primary">
                    Abierto
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* ── Footer ── */}
      <div className="p-sm bg-surface-container border-t border-outline-variant text-center">
        <button className="text-primary font-label text-label-md hover:underline cursor-pointer">
          Gestionar períodos
        </button>
      </div>

    </div>
  )
}

export default PeriodosCarga