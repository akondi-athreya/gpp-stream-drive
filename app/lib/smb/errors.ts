import { InvalidPathError } from "@/app/lib/smb/path";

type ErrorLike = { code?: string; message?: string };

export class HttpError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = "HttpError";
        this.status = status;
    }
}

const AUTH_CODES = new Set([
    "STATUS_LOGON_FAILURE",
    "STATUS_ACCESS_DENIED",
    "STATUS_WRONG_PASSWORD",
    "STATUS_ACCOUNT_DISABLED",
    "STATUS_ACCOUNT_LOCKED_OUT",
    "EACCES",
    "EPERM",
]);

const NOT_FOUND_CODES = new Set([
    "STATUS_OBJECT_NAME_NOT_FOUND",
    "STATUS_OBJECT_PATH_NOT_FOUND",
    "STATUS_NO_SUCH_FILE",
    "ENOENT",
]);

export function toHttpError(error: unknown): HttpError {
    if (error instanceof HttpError) return error;
    if (error instanceof InvalidPathError) return new HttpError(400, "Invalid path.");

    const err = error as ErrorLike;
    const code = (err?.code ?? "").toUpperCase();
    const message = (err?.message ?? "").toLowerCase();

    if (
        AUTH_CODES.has(code) ||
        message.includes("logon failure") ||
        message.includes("authentication") ||
        message.includes("access denied")
    ) {
        return new HttpError(401, "Authentication failed. Please check your credentials.");
    }

    if (
        NOT_FOUND_CODES.has(code) ||
        message.includes("not found") ||
        message.includes("no such file")
    ) {
        return new HttpError(404, "Path not found.");
    }

    return new HttpError(500, "Internal server error.");
}