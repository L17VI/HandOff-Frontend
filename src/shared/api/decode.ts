function invalid(): never {
  throw new Error('Сервер вернул данные в неожиданном формате.')
}
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return invalid()
  }
  return Object.fromEntries(Object.entries(value))
}
export function list(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    return invalid()
  }
  return value.map(record)
}
export function str(value: unknown) {
  return typeof value === 'string' ? value : invalid()
}
export function id(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    ? String(value)
    : invalid()
}
export function flag(value: unknown) {
  return typeof value === 'boolean' ? value : invalid()
}
export function timestamp(value: unknown) {
  const raw = str(value)
  if (Number.isNaN(Date.parse(raw))) {
    return invalid()
  }
  return raw
}
export function date(value: unknown) {
  return timestamp(value).slice(0, 10)
}
