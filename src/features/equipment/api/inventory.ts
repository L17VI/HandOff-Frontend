import { uploadPhoto } from '../../../shared/api/photos'
import { loadSettings } from '../../settings/api/settings'
import { api } from '../../../shared/api/client'
import { flag, id, list, record, str } from '../../../shared/api/decode'
import { field, numberField } from '../../../shared/api/form'
import { loadLocations, readLocation } from '../../storage/api/locations'
import type { DateRange } from '../model/availability'

export const owners: Record<string, string> = {
  UNIVERSITY: 'Университет',
  PERSONAL_ADMIN: 'Администратор',
  EXTERNAL: 'Внешний владелец',
}
export const conditions: Record<string, string> = {
  WORKING: 'Исправен',
  DEFECTIVE: 'Неисправен',
  IN_REPAIR: 'В ремонте',
  LOST: 'Утерян',
  WRITTEN_OFF: 'Списан',
}
function reference(row: Record<string, unknown>) {
  return {
    id: id(row.id),
    name: str(row.name),
    code: str(row.code),
    description: str(row.description ?? ''),
  }
}
export async function loadCategories() {
  return list(await api('/categories')).map(reference)
}
export async function loadTasks() {
  return list(await api('/task-types')).map(reference)
}
export type ReferenceKind = 'categories' | 'task-types'
export function removeReference(kind: ReferenceKind, itemId: string) {
  return api('/' + kind + '/' + itemId, 'DELETE')
}
export function saveReference(kind: ReferenceKind, form: FormData, itemId?: string) {
  return api('/' + kind + (itemId ? '/' + itemId : ''), itemId ? 'PUT' : 'POST', {
    name: field(form, 'name'),
    code: field(form, 'code'),
    description: field(form, 'description'),
  })
}
function readModel(row: Record<string, unknown>) {
  return {
    id: id(row.id),
    name: str(row.name),
    brand: str(row.brand ?? ''),
    model: str(row.model ?? ''),
    category: reference(record(row.category)),
    photo: str(row.photoUrl ?? ''),
    specs: record(row.specs ?? {}),
    blocked: flag(row.isBookingBlocked),
    reason: str(row.blockReason ?? ''),
    tasks: list(row.allowedTaskTypes).map(reference),
    daysOverride: row.maxBookingDaysOverride == null ? '' : id(row.maxBookingDaysOverride),
    hoursOverride:
      row.minAdvanceHoursOverride == null
        ? ''
        : row.minAdvanceHoursOverride === 0
          ? '0'
          : id(row.minAdvanceHoursOverride),
    days: id(row.effectiveMaxBookingDays),
    hours: row.effectiveMinAdvanceHours === 0 ? '0' : id(row.effectiveMinAdvanceHours),
    recommendations: list(row.recommendations).map((entry) => ({
      id: id(entry.id),
      category: entry.sourceType === 'CATEGORY',
      target: str(entry.recommendedModelName),
      quantity: id(entry.recommendedQuantity),
      mandatory: flag(entry.isMandatoryHint),
      note: str(entry.note ?? ''),
    })),
  }
}
export type Model = ReturnType<typeof readModel>
export async function loadModels(admin: boolean) {
  return list(await api('/equipment-models' + (admin ? '?includeBlocked=true' : ''))).map(readModel)
}
export async function loadModel(id: string) {
  return readModel(record(await api('/equipment-models/' + id)))
}
export async function inventory(admin: boolean) {
  const [models, categories, tasks] = await Promise.all([
    loadModels(admin),
    loadCategories(),
    loadTasks(),
  ])
  return { models, categories, tasks }
}
export async function editableModels() {
  const [data, settings] = await Promise.all([inventory(true), loadSettings()])
  return {
    ...data,
    defaultDays: settings.find((entry) => entry.key === 'default_max_booking_days')?.value,
    defaultHours: settings.find((entry) => entry.key === 'default_min_advance_hours')?.value,
  }
}
export const adminInventory = () => inventory(true)
export const publicInventory = () => inventory(false)
function blocking(form: FormData) {
  return { isBookingBlocked: form.has('blocked'), blockReason: field(form, 'blockReason') || null }
}
function readSpecs(form: FormData) {
  const types = form.getAll('specType')
  const values = form.getAll('specValue')
  const specs = new Map<string, unknown>()
  for (const [index, entry] of form.getAll('specName').entries()) {
    const key = str(entry).trim()
    if (!key || specs.has(key)) {
      throw new Error('Укажите уникальное название каждой характеристики.')
    }
    const raw = str(values[index])
    switch (types[index]) {
      case 'boolean':
        specs.set(key, raw === 'true')
        break
      case 'list':
        specs.set(
          key,
          raw
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
        )
        break
      case 'number': {
        const value = Number(raw.replace(',', '.'))
        if (!raw.trim() || !Number.isFinite(value)) {
          throw new Error('Введите число для характеристики «' + key + '».')
        }
        specs.set(key, value)
        break
      }
      case 'json':
        try {
          specs.set(key, JSON.parse(raw))
        } catch {
          throw new Error('Проверьте JSON в характеристике «' + key + '».')
        }
        break
      default:
        specs.set(key, raw)
    }
  }
  return Object.fromEntries(specs)
}
export async function saveModel(form: FormData, item?: Model) {
  if (item) {
    const current = await loadModel(item.id)
    if (JSON.stringify(current) !== JSON.stringify(item)) {
      throw new Error('Модель уже изменилась. Обновите список перед сохранением.')
    }
  }
  const specs = readSpecs(form)
  const photo = form.get('photoFile')
  return api(item ? '/equipment-models/' + item.id : '/equipment-models', item ? 'PUT' : 'POST', {
    name: field(form, 'name'),
    brand: field(form, 'brand'),
    model: field(form, 'model'),
    categoryId: numberField(form, 'categoryId'),
    photoUrl:
      photo instanceof File && photo.size ? await uploadPhoto(photo) : field(form, 'photoUrl'),
    specs,
    maxBookingDaysOverride: numberField(form, 'days'),
    minAdvanceHoursOverride: numberField(form, 'hours'),
    allowedTaskTypeIds: form.getAll('tasks').map(Number),
    ...(item && blocking(form)),
  })
}
export async function loadUnits(range?: DateRange) {
  const query = range ? '?' + new URLSearchParams({ freeFrom: range.start, freeTo: range.end }) : ''
  return list(await api('/equipment-units' + query)).map((row) => ({
    id: id(row.id),
    modelId: id(row.modelId),
    name: str(row.modelName),
    inventory: str(row.inventoryNumber),
    serial: str(row.serialNumber ?? ''),
    owner: str(row.ownerInfo),
    pass: flag(row.requiresUniversityPass),
    condition: str(row.conditionStatus),
    notes: str(row.conditionNotes ?? ''),
    location: readLocation(record(row.storageLocation)),
    blocked: flag(row.isBookingBlocked),
    reason: str(row.blockReason ?? ''),
  }))
}
export type Unit = Awaited<ReturnType<typeof loadUnits>>[number]
export async function loadStock() {
  const [units, locations, models] = await Promise.all([
    loadUnits(),
    loadLocations(),
    loadModels(true),
  ])
  return { units, locations, models }
}
export async function viewStock() {
  return { units: await loadUnits(), locations: [], models: [] }
}
export function saveUnit(form: FormData, item?: Unit) {
  return api(item ? '/equipment-units/' + item.id : '/equipment-units', item ? 'PUT' : 'POST', {
    modelId: numberField(form, 'modelId'),
    inventoryNumber: field(form, 'inventoryNumber'),
    serialNumber: field(form, 'serialNumber'),
    ownerInfo: field(form, 'ownerInfo'),
    requiresUniversityPass: form.has('pass'),
    conditionStatus: field(form, 'conditionStatus'),
    conditionNotes: field(form, 'notes'),
    storageLocationId: numberField(form, 'locationId'),
    ...(item && blocking(form)),
  })
}
export function addRecommendation(form: FormData) {
  return api('/recommendations', 'POST', {
    sourceModelId: numberField(form, 'sourceModelId'),
    sourceCategoryId: numberField(form, 'sourceCategoryId'),
    recommendedModelId: numberField(form, 'target'),
    recommendedQuantity: numberField(form, 'quantity'),
    isMandatoryHint: form.has('mandatory'),
    note: field(form, 'note'),
  })
}
export function removeRecommendation(id: string) {
  return api('/recommendations/' + id, 'DELETE')
}

export async function loadRecommendations(admin: boolean) {
  const [data, rows] = await Promise.all([inventory(admin), api('/recommendations')])
  const rules = list(rows).map((row) => {
    const category = row.sourceType === 'CATEGORY'
    const sourceId = id(category ? row.sourceCategoryId : row.sourceModelId)
    const source =
      (category ? data.categories : data.models).find((item) => item.id === sourceId)?.name ??
      '№ ' + sourceId
    return {
      id: id(row.id),
      category,
      source,
      target: str(row.recommendedModelName),
      quantity: id(row.recommendedQuantity),
      mandatory: flag(row.isMandatoryHint),
      note: str(row.note ?? ''),
    }
  })
  return { ...data, rules }
}
export const adminRules = () => loadRecommendations(true)
export const publicRules = () => loadRecommendations(false)
