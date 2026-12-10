import React, {useState} from 'react'
import {api} from '../api/client.js'
import {DiscoveryFields} from '../components/DiscoveryFields.jsx'
import {Form} from '../components/Form.jsx'
import {Header,Table,wait} from '../components/PageElements.jsx'
import {membershipOptions} from '../domain/businessRules.js'
import {date} from '../utils/format.js'
import {useData} from '../hooks/useData.js'
import {discoveryOptions, discoveryDefaults, isAdmin} from '../domain/businessRules.js'

export function Submissions({account,directory,open,revision,reload}) {
  const state = useData('/submissions',revision)
  const admin = isAdmin(account)
  const [selected,setSelected] = useState(null)
  const {discoverers, holders} = discoveryOptions(account, directory)
  return <>
    <Header kicker="ПОЛЕВЫЕ СВЕДЕНИЯ" title="Новые находки" description={admin?'Рассмотрите поступившие сведения или внесите находку вручную.':'Передайте сведения администратору для регистрации в реестре.'}/>
    <Form key={selected?.id ?? 'new'} title={admin?(selected?'Регистрация по сообщению':'Регистрация находки'):'Сообщить о находке'}
      holdToSubmit successLabel={admin?'Объект зарегистрирован':'Сведения отправлены'}
      button={admin?'Зарегистрировать':'Отправить администратору'} onSave={f =>
        api(admin?'/objects':'/submissions',{...f,submission:selected?.id})
      } onSaved={result => {
        reload(); setSelected(null)
        if (admin) open(result.id)
      }}>
      <DiscoveryFields discoverers={membershipOptions(discoverers)} holders={admin?membershipOptions(holders):null}
        defaults={discoveryDefaults(selected)}/>
      {selected && <button type="button" className="secondary" onClick={()=>setSelected(null)}>Ввести вручную</button>}
    </Form>
    <section className="panel"><h2>Сообщения о находках</h2>{state.data ? <Table headers={['Находка','Автор','Организация','Дата','Реестр']}
      rows={state.data.map(s=>[s.id,JSON.parse(s.payload).name,s.full_name,s.organization,date(s.created_at),
        s.deleted?'Находка удалена':s.object_id?<button className="link" onClick={()=>open(s.object_id)}>Открыть карточку</button>:admin?
          <button className="link" onClick={()=>{setSelected(s);window.scrollTo({top:0})}}>Заполнить из сообщения</button>:'На рассмотрении'])}/> : wait(state)}</section>
  </>
}
