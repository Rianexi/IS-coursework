import React from 'react'

export function Input({name, label, options, area, optional, type = 'text', initial, ...extra}) {
  if (type === 'checkbox') return <label className="check"><input name={name} type={type} defaultChecked={initial}/>{label}</label>
  return <label>{label}{options ? <select name={name} required={!optional} defaultValue={initial ?? ''} {...extra}>
    <option value="">Выберите…</option>{options.map(([id,text]) => <option key={id} value={id}>{text}</option>)}
  </select> : area ? <textarea name={name} required={!optional} defaultValue={initial ?? ''} rows={3} {...extra}/> :
    <input name={name} type={type} required={!optional} defaultValue={initial ?? ''} {...extra}/>}</label>
}
