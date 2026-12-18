import * as crypto from 'crypto';

export function convertToBoolean(value): boolean {
  if (typeof value === 'string') {
    const lowerCaseValue = value.toLowerCase();
    if (lowerCaseValue === 'true') {
      return true;
    } else if (lowerCaseValue === 'false') {
      return false;
    }
  }
  return Boolean(value);
}

// ===  await eval('import("module")');
export const importDynamic = new Function('modulePath', 'return import(modulePath)');

/**
 * @description:通过字符串 获取文件类型
 * @param {string} fileName 文件名 或者 是url 兼容base64
 * @return {string | undefined} 文件类型
 * @example getFileType('a.jpg') => 'jpg'
 */
export const chatFileTypes = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tiff', 'svg'],
  audio: ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'opus'],
  video: ['mp4', 'webm', 'mov', 'avi', 'mkv'],
  file: ['pdf', 'txt', 'md', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'csv', 'json'],
};

const mimeByExt: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  bmp: 'image/bmp',
  tiff: 'image/tiff',
  svg: 'image/svg+xml',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  flac: 'audio/flac',
  ogg: 'audio/ogg',
  opus: 'audio/opus',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  avi: 'video/x-msvideo',
  mkv: 'video/x-matroska',
  pdf: 'application/pdf',
  txt: 'text/plain',
  md: 'text/markdown',
  json: 'application/json',
  csv: 'text/csv',
};

const dataUrlRegex = /^data:([^;]+);base64,(.+)$/i;

function getExtension(fileName: string): string | undefined {
  if (!fileName) return undefined;
  const clean = fileName.split('?')[0]?.split('#')[0] || '';
  const lastDot = clean.lastIndexOf('.');
  if (lastDot === -1) return undefined;
  return clean.slice(lastDot + 1).toLowerCase();
}

function getFileName(fileName: string): string | undefined {
  if (!fileName) return undefined;
  const clean = fileName.split('?')[0]?.split('#')[0] || '';
  const lastSlash = clean.lastIndexOf('/');
  return lastSlash === -1 ? clean : clean.slice(lastSlash + 1);
}

function inferTypeFromMime(mimeType?: string): string | undefined {
  if (!mimeType) return undefined;
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType === 'application/pdf') return 'file';
  return 'file';
}

/**
 * @description:通过字符串 获取文件类型
 * @param {string} fileName 文件名 或者 是url 兼容base64
 * @return {string | undefined} 文件类型
 * @example getFileType('a.jpg') => 'image'
 */
export const getFileType = (fileName: string): string | undefined => {
  if (!fileName) return undefined;
  const dataMatch = fileName.match(dataUrlRegex);
  if (dataMatch) {
    return inferTypeFromMime(dataMatch[1]);
  }
  const ext = getExtension(fileName);
  if (!ext) return undefined;
  for (const key in chatFileTypes) {
    if (chatFileTypes[key].includes(ext)) {
      return key;
    }
  }
  return undefined;
};

export type MultimodalContentBlock = {
  type: 'image' | 'audio' | 'video' | 'file';
  url?: string;
  data?: string;
  fileId?: string;
  mimeType?: string;
  name?: string;
  source_type?: 'url' | 'base64' | 'id';
};

export const buildMultimodalContentBlock = (fileUrl: string): MultimodalContentBlock | undefined => {
  if (!fileUrl) return undefined;

  if (fileUrl.startsWith('file-')) {
    return {
      type: 'file',
      fileId: fileUrl,
      source_type: 'id',
    };
  }

  const dataMatch = fileUrl.match(dataUrlRegex);
  if (dataMatch) {
    const mimeType = dataMatch[1];
    const data = dataMatch[2];
    const type = (inferTypeFromMime(mimeType) as MultimodalContentBlock['type']) || 'file';
    return {
      type,
      data,
      mimeType,
      source_type: 'base64',
    };
  }

  const ext = getExtension(fileUrl);
  const type = (getFileType(fileUrl) as MultimodalContentBlock['type']) || 'file';
  const mimeType = ext ? mimeByExt[ext] : undefined;
  const name = getFileName(fileUrl);
  return {
    type,
    url: fileUrl,
    mimeType,
    name,
    source_type: 'url',
  };
};

export const Sleep = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

/**
 * @description:获取随机文件名
 */
export function getRandomFileName(str = 'sjklhdalkhfkjlahsdjklh123jk12h3jk') {
  const hash = crypto
    .createHash('md5')
    .update(`${Date.now()}_${Math.random().toString(36).substr(2)}` + str + crypto.randomUUID())
    .digest('hex');
  const hash1 = crypto
    .createHash('md5')
    .update(hash + str + crypto.randomUUID())
    .digest('hex');
  return hash + hash1;
}
