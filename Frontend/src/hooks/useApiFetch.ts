import { useState, useEffect } from "react";
import { apiFetch } from "../services/api";

/** Si `path` es null, no hace ningún pedido (útil para esperar a que haya token). */
export function useApiFetch<T>(path: string | null) {

    const[data, setData] = useState<T|null>(null);
    const[loading, setLoading] = useState<boolean>(false);
    const[error, setError] = useState<string | null> (null);

    useEffect(()=>{ //useEffect se ejecuta una vez que se renderiza toda la página, sirve para ejecutar operaciones en segundo plano

        if (path === null) {
            setData(null);
            setLoading(false);
            setError(null);
            return;
        }

        async function cargar(){
            try{
                setLoading(true);
                setError(null);
                setData(await apiFetch<T>(path as string));
            }
            catch(e){
                setError(e instanceof Error? e.message : "error desconocido");
            }
            finally{
                setLoading(false);
            }

        }
        cargar()

    },[path])

    return {data, setData, loading, error};
}
