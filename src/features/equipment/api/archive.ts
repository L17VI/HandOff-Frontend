import { api } from '../../../shared/api/client'
import { list, str, id, flag } from '../../../shared/api/decode'
import { readLocation } from '../../storage/api/locations'
export const archiveLabels = {
  'equipment-models': 'Модели',
  'equipment-units': 'Экземпляры',
  'storage-locations': 'Места хранения',
  events: 'Мероприятия',
}
export type ArchiveKind = keyof typeof archiveLabels
async function archived(kind: ArchiveKind) {
  const query =
    kind === 'equipment-models'
      ? '?includeBlocked=true&includeArchived=true'
      : '?includeArchived=true'
  return list(await api('/' + kind + query))
    .filter((row) => flag(row.isArchived ?? false))
    .map((row) => ({
      kind,
      id: id(row.id),
      name:
        kind === 'events'
          ? str(row.title)
          : kind === 'storage-locations'
            ? readLocation(row).name
            : kind === 'equipment-units'
              ? str(row.modelName) + ' № ' + str(row.inventoryNumber)
              : str(row.name),
    }))
}
export const archivedEvents = () => archived('events')
export async function allArchived() {
  const groups = await Promise.all([
    archived('equipment-models'),
    archived('equipment-units'),
    archived('storage-locations'),
    archivedEvents(),
  ])
  return groups.flat()
}
export function archive(kind: ArchiveKind, itemId: string, restore: boolean) {
  return api('/' + kind + '/' + itemId + (restore ? '/unarchive' : '/archive'), 'POST')
}
