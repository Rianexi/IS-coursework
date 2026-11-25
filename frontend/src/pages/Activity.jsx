import React from 'react'
import {pages} from '../app/navigation.js'
import {Audit} from '../components/Audit.jsx'
import {Header,Table,status,wait} from '../components/PageElements.jsx'
import {useData} from '../hooks/useData.js'

export function Activity({page,open,revision}) {
  const state=useData('/'+page,revision)
  return <><Header kicker="КОНТРОЛЬ КОЛЛЕКЦИИ" title={pages[page]}
    description={page==='audit'?'Последние изменения учётных записей, карточек и связанных операций.':'Зарегистрированные и отправленные передачи между организациями.'}/>
    <section className="panel">{state.data ? (page==='audit'?<Audit entries={state.data}/> :
      <Table headers={['Объект','Маршрут','Причина','Статус']} rows={state.data.map(v=>[v.id,
        <button className="link" onClick={()=>open(v.object_id)}>{v.inventory_number} · {v.name}</button>,
        v.source+' → '+v.destination,v.reason,status(v.status)])}/>) : wait(state)}</section></>
}
