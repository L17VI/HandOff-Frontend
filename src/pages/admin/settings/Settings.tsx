import { Priorities } from './Priorities'
import { loadSettings, saveSetting } from '../../../features/settings/api/settings'
import { Editor } from '../shared/Editor'
import { Section } from '../shared/Section'

export function Settings({ admin }: { admin: boolean }) {
  return (
    <Section
      title="Правила бронирования"
      load={loadSettings}
    >
      {(settings, reload) => (
        <>
          {!settings.length && <p>Правила пока не заданы.</p>}
          {settings.map((item) => (
            <article
              className="admin-record"
              key={item.key}
            >
              <h2>{item.description}</h2>
              <div className="admin-actions">
                <strong className="grow">
                  {item.type === 'BOOLEAN' ? (item.value === 'true' ? 'Да' : 'Нет') : item.value}
                </strong>
                {admin && (
                  <Editor
                    title="Изменить правило"
                    trigger="Изменить"
                    save={(form) => saveSetting(item.key, form)}
                    onSaved={reload}
                  >
                    {item.key === 'task_type_priority_order' ? (
                      <Priorities value={item.value} />
                    ) : (
                      <label>
                        {item.description}
                        {item.type === 'BOOLEAN' ? (
                          <select
                            name="settingValue"
                            defaultValue={item.value}
                          >
                            <option value="true">Да</option>
                            <option value="false">Нет</option>
                          </select>
                        ) : (
                          <input
                            required
                            name="settingValue"
                            type={item.type === 'INT' ? 'number' : 'text'}
                            min={0}
                            defaultValue={item.value}
                          />
                        )}
                      </label>
                    )}
                  </Editor>
                )}
              </div>
            </article>
          ))}
        </>
      )}
    </Section>
  )
}
