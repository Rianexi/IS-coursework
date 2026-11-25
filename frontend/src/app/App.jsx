import React, {useEffect,useState} from 'react'
import {api} from '../api/client.js'
import {Brand} from '../components/PageElements.jsx'
import {roles} from '../domain/collection.js'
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
  if (session === undefined) return <div className="loading" role="status">Загрузка реестра…</div>
  if (!session) return <>{error && <p role="alert" className="notice">{error}</p>}<Login done={load}/></>
  const {account,mapsKey} = session
  const admin = account.role === 'ADMIN'
  const nav = ['registry','map', ...(admin || account.role==='PALEONTOLOGIST'?['submissions']:[]),
    ...(admin?['movements','directory','audit']:[])]
  function route(target) { setDetail(null); setPage(target); setError('') }
  function open(id) { setDetail(id); window.scrollTo({top:0}) }
  return <div className="shell">
    <aside className="sidebar"><Brand/><nav aria-label="Разделы реестра">
      {nav.map((p,i) => <button key={p} aria-current={page===p?'page':undefined} onClick={() => route(p)}>
        <span aria-hidden="true">{['▦','⌖','＋','⇄','◇','≡'][Object.keys(pages).indexOf(p)]}</span>{pages[p]}</button>)}
    </nav><div className="profile"><div className="avatar">{account.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div>
      <div><strong>{account.name}</strong><small>{roles[account.role]}</small></div>
      <button className="logout" title="Выйти" aria-label="Выйти" onClick={async () => {
        try { await api('/logout',{}); route('registry'); setSession(null); setDirectory({memberships:[],organizations:[],accounts:[]}) }
        catch (err) {setError(err.message)}
      }}>↗</button>
    </div></aside>
    <main className="main">
      {error && <p role="alert" className="notice">{error}</p>}
      {detail ? <ObjectView key={detail} id={detail} open={open} back={() => setDetail(null)} {...{account,directory,mapsKey,revision,reload}}/> :
        (page==='registry'||page==='map') ? <Registry key={page} {...{page,directory,mapsKey,open,revision,admin}} onNew={() => route('submissions')}/> :
        page==='submissions' ? <Submissions {...{account,directory,open,revision,reload}}/> :
        page==='directory' ? <Directory {...{directory,reload}}/> :
        <Activity {...{page,open,revision}}/>}
    </main>
  </div>
}
