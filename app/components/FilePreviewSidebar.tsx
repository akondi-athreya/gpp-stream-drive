'use client';

import React, { useEffect } from 'react';
import FilePreviewContent from './FilePreviewContent';

export interface PreviewState {
  isOpen: boolean;
  filePath: string;
  fileName: string;
}

interface FilePreviewSidebarProps {
  previewState: PreviewState;
  onClose: () => void;
}

function getFileTypeLabel(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const labels: Record<string, string> = {
    pdf: 'PDF Document', txt: 'Text File', md: 'Markdown',
    js: 'JavaScript', ts: 'TypeScript', jsx: 'React JSX', tsx: 'React TSX',
    py: 'Python', java: 'Java', go: 'Go', rs: 'Rust', cpp: 'C++',
    json: 'JSON', yaml: 'YAML', yml: 'YAML', html: 'HTML', css: 'CSS',
    jpg: 'JPEG Image', jpeg: 'JPEG Image', png: 'PNG Image', gif: 'GIF Image',
    svg: 'SVG Image', webp: 'WebP Image',
    mp3: 'MP3 Audio', wav: 'WAV Audio', flac: 'FLAC Audio', aac: 'AAC Audio',
    mp4: 'MP4 Video', webm: 'WebM Video', mov: 'QuickTime Video',
  };
  return labels[ext] || (ext ? `${ext.toUpperCase()} File` : 'File');
}

export default function FilePreviewSidebar({ previewState, onClose }: FilePreviewSidebarProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && previewState.isOpen) onClose();
    };
    if (previewState.isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [previewState.isOpen, onClose]);

  return (
    <>
      {/* Dimmed overlay */}
      <div
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity duration-300 ${
          previewState.isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Sliding panel */}
      <aside
        className={`
          fixed top-0 right-0 h-screen z-50 flex flex-col
          bg-[#1e1e2e] text-slate-100 shadow-2xl
          transition-[transform,width] duration-300 ease-out
          ${previewState.isOpen
            ? 'translate-x-0 w-[50vw] min-w-95'
            : 'translate-x-full w-[50vw] min-w-95'}
        `}
        data-test-id="file-preview-sidebar"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-4 py-3 border-b border-white/10 bg-white/5 shrink-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                Preview
              </span>
            </div>
            <p className="text-sm font-semibold text-white truncate leading-tight">
              {previewState.fileName || '—'}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {previewState.fileName ? getFileTypeLabel(previewState.fileName) : ''}
            </p>
          </div>

          <button
            onClick={onClose}
            className="ml-4 mt-0.5 w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="Close preview (Esc)"
            title="Close (Esc)"
          >
            <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
              <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {previewState.isOpen && (
            <FilePreviewContent
              filePath={previewState.filePath}
              fileName={previewState.fileName}
              onError={(err) => console.error('Preview error:', err)}
            />
          )}
        </div>
      </aside>
    </>
  );
}

