import { photoSource } from '../../../shared/api/photos'
import { useState, useRef } from 'react'
import { issueTypes, safePhoto } from '../model/issues'
import type { StudentRequest } from '../model/draft'
export function IssueFields({
  units,
  required = false,
}: {
  units: StudentRequest['units']
  required?: boolean
}) {
  const next = useRef(1)
  const [rows, setRows] = useState(required ? [0] : [])
  return (
    <div className="grid min-w-0 gap-4">
      {rows.map((key, index) => (
        <fieldset
          key={key}
          className="staff-form min-w-0"
        >
          <legend>Проблема {index + 1}</legend>
          <label>
            Экземпляр
            <select
              name="unit"
              required
            >
              {units.map((unit) => (
                <option
                  key={unit.id}
                  value={unit.id}
                >
                  Инв. № {unit.number}
                </option>
              ))}
            </select>
          </label>
          <label>
            Что произошло
            <select name="issueType">
              {Object.entries(issueTypes).map(([code, label]) => (
                <option
                  key={code}
                  value={code}
                >
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Описание
            <textarea
              id={!required && index === 0 ? 'return-issue' : undefined}
              name="description"
              rows={3}
              required
              maxLength={1000}
            />
          </label>
          <label>
            Ссылки на фото, до 10 по одной в строке
            <textarea
              name="photos"
              rows={2}
              placeholder="https://…"
            />
          </label>
          <label>
            Фото с устройства, JPEG, PNG или WebP
            <input
              type="file"
              name={'photoFiles-' + index}
              multiple
              accept="image/jpeg,image/png,image/webp"
            />
          </label>
          <p className="text-sm text-muted">
            Фото доступны всем, у кого есть ссылка. Не загружайте личные данные.
          </p>
          {(!required || rows.length > 1) && (
            <button
              type="button"
              className="request-secondary"
              onClick={() => setRows(rows.filter((id) => id !== key))}
            >
              Убрать проблему
            </button>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        className="request-secondary add-issue"
        onClick={() => setRows([...rows, next.current++])}
      >
        Добавить проблему
      </button>
    </div>
  )
}
export function IssueDetails({ issue }: { issue: StudentRequest['incidents'][number] }) {
  return (
    <div className="grid gap-2">
      <p>
        {issueTypes[issue.type] ?? 'Другое'}. {issue.description}
      </p>
      {issue.photos.filter(safePhoto).map((url, i) => (
        <a
          key={i}
          href={photoSource(url)}
          className="underline"
          target="_blank"
          rel="noreferrer"
        >
          Фото {i + 1}
        </a>
      ))}
      {issue.resolved && <p>Решено. {issue.notes}</p>}
    </div>
  )
}
