type SmbConfig = {
    host: string;
    port: number;
    share: string;
    username: string;
    password: string;
    domain: string;
};

let cachedConfig: SmbConfig | null = null;

function requiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

export function getSmbConfig(): SmbConfig {
    if (cachedConfig) return cachedConfig;

    const host = requiredEnv("SMB_HOST");
    const share = requiredEnv("SMB_SHARE");
    const username = requiredEnv("SMB_USERNAME");
    const password = requiredEnv("SMB_PASSWORD");
    const port = Number(process.env.SMB_PORT ?? "445");

    if (!Number.isInteger(port) || port <= 0) {
        throw new Error("SMB_PORT must be a positive integer.");
    }

    cachedConfig = {
        host,
        port,
        share,
        username,
        password,
        domain: process.env.SMB_DOMAIN ?? "WORKGROUP",
    };

    return cachedConfig;
}