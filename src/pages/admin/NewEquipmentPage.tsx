import { EquipmentForm, type EquipmentEditorProps } from './EquipmentEditor'
import { AdminBackLink } from './ui/AdminBackLink'
import { AdminHeading } from './ui/AdminHeading'

export function NewEquipmentPage(props: EquipmentEditorProps) {
  return (
    <>
      <AdminBackLink
        href="#/admin/catalog"
        label="В каталог"
      />
      <AdminHeading
        title="Новое оборудование"
        description="Добавьте позицию и укажите, где её искать."
      />
      <EquipmentForm {...props} />
    </>
  )
}
