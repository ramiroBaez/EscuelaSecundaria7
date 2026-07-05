import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../hooks/useToast';
import { useBusqueda } from '../hooks/useBusqueda';
import { normalizarBusqueda as norm } from '../constants/normalizarTexto';
import { nombreCurso, type Curso } from '../types/Curso';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import type { EstudianteListado } from '../types/EstudianteListado';
import type { Matricula } from '../types/Matricula';
import type { Inscripcion, TipoInscripcion } from '../types/Inscripcion';
import type { BloqueHorario } from '../types/BloqueHorario';
import { cicloLectivoActual, type CicloLectivo } from '../types/CicloLectivo';
import EstadoBadge from '../components/elements/EstadoBadge';
import SeleccionEstudianteInscripcionModal from '../components/modals/SeleccionEstudianteInscripcionModal';
import EstadoCarga from '../components/elements/EstadoCarga';
import { TOAST } from '../constants/toastMessages';
import { formatFecha } from '../constants/fechas';

// Dos bloques horarios se superponen si son del mismo día y sus franjas horarias se cruzan.
const seSuperponenBloques = (a: Pick<BloqueHorario, 'dia' | 'horaIni' | 'horaFin'>, b: Pick<BloqueHorario, 'dia' | 'horaIni' | 'horaFin'>): boolean =>
  a.dia === b.dia && a.horaIni < b.horaFin && b.horaIni < a.horaFin;

