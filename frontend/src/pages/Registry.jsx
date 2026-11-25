import React, {useState} from 'react'
import {Input} from '../components/Input.jsx'
import {Header,Table,status,wait} from '../components/PageElements.jsx'
import {FindsMap} from '../components/FindsMap.jsx'
import {objectStates,statuses} from '../domain/collection.js'
import {date} from '../utils/format.js'
import {useData} from '../hooks/useData.js'

export function Registry({page,directory,mapsKey,open,revision,admin,onNew}) {
  const [filters,setFilters] = useState({})
  const [index,setIndex] = useState(0)
  const query = new URLSearchParams({...Object.fromEntries(Object.entries(filters).filter(([,v])=>v)),page:index})
  const state = useData('/objects?'+query,revision)
  const finders = [...new Map(directory.memberships.filter(m=>m.role==='PALEONTOLOGIST').map(m=>[m.user_id,m.full_name]))]
  return <>
    <Header kicker="РЕЕСТР КОЛЛЕКЦИИ" title={page==='map'?'Карта находок':'Палеонтологическая коллекция'}
      description={page==='map'?'Места обнаружения объектов из доступной вам части коллекции.':'Находки, текущее хранение и история объектов.'}>
      {admin && page==='registry' && <button className="primary" onClick={onNew}>＋ Зарегистрировать находку</button>}
    </Header>
    <form className="filters panel" onSubmit={e => {e.preventDefault(); setFilters(Object.fromEntries(new FormData(e.currentTarget))); setIndex(0)}}>
      <Input name="q" label="Поиск" placeholder="Название, номер, таксон" optional/>
      <Input name="status" label="Статус" options={objectStates.map(s=>[s,statuses[s]])} optional/>
      <Input name="org" label="Текущее хранение" options={directory.organizations.map(o=>[o.id,o.name])} optional/>
      <Input name="finder" label="Палеонтолог" options={finders} optional/>
      <button className="primary">Найти</button>
      <button type="reset" className="secondary" onClick={() => {setFilters({});setIndex(0)}}>Сбросить</button>
    </form>
    {!state.data ? wait(state) : <>
      <section className="panel"><div className="section-head"><h2>{page==='map'?'География коллекции':'Объекты реестра'}</h2>
        <span className="muted">На странице {state.data.length}</span></div>
      {page==='map' ? <FindsMap items={state.data} {...{mapsKey,open}}/> :
        <Table headers={['Инвентарный номер','Наименование','Местонахождение','Статус','Дата находки']}
          rows={state.data.map(o => [o.id,<span className="inventory">{o.inventory_number}</span>,
            <div><button onClick={()=>open(o.id)} className="link">{o.name}</button><small>{o.taxon}</small></div>,
            o.current_organization,status(o.status),date(o.discovery_date)])}/>}
      {(index>0 || state.data.length===50) && <div className="pager">
        <button className="secondary" disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Назад</button>
        <span>Страница {index+1}</span>
        <button className="secondary" disabled={state.data.length<50} onClick={()=>setIndex(i=>i+1)}>Далее</button>
      </div>}</section>
    </>}
  </>
}
