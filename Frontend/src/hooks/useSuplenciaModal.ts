import { useState } from 'react';
import type { Suplencia } from '../types/Suplencia';
import { suplenciaSchema } from '../types/schemas/suplenciaSchema';
import type { FormSuplencia, ErroresSuplencia } from '../types/formTypes/suplenciaFormTypes';
import { formVacioSuplencia } from '../constants/suplenciaForm';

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

  const abrirModalEdicion = (suplencia: Suplencia) => {
    setForm({
      asignacionHorariaId: String(suplencia.asignacionHorariaId),
      personalSuplenteId:  suplencia.personalSuplenteId,
      fechaIni:            suplencia.fechaIni,
      fechaFin:            suplencia.fechaFin,
    });
    setErrores({});
    setModoEdicion(true);
    setIdEditando(suplencia.id);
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

  const validarForm = (suplenciasExistentes: Suplencia[] = []): boolean => {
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

    // Dos suplencias de una misma asignación horaria no pueden cubrir fechas superpuestas.
    const seSuperpone = suplenciasExistentes.some(s =>
      s.id !== idEditando &&
      String(s.asignacionHorariaId) === form.asignacionHorariaId &&
      form.fechaIni <= s.fechaFin && s.fechaIni <= form.fechaFin
    );

    if (seSuperpone) {
      setErrores({ fechaIni: 'Se superpone con otra suplencia existente para la misma asignación horaria' });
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
