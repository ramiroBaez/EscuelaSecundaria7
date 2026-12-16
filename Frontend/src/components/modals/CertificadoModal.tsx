import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { ACCESO } from '../../constants/accesos';
import EnviarReporteModal from './EnviarReporteModal';
import { useCerrarConEscape } from '../../hooks/useCerrarConEscape';
import { useApiFetch } from '../../hooks/useApiFetch';
import type { Estudiante } from '../../types/Estudiante';
import { nombreCurso } from '../../types/Curso';
import { nombreCicloLectivo } from '../../types/CicloLectivo';
import type { DatosCertificado } from '../../types/Reportes';
import { formatFecha } from '../../constants/fechas';
import Imprimible from '../elements/Imprimible';
import { imprimirConTitulo } from '../../services/imprimir';

export type TipoCertificado = 'regular' | 'analitico';

interface CertificadoModalProps {
  tipo: TipoCertificado;
  estudiante: Pick<Estudiante, 'dni' | 'apellido' | 'nombre' | 'contactosEmergencia'>;
  onClose: () => void;
}

const TITULOS: Record<TipoCertificado, string> = {
  regular: 'Certificado de Alumno Regular',
  analitico: 'Constancia de Analítico en Trámite',
};

/** El texto del certificado, con los datos reales del estudiante (misma salida en pantalla e impresa). */
function Documento({ tipo, datos }: { tipo: TipoCertificado; datos: DatosCertificado }) {
  const { estudiante, curso, cicloActual, materiasAprobadas, materiasPendientes, adeudaMaterias, fechaEmision } = datos;
  const nombreCompleto = `${estudiante.apellido}, ${estudiante.nombre}`;

  return (
    <div className="flex flex-col gap-6 font-body text-body-sm text-on-surface">
      <div className="text-center">
        <p className="font-headline font-bold text-headline-md">Esc. de Educ. Secundaria N°7</p>
        <p className="font-headline font-bold">"Ernesto Che Guevara"</p>
        <p className="font-headline mt-2">{TITULOS[tipo]}</p>
      </div>

      <p className="text-right">{formatFecha(fechaEmision)}</p>

      {tipo === 'regular' ? (
        <p>
          Se deja constancia de que <strong>{nombreCompleto}</strong>, DNI <strong>{estudiante.dni}</strong>
          {' '}(libro {estudiante.libro}, folio {estudiante.folio}), es alumno/a regular de{' '}
          <strong>{curso ? nombreCurso(curso) : '—'}</strong> de este establecimiento
          {cicloActual ? <> en el ciclo lectivo <strong>{nombreCicloLectivo(cicloActual)}</strong></> : null}.
          Se extiende la presente a pedido del/de la interesado/a, para ser presentada ante quien corresponda.
        </p>
      ) : (
        <>
          <p>
            Se deja constancia de que <strong>{nombreCompleto}</strong>, DNI <strong>{estudiante.dni}</strong>
            {' '}(libro {estudiante.libro}, folio {estudiante.folio}), tiene en trámite su certificado analítico.
            A la fecha tiene aprobadas <strong>{materiasAprobadas.length}</strong> materias
            {materiasPendientes > 0 ? <> y <strong>{materiasPendientes}</strong> pendientes de aprobación</> : null}.
          </p>

          {estudiante.estado === 'Egresado' && (
            <p>
              {adeudaMaterias
                ? 'El/la estudiante egresó adeudando materias: el título se emite una vez aprobadas.'
                : 'El/la estudiante egresó sin adeudar materias.'}
            </p>
          )}

          {materiasAprobadas.length > 0 && (
            <table className="w-full">
              <thead>
                <tr className="border-b border-outline-variant">
                  <th className="text-left py-1.5 pr-3 font-label text-label-md">Materia</th>
                  <th className="text-left py-1.5 px-2 font-label text-label-md">Año</th>
                  <th className="text-left py-1.5 px-2 font-label text-label-md">Ciclo</th>
                  <th className="text-left py-1.5 px-2 font-label text-label-md">Nota final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {materiasAprobadas.map((m, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 pr-3">{m.materia}</td>
                    <td className="py-1.5 px-2">{m.nivel}°</td>
                    <td className="py-1.5 px-2">{m.cicloLectivo}</td>
                    <td className="py-1.5 px-2">{m.notaFinal ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      <div className="mt-12 flex justify-center">
        <div className="text-center border-t border-outline-variant pt-2 px-8">
          <p className="text-xs">Firma y sello</p>
        </div>
      </div>
    </div>
  );
}

function CertificadoModal({ tipo, estudiante, onClose }: CertificadoModalProps) {
  const { data: datos, loading, error } = useApiFetch<DatosCertificado>(`/reportes/certificado/${estudiante.dni}`);

  // El certificado de alumno regular solo se emite si lo es: sin matrícula en el ciclo actual, o
  // con estado Libre/Desertor/Egresado, no corresponde y se avisa en vez de imprimirlo.
  // El analítico en trámite, solo a egresados y matriculados en 6° año.
  const noCorresponde = datos !== null && !(tipo === 'regular' ? datos.esRegular : datos.puedeAnalitico);
  const puedeImprimir = datos !== null && !noCorresponde;

  const { tieneRol } = useAuth();
  const [enviando, setEnviando] = useState(false);
  // Con el envío abierto, Esc cierra solo ese diálogo.
  useCerrarConEscape(enviando ? () => {} : onClose);

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 cursor-not-allowed">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-CertificadoModal"
        className="bg-background border border-outline-variant w-full max-w-2xl rounded-xl shadow-md cursor-auto max-h-[90vh] flex flex-col"
      >

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-outline-variant bg-surface-container rounded-t-xl gap-4 shrink-0">
          <h3 id="titulo-CertificadoModal" className="font-headline text-headline-md font-bold text-on-surface">
            {TITULOS[tipo]}
          </h3>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="cursor-pointer p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150 shrink-0"
          >
            <span className="material-symbols-outlined text-[1.5rem]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-8 overflow-y-auto scrollbar-custom">
          {loading && <p className="font-body text-body-sm text-on-surface-variant">Cargando…</p>}
          {error && <p className="font-body text-body-sm text-error" role="alert">{error}</p>}
          {noCorresponde && tipo === 'analitico' && (
            <p className="font-body text-body-sm text-error" role="alert">
              No se puede emitir la constancia de analítico en trámite: es solo para egresados y
              estudiantes matriculados en 6° año.
            </p>
          )}
          {noCorresponde && tipo === 'regular' && (
            <p className="font-body text-body-sm text-error" role="alert">
              No se puede emitir el certificado de alumno regular: el estudiante figura como{' '}
              {datos.estudiante.estado}{datos.curso ? '' : ' y no está matriculado en el ciclo lectivo actual'}.
            </p>
          )}
          {puedeImprimir && <Documento tipo={tipo} datos={datos} />}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-outline-variant bg-surface-container rounded-b-xl shrink-0">
          <button
            onClick={onClose}
            className="cursor-pointer px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant font-label text-label-md hover:bg-surface-container-high transition-colors duration-150"
          >
            Cerrar
          </button>
          {tieneRol(...ACCESO.REPORTES) && (
            <button
              onClick={() => setEnviando(true)}
              disabled={!puedeImprimir}
              className="cursor-pointer flex items-center gap-xs px-4 py-2.5 rounded-xl border border-outline-variant text-on-surface-variant font-label text-label-md hover:bg-surface-container-high disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[1.25rem]">mail</span>
              Enviar a la familia
            </button>
          )}
          <button
            onClick={() => imprimirConTitulo(
              `${TITULOS[tipo]} - ${estudiante.apellido} ${estudiante.nombre} - DNI ${estudiante.dni}`
            )}
            disabled={!puedeImprimir}
            className="cursor-pointer flex items-center gap-xs px-4 py-2.5 rounded-xl bg-primary text-background font-label text-label-md hover:opacity-90 transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[1.25rem]">print</span>
            Imprimir
          </button>
        </div>

      </div>

      {enviando && (
        <EnviarReporteModal
          estudiante={estudiante}
          tipo={tipo}
          titulo={TITULOS[tipo]}
          onClose={() => setEnviando(false)}
        />
      )}

      {puedeImprimir && (
        <Imprimible>
          <Documento tipo={tipo} datos={datos} />
        </Imprimible>
      )}
    </div>
  );
}

export default CertificadoModal;
