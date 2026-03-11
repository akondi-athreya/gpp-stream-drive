import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { detectMimeType, sanitizeHeaderFileName } from "@/app/lib/http/file-mime";
import { toHttpError } from "@/app/lib/smb/errors";
import { normalizeSharePath } from "@/app/lib/smb/path";
import { openFileStream } from "@/app/lib/smb/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
    const rawPath = request.nextUrl.searchParams.get("path");

    if (!rawPath) {
        return NextResponse.json(
            { error: "Path query parameter 'path' is required." },
            { status: 400 }
        );
    }

    try {
        const normalizedPath = normalizeSharePath(rawPath);
        const file = await openFileStream(normalizedPath);
        const body = Readable.toWeb(file.stream) as ReadableStream<Uint8Array>;
        const safeFileName = sanitizeHeaderFileName(file.filename);

        return new NextResponse(body, {
            status: 200,
            headers: {
                "Content-Type": detectMimeType(file.filename),
                "Content-Disposition": `attachment; filename="${safeFileName}"`,
                "Content-Length": String(file.size),
            },
        });
    } catch (error) {
        const httpError = toHttpError(error);
        return NextResponse.json({ error: httpError.message }, { status: httpError.status });
    }
}
