import EstudianteListadoCard from '../components/EstudianteListadoCard.tsx';
import type { Estudiante} from '../types/Estudiante.ts';
import { useFetch } from '../hooks/useFetch.ts';

function Tendencias(){
    const {data: estudiantes, loading, error}= useFetch<Estudiante[]>("../../public/data/estudiantes.json");
    
    if (loading) return (
        <div className="flex justify-center items-center h-40">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-300 border-t-red-600"></div>
        </div>
    )

    if (error) return(
        <div className="rounded-md border border-red-300 bg-red-100 p-4 text-red-700">
            {error}
        </div>
    )

    else return(
        <>
            <div className='flex flex-column'>{
                    (estudiantes?? []).map( (est)=>( //Uso map porque tsx espera que el código entre llaves devuelva algo, MAP devuelve una nueva colección
                        <EstudianteListadoCard
                            key={est.legajo}//es una key que maneja React internamente
                            legajo= {est.legajo}
                            nombre= {est.nombre}
                            apellido= {est.apellido}
                            estado= {est.estado_estudiante}
                        />
                    ))
            }</div>
        </>
    )
}

export default Tendencias;