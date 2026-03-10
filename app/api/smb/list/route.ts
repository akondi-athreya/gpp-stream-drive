import { NextRequest, NextResponse } from "next/server";
import { toHttpError } from "@/app/lib/smb/errors";
import { normalizeSharePath } from "@/app/lib/smb/path";
import { listDirectory } from "@/app/lib/smb/service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
    const rawPath = request.nextUrl.searchParams.get("path");

    try {
        const path = normalizeSharePath(rawPath);
        const items = await listDirectory(path);
        return NextResponse.json(items, { status: 200 });
    } catch (error) {
        const httpError = toHttpError(error);
        return NextResponse.json({ error: httpError.message }, { status: httpError.status });
    }
}