import React, {useId, useState} from 'react'
import {ErrorMessage} from './ErrorMessage.jsx'
import {SelectField} from './SelectField.jsx'
import {DateField} from './DateField.jsx'
import {fieldRules, fieldError} from '../domain/businessRules.js'

export function Input({name, label, options, area, optional, type = 'text', initial, icon: Icon, placeholder, ...extra}) {
  const id = useId()
  const [error, setError] = useState('')
  const validation = {
    'aria-labelledby': id + '-label',
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? id : undefined,
    onInvalid: event => { event.preventDefault(); setError(fieldError(event.currentTarget)) },
    onInput: () => setError(''),
  }
  extra = fieldRules(name, type, area, extra)
  if (type === 'checkbox') return <label className="check"><input name={name} type={type} defaultChecked={initial}/>{label}</label>
  if (options) return <SelectField {...{name, label, options, optional, initial, placeholder}} {...extra}/>
  if (type === 'date') return <DateField {...{name, label, optional, initial}} {...extra}/>
  return <label><span id={id + '-label'}>{label}</span>{area ? <textarea name={name} required={!optional} defaultValue={initial ?? ''} rows={3} placeholder={placeholder} {...extra} {...validation}/> :
    <span className={Icon ? 'field-control with-icon' : 'field-control'}>
      {Icon && <Icon size={17} aria-hidden="true"/>}
      <input name={name} type={type} required={!optional} placeholder={placeholder} defaultValue={initial ?? ''} {...extra} {...validation}/>
    </span>}{error && <ErrorMessage id={id} className="field-error">{error}</ErrorMessage>}</label>
}
