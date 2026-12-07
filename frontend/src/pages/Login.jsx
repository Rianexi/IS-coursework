import React, {useState} from 'react'
import {Eye, EyeOff, LockKeyhole, UserRound} from 'lucide-react'
import {api} from '../api/client.js'
import {Input} from '../components/Input.jsx'
import {Form} from '../components/Form.jsx'
import {Brand} from '../components/PageElements.jsx'
import {Reveal} from '../components/Reveal.jsx'
import {SpecimenScan} from '../components/SpecimenScan.jsx'
import {ScrambleText} from '../components/ScrambleText.jsx'
import {loginPhrases} from '../domain/pageMotion.js'
import {AnimationToggle} from '../app/AnimationProvider.jsx'
import {LiquidBackdrop} from '../components/LiquidBackdrop.jsx'

export function Login({done}) {
  const [revealPassword, setRevealPassword] = useState(false)
  return <main className="login">
    <LiquidBackdrop/>
    <header className="login-brand"><Brand/><AnimationToggle/></header>
    <div className="login-form">
      <div className="login-card">
        <h1><ScrambleText text="Вход в реестр" delay={100} duration={650}/></h1>
        <ScrambleText phrases={loginPhrases} className="login-typing" delay={300} duration={900}/>
        <p><ScrambleText text="Войдите в рабочее пространство коллекции." delay={550} duration={750}/></p>
        <Reveal delay={.55} distance={6}>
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
    </div>
    <SpecimenScan className="login-scan"/>
  </main>
}
