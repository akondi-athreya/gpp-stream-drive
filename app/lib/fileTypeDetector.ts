/**
 * File type detection and preview capability checking
 */

export type FileType = 
  | 'text' 
  | 'code' 
  | 'image' 
  | 'audio' 
  | 'video' 
  | 'pdf' 
  | 'unsupported';

export interface FilePreviewConfig {
  type: FileType;
  canPreview: boolean;
  mimeType: string;
  extensions: string[];
}

// File type configurations with MIME types and extensions
const FILE_TYPE_CONFIGS: Record<FileType, FilePreviewConfig> = {
  text: {
    type: 'text',
    canPreview: true,
    mimeType: 'text/plain',
    extensions: ['.txt', '.log', '.csv', '.md', '.markdown', '.rst'],
  },
  code: {
    type: 'code',
    canPreview: true,
    mimeType: 'text/plain',
    extensions: [
      '.js', '.ts', '.jsx', '.tsx',
      '.py', '.java', '.cpp', '.c', '.h',
      '.go', '.rs', '.rb', '.php',
      '.json', '.yaml', '.yml', '.toml', '.ini', '.conf',
      '.html', '.css', '.scss', '.less',
      '.xml', '.sql', '.sh', '.bash', '.zsh',
    ],
  },
  image: {
    type: 'image',
    canPreview: true,
    mimeType: 'image/*',
    extensions: ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.bmp', '.ico'],
  },
  audio: {
    type: 'audio',
    canPreview: true,
    mimeType: 'audio/*',
    extensions: ['.mp3', '.wav', '.flac', '.aac', '.ogg', '.m4a', '.wma'],
  },
  video: {
    type: 'video',
    canPreview: true,
    mimeType: 'video/*',
    extensions: ['.mp4', '.webm', '.avi', '.mov', '.mkv', '.flv', '.wmv', '.m4v'],
  },
  pdf: {
    type: 'pdf',
    canPreview: true,
    mimeType: 'application/pdf',
    extensions: ['.pdf'],
  },
  unsupported: {
    type: 'unsupported',
    canPreview: false,
    mimeType: 'application/octet-stream',
    extensions: [],
  },
};

/**
 * Get file extension from filename
 */
export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) return '';
  return filename.substring(lastDot).toLowerCase();
}

/**
 * Detect file type from filename
 */
export function detectFileType(filename: string): FileType {
  const extension = getFileExtension(filename);
  
  if (!extension) return 'unsupported';

  // Check text files first (most general)
  if (FILE_TYPE_CONFIGS.text.extensions.includes(extension)) {
    return 'text';
  }

  // Check code files
  if (FILE_TYPE_CONFIGS.code.extensions.includes(extension)) {
    return 'code';
  }

  // Check image files
  if (FILE_TYPE_CONFIGS.image.extensions.includes(extension)) {
    return 'image';
  }

  // Check audio files
  if (FILE_TYPE_CONFIGS.audio.extensions.includes(extension)) {
    return 'audio';
  }

  // Check video files
  if (FILE_TYPE_CONFIGS.video.extensions.includes(extension)) {
    return 'video';
  }

  // Check PDF
  if (FILE_TYPE_CONFIGS.pdf.extensions.includes(extension)) {
    return 'pdf';
  }

  return 'unsupported';
}

/**
 * Get MIME type for file
 */
export function getMimeType(filename: string): string {
  const fileType = detectFileType(filename);
  return FILE_TYPE_CONFIGS[fileType].mimeType;
}

/**
 * Check if file type can be previewed
 */
export function canPreviewFile(filename: string): boolean {
  const fileType = detectFileType(filename);
  return FILE_TYPE_CONFIGS[fileType].canPreview;
}

/**
 * Get language for code syntax highlighting
 */
export function getLanguageForCode(filename: string): string {
  const extension = getFileExtension(filename);
  const languageMap: Record<string, string> = {
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.py': 'python',
    '.java': 'java',
    '.cpp': 'cpp',
    '.c': 'c',
    '.h': 'c',
    '.go': 'go',
    '.rs': 'rust',
    '.rb': 'ruby',
    '.php': 'php',
    '.json': 'json',
    '.yaml': 'yaml',
    '.yml': 'yaml',
    '.toml': 'toml',
    '.html': 'html',
    '.css': 'css',
    '.scss': 'scss',
    '.less': 'less',
    '.xml': 'xml',
    '.sql': 'sql',
    '.sh': 'bash',
    '.bash': 'bash',
    '.zsh': 'bash',
  };

  return languageMap[extension] || 'plaintext';
}

const fileTypeDetectorUtils = {
  detectFileType,
  getFileExtension,
  getMimeType,
  canPreviewFile,
  getLanguageForCode,
  FILE_TYPE_CONFIGS,
};

export default fileTypeDetectorUtils;
