import { get, post } from '@/utils/request'

export type DirectUploadSession = {
  mode: 'direct' | 'proxy'
  storageType: string
  method?: 'PUT' | 'POST'
  uploadUrl?: string
  publicUrl?: string
  headers?: Record<string, string>
  fields?: Record<string, string>
  expiresIn?: number
}

function uploadWithProgress(
  session: DirectUploadSession,
  file: File,
  onProgress?: (percent: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(session.method || 'PUT', session.uploadUrl!, true)
    Object.entries(session.headers || {}).forEach(([key, value]) => xhr.setRequestHeader(key, value))
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.min(100, Math.round((event.loaded / event.total) * 100)))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve()
      else reject(new Error(`对象存储上传失败 (${xhr.status})`))
    }
    xhr.onerror = () => reject(new Error('无法连接对象存储，请检查存储桶 CORS 配置'))

    if (session.method === 'POST') {
      const form = new FormData()
      Object.entries(session.fields || {}).forEach(([key, value]) => form.append(key, value))
      form.append('file', file)
      xhr.send(form)
    } else {
      xhr.send(file)
    }
  })
}

export async function uploadFileDirect(
  file: File,
  options: { dir?: string; onProgress?: (percent: number) => void } = {},
) {
  const response = await get<DirectUploadSession>({
    url: '/upload/direct/session',
    data: {
      filename: file.name,
      size: file.size,
      contentType: file.type || 'application/octet-stream',
      dir: options.dir || 'uploads',
      expire: 300,
    },
  })
  const session = response.data

  if (session.mode !== 'direct' || !session.uploadUrl || !session.publicUrl) {
    const formData = new FormData()
    formData.append('file', file)
    return post<string>({ url: '/upload/file', data: formData })
  }

  await uploadWithProgress(session, file, options.onProgress)
  options.onProgress?.(100)
  return {
    ...response,
    data: session.publicUrl,
  }
}
