import { api, apiRoot } from './client'
import { record, str } from './decode'
export function photoSource(value: string) {
  return value.startsWith('/api/v1/files/photos/') ? apiRoot + value.slice(7) : value
}
export async function uploadPhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Подойдут фотографии JPEG, PNG или WebP.')
  }
  const body = new FormData()
  body.append('file', file)
  const url = str(record(await api('/files/photos', 'POST', body)).url)
  if (!/^\/api\/v1\/files\/photos\/[\w.-]+$/.test(url)) {
    throw new Error('Сервер не вернул адрес фото.')
  }
  return url
}
