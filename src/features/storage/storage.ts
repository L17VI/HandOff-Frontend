export interface StorageLocation {
  id: string
  name: string
  sector: string
  container: string
  note: string
}

export function formatStorage({ name, sector, container }: StorageLocation) {
  const localAddress = [sector && `Сектор ${sector}`, container].filter(Boolean).join(', ')
  return name === 'Лаборатория' && localAddress
    ? localAddress
    : [name, localAddress].filter(Boolean).join(', ')
}

export function countStoragePositions(
  items: { storageId: string; status: string }[],
  storageId: string,
) {
  return items.filter((item) => item.storageId === storageId && item.status !== 'archived').length
}

export function isStorageAddressTaken(locations: StorageLocation[], location: StorageLocation) {
  const address = formatStorage(location).toLocaleLowerCase('ru')
  return locations.some(
    (entry) => entry.id !== location.id && formatStorage(entry).toLocaleLowerCase('ru') === address,
  )
}
