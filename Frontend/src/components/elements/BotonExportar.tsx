import { useAccionUnica } from '../../hooks/useAccionUnica';
import { useToast } from '../../hooks/useToast';
import { ApiError, descargarArchivo } from '../../services/api';

interface BotonExportarProps {
  /** Ruta de la exportación, sin query (ej. `/exportaciones/personal`). */
  ruta: string;
  /** Filtros activos de la pantalla; los vacíos no se envían. */
  parametros?: Record<string, string | number | null | undefined>;
}

export function BotonExportar({ ruta, parametros = {} }: BotonExportarProps) {
  const { mostrarError } = useToast();
  const { enCurso, ejecutar } = useAccionUnica(async () => {
    const query = new URLSearchParams(
      Object.entries(parametros)
        .filter(([, valor]) => valor !== null && valor !== undefined && valor !== '')
        .map(([clave, valor]) => [clave, String(valor)]),
    ).toString();
    try {
      await descargarArchivo(query ? `${ruta}?${query}` : ruta);
    } catch (e) {
      mostrarError(e instanceof ApiError ? e.message : 'No se pudo generar el archivo.');
    }
  });

  return (
    <button
      type="button"
      onClick={ejecutar}
      disabled={enCurso}
      className="cursor-pointer flex items-center gap-sm px-4 py-2.5 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <span className="material-symbols-outlined text-[1.25rem]">download</span>
      {enCurso ? 'Generando…' : 'Exportar a Excel'}
    </button>
  );
}
