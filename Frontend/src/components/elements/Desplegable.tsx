import {
  useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ReactNode, type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { normalizarBusqueda } from '../../constants/normalizarTexto';
import type { OpcionDesplegable } from './desplegableOpciones';

// ─────────────────────────────────────────────────────────────────────────────
// Desplegable: botón + lista de opciones que NO se recorta dentro de modales ni tablas.
//
// La lista se monta en un portal a <body> con `position: fixed`, calculada desde el botón
// (mismo patrón que ya usaban InscriptosCursada y DetalleEstudianteMiCurso). Así el
// `overflow` del cuerpo del modal no la corta ni agrega scroll de más. Mientras está
// cerrada no existe en el DOM. Sube o baja según el espacio disponible, tiene su propio
// scroll (`max-h`) y se cierra al tocar afuera, con Esc o al hacer scroll del contenedor.
//
// Variantes: `Desplegable` (simple, con buscador opcional), `Combobox` (input que filtra) y
// `DesplegableMultiple`.
// `ListaFlotante` es la pieza común, por si un campo necesita otro disparador (ej. un input).
// ─────────────────────────────────────────────────────────────────────────────

const ALTURA_MAXIMA_LISTA = 240;
const SEPARACION = 4;
const MARGEN_VENTANA = 8;

interface PosicionLista {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

function calcularPosicion(ancla: HTMLElement): PosicionLista {
  const rect = ancla.getBoundingClientRect();
  const abajo = window.innerHeight - rect.bottom - MARGEN_VENTANA - SEPARACION;
  const arriba = rect.top - MARGEN_VENTANA - SEPARACION;
  // Abre hacia abajo salvo que no entre una lista razonable y haya más lugar arriba.
  const haciaArriba = abajo < Math.min(ALTURA_MAXIMA_LISTA, 160) && arriba > abajo;
  const maxHeight = Math.max(96, Math.min(ALTURA_MAXIMA_LISTA, haciaArriba ? arriba : abajo));
  return haciaArriba
    ? { left: rect.left, width: rect.width, bottom: window.innerHeight - rect.top + SEPARACION, maxHeight }
    : { left: rect.left, width: rect.width, top: rect.bottom + SEPARACION, maxHeight };
}

interface ListaFlotanteProps {
  abierta: boolean;
  /** Elemento del que cuelga la lista (botón o contenedor del input). */
  anclaRef: RefObject<HTMLElement | null>;
  onCerrar: () => void;
  id?: string;
  multiseleccion?: boolean;
  children: ReactNode;
}

export function ListaFlotante({ abierta, anclaRef, onCerrar, id, multiseleccion, children }: ListaFlotanteProps) {
  const listaRef = useRef<HTMLDivElement>(null);
  const [posicion, setPosicion] = useState<PosicionLista | null>(null);

  useLayoutEffect(() => {
    if (!abierta || !anclaRef.current) return;
    setPosicion(calcularPosicion(anclaRef.current));
  }, [abierta, anclaRef]);

  useEffect(() => {
    if (!abierta) return;

    const alTocarAfuera = (e: MouseEvent) => {
      const destino = e.target as Node;
      if (anclaRef.current?.contains(destino) || listaRef.current?.contains(destino)) return;
      onCerrar();
    };
    const alApretar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Cierra solo la lista: el modal que la contiene no debe cerrarse con el mismo Esc.
      e.stopPropagation();
      onCerrar();
    };
    const alScrollear = (e: Event) => {
      if (listaRef.current?.contains(e.target as Node)) return;
      onCerrar();
    };

    document.addEventListener('mousedown', alTocarAfuera);
    window.addEventListener('keydown', alApretar, true);
    window.addEventListener('scroll', alScrollear, true);
    window.addEventListener('resize', onCerrar);
    return () => {
      document.removeEventListener('mousedown', alTocarAfuera);
      window.removeEventListener('keydown', alApretar, true);
      window.removeEventListener('scroll', alScrollear, true);
      window.removeEventListener('resize', onCerrar);
    };
  }, [abierta, anclaRef, onCerrar]);

  if (!abierta || !posicion) return null;

  return createPortal(
    <div
      ref={listaRef}
      id={id}
      role="listbox"
      aria-multiselectable={multiseleccion || undefined}
      style={{
        position: 'fixed',
        left: posicion.left,
        width: posicion.width,
        top: posicion.top,
        bottom: posicion.bottom,
        maxHeight: posicion.maxHeight,
      }}
      className="z-[10000] flex flex-col bg-background border border-outline-variant rounded-lg shadow-md overflow-hidden"
    >
      {children}
    </div>,
    document.body,
  );
}

const CLASE_BOTON =
  'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border font-body text-body-sm text-left focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150';

const claseOpcion = (activa: boolean, deshabilitada?: boolean) =>
  `w-full text-left px-3 py-2 font-body text-body-sm transition-colors duration-150 flex items-center justify-between gap-2 ${
    deshabilitada
      ? 'text-on-surface-variant/50 cursor-not-allowed'
      : `cursor-pointer ${activa ? 'bg-secondary-container text-on-secondary-container font-semibold' : 'text-on-surface hover:bg-surface-container-high'}`
  }`;

interface DisparadorProps {
  id: string;
  idLista: string;
  abierta: boolean;
  deshabilitado?: boolean;
  error?: boolean;
  ariaLabel?: string;
  className?: string;
  onAlternar: () => void;
  texto: string;
  conValor: boolean;
  anclaRef: RefObject<HTMLButtonElement | null>;
}

function Disparador({ id, idLista, abierta, deshabilitado, error, ariaLabel, className = '', onAlternar, texto, conValor, anclaRef }: DisparadorProps) {
  return (
    <button
      ref={anclaRef}
      id={id}
      type="button"
      disabled={deshabilitado}
      onClick={onAlternar}
      aria-haspopup="listbox"
      aria-expanded={abierta}
      aria-controls={abierta ? idLista : undefined}
      aria-label={ariaLabel}
      style={{ backgroundColor: 'var(--background)' }}
      className={`${CLASE_BOTON} ${error ? 'border-error' : 'border-outline-variant'} ${
        deshabilitado ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
    >
      <span className="truncate min-w-0" style={{ color: conValor ? 'var(--on-surface)' : 'var(--on-surface-variant)' }}>
        {texto}
      </span>
      <span className={`material-symbols-outlined shrink-0 text-on-surface-variant text-[1.1rem] leading-none transition-transform duration-200 ${abierta ? 'rotate-180' : ''}`}>
        expand_more
      </span>
    </button>
  );
}

interface DesplegableProps {
  opciones: OpcionDesplegable[];
  valor: string;
  onChange: (valor: string) => void;
  placeholder?: string;
  sinOpcionesTexto?: string;
  /** Agrega un campo de búsqueda arriba de la lista (combobox). */
  buscador?: boolean;
  error?: boolean;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
}

/** Desplegable de selección simple. */
function Desplegable({
  opciones, valor, onChange, placeholder = 'Seleccioná una opción', sinOpcionesTexto = 'No hay opciones',
  buscador, error, disabled, id, ariaLabel, className,
}: DesplegableProps) {
  const [abierta, setAbierta] = useState(false);
  const [consulta, setConsulta] = useState('');
  const anclaRef = useRef<HTMLButtonElement>(null);
  const idBase = useId();
  const idLista = `${idBase}-lista`;

  const cerrar = useCallback(() => {
    setAbierta(false);
    setConsulta('');
  }, []);

  const actual = opciones.find(o => o.valor === valor);
  const visibles = useMemo(
    () => (consulta ? opciones.filter(o => normalizarBusqueda(o.etiqueta).includes(normalizarBusqueda(consulta))) : opciones),
    [opciones, consulta],
  );

  const elegir = (nuevo: string) => {
    onChange(nuevo);
    cerrar();
  };

  return (
    <>
      <Disparador
        id={id ?? idBase}
        idLista={idLista}
        abierta={abierta}
        deshabilitado={disabled}
        error={error}
        ariaLabel={ariaLabel}
        className={className}
        onAlternar={() => (abierta ? cerrar() : setAbierta(true))}
        texto={actual?.etiqueta ?? placeholder}
        conValor={Boolean(actual)}
        anclaRef={anclaRef}
      />
      <ListaFlotante abierta={abierta} anclaRef={anclaRef} onCerrar={cerrar} id={idLista}>
        {buscador && (
          <div className="shrink-0 p-2 border-b border-outline-variant">
            <input
              type="text"
              autoFocus
              value={consulta}
              onChange={e => setConsulta(e.target.value)}
              placeholder="Buscar..."
              aria-label="Buscar opción"
              autoComplete="off"
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className="w-full px-2 py-1.5 rounded-md border border-outline-variant font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container"
            />
          </div>
        )}
        <ul className="overflow-y-auto scrollbar-custom min-h-0">
          {visibles.length === 0 ? (
            <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">{sinOpcionesTexto}</li>
          ) : (
            visibles.map(o => (
              <li key={o.valor} role="option" aria-selected={o.valor === valor} aria-disabled={o.deshabilitada || undefined}>
                <button
                  type="button"
                  disabled={o.deshabilitada}
                  onClick={() => elegir(o.valor)}
                  className={claseOpcion(o.valor === valor, o.deshabilitada)}
                >
                  <span>{o.etiqueta}</span>
                  {o.detalle && <span className="text-xs shrink-0">{o.detalle}</span>}
                </button>
              </li>
            ))
          )}
        </ul>
      </ListaFlotante>
    </>
  );
}

interface DesplegableMultipleProps {
  opciones: OpcionDesplegable[];
  valores: string[];
  onChange: (valores: string[]) => void;
  placeholder?: string;
  sinOpcionesTexto?: string;
  error?: boolean;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
}

/** Desplegable de selección múltiple: la lista queda abierta mientras se tildan opciones. */
export function DesplegableMultiple({
  opciones, valores, onChange, placeholder = 'Seleccioná opciones', sinOpcionesTexto = 'No hay opciones',
  error, disabled, id, ariaLabel, className,
}: DesplegableMultipleProps) {
  const [abierta, setAbierta] = useState(false);
  const anclaRef = useRef<HTMLButtonElement>(null);
  const idBase = useId();
  const idLista = `${idBase}-lista`;
  const cerrar = useCallback(() => setAbierta(false), []);

  const elegidas = opciones.filter(o => valores.includes(o.valor));
  const texto = elegidas.length === 0 ? placeholder : elegidas.map(o => o.etiqueta).join(', ');

  const alternar = (valor: string) =>
    onChange(valores.includes(valor) ? valores.filter(v => v !== valor) : [...valores, valor]);

  return (
    <>
      <Disparador
        id={id ?? idBase}
        idLista={idLista}
        abierta={abierta}
        deshabilitado={disabled}
        error={error}
        ariaLabel={ariaLabel}
        className={className}
        onAlternar={() => setAbierta(prev => !prev)}
        texto={texto}
        conValor={elegidas.length > 0}
        anclaRef={anclaRef}
      />
      <ListaFlotante abierta={abierta} anclaRef={anclaRef} onCerrar={cerrar} id={idLista} multiseleccion>
        <ul className="overflow-y-auto scrollbar-custom min-h-0">
          {opciones.length === 0 ? (
            <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">{sinOpcionesTexto}</li>
          ) : (
            opciones.map(o => {
              const marcada = valores.includes(o.valor);
              return (
                <li key={o.valor} role="option" aria-selected={marcada}>
                  <button type="button" onClick={() => alternar(o.valor)} className={claseOpcion(marcada, o.deshabilitada)}>
                    <span>{o.etiqueta}</span>
                    {marcada && <span className="material-symbols-outlined text-[1.1rem] leading-none shrink-0">check</span>}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </ListaFlotante>
    </>
  );
}

interface ComboboxProps {
  opciones: OpcionDesplegable[];
  valor: string;
  onChange: (valor: string) => void;
  placeholder?: string;
  sinOpcionesTexto?: string;
  error?: boolean;
  disabled?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
}

/** Combobox: el campo de texto es el disparador y filtra las opciones mientras se escribe. */
export function Combobox({
  opciones, valor, onChange, placeholder = 'Buscá una opción', sinOpcionesTexto = 'No se encontraron resultados',
  error, disabled, id, ariaLabel, className = '',
}: ComboboxProps) {
  const [abierta, setAbierta] = useState(false);
  // null = no se está escribiendo: el campo muestra la etiqueta de la opción elegida.
  const [consulta, setConsulta] = useState<string | null>(null);
  const anclaRef = useRef<HTMLDivElement>(null);
  const idBase = useId();
  const idLista = `${idBase}-lista`;

  const actual = opciones.find(o => o.valor === valor);
  const visibles = consulta
    ? opciones.filter(o => normalizarBusqueda(o.etiqueta).includes(normalizarBusqueda(consulta)))
    : opciones;

  const cerrar = useCallback(() => {
    setAbierta(false);
    setConsulta(null);
  }, []);

  const elegir = (nuevo: string) => {
    onChange(nuevo);
    cerrar();
  };

  return (
    <div ref={anclaRef} className="relative w-full">
      <input
        id={id ?? idBase}
        type="text"
        role="combobox"
        aria-expanded={abierta}
        aria-controls={abierta ? idLista : undefined}
        aria-autocomplete="list"
        aria-label={ariaLabel}
        disabled={disabled}
        value={consulta ?? actual?.etiqueta ?? ''}
        onChange={e => { setConsulta(e.target.value); setAbierta(true); }}
        onFocus={() => setAbierta(true)}
        placeholder={placeholder}
        autoComplete="off"
        style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
        className={`w-full pl-3 pr-9 py-2 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${
          error ? 'border-error' : 'border-outline-variant'
        } ${className}`}
      />
      <span className={`material-symbols-outlined text-on-surface-variant text-[1.1rem] leading-none absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-200 ${abierta ? 'rotate-180' : ''}`}>
        expand_more
      </span>
      <ListaFlotante abierta={abierta} anclaRef={anclaRef} onCerrar={cerrar} id={idLista}>
        <ul className="overflow-y-auto scrollbar-custom min-h-0">
          {visibles.length === 0 ? (
            <li className="px-3 py-2 font-body text-body-sm text-on-surface-variant">{sinOpcionesTexto}</li>
          ) : (
            visibles.map(o => (
              <li key={o.valor} role="option" aria-selected={o.valor === valor} aria-disabled={o.deshabilitada || undefined}>
                <button
                  type="button"
                  disabled={o.deshabilitada}
                  onClick={() => elegir(o.valor)}
                  className={claseOpcion(o.valor === valor, o.deshabilitada)}
                >
                  <span>{o.etiqueta}</span>
                  {o.detalle && <span className="text-xs shrink-0">{o.detalle}</span>}
                </button>
              </li>
            ))
          )}
        </ul>
      </ListaFlotante>
    </div>
  );
}

export default Desplegable;
