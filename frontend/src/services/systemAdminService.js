import API from "./axiosInstance";

export const getSystemOverview = async () => {
    const response = await API.get("/system-admin/overview");
    return response.data;
};

export const getSystemUsers = async (search = "", page = 1) => {
    const response = await API.get("/system-admin/users", {
        params: { search, page }
    });
    return response.data;
};

export const updateSystemUserStatus = async (userId, isActive) => {
    const response = await API.patch(
        `/system-admin/users/${userId}/status`,
        { isActive }
    );
    return response.data;
};

export const getSystemReports = async (status = "open") => {
    const response = await API.get("/system-admin/reports", {
        params: status === "all" ? {} : { status }
    });
    return response.data;
};

export const updateSystemReport = async (reportId, status, reviewNote = "") => {
    const response = await API.patch(
        `/system-admin/reports/${reportId}`,
        { status, reviewNote }
    );
    return response.data;
};

export const getSystemSettings = async () => {
    const response = await API.get("/system-admin/settings");
    return response.data;
};

export const updateSystemSettings = async (settings) => {
    const response = await API.put("/system-admin/settings", settings);
    return response.data;
};
