'use client';

import React, { useEffect, useState } from 'react';

interface VideoFilePreviewProps {
  filePath: string;
  fileName: string;
  onError?: (error: string) => void;
}

export default function VideoFilePreview({
  filePath,
  fileName,
  onError,
}: VideoFilePreviewProps) {
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchVideo = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/smb/preview?path=${encodeURIComponent(filePath)}`);

        if (!response.ok) {
          throw new Error(`Failed to load video (${response.status})`);
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        onError?.(message);
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();

    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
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
          <p className="font-semibold">Failed to preview video</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-900 text-gray-100">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-700 bg-gray-800">
        <p className="text-sm font-semibold truncate">{fileName}</p>
        <p className="text-xs text-gray-400 mt-1">Video Player</p>
      </div>

      {/* Video Player */}
      <div className="flex-1 flex items-center justify-center bg-black p-4">
        {videoUrl && (
          <video
            controls
            src={videoUrl}
            className="w-full h-full max-w-full max-h-full object-contain rounded-lg"
          />
        )}
      </div>

      {/* Info Footer */}
      <div className="px-4 py-2 border-t border-gray-700 bg-gray-800 text-xs text-gray-400">
        <p>Use the player controls to play, pause, and seek through the video</p>
      </div>
    </div>
  );
}
