import path from "node:path";

export class InvalidPathError extends Error {
    constructor(message = "Invalid path.") {
        super(message);
        this.name = "InvalidPathError";
    }
}

export function normalizeSharePath(input: string | null | undefined): string {
    const raw = (input ?? "/").trim() || "/";

    if (raw.includes("\0")) {
        throw new InvalidPathError();
    }

    const withLeadingSlash = raw.startsWith("/") ? raw : `/${raw}`;
    const segments = withLeadingSlash.split("/");

    if (segments.some((segment) => segment === "..")) {
        throw new InvalidPathError();
    }

    const normalized = path.posix.normalize(withLeadingSlash);
    return normalized === "." ? "/" : normalized;
}

export function toSmbPath(normalizedPath: string): string {
    if (normalizedPath === "/") {
        return "";
    }

    return normalizedPath.replace(/^\/+/, "");
}

export function joinSharePath(basePath: string, name: string): string {
    const safeName = name.replace(/^\/+/, "");

    if (!basePath) {
        return safeName;
    }

    return path.posix.join(basePath, safeName).replace(/^\/+/, "");
}