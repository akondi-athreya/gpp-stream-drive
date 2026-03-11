"use client";

import dynamic from "next/dynamic";

const TreeExplorer = dynamic(() => import("./TreeExplorer"), {
  ssr: false,
  loading: () => (
    <div data-test-id="file-browser-container" className="p-4 text-sm text-gray-600">
      Loading file browser...
    </div>
  ),
});

export default function FileBrowserShell() {
  return <TreeExplorer />;
}
