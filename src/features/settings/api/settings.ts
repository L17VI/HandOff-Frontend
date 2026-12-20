import { api } from '../../../shared/api/client'
import { list, str } from '../../../shared/api/decode'
import { field } from '../../../shared/api/form'

export async function loadSettings() {
  return list(await api('/settings')).map((row) => ({
    key: str(row.settingKey),
    value: str(row.settingValue),
    type: str(row.valueType),
    description: str(row.description ?? row.settingKey),
  }))
}
export function saveSetting(key: string, form: FormData) {
  return api('/settings/' + encodeURIComponent(key), 'PATCH', {
    settingValue: field(form, 'settingValue'),
  })
}
