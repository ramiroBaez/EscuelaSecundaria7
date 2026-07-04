import { useState } from 'react';
import type { Personal } from '../types/Personal';
import type { AsignacionCargo } from '../types/AsignacionCargo';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import { personalSchema, cargoSchema, horarioSchema } from '../types/schemas/personalSchema';
import type {
  FormPersonal,
  ErroresPrincipalesPersonal,
  ErroresCargo,
  CargoForm,
  ErroresHorario,
  HorarioForm,
} from '../types/formTypes/personalFormTypes';
import { cargoVacio, horarioVacio, formVacioPersonal } from '../constants/personalForm';
import { formatCuil } from '../types/formTypes/estudianteFormTypes';
import { tieneCargoConAsignacionHoraria } from '../constants/cargoJerarquia';

export function usePersonalModal() {
  const [modalAbierto, setModalAbierto]       = useState(false);
  const [modoEdicion, setModoEdicion]         = useState(false);
  const [personalIdEditando, setPersonalIdEditando] = useState<string | null>(null);
  const [form, setForm]                       = useState<FormPersonal>({ ...formVacioPersonal, cargos: [{ ...cargoVacio }] });
  const [errores, setErrores]                 = useState<ErroresPrincipalesPersonal>({});
  const [erroresCargos, setErroresCargos]     = useState<ErroresCargo[]>([{}]);
  const [erroresHorarios, setErroresHorarios] = useState<ErroresHorario[]>([]);

  const abrirModalNuevo = () => {
    setForm({ ...formVacioPersonal, cargos: [{ ...cargoVacio }], horarios: [] });
    setErrores({});
    setErroresCargos([{}]);
    setErroresHorarios([]);
    setModoEdicion(false);
    setPersonalIdEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (personal: Personal, cargosExistentes: AsignacionCargo[], horariosExistentes: AsignacionHoraria[] = []) => {
    const cargos = cargosExistentes.length > 0
      ? cargosExistentes.map(c => ({ tipo: c.tipo, fechaIni: c.fechaIni, fechaFin: c.fechaFin }))
      : [{ ...cargoVacio }];
    const horarios = horariosExistentes.map(h => ({
      bloqueHorarioId: String(h.bloqueHorarioId),
      situacionRevista: h.situacionRevista,
      fechaIni: h.fechaIni,
      fechaFin: h.fechaFin,
    }));
    setForm({
      apellido: personal.apellido,
      nombre:   personal.nombre,
      email:    personal.email,
      dni:      String(personal.dni),
      cuil:     personal.cuil,
      telefono: personal.telefono,
      cargos,
      horarios,
    });
    setErrores({});
    setErroresCargos(cargos.map(() => ({})));
    setErroresHorarios(horarios.map(() => ({})));
    setModoEdicion(true);
    setPersonalIdEditando(personal.id);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioPersonal, cargos: [{ ...cargoVacio }], horarios: [] });
    setErrores({});
    setErroresCargos([{}]);
    setErroresHorarios([]);
  };

  const handleChange = (campo: keyof Omit<FormPersonal, 'cargos' | 'horarios'>, valor: string) => {
    const formatted = campo === 'cuil' ? formatCuil(valor) : valor;
    setForm(prev => ({ ...prev, [campo]: formatted }));
    if (errores[campo]) {
      setErrores(prev => ({ ...prev, [campo]: undefined }));
    }
  };

  const handleCargoChange = (idx: number, campo: keyof CargoForm, valor: string) => {
    setForm(prev => {
      const cargos = [...prev.cargos];
      cargos[idx] = { ...cargos[idx], [campo]: valor };
      return { ...prev, cargos };
    });
    setErroresCargos(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [campo]: undefined };
      return next;
    });
  };

  const agregarCargo = () => {
    setForm(prev => ({ ...prev, cargos: [...prev.cargos, { ...cargoVacio }] }));
    setErroresCargos(prev => [...prev, {}]);
  };

  const eliminarCargo = (idx: number) => {
    setForm(prev => ({ ...prev, cargos: prev.cargos.filter((_, i) => i !== idx) }));
    setErroresCargos(prev => prev.filter((_, i) => i !== idx));
  };

  const handleHorarioChange = (idx: number, campo: keyof HorarioForm, valor: string) => {
    setForm(prev => {
      const horarios = [...prev.horarios];
      horarios[idx] = { ...horarios[idx], [campo]: valor };
      return { ...prev, horarios };
    });
    setErroresHorarios(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [campo]: undefined };
      return next;
    });
  };

  const agregarHorario = () => {
    setForm(prev => ({ ...prev, horarios: [...prev.horarios, { ...horarioVacio }] }));
    setErroresHorarios(prev => [...prev, {}]);
  };

  const eliminarHorario = (idx: number) => {
    setForm(prev => ({ ...prev, horarios: prev.horarios.filter((_, i) => i !== idx) }));
    setErroresHorarios(prev => prev.filter((_, i) => i !== idx));
  };

  const validarForm = (): boolean => {
    const { cargos, horarios, ...camposPrincipales } = form;
    const resultadoPrincipal = personalSchema.safeParse(camposPrincipales);

    const nuevosErroresCargos: ErroresCargo[] = cargos.map(c => {
      const res = cargoSchema.safeParse(c);
      if (res.success) return {};
      const errs: ErroresCargo = {};
      res.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof CargoForm;
        if (!errs[f]) errs[f] = issue.message;
      });
      return errs;
    });

    // Una misma persona no puede tener el mismo tipo de cargo repetido.
    const tiposVistos = new Set<string>();
    cargos.forEach((c, idx) => {
      if (!c.tipo) return;
      if (tiposVistos.has(c.tipo)) {
        nuevosErroresCargos[idx] = { ...nuevosErroresCargos[idx], tipo: 'Esta persona ya tiene asignado este cargo' };
      } else {
        tiposVistos.add(c.tipo);
      }
    });

    const hayErroresCargos = nuevosErroresCargos.some(e => Object.keys(e).length > 0);

    // Las asignaciones horarias solo se validan si la persona tiene un cargo que
    // se vincula a cursadas (Profesor o Preceptor); solo entonces se muestra la sección en el modal.
    const tieneHorario = tieneCargoConAsignacionHoraria(cargos);
    const nuevosErroresHorarios: ErroresHorario[] = tieneHorario
      ? horarios.map(h => {
          const res = horarioSchema.safeParse(h);
          if (res.success) return {};
          const errs: ErroresHorario = {};
          res.error.issues.forEach(issue => {
            const f = String(issue.path[0]) as keyof HorarioForm;
            if (!errs[f]) errs[f] = issue.message;
          });
          return errs;
        })
      : horarios.map(() => ({}));

    const hayErroresHorarios = nuevosErroresHorarios.some(e => Object.keys(e).length > 0);

    if (!resultadoPrincipal.success || hayErroresCargos || hayErroresHorarios) {
      if (!resultadoPrincipal.success) {
        const errs: ErroresPrincipalesPersonal = {};
        resultadoPrincipal.error.issues.forEach(issue => {
          const f = String(issue.path[0]) as keyof ErroresPrincipalesPersonal;
          if (!errs[f]) errs[f] = issue.message;
        });
        setErrores(errs);
      }
      setErroresCargos(nuevosErroresCargos);
      setErroresHorarios(nuevosErroresHorarios);
      return false;
    }

    setErrores({});
    setErroresCargos(cargos.map(() => ({})));
    setErroresHorarios(horarios.map(() => ({})));
    return true;
  };

  return {
    modalAbierto,
    modoEdicion,
    personalIdEditando,
    form,
    errores,
    erroresCargos,
    erroresHorarios,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal,
    handleChange,
    handleCargoChange,
    agregarCargo,
    eliminarCargo,
    handleHorarioChange,
    agregarHorario,
    eliminarHorario,
    validarForm,
  };
}
