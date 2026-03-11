"use client";

import { useState, useCallback, useMemo, useEffect } from "react";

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
    isExpanded: boolean;
    onToggle: (path: string) => void;
    onNavigate: (path: string) => void;
    onFileAction: (path: string) => void;
    childItems: DirectoryItem[];
    isLoading: boolean;
    cache: Map<string, DirectoryItem[]>;
    expandedFolders: Set<string>;
    loadingFolders: Set<string>;
}

const getFileIcon = (name: string): string => {
    const ext = name.split(".").pop()?.toLowerCase() || "";
    const iconMap: Record<string, string> = {
        pdf: "📕",
        doc: "📘",
        docx: "📘",
        txt: "📄",
        md: "📝",
        json: "⚙️",
        jpg: "🖼️",
        jpeg: "🖼️",
        png: "🖼️",
        gif: "🖼️",
        svg: "🖼️",
        mp4: "🎬",
        mp3: "🎵",
        zip: "🗜️",
        rar: "🗜️",
        exe: "⚡",
        sh: "🔧",
        ts: "📘",
        js: "📘",
        tsx: "📘",
        jsx: "📘",
        css: "🎨",
        html: "🌐",
    };
    return iconMap[ext] || "📄";
};

const TreeNode = ({
    name,
    path,
    type,
    size,
    lastModified,
    isExpanded,
    onToggle,
    onNavigate,
    onFileAction,
    childItems,
    isLoading,
    cache,
    expandedFolders,
    loadingFolders,
}: TreeNodeProps) => {
    const isFolder = type === "directory";
    const hasChildren = childItems.length > 0;

    const handleItemClick = () => {
        if (isFolder) {
            onNavigate(path);
        } else {
            onFileAction(path);
        }
    };

    return (
        <div className="ml-4">
            <div className="flex items-center gap-2 py-1 hover:bg-gray-100 rounded px-2 mb-1">
                {isFolder ? (
                    <>
                        <button
                            onClick={() => onToggle(path)}
                            className="w-5 h-5 flex items-center justify-center text-gray-600 cursor-pointer hover:bg-gray-300 rounded transition"
                            title={isExpanded ? "Collapse" : "Expand"}
                        >
                            <span className="select-none text-sm">{isExpanded ? "▼" : "▶"}</span>
                        </button>
                        <span className="text-lg">📁</span>
                    </>
                ) : (
                    <>
                        <span className="w-5"></span>
                        <span className="text-lg">{getFileIcon(name)}</span>
                    </>
                )}

                <button
                    onClick={handleItemClick}
                    className={`flex-1 text-left font-medium transition ${isFolder
                            ? "text-gray-800 hover:text-blue-600 cursor-pointer"
                            : "text-gray-700 hover:text-green-600 cursor-pointer"
                        }`}
                    title={path}
                    data-test-id={isFolder ? `tree-folder-node-${name}` : undefined}
                >
                    {name}
                </button>

                <span
                    className="text-xs text-gray-500 whitespace-nowrap"
                    title={`Last modified: ${new Date(lastModified).toLocaleString()}`}
                >
                    {isFolder ? `${childItems.length} items` : `${(size / 1024).toFixed(1)} KB`}
                </span>
            </div>

            {isFolder && isExpanded && (
                <div data-test-id={`tree-children-${name}`}>
                    {isLoading ? (
                        <div className="ml-6 py-2 text-gray-500 text-sm flex items-center gap-2" data-test-id={`tree-loading-${name}`}>
                            <span className="animate-spin">⟳</span> Loading...
                        </div>
                    ) : hasChildren ? (
                        childItems.map((child) => (
                            <TreeNode
                                key={child.name}
                                name={child.name}
                                path={`${path}${path === "/" ? "" : "/"}${child.name}`}
                                type={child.type}
                                size={child.size}
                                lastModified={child.lastModified}
                                isExpanded={expandedFolders.has(
                                    `${path}${path === "/" ? "" : "/"}${child.name}`
                                )}
                                onToggle={onToggle}
                                onNavigate={onNavigate}
                                onFileAction={onFileAction}
                                childItems={
                                    cache.get(
                                        `${path}${path === "/" ? "" : "/"}${child.name}`
                                    ) || []
                                }
                                isLoading={loadingFolders.has(
                                    `${path}${path === "/" ? "" : "/"}${child.name}`
                                )}
                                cache={cache}
                                expandedFolders={expandedFolders}
                                loadingFolders={loadingFolders}
                            />
                        ))
                    ) : (
                        <div className="ml-6 py-2 text-gray-500 text-sm">Empty folder</div>
                    )}
                </div>
            )}
        </div>
    );
};

