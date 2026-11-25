

export const date = v => v ? new Intl.DateTimeFormat('ru-RU', {dateStyle:'medium', timeZone:'UTC'}).format(new Date(v)) : '—'

export const moment = v => v ? new Date(v).toLocaleString('ru-RU') : '—'
