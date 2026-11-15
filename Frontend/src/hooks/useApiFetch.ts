import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "../services/api";

/**
 * Si `path` es null, no hace ningún pedido (útil para esperar a que haya token).
 * `loading` arranca en `true` cuando hay path, así no se renderiza un instante el
 * estado "no encontrado" antes de que empiece la carga. Cancela el pedido anterior
 * si cambia el path o se desmonta, y `recargar()` vuelve a pedir los datos.
 */
export function useApiFetch<T>(path: string | null) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState<boolean>(path !== null);
    const [error, setError] = useState<string | null>(null);
    const [version, setVersion] = useState(0);

    const recargar = useCallback(() => setVersion(v => v + 1), []);

    useEffect(() => {
        if (path === null) return;

        const controlador = new AbortController();
        let activo = true;

        // Se "ajusta el estado durante el render" en la próxima pasada: se marca la
        // carga dentro de la promesa, no sincrónicamente en el efecto.
        Promise.resolve()
            .then(() => {
                if (!activo) return undefined;
                setLoading(true);
                setError(null);
                return apiFetch<T>(path, { signal: controlador.signal });
            })
            .then(resultado => {
                if (activo && resultado !== undefined) setData(resultado);
            })
            .catch(e => {
                if (!activo || (e instanceof DOMException && e.name === "AbortError")) return;
                setError(e instanceof Error ? e.message : "error desconocido");
            })
            .finally(() => {
                if (activo) setLoading(false);
            });

        return () => {
            activo = false;
            controlador.abort();
        };
    }, [path, version]);

    // Con path null no hay pedido: se devuelven valores vacíos sin tocar el estado.
    if (path === null) {
        return { data: null as T | null, setData, loading: false, error: null as string | null, recargar };
    }
    return { data, setData, loading, error, recargar };
}
