export const isSystemAdminEmail = (email) => {
    const allowedEmails = (process.env.SYSTEM_ADMIN_EMAILS || "")
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean);

    return allowedEmails.includes(String(email || "").trim().toLowerCase());
};
