import { useState } from 'react';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import { suplenciaSchema } from '../types/schemas/suplenciaSchema';
import type { FormSuplencia, ErroresSuplencia } from '../types/formTypes/suplenciaFormTypes';
import { formVacioSuplencia } from '../constants/suplenciaForm';

// Una "suplencia" es una AsignacionHoraria cuyo asignacionHorariaCubiertaId apunta a la
// asignación titular que está cubriendo; esta última es implícita (la de la licencia) y no
// forma parte del formulario.
export function useSuplenciaModal() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion]   = useState(false);
  const [idEditando, setIdEditando]     = useState<number | null>(null);
  const [form, setForm]                 = useState<FormSuplencia>({ ...formVacioSuplencia });
  const [errores, setErrores]           = useState<ErroresSuplencia>({});

  const abrirModalNuevo = () => {
    setForm({ ...formVacioSuplencia });
    setErrores({});
    setModoEdicion(false);
    setIdEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (cobertura: AsignacionHoraria) => {
    setForm({
      personalSuplenteId: cobertura.personalId,
      fechaIni:           cobertura.fechaIni,
      fechaFin:           cobertura.fechaFin,
    });
    setErrores({});
    setModoEdicion(true);
    setIdEditando(cobertura.id);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioSuplencia });
    setErrores({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresSuplencia]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const validarForm = (coberturasExistentes: AsignacionHoraria[] = []): boolean => {
    const resultado = suplenciaSchema.safeParse(form);
    if (!resultado.success) {
      const errs: ErroresSuplencia = {};
      resultado.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ErroresSuplencia;
        if (!errs[f]) errs[f] = issue.message;
      });
      setErrores(errs);
      return false;
    }

    // Dos suplencias de una misma asignación cubierta no pueden tener fechas superpuestas.
    const seSuperpone = coberturasExistentes.some(c =>
      c.id !== idEditando &&
      form.fechaIni <= c.fechaFin && c.fechaIni <= form.fechaFin
    );

    if (seSuperpone) {
      setErrores({ fechaIni: 'Se superpone con otra suplencia existente para la misma asignación' });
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
