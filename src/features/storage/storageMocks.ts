import type { StorageLocation } from './storage'

export const storageMocks: StorageLocation[] = [
  {
    id: 'lab-a-03',
    name: 'Лаборатория',
    sector: 'А',
    container: 'Коробка 03',
    note: 'Проекционное оборудование',
  },
  {
    id: 'lab-a-04',
    name: 'Лаборатория',
    sector: 'А',
    container: 'Коробка 04',
    note: 'Проекторы и крепления',
  },
  {
    id: 'lab-b-07',
    name: 'Лаборатория',
    sector: 'Б',
    container: 'Коробка 07',
    note: 'Видеокабели',
  },
  {
    id: 'lab-b-08',
    name: 'Лаборатория',
    sector: 'Б',
    container: 'Коробка 08',
    note: 'Кабели на сверке',
  },
  { id: 'lab-v-02', name: 'Лаборатория', sector: 'В', container: 'Полка 02', note: 'Мониторы' },
  {
    id: 'offsite',
    name: 'У администратора дома',
    sector: '',
    container: '',
    note: 'По предварительной договорённости',
  },
]
