import {ErrorMessage} from './ErrorMessage.jsx'
import React from 'react'
import {Archive, ScanLine} from 'lucide-react'
import {statuses} from '../domain/businessRules.js'
import {Typewriter} from './Typewriter.jsx'
import {pagePhrases, specimenPhrases} from '../domain/pageMotion.js'

export function Brand() {
  return <div className="brand">
    <span className="mark"><ScanLine size={23} strokeWidth={1.65} aria-hidden="true"/></span>
    <span>Палеореестр</span>
  </div>
}

export function Header({kicker,title,description,children}) {
  return <header className="page-head">
    <div className="page-heading">
      {kicker && <div className="eyebrow">{kicker}</div>}
      <h1>{title}</h1>
      <Typewriter key={title} phrases={pagePhrases[title] || specimenPhrases} className="page-typing"/>
      {description && <p>{description}</p>}
    </div>{children}
  </header>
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
  return state.error ? <ErrorMessage className="notice">{state.error}</ErrorMessage> :
    <div className="skeleton" role="status"><span className="sr-only">Загрузка…</span>
      <span/><span/><span/>
    </div>
}
