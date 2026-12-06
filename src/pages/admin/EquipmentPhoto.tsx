import { useId, useRef, type ChangeEvent } from 'react'

const photoTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxPhotoSize = 5 * 1024 * 1024

export type EquipmentPhotoState =
  | { status: 'empty' | 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'error'; message: string }

function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Empty image'))
      }
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function EquipmentPhoto({
  photo,
  onChange,
}: {
  photo: EquipmentPhotoState
  onChange: (photo: EquipmentPhotoState) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const helpId = useId()

  function removePhoto() {
    if (inputRef.current) {
      inputRef.current.value = ''
      inputRef.current.focus()
    }
    onChange({ status: 'empty' })
  }

  async function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) {
      onChange({ status: 'empty' })
      return
    }

    if (!photoTypes.includes(file.type) || file.size === 0 || file.size > maxPhotoSize) {
      onChange({ status: 'error', message: 'Выберите фото в JPG, PNG или WebP размером до 5 МБ.' })
      return
    }

    onChange({ status: 'loading' })
    try {
      const url = await readPhoto(file)
      const image = new Image()
      image.src = url
      await image.decode()
      if (inputRef.current === input && input.files?.[0] === file) {
        onChange({ status: 'ready', url })
      }
    } catch {
      if (inputRef.current === input && input.files?.[0] === file) {
        onChange({ status: 'error', message: 'Не удалось открыть фото. Выберите другой файл.' })
      }
    }
  }

  return (
    <section
      className="admin-panel admin-photo-panel"
      aria-labelledby={`${inputId}-heading`}
    >
      <h2 id={`${inputId}-heading`}>Фотография</h2>
      <p
        className="admin-form-help"
        id={helpId}
      >
        Фото необязательно. Подойдут JPG, PNG и WebP до 5 МБ.
      </p>
      {photo.status === 'ready' && (
        <img
          className="admin-equipment-preview"
          src={photo.url}
          alt="Предпросмотр фотографии оборудования"
        />
      )}
      <label htmlFor={inputId}>Добавить фото</label>
      <input
        ref={inputRef}
        id={inputId}
        className="admin-photo-input"
        type="file"
        name="photo"
        accept={photoTypes.join(',')}
        aria-describedby={helpId}
        aria-invalid={photo.status === 'error'}
        onChange={selectPhoto}
      />
      {photo.status === 'loading' && <p role="status">Открываем фото…</p>}
      {photo.status === 'error' && (
        <p
          className="admin-photo-error"
          role="alert"
        >
          {photo.message}
        </p>
      )}
      {(photo.status === 'ready' || photo.status === 'error') && (
        <button
          type="button"
          className="admin-secondary"
          onClick={removePhoto}
        >
          Убрать фото
        </button>
      )}
    </section>
  )
}
