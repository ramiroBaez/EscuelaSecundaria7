import { useState, useEffect } from "react";
import { apiFetch } from "../services/api";

export function useApiFetch<T>(path: string) {

    const[data, setData] = useState<T|null>(null);
    const[loading, setLoading] = useState<boolean>(false);
    const[error, setError] = useState<string | null> (null);

    useEffect(()=>{ //useEffect se ejecuta una vez que se renderiza toda la página, sirve para ejecutar operaciones en segundo plano

        async function cargar(){
            try{
                setLoading(true);
                setError(null);
                setData(await apiFetch<T>(path));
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
