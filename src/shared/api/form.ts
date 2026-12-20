import { str } from './decode'
export function field(form: FormData, key: string) {
  return str(form.get(key) ?? '').trim()
}
export function numberField(form: FormData, key: string) {
  const value = field(form, key)
  return value ? Number(value) : null
}
