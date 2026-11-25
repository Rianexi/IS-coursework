import React from 'react'
import {api} from '../api/client.js'
import {Input} from '../components/Input.jsx'
import {Form} from '../components/Form.jsx'
import {Brand} from '../components/PageElements.jsx'

export function Login({done}) {
  return <div className="login"><div className="login-cover"><Brand/><div>
    <p className="eyebrow">НАУЧНЫЕ ФОНДЫ</p><h1>История каждой находки</h1>
    <p>Единый реестр палеонтологической коллекции</p></div><div className="contours" aria-hidden="true"/></div>
    <main className="login-form"><Form title="Вход в реестр" button="Войти" onSave={async f => {
      await api('/login',f,true); await done()
    }}>
      <Input name="username" label="Логин" autoComplete="username"/>
      <Input name="password" label="Пароль" type="password" autoComplete="current-password"/>
    </Form></main>
  </div>
}
