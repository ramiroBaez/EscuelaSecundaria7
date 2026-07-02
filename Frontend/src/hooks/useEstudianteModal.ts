import { useState } from 'react';
import type { Estudiante } from '../types/Estudiante';
import type { ContactoEmergencia } from '../types/ContactoEmergencia';
import { estudianteSchema, contactoEmergenciaSchema } from '../types/schemas/estudianteSchema';
import type {
  FormEstudiante,
  ErroresPrincipales,
  ErroresContacto,
  ContactoForm,
} from '../types/formTypes/estudianteFormTypes';
import { contactoVacio, formVacio } from '../constants/estudianteForm';
import { formatCuil } from '../types/formTypes/estudianteFormTypes';

export function useEstudianteModal() {
  const [modalAbierto, setModalAbierto]         = useState(false);
  const [modoEdicion, setModoEdicion]           = useState(false);
  const [legajoEditando, setLegajoEditando]     = useState<number | null>(null);
  const [form, setForm]                         = useState<FormEstudiante>(formVacio);
  const [errores, setErrores]                   = useState<ErroresPrincipales>({});
  const [erroresContactos, setErroresContactos] = useState<ErroresContacto[]>([{}]);

  const abrirModalEdicion = (est: Estudiante, contactosExistentes: ContactoEmergencia[]) => {
    const contactos = contactosExistentes.length > 0
      ? contactosExistentes.map(c => ({ nombre: c.nombre, apellido: c.apellido, dni: String(c.dni), cuil: c.cuil, email: c.email, telefono: c.telefono }))
      : [{ ...contactoVacio }];
    setForm({
      apellido:         est.apellido,
      nombre:           est.nombre,
      dni:              String(est.dni),
      cuil:             est.cuil,
      email:            est.email,
      telefono:         est.telefono,
      fechaNacimiento:  est.fechaNacimiento,
      folio:            String(est.folio),
      legajo:           String(est.legajo),
      libro:            String(est.libro),
      nacionalidad:     est.nacionalidad,
      contactos,
    });
    setErrores({});
    setErroresContactos(contactos.map(() => ({})));
    setModoEdicion(true);
    setLegajoEditando(est.legajo);
    setModalAbierto(true);
  };

  const abrirModalNuevo = () => {
    setForm({ ...formVacio, contactos: [{ ...contactoVacio }] });
    setErrores({});
    setErroresContactos([{}]);
    setModoEdicion(false);
    setLegajoEditando(null);
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setForm({ ...formVacio, contactos: [{ ...contactoVacio }] });
    setErrores({});
    setErroresContactos([{}]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const formatted = name === 'cuil' ? formatCuil(value) : value;
    setForm(prev => ({ ...prev, [name]: formatted }));
    if (errores[name as keyof ErroresPrincipales]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleContactoChange = (idx: number, campo: keyof ContactoForm, valor: string) => {
    const formatted = campo === 'cuil' ? formatCuil(valor) : valor;
    setForm(prev => {
      const contactos = [...prev.contactos];
      contactos[idx] = { ...contactos[idx], [campo]: formatted };
      return { ...prev, contactos };
    });
    setErroresContactos(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [campo]: undefined };
      return next;
    });
  };

  const agregarContacto = () => {
    setForm(prev => ({ ...prev, contactos: [...prev.contactos, { ...contactoVacio }] }));
    setErroresContactos(prev => [...prev, {}]);
  };

  const eliminarContacto = (idx: number) => {
    setForm(prev => ({ ...prev, contactos: prev.contactos.filter((_, i) => i !== idx) }));
    setErroresContactos(prev => prev.filter((_, i) => i !== idx));
  };

  const validarForm = (): boolean => {
    const { contactos, ...camposPrincipales } = form;
    const resultadoPrincipal = estudianteSchema.safeParse(camposPrincipales);

    const nuevosErroresContactos: ErroresContacto[] = contactos.map(c => {
      const res = contactoEmergenciaSchema.safeParse(c);
      if (res.success) return {};
      const errs: ErroresContacto = {};
      res.error.issues.forEach(issue => {
        const f = String(issue.path[0]) as keyof ContactoForm;
        if (!errs[f]) errs[f] = issue.message;
      });
      return errs;
    });

    const hayErroresContactos = nuevosErroresContactos.some(e => Object.keys(e).length > 0);

    if (!resultadoPrincipal.success || hayErroresContactos) {
      if (!resultadoPrincipal.success) {
        const errs: ErroresPrincipales = {};
        resultadoPrincipal.error.issues.forEach(issue => {
          const f = String(issue.path[0]) as keyof ErroresPrincipales;
          if (!errs[f]) errs[f] = issue.message;
        });
        setErrores(errs);
      }
      setErroresContactos(nuevosErroresContactos);
      return false;
    }

    setErrores({});
    setErroresContactos(contactos.map(() => ({})));
    return true;
  };

  return {
    modalAbierto,
    modoEdicion,
    legajoEditando,
    form,
    errores,
    erroresContactos,
    abrirModalEdicion,
    abrirModalNuevo,
    cerrarModal,
    handleChange,
    handleContactoChange,
    agregarContacto,
    eliminarContacto,
    validarForm,
  };
}
