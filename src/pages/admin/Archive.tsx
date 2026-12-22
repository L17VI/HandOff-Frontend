import {
  archive,
  archiveLabels,
  allArchived,
  archivedEvents,
  type ArchiveKind,
} from '../../features/equipment/api/archive'
import { Editor } from './shared/Editor'
import { Section } from './shared/Section'
export function ArchiveAction({
  kind,
  id,
  name,
  restore = false,
  onSaved,
}: {
  kind: ArchiveKind
  id: string
  name: string
  restore?: boolean
  onSaved: () => void
}) {
  const action = restore ? 'Восстановить' : 'В архив'
  return (
    <Editor
      title={restore ? 'Вернуть из архива?' : 'Отправить в архив?'}
      trigger={action}
      submit={action}
      save={() => archive(kind, id, restore)}
      onSaved={onSaved}
    >
      <p>
        «{name}»{' '}
        {restore
          ? 'снова появится в списке.'
          : 'исчезнет из активного списка. Запись можно восстановить в разделе «Архив».'}
      </p>
    </Editor>
  )
}
export function Archive({ admin, refreshEvents }: { admin: boolean; refreshEvents: () => void }) {
  return (
    <Section
      title={admin ? 'Архив' : 'Архив мероприятий'}
      load={admin ? allArchived : archivedEvents}
    >
      {(items, reload) => (
        <>
          {!items.length && <p>В архиве пока ничего нет.</p>}
          {items.map((item) => (
            <article
              key={item.kind + item.id}
              className="admin-record"
            >
              <p>{archiveLabels[item.kind]}</p>
              <h2>{item.name}</h2>
              <div>
                <ArchiveAction
                  {...item}
                  restore
                  onSaved={() => {
                    reload()
                    if (item.kind === 'events') {
                      refreshEvents()
                    }
                  }}
                />
              </div>
            </article>
          ))}
        </>
      )}
    </Section>
  )
}
