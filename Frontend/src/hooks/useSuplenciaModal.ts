import { useState } from 'react';
import type { AsignacionHoraria } from '../types/AsignacionHoraria';
import type { Personal } from '../types/Personal';
import type { Licencia } from '../types/Licencia';
import { crearSuplenciaSchema, suplenciaFechasSchema } from '../types/schemas/suplenciaSchema';
import { personalSchema } from '../types/schemas/personalSchema';
import type { FormSuplencia, ErroresSuplencia } from '../types/formTypes/suplenciaFormTypes';
import type { FormPersonal, ErroresPrincipalesPersonal } from '../types/formTypes/personalFormTypes';
import { formVacioSuplencia } from '../constants/suplenciaForm';
import { erroresPersonalDuplicado } from '../constants/personalForm';
import { formatCuil } from '../types/formTypes/estudianteFormTypes';

export type ModoPersonalSuplente = 'existente' | 'nuevo';

type FormPersonalNuevo = Omit<FormPersonal, 'horarios'>;

const formPersonalNuevoVacio: FormPersonalNuevo = {
  apellido: '',
  nombre: '',
  email: '',
  dni: '',
  cuil: '',
  telefono: '',
};

// Una "suplencia" es una AsignacionHoraria cuyo asignacionHorariaCubiertaId apunta a la
// asignación titular que está cubriendo; esta última es implícita (la de la licencia) y no
// forma parte del formulario.
export function useSuplenciaModal() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoEdicion, setModoEdicion]   = useState(false);
  const [idEditando, setIdEditando]     = useState<number | null>(null);
  const [form, setForm]                 = useState<FormSuplencia>({ ...formVacioSuplencia });
  const [errores, setErrores]           = useState<ErroresSuplencia>({});

  // Al crear una suplencia se puede elegir un docente existente o cargar uno nuevo (reutiliza
  // la misma validación de datos personales que el modal de Personal).
  const [modoPersonal, setModoPersonal] = useState<ModoPersonalSuplente>('existente');
  const [formPersonalNuevo, setFormPersonalNuevo]     = useState<FormPersonalNuevo>({ ...formPersonalNuevoVacio });
  const [erroresPersonalNuevo, setErroresPersonalNuevo] = useState<ErroresPrincipalesPersonal>({});

  const abrirModalNuevo = () => {
    setForm({ ...formVacioSuplencia });
    setErrores({});
    setModoPersonal('existente');
    setFormPersonalNuevo({ ...formPersonalNuevoVacio });
    setErroresPersonalNuevo({});
    setModoEdicion(false);
    setIdEditando(null);
    setModalAbierto(true);
  };

  const seleccionarModoPersonal = (modo: ModoPersonalSuplente) => {
    setModoPersonal(modo);
    setErrores({});
    setErroresPersonalNuevo({});
  };

  const handleChangePersonalNuevo = (campo: keyof FormPersonalNuevo, valor: string) => {
    const formatted = campo === 'cuil' ? formatCuil(valor) : valor;
    setFormPersonalNuevo(prev => ({ ...prev, [campo]: formatted }));
    if (erroresPersonalNuevo[campo]) {
      setErroresPersonalNuevo(prev => ({ ...prev, [campo]: undefined }));
    }
  };

  const abrirModalEdicion = (cobertura: AsignacionHoraria) => {
    setForm({
      personalSuplenteId: cobertura.personalId,
      fechaIni:           cobertura.fechaIni,
      fechaFin:           cobertura.fechaFin,
    });
    setErrores({});
    // Editar una suplencia siempre reasigna entre docentes ya existentes.
    setModoPersonal('existente');
    setFormPersonalNuevo({ ...formPersonalNuevoVacio });
    setErroresPersonalNuevo({});
    setModoEdicion(true);
    setIdEditando(cobertura.id);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacioSuplencia });
    setErrores({});
    setModoPersonal('existente');
    setFormPersonalNuevo({ ...formPersonalNuevoVacio });
    setErroresPersonalNuevo({});
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof ErroresSuplencia]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  // Dos suplencias de una misma asignación cubierta no pueden tener fechas superpuestas.
  const seSuperponeConOtra = (coberturasExistentes: AsignacionHoraria[]): boolean =>
    coberturasExistentes.some(c =>
      c.id !== idEditando && form.fechaIni <= c.fechaFin && c.fechaIni <= form.fechaFin
    );

  // La suplencia no puede extenderse por fuera del rango de fechas de la licencia que cubre.
  const erroresFueraDeRangoLicencia = (licencia?: Licencia): ErroresSuplencia => {
    if (!licencia) return {};
    const errs: ErroresSuplencia = {};
    if (form.fechaIni < licencia.fechaIni || form.fechaIni > licencia.fechaFin) {
      errs.fechaIni = 'Debe estar dentro del rango de fechas de la licencia que cubre';
    }
    if (form.fechaFin < licencia.fechaIni || form.fechaFin > licencia.fechaFin) {
      errs.fechaFin = 'Debe estar dentro del rango de fechas de la licencia que cubre';
    }
    return errs;
  };

  const validarForm = (
    coberturasExistentes: AsignacionHoraria[] = [],
    personalExistente: Personal[] = [],
    tipoCargo?: string,
    licencia?: Licencia
  ): boolean => {
    if (modoPersonal === 'nuevo') {
      const resultadoFechas = suplenciaFechasSchema.safeParse({ fechaIni: form.fechaIni, fechaFin: form.fechaFin });
      const resultadoPersonal = personalSchema.safeParse(formPersonalNuevo);

      const errs: ErroresSuplencia = {};
      if (!resultadoFechas.success) {
        resultadoFechas.error.issues.forEach(issue => {
          const f = String(issue.path[0]) as keyof ErroresSuplencia;
          if (!errs[f]) errs[f] = issue.message;
        });
      }
      if (!errs.fechaIni && !errs.fechaFin && seSuperponeConOtra(coberturasExistentes)) {
        errs.fechaIni = 'Se superpone con otra suplencia existente para la misma asignación';
      }
      if (!errs.fechaIni && !errs.fechaFin) {
        const erroresRango = erroresFueraDeRangoLicencia(licencia);
        if (erroresRango.fechaIni) errs.fechaIni = erroresRango.fechaIni;
        if (erroresRango.fechaFin) errs.fechaFin = erroresRango.fechaFin;
      }

      const errsPersonal: ErroresPrincipalesPersonal = {};
      if (!resultadoPersonal.success) {
        resultadoPersonal.error.issues.forEach(issue => {
          const f = String(issue.path[0]) as keyof ErroresPrincipalesPersonal;
          if (!errsPersonal[f]) errsPersonal[f] = issue.message;
        });
      }
      // Es un docente nuevo: no hay id propio que excluir de la comparación.
      const erroresDuplicados = erroresPersonalDuplicado(formPersonalNuevo, personalExistente, null);
      (Object.keys(erroresDuplicados) as (keyof ErroresPrincipalesPersonal)[]).forEach(f => {
        if (!errsPersonal[f]) errsPersonal[f] = erroresDuplicados[f];
      });

      setErrores(errs);
      setErroresPersonalNuevo(errsPersonal);
      return Object.keys(errs).length === 0 && Object.keys(errsPersonal).length === 0;
    }

    const resultado = crearSuplenciaSchema(tipoCargo).safeParse(form);
    if (!resultado.success) {
      const errs: ErroresSuplencia = {};
      resultado.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ErroresSuplencia;
        if (!errs[f]) errs[f] = issue.message;
      });
      setErrores(errs);
      return false;
    }

    if (seSuperponeConOtra(coberturasExistentes)) {
      setErrores({ fechaIni: 'Se superpone con otra suplencia existente para la misma asignación' });
      return false;
    }

    const erroresRango = erroresFueraDeRangoLicencia(licencia);
    if (erroresRango.fechaIni || erroresRango.fechaFin) {
      setErrores(erroresRango);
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
    modoPersonal,
    formPersonalNuevo,
    erroresPersonalNuevo,
    abrirModalNuevo,
    abrirModalEdicion,
    cerrarModal,
    handleChange,
    seleccionarModoPersonal,
    handleChangePersonalNuevo,
    validarForm,
  };
}
