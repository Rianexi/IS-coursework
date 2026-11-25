import React from 'react'
import {ArrowUpRight, MapPin, Shell} from 'lucide-react'
import {Table, empty, status} from './PageElements.jsx'
import {Reveal} from './Reveal.jsx'
import {motionTokens} from '../app/motion.js'
import {date} from '../utils/format.js'

export function SpecimenResults({items, view, open, filtered}) {
  if (!items.length) return empty(filtered ? 'По этим фильтрам ничего не найдено.' : 'В доступной коллекции пока нет объектов.')
  if (view === 'table') return <Table
    headers={['Инвентарный номер','Наименование','Местонахождение','Статус','Дата находки']}
    rows={items.map(item => [item.id,
      <span className="inventory">{item.inventory_number}</span>,
      <div className="specimen-name">
        <span className="specimen-symbol"><Shell size={21} aria-hidden="true"/></span>
        <div>
          <button className="link" onClick={() => open(item.id)}>{item.name}</button>
          {item.taxon && <small>{item.taxon}</small>}
        </div>
      </div>,
      item.current_organization,
      status(item.status),
      date(item.discovery_date),
    ])}/>
  return <div className="specimen-grid">
    {items.map((item, index) => <Reveal key={item.id} delay={Math.min(index, 5) * motionTokens.stagger}>
      <button className="specimen-card" onClick={() => open(item.id)}>
        <span className="specimen-card-top">
          <span className="specimen-symbol"><Shell size={24} aria-hidden="true"/></span>
          {status(item.status)}
        </span>
        <span className="inventory">{item.inventory_number}</span>
        <strong>{item.name}</strong>
        {item.taxon && <small>{item.taxon}</small>}
        <span className="specimen-card-foot">
          <span><MapPin size={15} aria-hidden="true"/>{item.current_organization}</span>
          <ArrowUpRight size={18} aria-hidden="true"/>
        </span>
      </button>
    </Reveal>)}
  </div>
}
