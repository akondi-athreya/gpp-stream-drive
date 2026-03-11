'use client';

import React from 'react';
import { detectFileType } from '@/app/lib/fileTypeDetector';
import TextFilePreview from './previews/TextFilePreview';
import ImageFilePreview from './previews/ImageFilePreview';
import AudioFilePreview from './previews/AudioFilePreview';
import VideoFilePreview from './previews/VideoFilePreview';
import PDFFilePreview from './previews/PDFFilePreview';

interface FilePreviewContentProps {
  filePath: string;
  fileName: string;
  onError?: (error: string) => void;
}

/**
 * Routes file preview based on detected file type
 */
export default function FilePreviewContent({
  filePath,
  fileName,
  onError,
}: FilePreviewContentProps) {
  const fileType = detectFileType(fileName);

  const renderPreview = () => {
    switch (fileType) {
      case 'text':
        return (
          <TextFilePreview
            filePath={filePath}
            fileName={fileName}
            fileType="text"
            onError={onError}
          />
        );
      case 'code':
        return (
          <TextFilePreview
            filePath={filePath}
            fileName={fileName}
            fileType="code"
            onError={onError}
          />
        );
      case 'image':
        return (
          <ImageFilePreview
            filePath={filePath}
            fileName={fileName}
            onError={onError}
          />
        );
      case 'audio':
        return (
          <AudioFilePreview
            filePath={filePath}
            fileName={fileName}
            onError={onError}
          />
        );
      case 'video':
        return (
          <VideoFilePreview
            filePath={filePath}
            fileName={fileName}
            onError={onError}
          />
        );
      case 'pdf':
        return (
          <PDFFilePreview
            filePath={filePath}
            fileName={fileName}
            onError={onError}
          />
        );
      default:
        return (
          <div className="h-full flex items-center justify-center bg-gray-900">
            <div className="text-center text-gray-400 px-4">
              <p className="font-semibold">Preview not supported</p>
              <p className="text-sm mt-2">This file type cannot be previewed</p>
              <p className="text-xs mt-4 text-gray-500">
                Supported: Text, Code, Images, Audio, Video, PDF
              </p>
            </div>
          </div>
        );
    }
  };

  return renderPreview();
}
