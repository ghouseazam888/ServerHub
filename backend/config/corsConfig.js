const isLocalOrigin = (origin) => {
    try {
        const url = new URL(origin);
        return (
            url.protocol === "http:" &&
            ["localhost", "127.0.0.1"].includes(url.hostname)
        );
    } catch {
        return false;
    }
};

export const getCorsOptions = () => {
    const allowedOrigins = [
        "https://serverhubfrontend.vercel.app",
        ...(process.env.FRONTEND_URL || "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean)
    ];

    return {
        origin(origin, callback) {
            if (!origin || isLocalOrigin(origin) || allowedOrigins.includes(origin)) {
                callback(null, true);
                return;
            }

            callback(new Error("Origin is not allowed by CORS"));
        },
        credentials: true
    };
};
