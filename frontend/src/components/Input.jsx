import React from 'react'
import {ChevronDown} from 'lucide-react'

export function Input({name, label, options, area, optional, type = 'text', initial, icon: Icon, placeholder, ...extra}) {
  if (type === 'checkbox') return <label className="check"><input name={name} type={type} defaultChecked={initial}/>{label}</label>
  return <label>{label}{options ? <span className="field-control select-control">
    <select name={name} required={!optional} defaultValue={initial ?? ''} {...extra}>
      <option value="">{placeholder || 'Выберите…'}</option>{options.map(([id,text]) => <option key={id} value={id}>{text}</option>)}
    </select><ChevronDown size={16} aria-hidden="true"/>
  </span> : area ? <textarea name={name} required={!optional} defaultValue={initial ?? ''} rows={3} placeholder={placeholder} {...extra}/> :
    <span className={Icon ? 'field-control with-icon' : 'field-control'}>
      {Icon && <Icon size={17} aria-hidden="true"/>}
      <input name={name} type={type} required={!optional} placeholder={placeholder} defaultValue={initial ?? ''} {...extra}/>
    </span>}</label>
}
