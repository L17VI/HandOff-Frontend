import { api } from '../../../shared/api/client'
import { record } from '../../../shared/api/decode'
import { loadUnits, loadModels } from './inventory'
import { loadUsers } from '../../users/api/management'
import { loadLocations } from '../../storage/api/locations'
export async function loadSummary(admin: boolean) {
  const [models, units, users, locations, ping] = await Promise.all([
    loadModels(admin),
    loadUnits(),
    loadUsers(),
    loadLocations(),
    api('/ping'),
  ])
  return {
    models: models.length,
    units: units.length,
    users: users.length,
    locations: locations.length,
    repairs: units.filter((unit) => ['DEFECTIVE', 'IN_REPAIR'].includes(unit.condition)).length,
    online: record(ping).status === 'UP',
  }
}
