import { useState } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { apiFetch, ApiError } from '../services/api';
import type { PerfilPropio } from '../types/Personal';
import { situacionRevistaLabel } from '../types/AsignacionHoraria';
import type { Cursada } from '../types/Cursada';
import type { Materia } from '../types/Materia';
import { nombreCurso, type Curso } from '../types/Curso';
import { nombreBloqueHorario, type BloqueHorario } from '../types/BloqueHorario';
import { cargoDeMayorJerarquia } from '../constants/cargoJerarquia';
import { SOLO_NUMEROS } from '../constants/regexPatterns';
import { z } from 'zod';
import { TOAST } from '../constants/toastMessages';
import { formatFecha } from '../constants/fechas';
import SeccionInfo from '../components/elements/SeccionInfo';
import CampoDetalle from '../components/elements/CampoDetalle';
import EstadoBadge from '../components/elements/EstadoBadge';
import EstadoCarga from '../components/elements/EstadoCarga';


type CampoContacto = 'email' | 'telefono';

interface CampoContactoEditableProps {
  label: string;
  valor: string;
  editando: boolean;
  valorTemp: string;
  error?: string;
  inputMode?: 'text' | 'numeric';
  onIniciarEdicion: () => void;
  onCambiar: (valor: string) => void;
  onGuardar: () => void;
  onCancelar: () => void;
}

function CampoContactoEditable({
  label, valor, editando, valorTemp, error, inputMode,
  onIniciarEdicion, onCambiar, onGuardar, onCancelar,
}: CampoContactoEditableProps) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-label text-label-md text-on-surface-variant">{label}</span>
      {editando ? (
        <div className="flex items-start gap-2">
          <div className="flex flex-col gap-1 flex-1">
            <input
              type="text"
              inputMode={inputMode}
              autoFocus
              value={valorTemp}
              onChange={e => onCambiar(e.target.value)}
              style={{ color: 'var(--on-surface)', backgroundColor: 'var(--background)' }}
              className={`w-full px-2 py-1.5 rounded-lg border font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container transition-all duration-150 ${error ? 'border-error' : 'border-outline-variant'}`}
            />
            {error && <p className="font-body text-xs text-error">{error}</p>}
          </div>
          <button
            onClick={onGuardar}
            className="cursor-pointer p-1 rounded-lg text-primary hover:bg-surface-container-high transition-colors duration-150"
            title="Guardar"
            aria-label="Guardar"
          >
            <span className="material-symbols-outlined text-[1.25rem]">check</span>
          </button>
          <button
            onClick={onCancelar}
            className="cursor-pointer p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors duration-150"
            title="Cancelar"
            aria-label="Cancelar"
          >
            <span className="material-symbols-outlined text-[1.25rem]">close</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="font-body text-body-sm text-on-surface font-medium">{valor || '—'}</span>
          <button aria-label="Editar"
            onClick={onIniciarEdicion}
            className="cursor-pointer p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors duration-150"
            title={`Editar ${label.toLowerCase()}`}
          >
            <span className="material-symbols-outlined text-[1.1rem]">edit</span>
          </button>
        </div>
      )}
    </div>
  );
}

