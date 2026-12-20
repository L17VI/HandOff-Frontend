import { useState, type FormEvent, type ReactNode } from 'react'
import { Modal } from '../../../shared/ui/Modal'
import { message } from '../../../shared/api/client'

interface EditorProps {
  title: string
  trigger?: string
  submit?: string
  children: ReactNode
  save: (form: FormData) => Promise<unknown>
  onSaved: () => void
}
export function Editor({
  title,
  trigger,
  submit = 'Сохранить',
  children,
  save,
  onSaved,
}: EditorProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) {
      return
    }
    const form = event.currentTarget
    setBusy(true)
    setError('')
    try {
      await save(new FormData(form))
      form.closest('dialog')?.close()
      onSaved()
    } catch (reason) {
      setError(message(reason))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={title}
      trigger={trigger ?? title}
      triggerClassName={trigger ? 'request-secondary' : 'request-primary'}
      onOpen={() => setOpen(true)}
      onClose={() => {
        setOpen(false)
        setError('')
      }}
    >
      {open && (
        <form
          className="staff-form"
          onSubmit={send}
        >
          {children}
          {error && (
            <p
              role="alert"
              className="field-error"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            className="request-primary"
            disabled={busy}
          >
            {busy ? 'Сохраняем…' : submit}
          </button>
        </form>
      )}
    </Modal>
  )
}

export function Choice({
  name,
  checked,
  children,
}: {
  name: string
  checked?: boolean
  children: ReactNode
}) {
  return (
    <label className="admin-choice">
      <input
        type="checkbox"
        name={name}
        defaultChecked={checked}
      />
      {children}
    </label>
  )
}
export function Search({
  label,
  value,
  setValue,
}: {
  label: string
  value: string
  setValue: (value: string) => void
}) {
  return (
    <label className="staff-form">
      <span className="sr-only">{label}</span>
      <input
        type="search"
        placeholder={label}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </label>
  )
}
