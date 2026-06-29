interface ContactoEmergencia {
    nombre: string;
    apellido: string;
    cuil: string;
    mail: string;
    telefono: string;
  }
  
interface Domicilio {
    calle: string;
    numero: number;
  }
  
export interface Estudiante {
    cuil: string;
    nombre: string;
    apellido: string;
    edad: number;
    estado_estudiante: "egresado" | "libre" | "regular" | "desertor" ;
    fecha_nacimiento: string;
    folio: number;
    legajo: number;
    libro: number;
    nacionalidad: string;
    contacto_emergencia: ContactoEmergencia[];
    domicilio: Domicilio;
}