function MiPerfil() {
  const { data: perfil, setData: setPerfil, loading: loadingPerfil, error: errorPerfil } = useApiFetch<PerfilPropio>('/auth/yo/perfil');
  const { data: cursadasData, loading: loadingCursadas, error: errorCursadas } = useApiFetch<Cursada[]>('/cursadas');
  const { data: materiasData, loading: loadingMaterias, error: errorMaterias } = useApiFetch<Materia[]>('/materias');
  const { data: cursosData,   loading: loadingCursos,   error: errorCursos   } = useApiFetch<Curso[]>('/cursos');
  const { mostrarToast } = useToast();
  const { actualizarUsuarioActual } = useAuth();

  const [campoEditando, setCampoEditando] = useState<CampoContacto | null>(null);
  const [valorTemp, setValorTemp] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [filtroVigencia, setFiltroVigencia] = useState<'' | 'vigente' | 'finalizada'>('');

  // Cambio de contraseña
  const [contrasenias, setContrasenias] = useState({ actual: '', nueva: '', repetida: '' });
  const [errorContrasenia, setErrorContrasenia] = useState<string | undefined>(undefined);
  const [guardandoContrasenia, setGuardandoContrasenia] = useState(false);

  const personal = perfil ?? undefined;
  const usuario  = perfil?.usuario ?? undefined;

  const cursadas = cursadasData ?? [];
  const materias = materiasData ?? [];
  const cursosLista = cursosData ?? [];

  // Vigentes primero (sin fecha de fin) y, dentro de cada grupo, de la más reciente a la más antigua.
  // Se ordena una copia: `.sort()` muta el arreglo y este viene del estado.
  const horarios = [...(perfil?.asignaciones ?? [])].sort((a, b) => {
    const aVigente = a.fechaFin === null;
    const bVigente = b.fechaFin === null;
    if (aVigente !== bVigente) return aVigente ? -1 : 1;
    return b.fechaIni.localeCompare(a.fechaIni);
  });
  const horariosFiltrados = horarios.filter(h => {
    if (filtroVigencia === '') return true;
    const esVigente = h.fechaFin === null;
    return filtroVigencia === 'vigente' ? esVigente : !esVigente;
  });
  const cargoPrincipal = cargoDeMayorJerarquia(horarios.map(h => ({ id: h.id, tipo: h.tipoCargo })));

  // Para Profesor se muestra "Materia Curso" (bloque asociado a una cursada); el resto de los
  // cargos, incluido Preceptor, muestran solo el día y horario del bloque.
  const renderBloque = (bloque: BloqueHorario, esDocente: boolean) => {
    if (esDocente && bloque.cursadaId != null) {
      const cursada = cursadas.find(c => c.id === bloque.cursadaId);
      const materia = cursada ? materias.find(m => m.id === cursada.materiaId)?.nombre ?? '—' : '—';
      const curso = cursada ? cursosLista.find(c => c.id === cursada.cursoId) : undefined;
      return (
        <>
          <span className="block">{materia} {curso ? nombreCurso(curso) : '—'}</span>
          <span className="block font-normal text-on-surface-variant">{nombreBloqueHorario(bloque)}</span>
        </>
      );
    }
    return nombreBloqueHorario(bloque);
  };

  const loading = loadingPerfil || loadingCursadas || loadingMaterias || loadingCursos;
  const conError = errorPerfil || errorCursadas || errorMaterias || errorCursos;
  if (loading || conError) return <EstadoCarga loading={loading} error={conError} />;

  if (!personal) {
    return (
      <div>
        <h1 className="font-headline text-headline-md font-bold text-on-surface">Perfil no encontrado</h1>
      </div>
    );
  }

  const iniciarEdicion = (campo: CampoContacto) => {
    setCampoEditando(campo);
    setValorTemp(String(personal[campo]));
    setError(undefined);
  };

  const cancelarEdicion = () => {
    setCampoEditando(null);
    setValorTemp('');
    setError(undefined);
  };

  const guardarCampo = async () => {
    if (!campoEditando) return;

    if (campoEditando === 'email') {
      if (!z.email().safeParse(valorTemp.trim()).success) {
        setError('Email inválido');
        return;
      }
    } else if (!valorTemp || !SOLO_NUMEROS.test(valorTemp)) {
      setError('Solo se permiten números');
      return;
    }

    try {
      const actualizado = await apiFetch<PerfilPropio>('/auth/yo/perfil', {
        method: 'PUT',
        body: JSON.stringify({ [campoEditando]: valorTemp.trim() }),
      });
      // El PUT devuelve solo el Personal: se conservan la cuenta y las asignaciones ya cargadas.
      setPerfil(prev => (prev ? { ...prev, ...actualizado, usuario: prev.usuario, asignaciones: prev.asignaciones } : prev));
      if (campoEditando === 'email') {
        actualizarUsuarioActual?.({ email: actualizado.email });
      }
      setCampoEditando(null);
      setValorTemp('');
      setError(undefined);
      mostrarToast(TOAST.PERFIL_MODIFICADO);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo guardar el cambio.');
    }
  };

  const cambiarContrasenia = async () => {
    if (contrasenias.nueva.length < 8) {
      setErrorContrasenia('La contraseña nueva debe tener al menos 8 caracteres');
      return;
    }
    if (contrasenias.nueva !== contrasenias.repetida) {
      setErrorContrasenia('Las contraseñas nuevas no coinciden');
      return;
    }
    setGuardandoContrasenia(true);
    try {
      await apiFetch('/auth/yo/contrasenia', {
        method: 'PUT',
        body: JSON.stringify({ contraseniaActual: contrasenias.actual, contraseniaNueva: contrasenias.nueva }),
      });
      setContrasenias({ actual: '', nueva: '', repetida: '' });
      setErrorContrasenia(undefined);
      mostrarToast('Contraseña actualizada');
    } catch (e) {
      setErrorContrasenia(e instanceof ApiError ? e.message : 'No se pudo cambiar la contraseña.');
    } finally {
      setGuardandoContrasenia(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">

      <div>
        <h1 className="font-headline text-headline-md font-bold text-on-surface">
          {personal.apellido}, {personal.nombre}
        </h1>
        <p className="font-body text-body-sm text-on-surface-variant mt-1">
          {cargoPrincipal ? cargoPrincipal.tipo : 'Sin cargo asignado'} · Mi perfil
        </p>
      </div>

      {/* Datos personales */}
      <SeccionInfo icono="person" titulo="Datos personales">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <CampoDetalle label="Nombre" value={personal.nombre} />
          <CampoDetalle label="Apellido" value={personal.apellido} />
          <CampoDetalle label="DNI" value={personal.dni} />
          <CampoDetalle label="CUIL" value={personal.cuil} />
          <CampoDetalle label="Fecha de ingreso" value={formatFecha(personal.fechaIngreso)} />

          <CampoContactoEditable
            label="Email"
            valor={personal.email}
            editando={campoEditando === 'email'}
            valorTemp={valorTemp}
            error={campoEditando === 'email' ? error : undefined}
            onIniciarEdicion={() => iniciarEdicion('email')}
            onCambiar={setValorTemp}
            onGuardar={guardarCampo}
            onCancelar={cancelarEdicion}
          />

          <CampoContactoEditable
            label="Teléfono"
            valor={String(personal.telefono)}
            editando={campoEditando === 'telefono'}
            valorTemp={valorTemp}
            error={campoEditando === 'telefono' ? error : undefined}
            inputMode="numeric"
            onIniciarEdicion={() => iniciarEdicion('telefono')}
            onCambiar={setValorTemp}
            onGuardar={guardarCampo}
            onCancelar={cancelarEdicion}
          />
        </div>
      </SeccionInfo>

      {/* Usuario asociado */}
      <SeccionInfo icono="account_circle" titulo="Roles asociados">
        {usuario ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface-variant">Roles</span>
              <div className="flex flex-wrap gap-1.5">
                {usuario.roles.map(rol => (
                  <span key={rol.id} className="inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium bg-secondary-container/50 text-on-secondary-container">
                    {rol.nombre}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface-variant">Estado</span>
              <EstadoBadge estado={usuario.activo ? 'Activo' : 'Inactivo'} />
            </div>
          </div>
        ) : (
          <p className="font-body text-body-sm text-on-surface-variant">
            No tenés un usuario asociado.
          </p>
        )}
      </SeccionInfo>

      {/* Cambio de contraseña */}
      <SeccionInfo icono="lock" titulo="Cambiar contraseña">
        <form
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
          onSubmit={e => { e.preventDefault(); void cambiarContrasenia(); }}
        >
          {([
            { clave: 'actual', label: 'Contraseña actual', autocompletar: 'current-password' },
            { clave: 'nueva', label: 'Contraseña nueva', autocompletar: 'new-password' },
            { clave: 'repetida', label: 'Repetir contraseña nueva', autocompletar: 'new-password' },
          ] as const).map(campo => (
            <label key={campo.clave} className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface-variant">{campo.label}</span>
              <input
                type="password"
                autoComplete={campo.autocompletar}
                value={contrasenias[campo.clave]}
                onChange={e => setContrasenias(prev => ({ ...prev, [campo.clave]: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-background text-on-surface font-body text-body-sm focus:outline-none focus:ring-2 focus:ring-secondary-container"
              />
            </label>
          ))}
          {errorContrasenia && (
            <p className="sm:col-span-3 font-body text-xs text-error" role="alert">{errorContrasenia}</p>
          )}
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={guardandoContrasenia || !contrasenias.actual || !contrasenias.nueva}
              className="cursor-pointer px-4 py-2 bg-primary text-background font-label text-label-md rounded-xl hover:opacity-90 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {guardandoContrasenia ? 'Guardando…' : 'Cambiar contraseña'}
            </button>
          </div>
        </form>
      </SeccionInfo>

      {/* Asignaciones horarias: cargo + situación de revista + bloque horario que ocupa */}
      <SeccionInfo
        icono="work_history"
        titulo={`Asignaciones Horarias (${horarios.length})`}
        accionesHeader={horarios.length > 0 && (
          <div className="flex items-center flex-wrap gap-1 p-1 rounded-xl bg-surface-container border border-outline-variant">
            {([
              { valor: '',           label: 'Todas' },
              { valor: 'vigente',    label: 'Vigentes' },
              { valor: 'finalizada', label: 'Finalizadas' },
            ] as const).map(opcion => (
              <button
                key={opcion.valor}
                onClick={() => setFiltroVigencia(opcion.valor)}
                className={`cursor-pointer shrink-0 px-3 py-1.5 rounded-lg font-label text-label-md transition-colors duration-150 whitespace-nowrap ${
                  filtroVigencia === opcion.valor
                    ? 'bg-secondary-container/80 text-on-secondary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                {opcion.label}
              </button>
            ))}
          </div>
        )}
      >
        {horarios.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-variant">
            No tenés asignaciones registradas.
          </p>
        ) : (
          <>
            <p className="font-body text-body-sm text-on-surface-variant mb-4">
              {filtroVigencia
                ? `${horariosFiltrados.length} de ${horarios.length} ${horarios.length === 1 ? 'asignación' : 'asignaciones'}`
                : `${horarios.length} ${horarios.length === 1 ? 'asignación' : 'asignaciones'} en total`}
            </p>

            {horariosFiltrados.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant">
                No hay asignaciones que coincidan con el filtro seleccionado.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-outline-variant">
                {horariosFiltrados.map((horario, idx) => (
                  <div
                    key={horario.id}
                    className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 ${idx > 0 ? 'pt-6' : ''} ${idx < horariosFiltrados.length - 1 ? 'pb-6' : ''}`}
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-on-surface-variant">Cargo</span>
                      <span
                        className={`w-fit inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-xs font-medium ${
                          horario.id === cargoPrincipal?.id ? 'bg-primary text-background' : 'bg-secondary-container text-on-secondary-container'
                        }`}
                      >
                        {horario.tipoCargo}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-md text-on-surface-variant">
                        {horario.bloquesHorarios.length === 1 ? 'Bloque horario' : 'Bloques horarios'}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        {horario.bloquesHorarios.map(bloque => (
                          <span key={bloque.id} className="font-body text-body-sm text-on-surface font-medium">
                            {renderBloque(bloque, horario.tipoCargo === 'Profesor')}
                          </span>
                        ))}
                      </div>
                    </div>
                    <CampoDetalle label="Situación de revista" value={situacionRevistaLabel(horario.situacionRevista)} />
                    <CampoDetalle label="Fecha de inicio" value={formatFecha(horario.fechaIni)} />
                    <CampoDetalle label="Fecha de fin" value={formatFecha(horario.fechaFin) || 'Vigente'} />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </SeccionInfo>

    </div>
  );
}

export default MiPerfil;
