import { useState } from 'react';
import type { Licencia } from '../types/Licencia';
import { licenciaSchema } from '../types/schemas/licenciaSchema';
import type { FormLicencia, ErroresLicencia } from '../types/formTypes/licenciaFormTypes';
import { formVacioLicencia } from '../constants/licenciaForm';

export function useLicenciaModal() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion]   = useState(false);
  const [idEditando, setIdEditando]     = useState<number | null>(null);
  const [form, setForm]                 = useState<FormLicencia>({ ...formVacioLicencia });
  const [errores, setErrores]           = useState<ErroresLicencia>({});

  const abrirModalNuevo = () => {
    setForm({ ...formVacioLicencia });
    setErrores({});
    setModoEdicion(false);
    setIdEditando(null);
    setModalAbierto(true);
  };

  const abrirModalEdicion = (licencia: Licencia) => {
    setForm({
      asignacionHorariaId: String(licencia.asignacionHorariaId),
      estado:            licencia.estado,
      motivo:            licencia.motivo,
      fechaIni:          licencia.fechaIni,
      fechaFin:          licencia.fechaFin,
    });
    setErrores({});
    setModoEdicion(true);
    setIdEditando(licencia.id);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioLicencia });
    setErrores({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresLicencia]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const validarForm = (): boolean => {
    const resultado = licenciaSchema.safeParse(form);
    if (!resultado.success) {
      const errs: ErroresLicencia = {};
      resultado.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ErroresLicencia;
        if (!errs[f]) errs[f] = issue.message;
      });
      setErrores(errs);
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
