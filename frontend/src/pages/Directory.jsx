import React, {useState} from 'react'
import {api} from '../api/client.js'
import {Input} from '../components/Input.jsx'
import {Form} from '../components/Form.jsx'
import {Header,Table} from '../components/PageElements.jsx'
import {roles,types} from '../domain/collection.js'

export function Directory({directory,reload}) {
  const [org,setOrg]=useState(null)
  const [user,setUser]=useState(null)
  const save=(path,after)=>async f=>{await api('/directory/'+path,f);reload();after?.(null)}
  const orgOptions=directory.organizations.map(o=>[o.id,o.name])
  const userOptions=directory.accounts.map(u=>[u.id,u.full_name+' · '+u.login])
  return <><Header kicker="УПРАВЛЕНИЕ" title="Справочники" description="Учётные записи, организации и места работы сотрудников."/>
    <section className="panel"><h2>Организации</h2><Table headers={['Название','Тип','Адрес','Контакт']}
      rows={directory.organizations.map(o=>[o.id,<button className="link" onClick={()=>setOrg(o)}>{o.name}</button>,types[o.type],o.address,o.contact_information])}/>
      <Form key={org?.id??'org'} title={org?'Редактировать организацию':'Добавить организацию'} collapsible
        onSave={f=>save('organization',setOrg)({...f,id:org?.id})}>
        <Input name="name" label="Название" initial={org?.name}/><Input name="type" label="Тип" options={Object.entries(types)} initial={org?.type}/>
        <Input name="address" label="Адрес" optional initial={org?.address}/><Input name="contact" label="Контакт" optional initial={org?.contact_information}/>
        {org && <button type="button" className="secondary" onClick={()=>setOrg(null)}>Создать новую</button>}
      </Form></section>
    <section className="panel"><h2>Пользователи</h2><Table headers={['Имя','Логин','Роль','Доступ']}
      rows={directory.accounts.map(u=>[u.id,<button className="link" onClick={()=>setUser(u)}>{u.full_name}</button>,u.login,roles[u.role],u.active?'Открыт':'Заблокирован'])}/>
      <Form key={user?.id??'user'} title={user?'Редактировать пользователя':'Добавить пользователя'} collapsible
        onSave={f=>save('account',setUser)({...f,id:user?.id})}>
        <Input name="name" label="Полное имя" initial={user?.full_name}/><Input name="login" label="Логин" initial={user?.login}/>
        <Input name="role" label="Роль" options={Object.entries(roles)} initial={user?.role}/>
        <Input name="password" label={user?'Новый пароль при необходимости':'Пароль'} type="password" autoComplete="new-password" optional={!!user} minLength={12}/>
        <Input name="active" label="Доступ открыт" type="checkbox" initial={user?.active??true}/>
        {!user && <><Input name="organization" label="Организация" options={orgOptions}/><Input name="position" label="Должность"/></>}
        {user && <button type="button" className="secondary" onClick={()=>setUser(null)}>Создать нового</button>}
      </Form></section>
    <section className="panel"><h2>Сотрудники организаций</h2><Table headers={['Сотрудник','Организация','Должность']}
      rows={directory.memberships.map(m=>[m.id,m.full_name,m.organization,m.position])}/>
      <Form title="Добавить место работы или обновить должность" collapsible onSave={save('membership')}>
        <Input name="user" label="Пользователь" options={userOptions}/><Input name="organization" label="Организация" options={orgOptions}/>
        <Input name="position" label="Должность"/>
      </Form></section>
  </>
}
