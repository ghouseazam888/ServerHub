
import axios from "axios";
import { API_BASE_URL } from "../config/apiConfig";
import { setSocketAccessToken } from "../socket/socket";

const API = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true
});

// Store the ongoing refresh request.
// This prevents multiple refresh requests at the same time.
let refreshPromise = null;

API.interceptors.response.use(
    (response) => {
        return response;
    },

    async (error) => {
        const originalRequest = error.config;

        // Continue normally if the response is not 401.
        if (error.response?.status !== 401 || !originalRequest) {
            return Promise.reject(error);
        }

        // Do not retry the same request more than once.
        if (originalRequest._retry) {
            return Promise.reject(error);
        }

        // Do not refresh for login, registration, or refresh requests.
        const excludedUrls = [
            "/auth/login",
            "/auth/register",
            "/auth/refresh"
        ];

        const isExcluded = excludedUrls.some((url) =>
            originalRequest.url?.includes(url)
        );

        if (isExcluded) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            // Reuse an existing refresh request if one is running.
            if (!refreshPromise) {
                refreshPromise = API.post("/auth/refresh")
                    .finally(() => {
                        refreshPromise = null;
                    });
            }

            const refreshResponse = await refreshPromise;
            if (refreshResponse.data?.accessToken) {
                setSocketAccessToken(refreshResponse.data.accessToken);
            }

            // Retry the original API request with the new cookie.
            return API(originalRequest);

        } catch (refreshError) {
            return Promise.reject(refreshError);
        }
    }
);

export default API;
