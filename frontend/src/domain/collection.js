

export const roles = {ADMIN:'Администратор', PALEONTOLOGIST:'Палеонтолог', MUSEUM_EMPLOYEE:'Сотрудник музея', RESTORER:'Реставратор'}

export const statuses = {REGISTERED:'Зарегистрирован', IN_STORAGE:'На хранении', IN_TRANSFER:'В пути', ON_RESTORATION:'На реставрации',
  RETURNING:'К возврату', ARCHIVED:'В архиве', CREATED:'Создано', IN_TRANSIT:'Отправлено', RECEIVED:'Получено',
  APPROVED:'Одобрено', REJECTED:'Отклонено', CANCELLED:'Отменено', WAITING:'Ожидает осмотра', IN_PROGRESS:'В работе', COMPLETED:'Завершено'}

export const objectStates = ['REGISTERED','IN_STORAGE','IN_TRANSFER','ON_RESTORATION','RETURNING','ARCHIVED']

export const types = {MUSEUM:'Музей', RESEARCH_INSTITUTE:'НИИ', UNIVERSITY:'Университет', PALEONTOLOGY_CENTER:'Палеонтологический центр',
  RESTORATION_LAB:'Реставрационная лаборатория', CENTRAL_ORGANIZATION:'Координационный центр', OTHER:'Другая организация'}

export const membershipOptions = list => list.map(m => [m.id, m.full_name+' · '+m.organization])

export const mediaTypes={PHOTO:'Фотография',DOCUMENT:'Документ',OTHER:'Другой материал'}
