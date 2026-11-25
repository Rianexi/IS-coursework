import React, {useState} from 'react'
import {ArrowLeft, ArrowLeftRight, ClipboardList, FileText, History, Paperclip, Wrench} from 'lucide-react'
import {api} from '../api/client.js'
import {Audit} from '../components/Audit.jsx'
import {FindsMap} from '../components/FindsMap.jsx'
import {Input} from '../components/Input.jsx'
import {Form} from '../components/Form.jsx'
import {Reveal} from '../components/Reveal.jsx'
import {Header,Table,empty,status,wait} from '../components/PageElements.jsx'
import {mediaTypes,membershipOptions} from '../domain/collection.js'
import {date,moment} from '../utils/format.js'
import {useData} from '../hooks/useData.js'

const tabs = [
  ['overview', 'Сведения', FileText],
  ['movements', 'Перемещения', ArrowLeftRight],
  ['restoration', 'Реставрация', Wrench],
  ['changes', 'Запросы на изменение', ClipboardList],
  ['media', 'Материалы', Paperclip],
  ['audit', 'История', History],
]

function BackButton({back}) {
  return <button className="link back" onClick={back} aria-label="Назад к списку"><ArrowLeft size={17} aria-hidden="true"/>Назад</button>
}

export function ObjectView({id,account,directory,mapsKey,open,back,revision,reload}) {
  const state=useData('/objects/'+id,revision)
  const [tab,setTab]=useState('overview')
  const admin=account.role==='ADMIN', museum=account.role==='MUSEUM_EMPLOYEE', restorer=account.role==='RESTORER'
  const members=directory.memberships.filter(m=>m.active)
  const own=new Set(account.memberships.map(m=>m.id))
  const orgs=new Set(account.memberships.map(m=>m.organization_id))
  if (!state.data) return <><BackButton back={back}/>{wait(state)}</>
  const {object:o,movements,restorationRequests,restorations,changes,media,audit,fields}=state.data
  const editable=Object.entries(fields)
  const destination=membershipOptions(members.filter(m=>m.organization_id!==o.current_organization_id))
  const action=(name,title,body,defaults={})=><Form key={name+'-'+(defaults.id??'')} title={title} collapsible onSave={async f=>{
    await api('/objects/'+id+'/'+name,{...f,...defaults}); reload()
  }}>{body}</Form>
  const reason=<Input label="Причина" name="reason" area/>
  const field=<><Input label="Поле" name="field" options={editable}/><Input label="Новое значение" name="value" area/>
    <small>Формат даты ГГГГ-ММ-ДД. Координаты вводятся через запятую.</small></>
  const related=restorations.filter(r=>own.has(r.restorer_user_organization_id))
  return <><BackButton back={back}/>
    <Header kicker={o.inventory_number} title={o.name} description={o.taxon}>{status(o.status)}</Header>
    <nav className="tabs" aria-label="Разделы карточки">{tabs.filter(([t])=>t!=='audit'||admin).map(([t,label, Icon])=>
      <button key={t} aria-current={tab===t?'true':undefined} onClick={()=>setTab(t)}>
        <Icon size={17} aria-hidden="true"/>{label}</button>)}</nav>
    <Reveal key={tab} distance={7}>
    {tab==='overview' && <>
      <div className="detail-grid">
        <section className="panel"><h2>Учётные сведения</h2>
          <dl>{[['Описание',o.description],['Состояние',o.condition],['Текущее местонахождение',o.current_organization],
            ['Ответственная организация',o.responsible_organization],['Ответственный сотрудник',o.responsible_employee],
            ['Зарегистрирован',date(o.created_at)]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v||'—'}</dd></div>)}</dl>
        </section><section className="panel"><h2>Обнаружение</h2>
          <dl>{[['Палеонтолог',o.discoverer],['Организация находки',o.discovery_organization],['Дата обнаружения',date(o.discovery_date)],
            ['Место обнаружения',o.discovery_location],['Полевые сведения',o.discovery_description]].map(([k,v])=>
            <div key={k}><dt>{k}</dt><dd>{v||'—'}</dd></div>)}</dl></section>
      </div><section className="panel"><h2>Место обнаружения</h2><FindsMap items={[o]} {...{mapsKey,open}}/></section>
      {admin && <section className="panel"><h2>Управление карточкой</h2>
        {action('edit','Изменить сведения',field)}
        {action('responsibility','Назначить ответственного',<Input label="Сотрудник и организация" name="holder" options={membershipOptions(members)}/>)}
      </section>}
    </>}
    {tab==='movements' && <section className="panel"><h2>История перемещений</h2>
      {admin && action('move','Оформить перемещение',<><Input label="Получатель и организация" name="destination" options={destination}/>{reason}</>)}
      {movements.length===0 && empty('Перемещений пока нет.')}
      <div className="history">{movements.map(v=><article key={v.id}>
        <div className="section-head"><h3>{v.source} → {v.destination}</h3>{status(v.status)}</div>
        <p>{v.reason}</p><dl className="compact">
          <div><dt>Отправитель</dt><dd>{v.source_employee}</dd></div><div><dt>Получатель</dt><dd>{v.receiver||v.destination_employee}</dd></div>
          <div><dt>Инициатор</dt><dd>{v.initiator}</dd></div><div><dt>Отправлено</dt><dd>{moment(v.sent_at)}</dd></div>
          <div><dt>Получено</dt><dd>{moment(v.received_at)}</dd></div></dl>
        {v.status==='CREATED' && (admin || own.has(v.source_user_organization_id) || v.source===o.current_organization && orgs.has(o.current_organization_id)) &&
          action('send','Подтвердить отправку',null,{id:v.id})}
        {v.status==='IN_TRANSIT' && (own.has(v.destination_user_organization_id) ||
          account.memberships.some(m=>m.organization===v.destination)) && action('receive','Подтвердить получение',null,{id:v.id})}
      </article>)}</div>
    </section>}
    {tab==='restoration' && <>
      <section className="panel"><h2>Запросы на реставрацию</h2>
        {(admin || museum && orgs.has(o.current_organization_id)) && action('request-restoration','Запросить реставрацию',reason)}
        {restorationRequests.length===0 && empty('Запросов пока нет.')}
        <div className="history">{restorationRequests.map(r=><article key={r.id}>
          <div className="section-head"><h3>Запрос №{r.id}</h3>{status(r.status)}</div><p>{r.reason}</p><small>{moment(r.created_at)}</small>
          {admin && r.status==='CREATED' && <>
            {action('approve-restoration','Назначить реставратора и оформить передачу',
              <Input label="Реставратор и лаборатория" name="restorer" options={membershipOptions(members.filter(m=>m.role==='RESTORER' && m.organization_id!==o.current_organization_id))}/>,{id:r.id})}
            {action('reject-restoration','Отклонить запрос',null,{id:r.id})}
          </>}
        </article>)}</div>
      </section>
      <section className="panel"><h2>Реставрационные работы</h2>
        {restorations.length===0 && empty('Работы пока не назначены.')}
        <div className="history">{restorations.map(r=><article key={r.id}>
          <div className="section-head"><h3>{r.laboratory}</h3>{status(r.status)}</div>
          <dl className="compact"><div><dt>Реставратор</dt><dd>{r.restorer}</dd></div><div><dt>Верификация</dt><dd>{moment(r.verified_at)}</dd></div>
            <div><dt>Исходное состояние</dt><dd>{r.initial_condition}</dd></div><div><dt>Проведённые работы</dt><dd>{r.performed_work||'—'}</dd></div>
            <div><dt>Результат</dt><dd>{r.result||'—'}</dd></div><div><dt>Завершено</dt><dd>{moment(r.completed_at)}</dd></div></dl>
          {restorer && own.has(r.restorer_user_organization_id) && <>
            {r.status==='WAITING' && o.current_user_organization_id===r.restorer_user_organization_id && action('start-restoration','Верифицировать объект и начать работы',
              <><Input label="Объект соответствует карточке" name="verified" type="checkbox"/><Input label="Исходное состояние" name="condition" area/></>,{id:r.id})}
            {r.status==='IN_PROGRESS' && <>
              {action('progress-restoration','Записать ход работ',<Input label="Выполненные работы" name="work" area initial={r.performed_work}/>,{id:r.id})}
              {action('finish-restoration','Завершить реставрацию',<><Input label="Выполненные работы" name="work" area initial={r.performed_work}/>
                <Input label="Итоговое состояние" name="result" area/></>,{id:r.id})}
            </>}
            {r.status==='COMPLETED' && !r.return_movement_id && action('return-restoration','Оформить возврат в музей',null,{id:r.id})}
          </>}
        </article>)}</div>
      </section>
    </>}
    {tab==='changes' && <section className="panel"><h2>Запросы на изменение</h2>
      {(museum || related.length>0) && action('change','Предложить изменение',<>{field}{reason}</>)}
      {changes.length===0 && empty('Запросов пока нет.')}
      <div className="history">{changes.map(c=><article key={c.id}>
        <div className="section-head"><h3>{fields[c.field_name]||c.field_name}</h3>{status(c.status)}</div>
        <dl className="compact"><div><dt>Исходное значение</dt><dd>{c.old_value||'—'}</dd></div>
          <div><dt>Предлагаемое значение</dt><dd>{c.proposed_value}</dd></div><div><dt>Причина</dt><dd>{c.reason}</dd></div>
          {c.review_comment && <div><dt>Комментарий</dt><dd>{c.review_comment}</dd></div>}
          {c.reviewed_at && <div><dt>Значение при рассмотрении</dt><dd>{c.reviewed_old_value||'—'}</dd></div>}</dl>
        {admin && c.status==='CREATED' && <>
          {action('approve-change','Одобрить изменение',<><Input label="Комментарий" name="comment" area optional/>
            <Input label="Применить, даже если значение изменилось после подачи" name="confirm" type="checkbox"/></>,{id:c.id})}
          {action('reject-change','Отклонить изменение',<Input label="Причина отклонения" name="comment" area/>,{id:c.id})}
        </>}
      </article>)}</div>
    </section>}
    {tab==='media' && <section className="panel"><h2>Материалы объекта</h2>
      {(admin || museum && orgs.has(o.current_organization_id) || related.length>0) && action('media','Добавить материал',<>
        <Input label="Тип" name="type" options={Object.entries(mediaTypes)}/>
        <Input label="Ссылка HTTPS" name="url" type="url"/>
        {restorer && <Input label="Реставрация" name="restoration" options={related.map(r=>[r.id,'Работа №'+r.id+' · '+r.laboratory])}/>}
      </>)}
      {(admin || museum && orgs.has(o.current_organization_id) || related.length>0) && <Form title="Загрузить фотографию или документ" collapsible onSave={async f=>{
        const data=new FormData()
        data.append('file',f.file)
        if (f.restoration) data.append('restoration',f.restoration)
        await api('/objects/'+id+'/attachments',data)
        reload()
      }}>
        <Input label="JPEG, PNG или PDF до 5 МБ" name="file" type="file" accept="image/jpeg,image/png,application/pdf"/>
        {restorer && <Input label="Реставрация" name="restoration" options={related.map(r=>[r.id,'Работа №'+r.id+' · '+r.laboratory])}/>}
      </Form>}
      <Table headers={['Материал','Добавлен','Реставрация']} rows={media.map(m=>[m.id,
        m.original_name?<a href={'/api/objects/'+id+'/attachments/'+m.id}>{m.original_name} ↓</a>:
        /^https:\/\//i.test(m.file_url)?<a href={m.file_url} target="_blank" rel="noreferrer">{mediaTypes[m.media_type]} ↗</a>:m.file_url,
        moment(m.uploaded_at),m.restoration_id])}/>
    </section>}
    {tab==='audit' && <section className="panel"><h2>Журнал по объекту</h2><Audit entries={audit}/></section>}
    </Reveal>
  </>
}
