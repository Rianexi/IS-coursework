import React from 'react'
import {Archive, Shell} from 'lucide-react'
import {statuses} from '../domain/collection.js'

export function Brand() {
  return <div className="brand">
    <span className="mark"><Shell size={25} strokeWidth={1.55} aria-hidden="true"/></span>
    <div>Палеореестр<small>Учёт коллекции</small></div>
  </div>
}

export function Header({kicker,title,description,children}) {
  return <header className="page-head"><div>{kicker && <div className="eyebrow">{kicker}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{children}</header>
}

export function Table({headers, rows}) {
  return rows.length ? <div className="table-wrap"><table><thead><tr>{headers.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{rows.map(([key,...values]) => <tr key={key}>{values.map((value,i) => <td key={i}>{value ?? '—'}</td>)}</tr>)}</tbody></table></div> : empty('Записей пока нет.')
}

export function empty(text) {
  return <div className="empty empty-state"><span><Archive size={21} aria-hidden="true"/></span><p>{text}</p></div>
}

export const status = s => <span className={'status '+s}>{statuses[s] || s}</span>

export function wait(state) {
  return state.error ? <p role="alert" className="notice">{state.error}</p> :
    <div className="skeleton" role="status"><span className="sr-only">Загрузка…</span>
      <span/><span/><span/>
    </div>
}
