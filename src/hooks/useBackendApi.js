import { useState, useCallback } from "react";

// Obtiene la URL base según el entorno
function getBaseUrl() {
  if (process.env.NODE_ENV === "production") {
    return process.env.REACT_APP_BASE_URL_PROD;
  }
  return process.env.REACT_APP_BASE_URL_DEV;
}

/**
 * useBackendApi - Hook para hacer requests al backend definido en el .env
 *
 * Uso:
 *   const { data, error, loading, request } = useBackendApi();
 *   useEffect(() => { request('/endpoint', { method: 'GET' }); }, []);
 */
export default function useBackendApi() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const request = useCallback(async (endpoint, options = {}) => {
    setLoading(true);
    setError(null);
    setData(null);
    const baseUrl = getBaseUrl();

    try {
      const res = await fetch(baseUrl + endpoint, {
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
        },
        ...options,
      });
      const contentType = res.headers.get("content-type");
      let result;
      if (contentType && contentType.includes("application/json")) {
        result = await res.json();
      } else {
        result = await res.text();
      }
      if (!res.ok) throw new Error(result.message || "Error en la petición");
      setData(result);
      return result;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { data, error, loading, request };
}