export default function TreeExplorer() {
    const [currentPath, setCurrentPath] = useState("/");
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
        new Set(["/"])
    );
    const [loadingFolders, setLoadingFolders] = useState<Set<string>>(new Set());
    const [cache, setCache] = useState<Map<string, DirectoryItem[]>>(
        new Map()
    );
    const [allItems, setAllItems] = useState<DirectoryItem[]>([]);

    // Fetch directory contents with cache
    const fetchDirectory = useCallback(
        async (path: string) => {
            if (cache.has(path)) {
                return cache.get(path) || [];
            }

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

                // Update allItems if this is the current directory
                if (path === currentPath) {
                    setAllItems(items);
                }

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

    // Handle folder toggle (expand/collapse)
    const handleToggleFolder = useCallback(
        async (path: string) => {
            const isExpanded = expandedFolders.has(path);

            if (!isExpanded) {
                // Expand: fetch if not cached
                await fetchDirectory(path);
            }

            setExpandedFolders((prev) => {
                const next = new Set(prev);
                if (next.has(path)) {
                    next.delete(path);
                } else {
                    next.add(path);
                }
                return next;
            });
        },
        [expandedFolders, fetchDirectory]
    );

    // Handle navigation to a folder
    const handleNavigate = useCallback(
        async (path: string) => {
            setCurrentPath(path);

            // Ensure folder is expanded
            setExpandedFolders((prev) => new Set(prev).add(path));

            // Fetch if not cached
            const items = await fetchDirectory(path);
            setAllItems(items);
        },
        [fetchDirectory]
    );

    // Handle file action (download)
    const handleFileAction = useCallback(
        (path: string) => {
            // Trigger download by opening the download endpoint
            const url = `/api/smb/download?path=${encodeURIComponent(path)}`;
            const link = document.createElement("a");
            link.href = url;
            link.download = path.split("/").pop() || "file";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        },
        []
    );

    // Initialize root on mount
    const initializeRoot = useCallback(async () => {
        const items = await fetchDirectory("/");
        setAllItems(items);
    }, [fetchDirectory]);

    // Initialize root if cache is empty
    useEffect(() => {
        if (cache.size === 0) {
            void initializeRoot();
        }
    }, [cache.size, initializeRoot]);

    // Build breadcrumb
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

    return (
        <div className="h-screen flex flex-col bg-white">
            {/* Header */}
            <div className="border-b border-gray-200 p-4 bg-linear-to-r from-blue-50 to-indigo-50">
                <h1 className="text-2xl font-bold text-gray-800 mb-3">📂 File Explorer</h1>

                {/* Breadcrumb Navigation */}
                <div className="flex items-center gap-2 text-sm bg-white rounded-lg px-3 py-2 border border-gray-200 overflow-x-auto" data-test-id="breadcrumb-bar">
                    {breadcrumbs.map((crumb, idx) => (
                        <div key={crumb.path} className="flex items-center gap-2 whitespace-nowrap">
                            <button
                                onClick={() => handleNavigate(crumb.path)}
                                className={`text-blue-600 hover:text-blue-800 transition font-medium ${currentPath === crumb.path ? "text-gray-800 cursor-default" : ""
                                    }`}
                                data-test-id={`breadcrumb-link-${crumb.name.toLowerCase()}`}
                            >
                                {crumb.name}
                            </button>
                            {idx < breadcrumbs.length - 1 && (
                                <span className="text-gray-400">/</span>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto p-4" data-test-id="file-browser-container">
                <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
                    {allItems.length === 0 && cache.size > 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            📭 This folder is empty
                        </div>
                    ) : (
                        <div>
                            <h2 className="text-lg font-semibold text-gray-800 mb-3">
                                Contents ({allItems.length})
                            </h2>
                            <div className="space-y-0">
                                {allItems.map((item) => (
                                    <TreeNode
                                        key={item.name}
                                        name={item.name}
                                        path={`${currentPath === "/" ? "" : currentPath
                                            }/${item.name}`}
                                        type={item.type}
                                        size={item.size}
                                        lastModified={item.lastModified}
                                        isExpanded={expandedFolders.has(
                                            `${currentPath === "/" ? "" : currentPath
                                            }/${item.name}`
                                        )}
                                        onToggle={handleToggleFolder}
                                        onNavigate={handleNavigate}
                                        onFileAction={handleFileAction}
                                        childItems={
                                            cache.get(
                                                `${currentPath === "/" ? "" : currentPath
                                                }/${item.name}`
                                            ) || []
                                        }
                                        isLoading={loadingFolders.has(
                                            `${currentPath === "/" ? "" : currentPath
                                            }/${item.name}`
                                        )}
                                        cache={cache}
                                        expandedFolders={expandedFolders}
                                        loadingFolders={loadingFolders}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Info */}
            <div className="border-t border-gray-200 bg-gray-50 px-4 py-2 text-xs text-gray-600">
                <div className="flex justify-between">
                    <span>Current Path: <code className="bg-white px-2 py-1 rounded">{currentPath}</code></span>
                    <span>Cache: {cache.size} folders loaded</span>
                </div>
            </div>
        </div>
    );
}
