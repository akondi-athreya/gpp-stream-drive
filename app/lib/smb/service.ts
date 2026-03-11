import type SMB2 from "@marsaud/smb2";
import pathModule from "node:path";
import { Readable } from "node:stream";
import { createSmbClient } from "@/app/lib/smb/client";
import { HttpError } from "@/app/lib/smb/errors";
import { joinSharePath, toSmbPath } from "@/app/lib/smb/path";

const DELETION_MARKERS_DIR = ".deletion_markers";

type SmbStats = {
    size?: number;
    mtime?: Date | string;
    isDirectory: () => boolean;
};

type SmbReadable = Readable & {
    fileSize?: number;
};

export type DirectoryItem = {
    name: string;
    type: "file" | "directory";
    size: number;
    lastModified: string;
};

export type StreamedFile = {
    stream: Readable;
    filename: string;
    size: number;
};

function disconnectSafely(client: SMB2): void {
    try {
        client.disconnect();
    } catch {
        // Ignore disconnect errors during cleanup.
    }
}

async function withClient<T>(fn: (client: SMB2) => Promise<T>): Promise<T> {
    const client = createSmbClient();
    try {
        return await fn(client);
    } finally {
        disconnectSafely(client);
    }
}

function toDirectoryItem(name: string, stats: SmbStats): DirectoryItem {
    const isDirectory = stats.isDirectory();
    const lastModified = stats.mtime
        ? new Date(stats.mtime).toISOString()
        : new Date(0).toISOString();

    return {
        name,
        type: isDirectory ? "directory" : "file",
        size: isDirectory ? 0 : Number(stats.size ?? 0),
        lastModified,
    };
}

export async function listDirectory(path: string): Promise<DirectoryItem[]> {
    return withClient(async (client) => {
        const smbPath = toSmbPath(path);
        const names = (await client.readdir(smbPath)) as string[];

        // Get list of deleted files (markers)
        const deletedFiles = new Set<string>();
        try {
            const markersDirPath = joinSharePath(smbPath, DELETION_MARKERS_DIR);
            const markerNames = (await client.readdir(markersDirPath)) as string[];
            markerNames.forEach((markerName) => {
                // Remove .marker suffix to get original filename
                const originalName = markerName.replace(/\.marker$/, "");
                deletedFiles.add(originalName);
            });
        } catch {
            // Markers directory doesn't exist yet, no deleted files
        }

        const items = await Promise.all(
            names
                .filter((name) => name !== DELETION_MARKERS_DIR && !deletedFiles.has(name))
                .map(async (name) => {
                    const fullPath = joinSharePath(smbPath, name);
                    const stats = (await client.stat(fullPath)) as unknown as SmbStats;
                    return toDirectoryItem(name, stats);
                })
        );

        return items.sort((a, b) => {
            if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
            return a.name.localeCompare(b.name);
        });
    });
}

export async function openFileStream(path: string): Promise<StreamedFile> {
    const client = createSmbClient();
    const smbPath = toSmbPath(path);

    try {
        const stats = (await client.stat(smbPath)) as unknown as SmbStats;

        if (stats.isDirectory()) {
            throw new HttpError(400, "Path must reference a file.");
        }

        const stream = (await client.createReadStream(smbPath)) as SmbReadable;
        const cleanup = () => disconnectSafely(client);

        stream.once("end", cleanup);
        stream.once("close", cleanup);
        stream.once("error", cleanup);

        const fallbackSize = Number(stats.size ?? 0);
        const streamSize = Number(stream.fileSize ?? fallbackSize);
        const size = Number.isFinite(streamSize) && streamSize >= 0 ? streamSize : 0;
        const filename = pathModule.posix.basename(smbPath || "download");

        return {
            stream,
            filename,
            size,
        };
    } catch (error) {
        disconnectSafely(client);
        throw error;
    }
}

export async function uploadFile(normalizedDirPath: string, fileName: string, data: Buffer): Promise<string> {
    return withClient(async (client) => {
        const smbDirPath = toSmbPath(normalizedDirPath);
        const smbFilePath = joinSharePath(smbDirPath, fileName);

        await client.writeFile(smbFilePath, data);
        return `/${smbFilePath}`;
    });
}

export async function deleteFile(normalizedFilePath: string): Promise<void> {
    return withClient(async (client) => {
        const smbPath = toSmbPath(normalizedFilePath);
        
        // Verify file exists
        await client.stat(smbPath);
        
        // Get directory and filename
        const dirPath = pathModule.posix.dirname(smbPath) || ".";
        const fileName = pathModule.posix.basename(smbPath);
        
        // Ensure markers directory exists
        const markersDirPath = joinSharePath(dirPath, DELETION_MARKERS_DIR);
        try {
            await client.stat(markersDirPath);
        } catch {
            // Directory doesn't exist, create it
            await client.mkdir(markersDirPath);
        }
        
        // Create marker file to indicate deletion
        const markerPath = joinSharePath(markersDirPath, `${fileName}.marker`);
        await client.writeFile(markerPath, Buffer.from("deleted"));
    });
}