function GestionInscripcionesCursada() {
  const { cursoId, cursadaId } = useParams<{ cursoId: string; cursadaId: string }>();
  const navigate = useNavigate();

  const { data: cursosData, loading: loadingCursos, error: errorCursos } = useFetch<Curso[]>('/data/cursos.json');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useFetch<Cursada[]>('/data/cursadas.json');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useFetch<Materia[]>('/data/materias.json');
  const { data: estudiantesData, loading: loadingEstudiantes, error: errorEstudiantes } = useFetch<EstudianteListado[]>('/data/estudiantes_listado.json');
  const { setData: setMatriculas, loading: loadingMatriculas, error: errorMatriculas } = useFetch<Matricula[]>('/data/matriculas.json');
  const { data: inscripcionesData, setData: setInscripciones, loading: loadingInscripciones, error: errorInscripciones } = useFetch<Inscripcion[]>('/data/inscripciones.json');
  const { data: bloquesData, loading: loadingBloques, error: errorBloques } = useFetch<BloqueHorario[]>('/data/bloquesHorarios.json');
  const { data: ciclosData, loading: loadingCiclos, error: errorCiclos } = useFetch<CicloLectivo[]>('/data/ciclosLectivos.json');

  const cursos = cursosData ?? [];
  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const estudiantes = estudiantesData ?? [];
  const inscripciones = inscripcionesData ?? [];
  const bloques = bloquesData ?? [];
  const ciclos = ciclosData ?? [];

  const curso = cursos.find(c => String(c.id) === cursoId);
  const cursada = cursadas.find(c => String(c.id) === cursadaId && String(c.cursoId) === cursoId);

  const esCicloActualEfectivo = cursada !== undefined && cursada.cicloLectivoId === cicloLectivoActual(ciclos)?.id;

  const nombreMateria = (materiaId: number) => materias.find(m => m.id === materiaId)?.nombre ?? '—';
  const estudianteDe = (legajo: number) => estudiantes.find(e => e.legajo === legajo);

  const inscripcionesDeCursada = cursada ? inscripciones.filter(i => i.cursadaId === cursada.id) : [];
  const bloquesDeCursada = cursada ? bloques.filter(b => b.cursadaId === cursada.id) : [];

  const { busquedaInscripciones, setBusquedaInscripciones } = useBusqueda();
  const inscripcionesFiltradas = inscripcionesDeCursada.filter(i => {
    const estudiante = estudianteDe(i.legajoEstudiante);
    return estudiante !== undefined && norm(`${estudiante.apellido} ${estudiante.nombre}`).includes(norm(busquedaInscripciones));
  });

  // ── Elegibilidad para inscribirse a esta cursada ────────────────────────────
  // La matriculación ya no es un requisito previo: se deriva automáticamente
  // de las inscripciones del estudiante (ver handleInscribirSeleccionados), así
  // que acá solo se validan las dos reglas de compatibilidad con sus demás inscripciones.
  // Devuelve el motivo por el que un estudiante no puede inscribirse, o undefined si puede
  // (se usa tanto para filtrar la lista por defecto como para mostrar, cuando se lo busca
  // puntualmente, por qué no aparece habilitado).
  const motivoNoElegible = (est: EstudianteListado): string | undefined => {
    if (!cursada) return undefined;

    if (inscripcionesDeCursada.some(i => i.legajoEstudiante === est.legajo)) {
      return 'Ya está inscripto en esta cursada';
    }

    const inscripcionesDelEstudiante = inscripciones.filter(i => i.legajoEstudiante === est.legajo);

    // 1. No debe tener la materia de esta cursada aprobada en otra inscripción.
    const materiaYaAprobada = inscripcionesDelEstudiante.some(i => {
      if (i.estado !== 'Aprobada') return false;
      const cursadaDeEsaInscripcion = cursadas.find(c => c.id === i.cursadaId);
      return cursadaDeEsaInscripcion?.materiaId === cursada.materiaId;
    });
    if (materiaYaAprobada) return 'Ya tiene esta materia aprobada en otra cursada';

    // 2. No debe tener, en inscripciones regulares, un bloque horario solapado con el de esta cursada.
    const tieneSuperposicionHoraria = inscripcionesDelEstudiante.some(i => {
      if (i.estado !== 'Regular') return false;
      const bloquesDeEsaInscripcion = bloques.filter(b => b.cursadaId === i.cursadaId);
      return bloquesDeEsaInscripcion.some(b1 => bloquesDeCursada.some(b2 => seSuperponenBloques(b1, b2)));
    });
    if (tieneSuperposicionHoraria) return 'Tiene un horario superpuesto con otra cursada regular';

    return undefined;
  };

  const estudiantesConDisponibilidad = !cursada ? [] : estudiantes.map(est => ({ estudiante: est, motivo: motivoNoElegible(est) }));

  const [seleccionAbierta, setSeleccionAbierta] = useState(false);
  const { mostrarToast } = useToast();

  // Curso más alto entre un conjunto de inscripciones (según el nivel del curso de su cursada).
  const cursoMasAltoDe = (inscripcionesDelEstudiante: Inscripcion[]): Curso | undefined =>
    inscripcionesDelEstudiante
      .map(i => cursadas.find(c => c.id === i.cursadaId))
      .map(c => (c ? cursos.find(cur => cur.id === c.cursoId) : undefined))
      .reduce<Curso | undefined>((max, c) => (c && (!max || c.nivel > max.nivel) ? c : max), undefined);

  // ── Inscribir seleccionados ─────────────────────────────────────────────────

  const handleInscribirSeleccionados = (seleccion: { legajo: number; tipo: TipoInscripcion }[]) => {
    if (!cursada || seleccion.length === 0 || !esCicloActualEfectivo) return;

    const hoy = new Date().toISOString().slice(0, 10);
    let proximoId = (inscripcionesData ?? []).length > 0 ? Math.max(...(inscripcionesData ?? []).map(i => i.id)) + 1 : 1;
    const nuevasInscripciones: Inscripcion[] = seleccion.map(({ legajo, tipo }) => ({
      id: proximoId++,
      legajoEstudiante: legajo,
      cursadaId: cursada.id,
      tipo,
      estado: 'Regular',
      fecha: hoy,
      notaFinal: null,
    }));
    setInscripciones(prev => [...(prev ?? []), ...nuevasInscripciones]);

    // La matriculación de cada estudiante se deriva del curso más alto entre las
    // cursadas a las que quede inscripto (incluyendo esta nueva inscripción). Solo
    // se actualiza la fecha de matriculación si ese curso más alto cambia.
    setMatriculas(prevMatriculas => {
      let resultado = prevMatriculas ?? [];
      for (const nuevaInscripcion of nuevasInscripciones) {
        const inscripcionesDelEstudiante = [
          ...inscripciones.filter(i => i.legajoEstudiante === nuevaInscripcion.legajoEstudiante),
          nuevaInscripcion,
        ];
        const cursoMasAlto = cursoMasAltoDe(inscripcionesDelEstudiante);
        if (!cursoMasAlto) continue;

        const matriculaActual = resultado.find(m => m.legajoEstudiante === nuevaInscripcion.legajoEstudiante);
        if (!matriculaActual || matriculaActual.cursoId !== cursoMasAlto.id) {
          const restantes = resultado.filter(m => m.legajoEstudiante !== nuevaInscripcion.legajoEstudiante);
          const proximoIdMatricula = restantes.length > 0 ? Math.max(...restantes.map(m => m.id)) + 1 : 1;
          resultado = [...restantes, { id: proximoIdMatricula, legajoEstudiante: nuevaInscripcion.legajoEstudiante, cursoId: cursoMasAlto.id, fecha: hoy }];
        }
      }
      return resultado;
    });

    setSeleccionAbierta(false);
    mostrarToast(TOAST.INSCRIPCION_CREADA);
  };

  // ── Estados de carga ──────────────────────────────────────────────────────

  const cargando = loadingCursos || loadingCursadas || loadingMaterias || loadingEstudiantes || loadingMatriculas || loadingInscripciones || loadingBloques || loadingCiclos;
  const conError = errorCursos || errorCursadas || errorMaterias || errorEstudiantes || errorMatriculas || errorInscripciones || errorBloques || errorCiclos;
  if (cargando || conError) return <EstadoCarga loading={cargando} error={conError} />;

  if (!curso || !cursada) {
    return (
      <div className="flex flex-col gap-6">
        <button
          onClick={() => navigate(-1)}
          className="cursor-pointer self-start flex items-center gap-sm px-3 py-1.5 text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150"
        >
          <span className="material-symbols-outlined text-[1.25rem]">arrow_back</span>
          Volver
        </button>
        <div>
          <h1 className="font-headline text-headline-md font-bold text-on-surface">Cursada no encontrada</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            No existe la cursada solicitada para este curso.
          </p>
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-8">

      {/* Encabezado */}
      <div className="flex flex-col gap-3">
        <button
          onClick={() => navigate(-1)}
          className="cursor-pointer self-start flex items-center gap-xs px-3 py-1.5 text-on-surface-variant font-label text-label-md rounded-lg hover:bg-surface-container-high transition-colors duration-150"
        >
          <span className="material-symbols-outlined text-[1.25rem]">arrow_back</span>
          Volver
        </button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-headline text-headline-md font-bold text-on-surface">
              Inscripciones — {nombreMateria(cursada.materiaId)}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              Cursada de {nombreCurso(curso)}
            </p>
          </div>
          <button
            onClick={() => setSeleccionAbierta(true)}
            disabled={!esCicloActualEfectivo}
            title={esCicloActualEfectivo ? undefined : 'No se pueden agregar inscripciones: ciclo lectivo histórico'}
            className="cursor-pointer flex items-center gap-sm px-4 py-2.5 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[1.25rem]">person_add</span>
            Agregar Inscripción
          </button>
        </div>
      </div>

      {/* Aviso de ciclo histórico */}
      {!esCicloActualEfectivo && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container font-body text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-[1.25rem] shrink-0">lock</span>
          Estás viendo un ciclo lectivo histórico. No se pueden agregar inscripciones para preservar el historial.
        </div>
      )}

      {/* Buscador */}
      {inscripcionesDeCursada.length > 0 && (
        <div style={{ position: 'relative', width: '100%', maxWidth: '480px' }}>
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
            value={busquedaInscripciones}
            onChange={(e) => setBusquedaInscripciones(e.target.value)}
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
      )}

      {/* Contador */}
      <p className="font-body text-body-sm text-on-surface-variant -mt-4">
        {busquedaInscripciones
          ? `${inscripcionesFiltradas.length} de ${inscripcionesDeCursada.length} ${inscripcionesDeCursada.length === 1 ? 'inscripto' : 'inscriptos'} encontrado${inscripcionesFiltradas.length !== 1 ? 's' : ''}`
          : `${inscripcionesDeCursada.length} ${inscripcionesDeCursada.length === 1 ? 'inscripto' : 'inscriptos'} en total`}
      </p>

      {/* Listado */}
      {inscripcionesDeCursada.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          Todavía no hay estudiantes inscriptos en esta cursada.
        </div>
      ) : inscripcionesFiltradas.length === 0 ? (
        <div className="bg-background rounded-xl border border-outline-variant shadow-sm px-4 py-10 text-center font-body text-body-sm text-on-surface-variant">
          No se encontraron inscriptos que coincidan con la búsqueda.
        </div>
      ) : (
        <>
          {/* Vista escritorio: tabla */}
          <div className="hidden lg:block bg-background rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-surface-container border-b border-outline-variant">
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estudiante</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Legajo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Tipo</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Estado</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Fecha</th>
                  <th className="text-left px-4 py-3 font-label text-label-md text-on-surface-variant whitespace-nowrap">Nota Final</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {inscripcionesFiltradas.map(inscripcion => {
                  const estudiante = estudianteDe(inscripcion.legajoEstudiante);
                  return (
                    <tr key={inscripcion.id} className="hover:bg-surface-container-high transition-colors duration-150">
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface font-medium whitespace-nowrap">
                        {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{inscripcion.legajoEstudiante}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                          {inscripcion.tipo}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <EstadoBadge estado={inscripcion.estado} />
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">{formatFecha(inscripcion.fecha)}</td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-variant whitespace-nowrap">
                        {inscripcion.notaFinal ?? 'Sin calificar'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
            <div className="px-md py-sm bg-surface-container border-t border-outline-variant">
              <p className="font-body text-body-sm text-on-surface-variant">
                {inscripcionesFiltradas.length} {inscripcionesFiltradas.length === 1 ? 'inscripto' : 'inscriptos'}
                {busquedaInscripciones && ` encontrado${inscripcionesFiltradas.length !== 1 ? 's' : ''}`}
              </p>
            </div>
          </div>

          {/* Vista mobile/tablet: cards */}
          <div className="lg:hidden flex flex-col gap-3">
            {inscripcionesFiltradas.map(inscripcion => {
              const estudiante = estudianteDe(inscripcion.legajoEstudiante);
              return (
                <div
                  key={inscripcion.id}
                  className="bg-background rounded-xl border border-outline-variant shadow-sm p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <p className="font-body text-body-sm text-on-surface font-medium">
                        {estudiante ? `${estudiante.apellido}, ${estudiante.nombre}` : '—'}
                      </p>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5">Legajo {inscripcion.legajoEstudiante}</p>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                      {inscripcion.tipo}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 flex-wrap border-t border-outline-variant pt-3 font-body text-xs text-on-surface-variant">
                    <EstadoBadge estado={inscripcion.estado} />
                    <span>Inscripto el {formatFecha(inscripcion.fecha)}</span>
                    <span>{inscripcion.notaFinal ?? 'Sin calificar'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Modal de selección de estudiantes */}
      {seleccionAbierta && (
        <SeleccionEstudianteInscripcionModal
          estudiantes={estudiantesConDisponibilidad}
          onClose={() => setSeleccionAbierta(false)}
          onInscribirSeleccionados={handleInscribirSeleccionados}
        />
      )}

    </div>
  );
}

export default GestionInscripcionesCursada;
