'use client';

import React, { useEffect, useState } from 'react';

interface ImageFilePreviewProps {
  filePath: string;
  fileName: string;
  onError?: (error: string) => void;
}

export default function ImageFilePreview({
  filePath,
  fileName,
  onError,
}: ImageFilePreviewProps) {
  const [imageUrl, setImageUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    const fetchImage = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/smb/preview?path=${encodeURIComponent(filePath)}`);

        if (!response.ok) {
          throw new Error(`Failed to load image (${response.status})`);
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setImageUrl(url);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        onError?.(message);
      } finally {
        setLoading(false);
      }
    };

    fetchImage();

    // Cleanup: revoke URL when path changes or component unmounts
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filePath]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900">
        <div className="text-center text-red-500 px-4">
          <p className="font-semibold">Failed to preview image</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-900 text-gray-100">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-700 bg-gray-800 flex justify-between items-center">
        <p className="text-sm font-semibold truncate">{fileName}</p>
        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setZoom(Math.max(50, zoom - 10))}
            className="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded transition"
            aria-label="Zoom out"
          >
            −
          </button>
          <span className="w-12 text-center">{zoom}%</span>
          <button
            onClick={() => setZoom(Math.min(200, zoom + 10))}
            className="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded transition"
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            onClick={() => setZoom(100)}
            className="px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded transition ml-2"
            aria-label="Reset zoom"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Image Viewer */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-4">
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={fileName}
            style={{ transform: `scale(${zoom / 100})` }}
            className="max-h-full transition-transform duration-100 object-contain"
          />
        )}
      </div>

      {/* Info Footer */}
      <div className="px-4 py-2 border-t border-gray-700 bg-gray-800 text-xs text-gray-400">
        <p>Scroll to pan • Use +/- buttons to zoom</p>
      </div>
    </div>
  );
}
