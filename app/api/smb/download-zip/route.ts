import { Readable, PassThrough } from "node:stream";
import archiver from "archiver";
import { NextRequest, NextResponse } from "next/server";
import { normalizeSharePath } from "@/app/lib/smb/path";
import { openFileStream } from "@/app/lib/smb/service";
import { toHttpError } from "@/app/lib/smb/errors";
import { sanitizeHeaderFileName } from "@/app/lib/http/file-mime";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
    try {
        // validate body + normalize paths
        const body = await request.json();
        const paths = Array.isArray(body.paths) ? body.paths : [body.paths];
        const normalizedPaths = paths.map(normalizeSharePath);

        // open all files with openFileStream
        const fileStreams = await Promise.all(
            normalizedPaths.map(openFileStream)
        );

        // setup archiver + passthrough
        const archive = archiver("zip");
        const passThrough = new PassThrough();
        archive.pipe(passThrough);

        // add files to archive
        fileStreams.forEach((file) => {
            const safeFileName = sanitizeHeaderFileName(file.filename);
            archive.append(file.stream, { name: safeFileName });
        });

        // finalize archive
        archive.finalize();

        // return streaming response
        return new NextResponse(Readable.toWeb(passThrough) as ReadableStream<Uint8Array>, {
            status: 200,
            headers: {
                "Content-Type": "application/zip",
                "Content-Disposition": `attachment; filename="archive.zip"`,
            },
        });
    } catch (error) {
        const httpError = toHttpError(error);
        return NextResponse.json({ error: httpError.message }, { status: httpError.status });
    }
}