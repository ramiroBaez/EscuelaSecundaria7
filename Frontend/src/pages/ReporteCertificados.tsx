import { useState } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import type { Estudiante } from '../types/Estudiante';
import EstadoCarga from '../components/elements/EstadoCarga';
import SelectorEstudiante from '../components/elements/SelectorEstudiante';
import CertificadoModal, { type TipoCertificado } from '../components/modals/CertificadoModal';

// Certificados: se elige el estudiante y el tipo; el contenido sale de `GET /api/reportes/certificado/:dni`.
function ReporteCertificados() {
  const { data: estudiantesData, loading, error } = useApiFetch<Estudiante[]>('/estudiantes');
  const [estudiante, setEstudiante] = useState<Estudiante | undefined>(undefined);
  const [tipo, setTipo] = useState<TipoCertificado | null>(null);

  if (loading || error) return <EstadoCarga loading={loading} error={error} />;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-headline text-headline-md font-bold text-on-surface">Certificados</h1>
        <p className="font-body text-body-sm text-on-surface-variant mt-1">
          Elegí un estudiante para emitir su certificado de alumno regular o su constancia de analítico en trámite.
        </p>
      </div>

      <SelectorEstudiante estudiantes={estudiantesData ?? []} seleccionado={estudiante} onSeleccionar={setEstudiante} />

      {estudiante && (
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={() => setTipo('regular')}
            className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shadow-sm"
          >
            <span className="material-symbols-outlined text-[1.25rem]">badge</span>
            Certificado de alumno regular
          </button>
          <button
            onClick={() => setTipo('analitico')}
            className="cursor-pointer flex items-center gap-sm px-4 py-2.5 border border-outline-variant text-on-surface-variant font-label text-label-md rounded-xl hover:bg-surface-container-high transition-colors duration-150"
          >
            <span className="material-symbols-outlined text-[1.25rem]">description</span>
            Constancia de analítico en trámite
          </button>
        </div>
      )}

      {estudiante && tipo && (
        <CertificadoModal tipo={tipo} estudiante={estudiante} onClose={() => setTipo(null)} />
      )}
    </div>
  );
}

export default ReporteCertificados;
