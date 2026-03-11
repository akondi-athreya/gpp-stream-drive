'use client';

import React, { useEffect, useState } from 'react';
import { getLanguageForCode } from '@/app/lib/fileTypeDetector';

interface TextFilePreviewProps {
  filePath: string;
  fileName: string;
  fileType: 'text' | 'code';
  onError?: (error: string) => void;
}

export default function TextFilePreview({
  filePath,
  fileName,
  fileType,
  onError,
}: TextFilePreviewProps) {
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`/api/smb/preview?path=${encodeURIComponent(filePath)}`);

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `Failed to load file (${response.status})`);
        }

        const text = await response.text();
        setContent(text);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        onError?.(message);
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [filePath, onError]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-red-500 px-4">
          <p className="font-semibold">Failed to preview file</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const language = fileType === 'code' ? getLanguageForCode(fileName) : 'plaintext';
  const lines = content.split('\n');
  const maxLineNumberLength = lines.length.toString().length;

  return (
    <div className="h-full flex flex-col bg-gray-900 text-gray-100">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-700 bg-gray-800">
        <p className="text-sm font-semibold truncate">{fileName}</p>
        <p className="text-xs text-gray-400 mt-1">
          {lines.length} lines • {language}
        </p>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <pre className="p-4 text-sm leading-relaxed font-mono">
          <code>
            {lines.map((line, index) => (
              <div key={index} className="flex">
                <span className="inline-block w-12 text-right pr-4 text-gray-500 shrink-0 select-none">
                  {String(index + 1).padStart(maxLineNumberLength, ' ')}
                </span>
                <span className="flex-1 wrap-break-word whitespace-pre-wrap">{line || ' '}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>

      {/* Info Footer */}
      <div className="px-4 py-2 border-t border-gray-700 bg-gray-800 text-xs text-gray-400">
        <p>Pro tip: Use Ctrl+F to search within the preview</p>
      </div>
    </div>
  );
}
