import { Link } from 'react-router-dom';

interface EstudianteListadoCardProps{
    legajo: number;
    nombre: string;
    apellido: string;
    estado: string;
}

function EstudianteListadoCard({legajo, nombre, apellido, estado}: EstudianteListadoCardProps){

    return (<><p className=''>{legajo}{nombre}{apellido}{estado}</p><Link className='' to=''>detalle</Link></>)

}

export default EstudianteListadoCard