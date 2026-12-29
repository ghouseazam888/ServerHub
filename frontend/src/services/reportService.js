import API from "./axiosInstance";

export const submitReport = async (reportData) => {
    const response = await API.post("/reports", reportData);
    return response.data;
};
