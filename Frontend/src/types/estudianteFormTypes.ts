export type ContactoForm = {
  nombre: string;
  apellido: string;
  cuil: string;
  mail: string;
  telefono: string;
};

export type CamposPrincipales =
  | 'apellido' | 'nombre' | 'cuil' | 'fecha_nacimiento'
  | 'folio' | 'legajo' | 'libro' | 'nacionalidad';

export type FormEstudiante = Record<CamposPrincipales, string> & {
  contactos: ContactoForm[];
};

export type ErroresPrincipales = Partial<Record<CamposPrincipales, string>>;
export type ErroresContacto    = Partial<Record<keyof ContactoForm, string>>; 
  // keyof ( nombre: string; apellido: string; ) ->  'nombre' | 'apellido'
  //Record<'nombre' | 'apellido' , string> = { nombre: string; apellido: string }
  //se utilza para convertir los campos en string

export const contactoVacio: ContactoForm = {
  nombre: '', apellido: '', cuil: '', mail: '', telefono: '',
};

export const formVacio: FormEstudiante = {
  apellido: '', nombre: '', cuil: '', fecha_nacimiento: '',
  folio: '', legajo: '', libro: '', nacionalidad: '',
  contactos: [{ ...contactoVacio }],
};

export const CAMPOS_FORM: {
  label: string;
  name: CamposPrincipales;
  type: string;
  placeholder: string;
}[] = [
  { label: 'Apellido',            name: 'apellido',         type: 'text', placeholder: 'Ej: García'       },
  { label: 'Nombre',              name: 'nombre',           type: 'text', placeholder: 'Ej: Lucía'         },
  { label: 'CUIL',                name: 'cuil',             type: 'text', placeholder: 'Ej: 27-12345678-9' },
  { label: 'Fecha de Nacimiento', name: 'fecha_nacimiento', type: 'date', placeholder: ''                  },
  { label: 'Folio',               name: 'folio',            type: 'text', placeholder: 'Ej: 154'           },
  { label: 'Legajo',              name: 'legajo',           type: 'text', placeholder: 'Ej: 116013'        },
  { label: 'Libro',               name: 'libro',            type: 'text', placeholder: 'Ej: 11'            },
  { label: 'Nacionalidad',        name: 'nacionalidad',     type: 'text', placeholder: 'Ej: Argentina'     },
];

export const CAMPOS_CONTACTO: {
  label: string;
  name: keyof ContactoForm;
  type: string;
  placeholder: string;
}[] = [
  { label: 'Nombre',   name: 'nombre',   type: 'text',  placeholder: 'Ej: María'           },
  { label: 'Apellido', name: 'apellido', type: 'text',  placeholder: 'Ej: González'         },
  { label: 'CUIL',     name: 'cuil',     type: 'text',  placeholder: 'Ej: 27-12345678-9'   },
  { label: 'Email',    name: 'mail',     type: 'email', placeholder: 'Ej: maria@gmail.com' },
  { label: 'Teléfono', name: 'telefono', type: 'text',  placeholder: 'Ej: 221-387-5824'    },
];
