import React, {useEffect, useRef, useState} from 'react'
import {api} from '../api/client.js'
import {Brand} from '../components/PageElements.jsx'
import {Reveal} from '../components/Reveal.jsx'
import {Sidebar} from '../components/Sidebar.jsx'
import {Activity} from '../pages/Activity.jsx'
import {Directory} from '../pages/Directory.jsx'
import {Login} from '../pages/Login.jsx'
import {ObjectView} from '../pages/ObjectView.jsx'
import {Registry} from '../pages/Registry.jsx'
import {Submissions} from '../pages/Submissions.jsx'
import {pages} from './navigation.js'

export function App() {
  const [session,setSession] = useState(undefined)
  const [page,setPage] = useState('registry')
  const [detail,setDetail] = useState(null)
  const [directory,setDirectory] = useState({memberships:[],organizations:[],accounts:[]})
  const [error,setError] = useState('')
  const [revision,refresh] = useState(0)
  const main = useRef(null)
  const reload = () => refresh(n => n+1)
  const load = async () => {
    setError('')
    try { setSession(await api('/me')) }
    catch (err) { setSession(null); if (err.status !== 401) setError(err.message) }
  }
  useEffect(() => { load() },[])
  useEffect(() => {
    if (!session) return
    let active = true
    api('/directory').then(data => {if (active) setDirectory(data)}).catch(err => {if (active) setError(err.message)})
    return () => {active=false}
  },[session,revision])
  useEffect(() => {
    if (session) main.current?.focus({preventScroll: true})
  }, [session, page, detail])
  if (session === undefined) return <div className="loading" role="status"><Brand/>Загрузка реестра…</div>
  if (!session) return <>{error && <p role="alert" className="notice">{error}</p>}<Login done={load}/></>
  const {account,mapsKey} = session
  const admin = account.role === 'ADMIN'
  const nav = ['registry','map', ...(admin || account.role==='PALEONTOLOGIST'?['submissions']:[]),
    ...(admin?['movements','directory','audit']:[])]
  function route(target) { setDetail(null); setPage(target); setError(''); window.scrollTo({top:0}) }
  function open(id) { setDetail(id); window.scrollTo({top:0}) }
  async function logout() {
    try {
      await api('/logout', {})
      route('registry')
      setSession(null)
      setDirectory({memberships:[],organizations:[],accounts:[]})
    } catch (err) { setError(err.message) }
  }
  return <div className="shell">
    <a className="skip-link" href="#main">К содержимому</a>
    <Sidebar {...{account, nav, page, route, logout}}/>
    <main className="main" id="main" ref={main} tabIndex={-1}>
      <div className="workspace-header">
        <span>Рабочее пространство</span><span aria-hidden="true">/</span><strong>{pages[page]}</strong>
      </div>
      {error && <p role="alert" className="notice">{error}</p>}
      <Reveal key={detail ? 'object-' + detail : page} className="page-content">
      {detail ? <ObjectView key={detail} id={detail} open={open} back={() => setDetail(null)} {...{account,directory,mapsKey,revision,reload}}/> :
        (page==='registry'||page==='map') ? <Registry key={page} {...{page,directory,mapsKey,open,revision,admin}}
          onNew={() => route('submissions')} onMap={() => route('map')}/> :
        page==='submissions' ? <Submissions {...{account,directory,open,revision,reload}}/> :
        page==='directory' ? <Directory {...{directory,reload}}/> :
        <Activity {...{page,open,revision}}/>}
      </Reveal>
    </main>
  </div>
}
