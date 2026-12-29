const configuredApiOrigin = import.meta.env.VITE_API_URL?.trim();

export const API_ORIGIN = (
    configuredApiOrigin ||
    (import.meta.env.DEV
        ? "http://localhost:5000"
        : "https://serverhub-backend.onrender.com")
).replace(/\/+$/, "");

export const API_BASE_URL = `${API_ORIGIN}/api`;
