import { useState, useEffect } from "react";
import { apiFetch } from "../services/api";

/**
 * Pide el detalle de varios ids del mismo recurso en paralelo. Se usa cuando el listado
 * general no trae una relación que sí está disponible en el detalle (ej. AsignacionHoraria:
 * la lista no incluye bloquesHorarios/cursos, solo el detalle).
 */
export function useApiFetchMany<T>(basePath: string, ids: number[]) {

    const[data, setData] = useState<T[] | null>(null);
    const[loading, setLoading] = useState<boolean>(false);
    const[error, setError] = useState<string | null>(null);
    // Se incrementa con `recargar` para volver a pedir el detalle aunque los ids no cambien
    // (p. ej. después de editar en el lugar alguno de los recursos).
    const[version, setVersion] = useState(0);

    const clave = ids.join(',');

    useEffect(()=>{

        async function cargar(){
            if (ids.length === 0) { setData([]); return; }
            try{
                setLoading(true);
                setError(null);
                setData(await Promise.all(ids.map(id => apiFetch<T>(`${basePath}/${id}`))));
            }
            catch(e){
                setError(e instanceof Error? e.message : "error desconocido");
            }
            finally{
                setLoading(false);
            }
        }
        cargar()

    },[basePath, clave, version])

    const recargar = () => setVersion(v => v + 1);

    return {data, loading, error, recargar};
}
