"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import FilePreviewSidebar, { type PreviewState } from "./FilePreviewSidebar";
import { canPreviewFile } from "@/app/lib/fileTypeDetector";

// ── Types ──────────────────────────────────────────────────────────
interface DirectoryItem {
    name: string;
    type: "file" | "directory";
    size: number;
    lastModified: string;
}

interface TreeNodeProps {
    name: string;
    path: string;
    type: "file" | "directory";
    size: number;
    lastModified: string;
    depth: number;
    isExpanded: boolean;
    onToggle: (path: string) => void;
    onNavigate: (path: string) => void;
    onFileAction: (path: string) => void;
    onDownloadFile: (path: string) => void;
    childItems: DirectoryItem[];
    isLoading: boolean;
    cache: Map<string, DirectoryItem[]>;
    expandedFolders: Set<string>;
    loadingFolders: Set<string>;
}

// ── Utility ────────────────────────────────────────────────────────
function formatBytes(bytes: number): string {
    if (bytes === 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── SVG Icons ──────────────────────────────────────────────────────
const ChevronRightIcon = ({ rotated }: { rotated: boolean }) => (
    <svg
        viewBox="0 0 16 16"
        fill="currentColor"
        className={`w-3 h-3 transition-transform duration-150 ${rotated ? "rotate-90" : ""}`}
    >
        <path d="M6.22 3.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L9.94 8 6.22 4.28a.75.75 0 0 1 0-1.06Z" />
    </svg>
);

const FolderIcon = ({ open }: { open: boolean }) => (
    <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-amber-400 shrink-0">
        {open ? (
            <path d="M.513 1.513A1.75 1.75 0 0 1 1.75 1h3.5c.55 0 1.07.26 1.4.7l.9 1.2a.25.25 0 0 0 .2.1H12.25A1.75 1.75 0 0 1 14 4.75V12a1.75 1.75 0 0 1-1.75 1.75H1.75A1.75 1.75 0 0 1 0 12V2.75c0-.464.184-.909.513-1.237Z" />
        ) : (
            <path d="M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25v-8.5A1.75 1.75 0 0 0 14.25 3H7.5a.25.25 0 0 1-.2-.1l-.9-1.2C6.07 1.26 5.55 1 5 1H1.75Z" />
        )}
    </svg>
);

const getFileIcon = (name: string) => {
    const ext = name.split(".").pop()?.toLowerCase() || "";

    if (["jpg", "jpeg", "png", "gif", "svg", "webp", "bmp", "ico"].includes(ext))
        return (
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-emerald-500 shrink-0">
                <path d="M16 13.25A1.75 1.75 0 0 1 14.25 15H1.75A1.75 1.75 0 0 1 0 13.25V2.75C0 1.784.784 1 1.75 1h12.5c.966 0 1.75.784 1.75 1.75ZM1.75 2.5a.25.25 0 0 0-.25.25v7.19L6 6.01a.75.75 0 0 1 1.049.015l3.454 3.763 1.486-1.169a.75.75 0 0 1 .966.056L16 12.44V2.75a.25.25 0 0 0-.25-.25Zm-.25 10.75c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25v-.917l-2.963-2.963-1.468 1.154a.75.75 0 0 1-1.012-.074L5.607 7.63 1.5 11.732Z" />
            </svg>
        );

    if (["js", "ts", "jsx", "tsx", "py", "java", "cpp", "c", "h", "go", "rs", "rb", "php", "sh", "bash", "css", "scss", "html", "json", "yaml", "yml", "xml", "sql", "ini", "conf"].includes(ext))
        return (
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-blue-400 shrink-0">
                <path d="M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v12.5A1.75 1.75 0 0 1 14.25 16H1.75A1.75 1.75 0 0 1 0 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25V1.75a.25.25 0 0 0-.25-.25ZM5.22 5.22a.75.75 0 0 1 0 1.06L3.28 8.25l1.94 1.97a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L1.97 9.03a.75.75 0 0 1 0-1.06l2.19-2.25a.75.75 0 0 1 1.06.5Zm5.56 0a.75.75 0 0 1 1.06-.5l2.19 2.25a.75.75 0 0 1 0 1.06l-2.19 2.25a.75.75 0 0 1-1.086-1.036l1.94-1.97-1.94-1.97a.749.749 0 0 1 .026-1.084Zm-1.75-1.5a.75.75 0 0 1 .47.953l-2.5 8a.75.75 0 0 1-1.422-.472l2.5-8a.75.75 0 0 1 .952-.47Z" />
            </svg>
        );

    if (ext === "pdf")
        return (
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-red-400 shrink-0">
                <path d="M3.75 0A1.75 1.75 0 0 0 2 1.75v12.5C2 15.216 2.784 16 3.75 16h8.5A1.75 1.75 0 0 0 14 14.25V4.664c0-.464-.184-.909-.513-1.237L10.573.513A1.75 1.75 0 0 0 9.336 0ZM3.5 1.75a.25.25 0 0 1 .25-.25h5.336a.25.25 0 0 1 .177.073l2.914 2.914a.25.25 0 0 1 .073.177v9.586a.25.25 0 0 1-.25.25h-8.5a.25.25 0 0 1-.25-.25Z" />
            </svg>
        );

    if (["mp3", "wav", "flac", "aac", "ogg", "m4a", "wma"].includes(ext))
        return (
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-purple-400 shrink-0">
                <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Zm4.879-2.773 4.264 2.559a.25.25 0 0 1 0 .428l-4.264 2.559A.25.25 0 0 1 6 10.559V5.442a.25.25 0 0 1 .379-.215Z" />
            </svg>
        );

    if (["mp4", "webm", "avi", "mov", "mkv", "flv", "wmv", "m4v"].includes(ext))
        return (
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-pink-400 shrink-0">
                <path d="M16 3.75v8.5A1.75 1.75 0 0 1 14.25 14H1.75A1.75 1.75 0 0 1 0 12.25v-8.5C0 2.784.784 2 1.75 2h12.5c.966 0 1.75.784 1.75 1.75Zm-1.5 0a.25.25 0 0 0-.25-.25H1.75a.25.25 0 0 0-.25.25v8.5c0 .138.112.25.25.25h12.5a.25.25 0 0 0 .25-.25Z" />
            </svg>
        );

    if (["zip", "rar", "7z", "tar", "gz"].includes(ext))
        return (
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-amber-600 shrink-0">
                <path d="M3.75 0A1.75 1.75 0 0 0 2 1.75v12.5C2 15.216 2.784 16 3.75 16h8.5A1.75 1.75 0 0 0 14 14.25V4.664c0-.464-.184-.909-.513-1.237L10.573.513A1.75 1.75 0 0 0 9.336 0ZM3.5 1.75a.25.25 0 0 1 .25-.25H7.5v1h-1v1h1v1h-1v1h1v1H6v1h1v1H6v1H4V1.5L3.5 1.75ZM9.5 1.56l2.914 2.914a.25.25 0 0 1 .073.177V4.5H9.75A.25.25 0 0 1 9.5 4.25V1.56Z" />
            </svg>
        );

    if (["md", "txt", "log", "rst", "csv"].includes(ext))
        return (
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-slate-400 shrink-0">
                <path d="M0 3.75A.75.75 0 0 1 .75 3h14.5a.75.75 0 0 1 0 1.5H.75A.75.75 0 0 1 0 3.75Zm0 4a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H.75A.75.75 0 0 1 0 7.75Zm0 4a.75.75 0 0 1 .75-.75h7.5a.75.75 0 0 1 0 1.5H.75A.75.75 0 0 1 0 11.75Z" />
            </svg>
        );

    return (
        <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 text-slate-400 shrink-0">
            <path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688Z" />
        </svg>
    );
};

const EyeIcon = () => (
    <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
        <path d="M8 2C4.16 2 1.013 4.688.116 8.253a.75.75 0 0 0 0 .494C1.013 12.312 4.16 15 8 15s6.987-2.688 7.884-6.253a.75.75 0 0 0 0-.494C14.987 4.688 11.84 2 8 2Zm0 11.5a6 6 0 0 1-5.848-4.5 6 6 0 0 1 11.696 0A6 6 0 0 1 8 13.5Zm0-7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />
    </svg>
);

const DownloadIcon = () => (
    <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
        <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Zm1.22-7.97L7 8.94V2.75a.75.75 0 0 1 1.5 0v6.19l3.03-3.03a.749.749 0 1 1 1.06 1.06l-4.25 4.25a.749.749 0 0 1-1.06 0L3.03 7.06A.749.749 0 0 1 3.97 6.03Z" />
    </svg>
);

const HomeIcon = () => (
    <svg viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
        <path d="M6.906.664a1.749 1.749 0 0 1 2.187 0l5.25 4.2c.415.332.657.835.657 1.367v7.019A1.75 1.75 0 0 1 13.25 15h-3.5a.75.75 0 0 1-.75-.75V9H7v5.25a.75.75 0 0 1-.75.75h-3.5A1.75 1.75 0 0 1 1 13.25V6.23c0-.531.242-1.034.657-1.366l5.25-4.2Zm1.25 1.171a.25.25 0 0 0-.312 0l-5.25 4.2a.25.25 0 0 0-.094.196v7.019c0 .138.112.25.25.25H5.5V8.25a.75.75 0 0 1 .75-.75h3.5a.75.75 0 0 1 .75.75v5.25h2.75a.25.25 0 0 0 .25-.25V6.23a.25.25 0 0 0-.094-.195Z" />
    </svg>
);

const ChevronSmallIcon = () => (
    <svg viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3 text-slate-300">
        <path d="M6.22 3.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L9.94 8 6.22 4.28a.75.75 0 0 1 0-1.06Z" />
    </svg>
);

const StorageIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-5 h-5">
        <path d="M3 6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6Z" />
        <path d="M3 13a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-2Z" />
        <circle cx="18" cy="7" r="1" fill="currentColor" />
        <circle cx="18" cy="14" r="1" fill="currentColor" />
    </svg>
);

// ── TreeNode ────────────────────────────────────────────────────────
const TreeNode = ({
    name,
    path,
    type,
    size,
    lastModified,
    depth,
    isExpanded,
    onToggle,
    onNavigate,
    onFileAction,
    onDownloadFile,
    childItems,
    isLoading,
    cache,
    expandedFolders,
    loadingFolders,
}: TreeNodeProps) => {
    const isFolder = type === "directory";
    const hasChildren = childItems.length > 0;
    const isFile = type === "file";
    const canPreview = isFile && canPreviewFile(name);

    const handleItemClick = () => {
        if (isFolder) {
            onNavigate(path);
        } else {
            onFileAction(path);
        }
    };

    return (
        <div>
            {/* Row */}
            <div
                className="group flex items-center h-8 gap-0.5 rounded-md hover:bg-slate-100 select-none transition-colors duration-75"
                style={{ paddingLeft: `${depth * 12 + 4}px`, paddingRight: "4px" }}
            >
                {/* Expand toggle */}
                <div className="w-5 h-5 flex items-center justify-center shrink-0">
                    {isFolder ? (
                        <button
                            onClick={(e) => { e.stopPropagation(); onToggle(path); }}
                            className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-slate-700 rounded transition-colors"
                            data-test-id={`tree-folder-node-${name}`}
                        >
                            <ChevronRightIcon rotated={isExpanded} />
                        </button>
                    ) : null}
                </div>

                {/* Icon */}
                <div className="w-5 h-5 flex items-center justify-center shrink-0 mr-1">
                    {isFolder ? <FolderIcon open={isExpanded} /> : getFileIcon(name)}
                </div>

                {/* Name */}
                <button
                    onClick={handleItemClick}
                    className={`flex-1 text-left text-sm font-medium truncate transition-colors ${
                        isFolder
                            ? "text-slate-700 hover:text-slate-900"
                            : canPreview
                              ? "text-slate-600 hover:text-violet-700 cursor-pointer"
                              : "text-slate-600 hover:text-slate-900"
                    }`}
                    title={`${path}${canPreview ? " · click to preview" : ""}`}
                >
                    {name}
                </button>

                {/*
                  ── Action buttons ──────────────────────────────────
                  Always rendered with fixed width so they NEVER cause
                  layout shift. opacity-0 → opacity-100 only changes
                  the visual opacity, not the box size.
                */}
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    {isFile && canPreview && (
                        <button
                            onClick={(e) => { e.stopPropagation(); onFileAction(path); }}
                            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition-colors"
                            title="Preview"
                        >
                            <EyeIcon />
                        </button>
                    )}
                    {isFile && (
                        <button
                            onClick={(e) => { e.stopPropagation(); onDownloadFile(path); }}
                            className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            title="Download"
                        >
                            <DownloadIcon />
                        </button>
                    )}
                    {/* Spacer to keep consistent width when no file actions */}
                    {isFolder && <span className="w-6 h-6" />}
                </div>

                {/* Meta */}
                <span
                    className="shrink-0 text-xs text-slate-400 w-16 text-right tabular-nums"
                    title={`Last modified: ${new Date(lastModified).toLocaleString()}`}
                >
                    {isFolder ? (isLoading ? "" : `${childItems.length} items`) : formatBytes(size)}
                </span>
            </div>

            {/* Children */}
            {isFolder && isExpanded && (
                <div data-test-id={`tree-children-${name}`}>
                    {isLoading ? (
                        <div
                            className="flex items-center gap-2 h-8 text-slate-400 text-xs"
                            style={{ paddingLeft: `${(depth + 1) * 12 + 4 + 22}px` }}
                            data-test-id={`tree-loading-${name}`}
                        >
                            <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M8 1.5A6.5 6.5 0 1 0 14.5 8" strokeLinecap="round" />
                            </svg>
                            Loading…
                        </div>
                    ) : hasChildren ? (
                        childItems.map((child) => {
                            const childPath = `${path}${path === "/" ? "" : "/"}${child.name}`;
                            return (
                                <TreeNode
                                    key={child.name}
                                    name={child.name}
                                    path={childPath}
                                    type={child.type}
                                    size={child.size}
                                    lastModified={child.lastModified}
                                    depth={depth + 1}
                                    isExpanded={expandedFolders.has(childPath)}
                                    onToggle={onToggle}
                                    onNavigate={onNavigate}
                                    onFileAction={onFileAction}
                                    onDownloadFile={onDownloadFile}
                                    childItems={cache.get(childPath) || []}
                                    isLoading={loadingFolders.has(childPath)}
                                    cache={cache}
                                    expandedFolders={expandedFolders}
                                    loadingFolders={loadingFolders}
                                />
                            );
                        })
                    ) : (
                        <div
                            className="flex items-center h-8 text-slate-400 text-xs italic"
                            style={{ paddingLeft: `${(depth + 1) * 12 + 4 + 22}px` }}
                        >
                            Empty folder
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// ── TreeExplorer ───────────────────────────────────────────────────
export default function TreeExplorer() {
    const [currentPath, setCurrentPath] = useState("/");
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["/"]));
    const [loadingFolders, setLoadingFolders] = useState<Set<string>>(new Set());
    const [cache, setCache] = useState<Map<string, DirectoryItem[]>>(new Map());
    const [allItems, setAllItems] = useState<DirectoryItem[]>([]);
    const [previewState, setPreviewState] = useState<PreviewState>({
        isOpen: false,
        filePath: "",
        fileName: "",
    });

    const fetchDirectory = useCallback(
        async (path: string) => {
            if (cache.has(path)) return cache.get(path) || [];

            setLoadingFolders((prev) => new Set(prev).add(path));
            try {
                const url = new URL(
                    `/api/smb/list?path=${encodeURIComponent(path)}`,
                    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
                );
                const response = await fetch(url.toString());
                if (!response.ok) throw new Error("Failed to fetch directory");

                const items: DirectoryItem[] = await response.json();
                const newCache = new Map(cache);
                newCache.set(path, items);
                setCache(newCache);
                if (path === currentPath) setAllItems(items);
                return items;
            } catch (error) {
                console.error("Error fetching directory:", error);
                return [];
            } finally {
                setLoadingFolders((prev) => {
                    const next = new Set(prev);
                    next.delete(path);
                    return next;
                });
            }
        },
        [cache, currentPath]
    );

    const handleToggleFolder = useCallback(
        async (path: string) => {
            const isExpanded = expandedFolders.has(path);
            if (isExpanded) {
                setExpandedFolders((prev) => { const n = new Set(prev); n.delete(path); return n; });
                return;
            }
            setExpandedFolders((prev) => new Set(prev).add(path));
            await fetchDirectory(path);
        },
        [expandedFolders, fetchDirectory]
    );

    const handleNavigate = useCallback(
        async (path: string) => {
            setCurrentPath(path);
            setExpandedFolders((prev) => new Set(prev).add(path));
            const items = await fetchDirectory(path);
            setAllItems(items);
        },
        [fetchDirectory]
    );

    const handleFileAction = useCallback((path: string) => {
        setPreviewState({ isOpen: true, filePath: path, fileName: path.split("/").pop() || "file" });
    }, []);

    const handleDownloadFile = useCallback((path: string) => {
        const link = document.createElement("a");
        link.href = `/api/smb/download?path=${encodeURIComponent(path)}`;
        link.download = path.split("/").pop() || "file";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, []);

    const initializeRoot = useCallback(async () => {
        const items = await fetchDirectory("/");
        setAllItems(items);
    }, [fetchDirectory]);

    useEffect(() => {
        if (cache.size === 0) void initializeRoot();
    }, [cache.size, initializeRoot]);

    const breadcrumbs = useMemo(() => {
        const parts = currentPath.split("/").filter(Boolean);
        return [
            { name: "Home", path: "/" },
            ...parts.map((part, idx) => ({
                name: part,
                path: "/" + parts.slice(0, idx + 1).join("/"),
            })),
        ];
    }, [currentPath]);

    const isRootLoading = loadingFolders.has("/") && allItems.length === 0;
    const itemCount = allItems.length;
    const folderCount = allItems.filter((i) => i.type === "directory").length;
    const fileCount = allItems.filter((i) => i.type === "file").length;

    return (
        <div className="h-screen flex flex-col bg-slate-50 font-sans">

            {/* ── Top Bar ── */}
            <header className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                        <StorageIcon />
                    </div>
                    <div>
                        <h1 className="text-sm font-semibold tracking-tight">StreamDrive</h1>
                        <p className="text-xs text-slate-400">SMB File Explorer</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                    Connected
                </div>
            </header>

            {/* ── Breadcrumb Bar ── */}
            <div
                className="bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-1 text-sm overflow-x-auto shrink-0"
                data-test-id="breadcrumb-bar"
            >
                {breadcrumbs.map((crumb, idx) => (
                    <span key={crumb.path} className="flex items-center gap-1 whitespace-nowrap">
                        {idx > 0 && <ChevronSmallIcon />}
                        <button
                            onClick={() => handleNavigate(crumb.path)}
                            className={`flex items-center gap-1.5 px-1.5 py-0.5 rounded transition-colors ${
                                currentPath === crumb.path
                                    ? "text-slate-900 font-semibold cursor-default bg-slate-100"
                                    : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                            }`}
                            data-test-id={`breadcrumb-link-${crumb.path === "/" ? "root" : crumb.name.toLowerCase()}`}
                        >
                            {idx === 0 && <HomeIcon />}
                            {crumb.name}
                        </button>
                    </span>
                ))}
            </div>

            {/* ── Content Area ── */}
            <div className="flex-1 overflow-y-auto" data-test-id="file-browser-container">

                {/* File list panel */}
                <div className="bg-white mx-4 my-4 rounded-xl border border-slate-200 shadow-sm overflow-hidden">

                    {/* Panel header */}
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100 bg-slate-50/70">
                        <div className="flex items-center gap-3 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">{itemCount} items</span>
                            <span className="text-slate-300">·</span>
                            <span>{folderCount} folders</span>
                            <span className="text-slate-300">·</span>
                            <span>{fileCount} files</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs font-medium text-slate-400 pr-1">
                            <span className="w-16 text-right">Size</span>
                        </div>
                    </div>

                    {/* Items */}
                    <div className="divide-y divide-slate-50 px-1.5 py-1.5">
                        {isRootLoading ? (
                            /* Loading skeleton */
                            Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="flex items-center gap-2 h-8 px-2 rounded animate-pulse">
                                    <div className="w-3 h-3 bg-slate-200 rounded" />
                                    <div className="w-4 h-4 bg-slate-200 rounded" />
                                    <div className="h-2.5 bg-slate-200 rounded flex-1" style={{ maxWidth: `${40 + i * 8}%` }} />
                                </div>
                            ))
                        ) : allItems.length === 0 && cache.size > 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-10 h-10 mb-3 text-slate-300">
                                    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
                                </svg>
                                <p className="text-sm font-medium">This folder is empty</p>
                            </div>
                        ) : (
                            allItems.map((item) => {
                                const itemPath = `${currentPath === "/" ? "" : currentPath}/${item.name}`;
                                return (
                                    <TreeNode
                                        key={item.name}
                                        name={item.name}
                                        path={itemPath}
                                        type={item.type}
                                        size={item.size}
                                        lastModified={item.lastModified}
                                        depth={0}
                                        isExpanded={expandedFolders.has(itemPath)}
                                        onToggle={handleToggleFolder}
                                        onNavigate={handleNavigate}
                                        onFileAction={handleFileAction}
                                        onDownloadFile={handleDownloadFile}
                                        childItems={cache.get(itemPath) || []}
                                        isLoading={loadingFolders.has(itemPath)}
                                        cache={cache}
                                        expandedFolders={expandedFolders}
                                        loadingFolders={loadingFolders}
                                    />
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {/* ── Status Bar ── */}
            <footer className="bg-white border-t border-slate-200 px-5 py-2 flex items-center justify-between text-xs text-slate-400 shrink-0">
                <span>
                    Path: <code className="font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">{currentPath}</code>
                </span>
                <span>{cache.size} director{cache.size === 1 ? "y" : "ies"} cached</span>
            </footer>

            {/* ── Preview Sidebar ── */}
            <FilePreviewSidebar
                previewState={previewState}
                onClose={() => setPreviewState({ ...previewState, isOpen: false })}
            />
        </div>
    );
}

