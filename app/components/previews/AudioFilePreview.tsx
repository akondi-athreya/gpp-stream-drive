'use client';

import React, { useEffect, useState } from 'react';

interface AudioFilePreviewProps {
  filePath: string;
  fileName: string;
  onError?: (error: string) => void;
}

export default function AudioFilePreview({
  filePath,
  fileName,
  onError,
}: AudioFilePreviewProps) {
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState<string>('--:--');

  useEffect(() => {
    const fetchAudio = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`/api/smb/preview?path=${encodeURIComponent(filePath)}`);

        if (!response.ok) {
          throw new Error(`Failed to load audio (${response.status})`);
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        onError?.(message);
      } finally {
        setLoading(false);
      }
    };

    fetchAudio();

    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filePath]);

  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLAudioElement>) => {
    const audio = e.currentTarget;
    const minutes = Math.floor(audio.duration / 60);
    const seconds = Math.floor(audio.duration % 60);
    setDuration(`${minutes}:${String(seconds).padStart(2, '0')}`);
  };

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
          <p className="font-semibold">Failed to preview audio</p>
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
        <p className="text-xs text-gray-400 mt-1">Audio Duration: {duration}</p>
      </div>

      {/* Audio Player */}
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-md space-y-6">
          {/* Large Play Icon Placeholder */}
          <div className="flex justify-center">
            <div className="w-24 h-24 bg-linear-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
              <svg
                className="w-12 h-12 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>

          {/* Audio Element - Hidden but controls visible */}
          <div className="w-full">
            {audioUrl && (
              <audio
                controls
                src={audioUrl}
                onLoadedMetadata={handleLoadedMetadata}
                className="w-full rounded-lg bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            )}
          </div>

          {/* Filename */}
          <div className="text-center">
            <p className="text-sm text-gray-300 wrap-break-word">{fileName}</p>
          </div>
        </div>
      </div>

      {/* Info Footer */}
      <div className="px-4 py-2 border-t border-gray-700 bg-gray-800 text-xs text-gray-400">
        <p>Use the player controls to play, pause, and seek</p>
      </div>
    </div>
  );
}
