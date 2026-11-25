import React, {useState} from 'react'
import {Eye, EyeOff, LockKeyhole, UserRound} from 'lucide-react'
import photo from '../assets/ammonite.webp'
import {api} from '../api/client.js'
import {Input} from '../components/Input.jsx'
import {Form} from '../components/Form.jsx'
import {Brand} from '../components/PageElements.jsx'
import {Reveal} from '../components/Reveal.jsx'
import {motionTokens} from '../app/motion.js'

export function Login({done}) {
  const [revealPassword, setRevealPassword] = useState(false)
  return <main className="login">
    <section className="login-cover" aria-label="Палеореестр">
      <img className="login-image" src={photo} alt="" fetchPriority="high"/>
      <div className="login-shade"/>
      <Brand/>
      <Reveal className="login-cover-title" slow>
        <p className="eyebrow">Палеонтологическая коллекция</p>
        <h2>История<br/>каждой находки</h2>
      </Reveal>
    </section>
    <div className="login-form">
      <Reveal className="login-card" delay={motionTokens.stagger}>
        <div className="login-form-icon"><LockKeyhole size={23} strokeWidth={1.6} aria-hidden="true"/></div>
        <h1>Вход в реестр</h1>
        <p>Войдите в рабочее пространство коллекции.</p>
        <Form button="Войти" onSave={async fields => {
          await api('/login', fields, true)
          await done()
        }}>
          <Input name="username" label="Логин" icon={UserRound} autoComplete="username"/>
          <div className="password-field">
            <Input name="password" label="Пароль" icon={LockKeyhole} type={revealPassword ? 'text' : 'password'} autoComplete="current-password"/>
            <button type="button" className="password-toggle icon-button"
              aria-label={revealPassword ? 'Скрыть пароль' : 'Показать пароль'}
              onClick={() => setRevealPassword(value => !value)}>
              {revealPassword ? <EyeOff size={18} aria-hidden="true"/> : <Eye size={18} aria-hidden="true"/>}
            </button>
          </div>
        </Form>
      </Reveal>
    </div>
  </main>
}
