import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "../services/api";

/**
 * Pide el detalle de varios ids del mismo recurso en paralelo. Se usa cuando el listado
 * general no trae una relación que sí está disponible en el detalle (ej. AsignacionHoraria:
 * la lista no incluye bloquesHorarios/cursos, solo el detalle).
 *
 * `loading` arranca en `true` si ya hay ids, así la pantalla no se renderiza un instante con
 * datos vacíos. Cancela los pedidos al cambiar los ids o desmontar.
 */
export function useApiFetchMany<T>(basePath: string, ids: number[]) {
    // La clave estable evita volver a pedir cuando llega un arreglo nuevo con los mismos ids.
    const clave = ids.join(',');

    const [data, setData] = useState<T[] | null>(null);
    const [loading, setLoading] = useState<boolean>(ids.length > 0);
    const [error, setError] = useState<string | null>(null);
    // Se incrementa con `recargar` para volver a pedir el detalle aunque los ids no cambien
    // (p. ej. después de editar en el lugar alguno de los recursos).
    const [version, setVersion] = useState(0);

    useEffect(() => {
        const lista = clave === '' ? [] : clave.split(',').map(Number);
        const controlador = new AbortController();
        let activo = true;

        Promise.resolve()
            .then(async () => {
                if (!activo) return;
                if (lista.length === 0) {
                    setData([]);
                    setLoading(false);
                    return;
                }
                setLoading(true);
                setError(null);
                const resultado = await Promise.all(
                    lista.map(id => apiFetch<T>(`${basePath}/${id}`, { signal: controlador.signal }))
                );
                if (activo) setData(resultado);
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
    }, [basePath, clave, version]);

    const recargar = useCallback(() => setVersion(v => v + 1), []);

    return { data, loading, error, recargar };
}
