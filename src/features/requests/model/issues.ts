import { uploadPhoto } from '../../../shared/api/photos'
import { str } from '../../../shared/api/decode'
export const issueTypes: Record<string, string> = {
  OTHER: 'Другое',
  DAMAGE: 'Повреждение',
  MALFUNCTION: 'Неисправность',
  MISSING_PART: 'Неполный комплект',
  LATE_RETURN: 'Просрочка',
}
export function safePhoto(url: string) {
  if (
    !url ||
    url.length > 500 ||
    /[\\\s]/.test(url) ||
    url.startsWith('//') ||
    /(^|\/)\.{2}(\/|$)/.test(url)
  ) {
    return false
  }
  if (!url.includes(':')) {
    return (
      !/^[?#]/.test(url) && new URL(url, window.location.origin).origin === window.location.origin
    )
  }
  if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) {
    return false
  }
  const parsed = new URL(url)
  return !parsed.username && !parsed.password
}
export async function collectIssues(
  form: FormData,
  units: { id: string }[],
  missing: string[] = [],
) {
  const descriptions = form.getAll('description')
  const types = form.getAll('issueType')
  const photos = form.getAll('photos')
  const issues = form.getAll('unit').map((value, index) => {
    const unitId = str(value)
    const description = str(descriptions[index]).trim()
    const issueType = str(types[index])
    const photoUrls = str(photos[index]).split(/\s+/).filter(Boolean)
    if (
      !units.some((unit) => unit.id === unitId) ||
      !Object.hasOwn(issueTypes, issueType) ||
      !description
    ) {
      throw new Error('Для каждой проблемы выберите экземпляр и опишите, что произошло.')
    }
    if (photoUrls.length > 10 || !photoUrls.every(safePhoto)) {
      throw new Error(
        'Укажите до 10 ссылок на фото. Допустимы адреса HTTP, HTTPS и пути к файлам сайта длиной до 500 символов.',
      )
    }
    return {
      unitId: Number(unitId),
      issueType,
      description,
      ...(photoUrls.length ? { photoUrls } : {}),
    }
  })
  if (missing.some((id) => !issues.some((issue) => issue.unitId === Number(id)))) {
    throw new Error(
      'Отметьте возвращённые предметы или добавьте проблему для каждого недостающего экземпляра.',
    )
  }
  const groups = issues.map((_, index) =>
    form
      .getAll('photoFiles-' + index)
      .filter((file): file is File => typeof file !== 'string' && file.size > 0),
  )
  if (groups.some((files, i) => files.length + (issues[i].photoUrls?.length ?? 0) > 10)) {
    throw new Error('К одной проблеме можно добавить до 10 фотографий.')
  }
  for (const [index, files] of groups.entries()) {
    for (const file of files) {
      const issue = issues[index]
      issue.photoUrls = [...(issue.photoUrls ?? []), await uploadPhoto(file)]
    }
  }
  return issues
}
