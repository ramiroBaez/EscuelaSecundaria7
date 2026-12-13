import { useState } from 'react';
import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useAccionUnica } from '../../hooks/useAccionUnica';
import { apiFetch, ApiError } from '../../services/api';
import type { Estudiante } from '../../types/Estudiante';
import type { MotivoOmitido, ResultadoEnvioReporte, TipoReporteEnviable } from '../../types/Reportes';

const MOTIVOS: Record<MotivoOmitido, string> = {
  NO_EMAIL: 'no tiene correo cargado',
  INVALID_EMAIL: 'el correo no es válido',
  SUPPRESSED: 'el correo rebotó o marcó los envíos como spam',
  INACTIVE: 'está dado de baja',
};

interface EnviarReporteModalProps {
  estudiante: Pick<Estudiante, 'dni' | 'apellido' | 'nombre' | 'contactosEmergencia'>;
  tipo: TipoReporteEnviable;
  titulo: string;
  cicloLectivoId?: number;
  onClose: () => void;
}

/** Envía el PDF de un reporte a los contactos de emergencia elegidos (uno por correo). */
function EnviarReporteModal({ estudiante, tipo, titulo, cicloLectivoId, onClose }: EnviarReporteModalProps) {
  const contactos = estudiante.contactosEmergencia.filter((c) => c.activo);
  const [elegidos, setElegidos] = useState(() => new Set(contactos.map((c) => c.id)));
  const [resultado, setResultado] = useState<ResultadoEnvioReporte | null>(null);
  const [error, setError] = useState<string | null>(null);

  useCerrarConEscape(onClose);

  const alternar = (id: number) =>
    setElegidos((previos) => {
      const nuevos = new Set(previos);
      if (!nuevos.delete(id)) nuevos.add(id);
      return nuevos;
    });

  const { enCurso, ejecutar: enviar } = useAccionUnica(async () => {
    setError(null);
    try {
      setResultado(
        await apiFetch<ResultadoEnvioReporte>('/reportes/envios', {
          method: 'POST',
          body: JSON.stringify({ estudianteDni: estudiante.dni, tipo, cicloLectivoId, contactIds: [...elegidos] }),
        }),
      );
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo enviar. Intentá de nuevo.');
    }
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 cursor-not-allowed">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-EnviarReporteModal"
        className="bg-background border border-outline-variant w-full max-w-[32rem] rounded-xl shadow-md cursor-auto max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl">
          <h3 id="titulo-EnviarReporteModal" className="font-headline text-headline-md font-bold text-on-surface">
            Enviar por correo
          </h3>
          <p className="font-body text-body-sm text-on-surface-variant">
            {titulo} — {estudiante.apellido}, {estudiante.nombre}
          </p>
        </div>

        <div className="p-6 overflow-y-auto scrollbar-custom flex flex-col gap-3 font-body text-body-sm text-on-surface">
          {resultado ? (
            <div role="status" className="flex flex-col gap-3">
              {resultado.queued.length > 0 && (
                <div>
                  <p className="font-label text-label-md">Quedaron en la cola de envío:</p>
                  <ul className="list-disc pl-5">
                    {resultado.queued.map((q) => (
                      <li key={q.contactId}>
                        {q.nombre} ({q.email}){q.repetido ? ': ya se había enviado hace instantes' : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {resultado.skipped.length > 0 && (
                <div className="text-error">
                  <p className="font-label text-label-md">No se envió a:</p>
                  <ul className="list-disc pl-5">
                    {resultado.skipped.map((s) => (
                      <li key={s.contactId}>{s.nombre}: {MOTIVOS[s.motivo]}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : contactos.length === 0 ? (
            <p>El estudiante no tiene contactos de emergencia activos.</p>
          ) : (
            contactos.map((c) => (
              <label key={c.id} className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={elegidos.has(c.id)} onChange={() => alternar(c.id)} className="mt-1" />
                <span>
                  {c.apellido}, {c.nombre}
                  <span className="block text-on-surface-variant">{c.email || 'Sin correo'}</span>
                </span>
              </label>
            ))
          )}
          {error && <p role="alert" className="text-error">{error}</p>}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl">
          <button
            onClick={onClose}
            className="cursor-pointer px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant font-label text-label-md hover:bg-surface-container-high"
          >
            Cerrar
          </button>
          {!resultado && (
            <button
              onClick={enviar}
              disabled={enCurso || elegidos.size === 0}
              className="cursor-pointer flex items-center gap-xs px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[1.25rem]">send</span>
              {enCurso ? 'Enviando…' : 'Enviar'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default EnviarReporteModal;
