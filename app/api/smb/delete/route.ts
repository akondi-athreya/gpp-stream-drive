import { NextRequest } from "next/server";
import { deleteFile } from "@/app/lib/smb/service";

export const runtime = "nodejs";

export async function DELETE(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const path = searchParams.get("path");

        if (!path) {
            return new Response("Path query parameter 'path' is required.", { status: 400 });
        }

        // normalize the path
        const normalizedPath = path.startsWith("/") ? path : `/${path}`;

        await deleteFile(normalizedPath);

        return new Response(JSON.stringify({
            "success": true,
            "message": "File deleted successfully",
        }), {
            status: 200,
            headers: {
                "Content-Type": "application/json",
            },
        });
    } catch (error) {
        console.error("Error deleting file:", error);
        
        const errorMessage = error instanceof Error ? error.message : String(error);
        const isNotFound = errorMessage.includes("STATUS_OBJECT_NAME_NOT_FOUND") || 
                          errorMessage.includes("ENOENT");
        
        return new Response(JSON.stringify({
            "success": false,
            "message": isNotFound ? "File not found" : "Failed to delete file",
            "error": errorMessage,
        }), {
            status: isNotFound ? 404 : 500,
            headers: {
                "Content-Type": "application/json",
            },
        });
    }
}