import { ElMessage } from 'element-plus'
import { wishPost } from '@/api'
import useUserStore from '@/store/modules/user'
import { getUploadAuthorization } from './upload-authorization'

export function uploadHeaders(target = `${import.meta.env.VITE_APP_API_BASEURL}/upload/file`): Record<string, string> {
  // ImageUpload can also receive an external action; never send our token there.
  return getUploadAuthorization(target, `${import.meta.env.VITE_APP_API_BASEURL}/upload/file`, window.location.href, useUserStore().token)
}

export async function uploadEditorImages(files: File[], callback: (urls: string[]) => void) {
  const urls = await Promise.all(files.map(async (file) => {
    const form = new FormData()
    form.append('file', file)
    const url = await wishPost<string>({ url: '/upload/file', data: form })
    if (!url || typeof url !== 'string') throw new Error('图片上传失败，请检查存储配置')
    return url
  }))
  callback(urls)
  ElMessage.success('图片上传成功！')
}
