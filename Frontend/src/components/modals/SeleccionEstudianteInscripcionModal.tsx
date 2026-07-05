import { useState, useRef, useEffect } from 'react';
import type { EstudianteListado } from '../../types/EstudianteListado';
import type { TipoInscripcion } from '../../types/Inscripcion';
import { TIPOS_INSCRIPCION_OPCIONES } from '../../constants/inscripcionForm';
import { normalizarBusqueda as norm } from '../../constants/normalizarTexto';
import EstadoBadge from '../elements/EstadoBadge';

interface EstudianteConDisponibilidad {
  estudiante: EstudianteListado;
  // Motivo por el que no puede inscribirse a esta cursada; undefined si puede.
  motivo?: string;
}

interface SeleccionEstudianteInscripcionModalProps {
  estudiantes: EstudianteConDisponibilidad[];
  onClose: () => void;
  onInscribirSeleccionados: (seleccion: { legajo: number; tipo: TipoInscripcion }[]) => void;
}

interface SelectTipoInscripcionProps {
  valor: TipoInscripcion;
  onSelect: (valor: TipoInscripcion) => void;
}

// Select del tipo de inscripción — mismo dropdown que se usa en el resto de la app
// (ver el campo "Tipo" de CursadaModal), montado por fila cuando se activa la inscripción.
function SelectTipoInscripcion({ valor, onSelect }: SelectTipoInscripcionProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative w-44">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        style={{ backgroundColor: 'var(--background)' }}
        className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-outline-variant font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 cursor-pointer"
      >
        <span style={{ color: 'var(--on-surface)' }}>{valor}</span>
        <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
          expand_more
        </span>
      </button>

      <div
        className={`absolute z-20 left-0 right-0 mt-1 bg-background border border-outline-variant rounded-lg shadow-md transition-opacity duration-150 ease-in-out ${
          open ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
        }`}
      >
        <ul className="max-h-48 overflow-y-auto scrollbar-custom">
          {TIPOS_INSCRIPCION_OPCIONES.map(t => (
            <li key={t}>
              <button
                type="button"
                onClick={() => { onSelect(t); setOpen(false); }}
                className={`w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 cursor-pointer ${
                  valor === t ? 'bg-secondary-container text-on-secondary-container font-semibold' : 'text-on-surface hover:bg-surface-container-high'
                }`}
              >
                {t}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function SeleccionEstudianteInscripcionModal({
  estudiantes,
  onClose,
  onInscribirSeleccionados,
}: SeleccionEstudianteInscripcionModalProps) {
  const [busqueda, setBusqueda] = useState('');
  // Un estudiante solo queda "seleccionado" para la inscripción masiva cuando se
  // toca su ícono de inscribir (lo que muestra el select acá abajo); mientras no
  // se toque, no forma parte del lote y no se inscribe.
  const [activos, setActivos] = useState<Record<number, TipoInscripcion>>({});

  const busquedaActiva = busqueda.trim() !== '';
  const coincideBusqueda = ({ estudiante }: EstudianteConDisponibilidad) =>
    norm(`${estudiante.apellido} ${estudiante.nombre}`).includes(norm(busqueda));

  // Sin una búsqueda activa se listan solo los que pueden inscribirse (comportamiento por
  // defecto). Al buscar a alguien puntualmente, también aparece si no cumple los requisitos
  // para esta cursada, pero atenuado y con el motivo, en vez de parecer que no existe.
  const visibles = estudiantes.filter(e => coincideBusqueda(e) && (busquedaActiva || e.motivo === undefined));
  const elegibles = estudiantes.filter(e => e.motivo === undefined);
  const cantidadSeleccionados = Object.keys(activos).length;

  const activarInscripcion = (legajo: number) => {
    setActivos(prev => ({ ...prev, [legajo]: 'Normal' }));
  };

  const cancelarInscripcion = (legajo: number) => {
    setActivos(prev => {
      const resto = { ...prev };
      delete resto[legajo];
      return resto;
    });
  };

  const cambiarTipo = (legajo: number, tipo: TipoInscripcion) => {
    setActivos(prev => ({ ...prev, [legajo]: tipo }));
  };

  const handleInscribirSeleccionados = () => {
    if (cantidadSeleccionados === 0) return;
    onInscribirSeleccionados(Object.entries(activos).map(([legajo, tipo]) => ({ legajo: Number(legajo), tipo })));
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 cursor-not-allowed">
      <div className="bg-background rounded-xl border border-outline-variant shadow-md w-full max-w-4xl h-[90vh] flex flex-col cursor-auto">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4 shrink-0">
          <div>
            <h2 className="font-headline text-headline-md font-bold text-on-surface">
              Seleccionar Estudiantes
            </h2>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Buscador + acción masiva */}
        <div className="px-6 pt-5 flex items-center justify-between gap-4 flex-wrap shrink-0">
          <div style={{ position: 'relative', width: '100%', maxWidth: '360px' }}>
            <span
              className="material-symbols-outlined"
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                fontSize: '20px',
                color: 'var(--on-surface-variant)',
                lineHeight: 1,
              }}
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre o apellido..."
              style={{
                display: 'block',
                width: '100%',
                boxSizing: 'border-box',
                paddingTop: '8px',
                paddingBottom: '8px',
                paddingLeft: '44px',
                paddingRight: '16px',
                color: 'var(--on-surface)',
                backgroundColor: 'var(--surface-container)',
                border: '1px solid var(--outline-variant)',
                borderRadius: '12px',
                fontSize: '14px',
                fontFamily: 'inherit',
                outline: 'none',
              }}
            />
          </div>
          <button
            onClick={handleInscribirSeleccionados}
            disabled={cantidadSeleccionados === 0}
            className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[1.25rem]">how_to_reg</span>
            Inscribir Seleccionados
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto scrollbar-custom flex-1">
          {elegibles.length === 0 && !busquedaActiva ? (
            <div className="bg-surface-container rounded-xl border border-outline-variant px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
              No hay estudiantes disponibles para inscribir a esta cursada.
            </div>
          ) : visibles.length === 0 ? (
            <div className="bg-surface-container rounded-xl border border-outline-variant px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
              No se encontraron estudiantes que coincidan con la búsqueda.
            </div>
          ) : (
            <>
              {/* Vista escritorio: tabla */}
              <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                <table className="w-full table-fixed">
                  <thead>
                    <tr className="bg-surface-container border-b border-outline-variant">
                      <th className="w-[35%] text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estudiante</th>
                      <th className="w-[12%] text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Legajo</th>
                      <th className="w-[23%] text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                      {/* Ancho fijo (no auto, dado table-fixed) que ya contempla el estado activo de la
                          fila (select + botón cerrar): así ninguna fila reacomoda la columna al activarse. */}
                      <th className="w-[30%] text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {visibles.map(({ estudiante: est, motivo }) => {
                      const activo = activos[est.legajo];
                      return (
                        <tr
                          key={est.legajo}
                          className={`transition-colors duration-150 ${motivo ? 'opacity-50' : 'hover:bg-surface-container-high'}`}
                        >
                          <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium">
                            <span className="whitespace-nowrap">{est.apellido}, {est.nombre}</span>
                            {motivo && (
                              <span className="block font-normal text-xs text-on-surface-variant mt-0.5">{motivo}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{est.legajo}</td>
                          <td className="px-4 py-3">
                            <EstadoBadge estado={est.estado} />
                          </td>
                          <td className="px-4 py-3">
                            {motivo ? (
                              <div className="flex justify-end">
                                <span className="p-1.5 rounded-lg text-on-surface-variant/50 cursor-not-allowed" title={motivo}>
                                  <span className="material-symbols-outlined text-[1.25rem] block leading-none">block</span>
                                </span>
                              </div>
                            ) : activo === undefined ? (
                              <div className="flex justify-end">
                                <button
                                  onClick={() => activarInscripcion(est.legajo)}
                                  className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
                                  title="Inscribir"
                                >
                                  <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end gap-1.5">
                                <SelectTipoInscripcion
                                  valor={activo}
                                  onSelect={(tipo) => cambiarTipo(est.legajo, tipo)}
                                />
                                <button
                                  onClick={() => cancelarInscripcion(est.legajo)}
                                  className="cursor-pointer p-0.5 rounded text-on-surface-variant hover:text-error transition-colors duration-150"
                                  title="Cancelar inscripción"
                                >
                                  <span className="material-symbols-outlined text-[0.9rem] leading-none">close</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>

              {/* Vista mobile/tablet: cards */}
              <div className="lg:hidden flex flex-col gap-3">
                {visibles.map(({ estudiante: est, motivo }) => {
                  const activo = activos[est.legajo];
                  return (
                    <div
                      key={est.legajo}
                      className={`bg-background rounded-xl border border-outline-variant shadow-sm p-4 flex flex-col gap-3 ${motivo ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <p className="font-body text-body-sm text-on-surface font-medium">{est.apellido}, {est.nombre}</p>
                          <p className="font-body text-xs text-on-surface-variant mt-0.5">Legajo {est.legajo}</p>
                          <div className="mt-1.5">
                            <EstadoBadge estado={est.estado} />
                          </div>
                          {motivo && (
                            <p className="font-body text-xs text-on-surface-variant mt-1.5">{motivo}</p>
                          )}
                        </div>
                        {!motivo && activo === undefined && (
                          <button
                            onClick={() => activarInscripcion(est.legajo)}
                            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150 shrink-0"
                            title="Inscribir"
                          >
                            <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
                          </button>
                        )}
                      </div>
                      {!motivo && activo !== undefined && (
                        <div className="border-t border-outline-variant pt-3 flex items-center gap-1.5">
                          <SelectTipoInscripcion
                            valor={activo}
                            onSelect={(tipo) => cambiarTipo(est.legajo, tipo)}
                          />
                          <button
                            onClick={() => cancelarInscripcion(est.legajo)}
                            className="cursor-pointer p-0.5 rounded text-on-surface-variant hover:text-error transition-colors duration-150"
                            title="Cancelar inscripción"
                          >
                            <span className="material-symbols-outlined text-[0.9rem] leading-none">close</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
}

export default SeleccionEstudianteInscripcionModal;
