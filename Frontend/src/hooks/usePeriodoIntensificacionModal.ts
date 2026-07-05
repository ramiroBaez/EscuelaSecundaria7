import { useState } from 'react';
import type { PeriodoIntensificacion } from '../types/PeriodoIntensificacion';
import { periodoIntensificacionSchema } from '../types/schemas/periodoIntensificacionSchema';
import type { FormPeriodoIntensificacion, ErroresPeriodoIntensificacion } from '../types/formTypes/periodoIntensificacionFormTypes';
import { formVacioPeriodoIntensificacion } from '../constants/periodoIntensificacionForm';

export function usePeriodoIntensificacionModal() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion]   = useState(false);
  const [idEditando, setIdEditando]     = useState<number | null>(null);
  const [form, setForm]                 = useState<FormPeriodoIntensificacion>({ ...formVacioPeriodoIntensificacion });
  const [errores, setErrores]           = useState<ErroresPeriodoIntensificacion>({});

  const abrirModalNuevo = () => {
    setForm({ ...formVacioPeriodoIntensificacion });
    setErrores({});
    setModoEdicion(false);
    setIdEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (periodo: PeriodoIntensificacion) => {
    setForm({
      fechaIni: periodo.fechaIni,
      fechaFin: periodo.fechaFin,
    });
    setErrores({});
    setModoEdicion(true);
    setIdEditando(periodo.id);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioPeriodoIntensificacion });
    setErrores({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresPeriodoIntensificacion]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  // Dos períodos de intensificación del mismo ciclo lectivo no pueden coexistir en el tiempo.
  const validarForm = (periodosExistentes: PeriodoIntensificacion[] = []): boolean => {
    const resultado = periodoIntensificacionSchema.safeParse(form);
    if (!resultado.success) {
      const errs: ErroresPeriodoIntensificacion = {};
      resultado.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ErroresPeriodoIntensificacion;
        if (!errs[f]) errs[f] = issue.message;
      });
      setErrores(errs);
      return false;
    }

    const seSuperpone = periodosExistentes.some(p =>
      p.id !== idEditando && form.fechaIni <= p.fechaFin && p.fechaIni <= form.fechaFin
    );
    if (seSuperpone) {
      setErrores({ fechaIni: 'Se superpone con otro período de intensificación existente' });
      return false;
    }

    setErrores({});
    return true;
  };

  return {
    modalAbierto,
    modoEdicion,
    idEditando,
    form,
    errores,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal,
    handleChange,
    validarForm,
  };
}
