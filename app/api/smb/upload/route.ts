import { NextRequest } from 'next/server';
import { uploadFile } from '@/app/lib/smb/service';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
    try {
        const searchParams = request.nextUrl.searchParams;
        const params = searchParams.get('path') || '/';

        const formData = await request.formData()
        const file = formData.get("file")

        // check instanceof file
        if (!(file instanceof File)) {
            return new Response("No file uploaded", { status: 400 });
        }

        // convert the fi;e to buffer
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // call service upload
        const uploadedPath = await uploadFile(params, file.name, buffer);

        return new Response(JSON.stringify({
            "success": true,
            "message": "File uploaded successfully",
            "filePath": uploadedPath
        }), {
            status: 201,
            headers: {
                "Content-Type": "application/json",
            },
        });
    } catch (error) {
        console.error("Error uploading file:", error);
        return new Response(JSON.stringify({
            "success": false,
            "message": "Failed to upload file",
            "error": error instanceof Error ? error.message : String(error),
        }), {
            status: 500,
            headers: {
                "Content-Type": "application/json",
            },
        });
    }
}