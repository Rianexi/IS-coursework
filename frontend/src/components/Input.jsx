import React from 'react'
import {SelectField} from './SelectField.jsx'
import {DateField} from './DateField.jsx'
import {fieldRules} from '../domain/businessRules.js'

export function Input({name, label, options, area, optional, type = 'text', initial, icon: Icon, placeholder, ...extra}) {
  extra = fieldRules(name, type, area, extra)
  if (type === 'checkbox') return <label className="check"><input name={name} type={type} defaultChecked={initial}/>{label}</label>
  if (options) return <SelectField {...{name, label, options, optional, initial, placeholder}} {...extra}/>
  if (type === 'date') return <DateField {...{name, label, optional, initial}} {...extra}/>
  return <label>{label}{area ? <textarea name={name} required={!optional} defaultValue={initial ?? ''} rows={3} placeholder={placeholder} {...extra}/> :
    <span className={Icon ? 'field-control with-icon' : 'field-control'}>
      {Icon && <Icon size={17} aria-hidden="true"/>}
      <input name={name} type={type} required={!optional} placeholder={placeholder} defaultValue={initial ?? ''} {...extra}/>
    </span>}</label>
}
