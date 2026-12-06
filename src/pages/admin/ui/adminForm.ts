export function readFormFields(form: HTMLFormElement) {
  const data = new FormData(form)
  return (name: string) => String(data.get(name) ?? '').trim()
}

export function reportFieldError(form: HTMLFormElement, name: string, message: string) {
  const field = form.elements.namedItem(name)
  if (
    field instanceof HTMLInputElement ||
    field instanceof HTMLSelectElement ||
    field instanceof HTMLTextAreaElement
  ) {
    field.setCustomValidity(message)
    field.setAttribute('aria-invalid', 'true')
    field.reportValidity()
  }
}

export function clearFieldError(field: EventTarget | null) {
  if (
    field instanceof HTMLInputElement ||
    field instanceof HTMLSelectElement ||
    field instanceof HTMLTextAreaElement
  ) {
    field.setCustomValidity('')
    field.removeAttribute('aria-invalid')
  }
}
