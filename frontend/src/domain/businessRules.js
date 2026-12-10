export const roles = {ADMIN:'Администратор', PALEONTOLOGIST:'Палеонтолог', MUSEUM_EMPLOYEE:'Сотрудник музея', RESTORER:'Реставратор'}
export const statuses = {REGISTERED:'Зарегистрирован', IN_STORAGE:'На хранении', IN_TRANSFER:'В пути', ON_RESTORATION:'На реставрации', RETURNING:'К возврату', ARCHIVED:'В архиве', CREATED:'Создано', IN_TRANSIT:'Отправлено', RECEIVED:'Получено', APPROVED:'Одобрено', REJECTED:'Отклонено', CANCELLED:'Отменено', WAITING:'Ожидает осмотра', IN_PROGRESS:'В работе', COMPLETED:'Завершено'}
export const objectStates = ['REGISTERED','IN_STORAGE','IN_TRANSFER','ON_RESTORATION','RETURNING','ARCHIVED']
export const types = {MUSEUM:'Музей', RESEARCH_INSTITUTE:'НИИ', UNIVERSITY:'Университет', PALEONTOLOGY_CENTER:'Палеонтологический центр', RESTORATION_LAB:'Реставрационная лаборатория', CENTRAL_ORGANIZATION:'Координационный центр', OTHER:'Другая организация'}
export const mediaTypes = {PHOTO:'Фотография', DOCUMENT:'Документ', OTHER:'Другой материал'}
export const membershipOptions = list => list.map(m => [m.id, m.full_name+' · '+m.organization])
export const isAdmin = account => account.role === 'ADMIN'
export const dateAt = (year, month, day = 1) => new Date(year, month, day, 12)
export const isoDate = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
export const dateAllowed = (value, min, max) => (!min || value >= min) && (!max || value <= max)
export const isDiscoveryDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith('0000') && isoDate(new Date(value+'T12:00:00')) === value && value <= isoDate(new Date())
export function isHttps(value) { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password } catch { return false } }
export function fieldRules(name, type, area, extra = {}) {
  const limits = {name:255, taxon:255, description:10000, condition:10000, notes:10000, reason:10000, work:10000, result:10000, value:10000, comment:10000, location:500, login:100, username:100, position:150, url:1000}
  const rules = limits[name] ? {maxLength:limits[name]} : area ? {maxLength:10000} : {}
  if (name === 'latitude' || name === 'longitude') Object.assign(rules, {min:name==='latitude'?-90:-180, max:name==='latitude'?90:180, step:'0.000001'})
  if (type === 'date') rules.max = isoDate(new Date())
  if (type === 'password' && extra.autoComplete === 'new-password') rules.minLength = 12
  if (type === 'file') rules.accept = 'image/jpeg,image/png,application/pdf'
  return {...rules, ...extra}
}
export function formValues(form) {
  const fields = Object.fromEntries(new FormData(form))
  for (const input of form.querySelectorAll('input[type=checkbox]')) fields[input.name] = input.checked
  return fields
}
export function validateFields(fields, form) {
  for (const field of form.elements) {
    if (!field.name || field.disabled || field.type === 'checkbox' || field.type === 'submit') continue
    const value = fields[field.name]
    if (typeof value === 'string') {
      if (field.required && !value.trim()) return 'Заполните поле «'+(field.closest('label')?.textContent || field.name)+'»'
      if (field.maxLength > 0 && value.length > field.maxLength) return 'Значение поля слишком длинное'
      if (field.type === 'password' && value && new TextEncoder().encode(value).length > 72) return 'Пароль должен занимать не более 72 байт'
    }
  }
  if (fields.url && !isHttps(fields.url)) return 'Укажите корректную ссылку HTTPS без логина и пароля'
  if (fields.file && (!fields.file.size || fields.file.size > 5*1024*1024 || !['image/jpeg','image/png','application/pdf'].includes(fields.file.type))) return 'Выберите JPEG, PNG или PDF до 5 МБ'
  if (fields.date && !isDiscoveryDate(fields.date)) return 'Проверьте дату обнаружения'
  if (fields.field === 'coordinates') {
    const pair = String(fields.value).split(',').map(value => value.trim())
    if (pair.length !== 2 || pair.some(value => !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value) || !Number.isFinite(Number(value))) || Math.abs(Number(pair[0])) > 90 || Math.abs(Number(pair[1])) > 180) return 'Введите широту и долготу через запятую в допустимом диапазоне'
  }
  const editableLimits = {name:255, description:10000, taxon:255, condition:10000, discovery_location:500, discovery_date:10, discovery_description:10000, coordinates:10000}
  if (fields.field && (!(fields.field in editableLimits) || String(fields.value || '').length > editableLimits[fields.field])) return 'Проверьте поле и длину предлагаемого значения'
  if (fields.field === 'discovery_date' && !isDiscoveryDate(fields.value)) return 'Введите дату в формате ГГГГ-ММ-ДД'
  if ('verified' in fields && !fields.verified) return 'Подтвердите соответствие объекта карточке'
  return ''
}
export const collectionQuery = (filters, page) => new URLSearchParams({...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)), page})
export const finderOptions = directory => [...new Map(directory.memberships.filter(m=>m.role==='PALEONTOLOGIST').map(m=>[m.user_id,m.full_name]))]
export const discoveryDefaults = selected => selected ? {...JSON.parse(selected.payload), discoverer:selected.membership} : {}
export function attachmentPayload(fields) { const data = new FormData(); data.append('file',fields.file); if (fields.restoration) data.append('restoration',fields.restoration); return data }
export const navigation = account => ['registry','map', ...(['ADMIN','PALEONTOLOGIST'].includes(account.role)?['submissions']:[]), ...(account.role==='ADMIN'?['movements','directory','audit']:[])]
export function discoveryOptions(account, directory) {
  return {discoverers:account.role==='ADMIN' ? directory.memberships.filter(m=>m.active && m.role==='PALEONTOLOGIST') : account.memberships.map(m=>({...m,full_name:account.name})), holders:directory.memberships.filter(m=>m.active)}
}
export function objectRules(account, directory, data) {
  const admin = account.role==='ADMIN', museum = account.role==='MUSEUM_EMPLOYEE', restorer = account.role==='RESTORER'
  const own = new Set(account.memberships.map(m=>m.id)), orgs = new Set(account.memberships.map(m=>m.organization_id))
  const members = directory.memberships.filter(m=>m.active), object = data?.object
  const related = (data?.restorations || []).filter(r=>own.has(r.restorer_user_organization_id))
  return {admin, museum, restorer, members, own, orgs, related,
    destination:membershipOptions(members.filter(m=>m.organization_id!==object?.current_organization_id)),
    canMedia:!!object && (admin || museum && orgs.has(object.current_organization_id) || related.length>0),
    canRequest:!!object && (admin || museum && orgs.has(object.current_organization_id)),
    canChange:museum || related.length>0,
    canSend:v=>!!object && v.status==='CREATED' && (admin || own.has(v.source_user_organization_id) || v.source===object.current_organization && orgs.has(object.current_organization_id)),
    canReceive:v=>v.status==='IN_TRANSIT' && (own.has(v.destination_user_organization_id) || account.memberships.some(m=>m.organization===v.destination)),
    canWork:r=>restorer && own.has(r.restorer_user_organization_id),
    canStart:r=>r.status==='WAITING' && object?.current_user_organization_id===r.restorer_user_organization_id,
    canProgress:r=>r.status==='IN_PROGRESS', canReturn:r=>r.status==='COMPLETED' && !r.return_movement_id,
    canReview:r=>admin && r.status==='CREATED',
    restorers:membershipOptions(members.filter(m=>m.role==='RESTORER' && m.organization_id!==object?.current_organization_id))}
}

export function fieldError(field) {
  const validity = field.validity
  if (validity.valueMissing) return 'Заполните это поле.'
  if (validity.typeMismatch) return 'Проверьте формат значения.'
  if (validity.rangeUnderflow) return 'Минимальное значение: ' + field.min
  if (validity.rangeOverflow) return 'Максимальное значение: ' + field.max
  if (validity.tooShort) return 'Не менее ' + field.minLength + ' символов.'
  if (validity.tooLong) return 'Не более ' + field.maxLength + ' символов.'
  if (validity.stepMismatch || validity.badInput) return 'Введите допустимое число.'
  return 'Проверьте значение поля.'
}
