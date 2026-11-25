import React from 'react'
import {Table} from './PageElements.jsx'
import {moment} from '../utils/format.js'

export function Audit({entries}) {
  return <Table headers={['Дата и время','Пользователь','Действие','Запись','Изменения']}
    rows={entries.map(v=>[v.id,moment(v.created_at),v.full_name||'Система',
      {INSERT:'Создание',UPDATE:'Обновление'}[v.action]||v.action,v.entity_type+' №'+v.entity_id,
      v.after_data?<details><summary>Подробнее</summary><div className="audit-values">
        <strong>До</strong><pre>{v.before_data?JSON.stringify(JSON.parse(v.before_data),null,2):'—'}</pre>
        <strong>После</strong><pre>{JSON.stringify(JSON.parse(v.after_data),null,2)}</pre>
      </div></details>:'—'])}/>
}
