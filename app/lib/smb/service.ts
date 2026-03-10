import type SMB2 from "@marsaud/smb2";
import { createSmbClient } from "@/app/lib/smb/client";
import { joinSharePath, toSmbPath } from "@/app/lib/smb/path";

type SmbStats = {
    size?: number;
    mtime?: Date | string;
    isDirectory: () => boolean;
};

export type DirectoryItem = {
    name: string;
    type: "file" | "directory";
    size: number;
    lastModified: string;
};

async function withClient<T>(fn: (client: SMB2) => Promise<T>): Promise<T> {
    const client = createSmbClient();
    try {
        return await fn(client);
    } finally {
        client.disconnect();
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

        const items = await Promise.all(
            names.map(async (name) => {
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