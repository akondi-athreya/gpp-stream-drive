import path from "node:path";

const EXTENSION_TO_MIME: Record<string, string> = {
    ".txt": "text/plain; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".csv": "text/csv; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
};

export function detectMimeType(fileName: string): string {
    const extension = path.extname(fileName).toLowerCase();
    return EXTENSION_TO_MIME[extension] ?? "application/octet-stream";
}

export function sanitizeHeaderFileName(fileName: string): string {
    return fileName.replace(/["\\\r\n]/g, "_");
}
