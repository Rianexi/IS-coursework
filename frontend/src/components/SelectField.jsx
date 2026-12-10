import React, {useCallback, useEffect, useId, useRef, useState} from 'react'
import {Check, ChevronDown} from 'lucide-react'
import {ErrorMessage} from './ErrorMessage.jsx'
import {FieldPopover} from './FieldPopover.jsx'
import {useFieldValue} from '../hooks/useFieldValue.js'
import './field-pickers.css'

export function SelectField({name, label, options, optional, initial, placeholder = 'Выберите…', ...extra}) {
  const id = useId()
  const trigger = useRef(null)
  const menu = useRef(null)
  const typeahead = useRef({text: '', time: 0})
  const {native, value, change, invalid, setInvalid} = useFieldValue(initial)
  const [open, setOpen] = useState(false)
  const entries = [['', placeholder], ...options.map(([key, text]) => [String(key), text])]
  const selected = Math.max(0, entries.findIndex(([key]) => key === value))
  const [active, setActive] = useState(selected)
  const close = useCallback((focus = false) => {
    setOpen(false)
    if (focus) trigger.current?.focus()
  }, [])
  function show() { setActive(selected); setOpen(true) }
  function choose(index) { change(entries[index][0]); close(true) }
  useEffect(() => {
    if (open) menu.current?.querySelector('[data-active=true]')?.scrollIntoView({block: 'nearest'})
  }, [open, active])
  function keydown(event) {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      if (!open) {
        setActive(event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1 : selected)
        setOpen(true); return
      }
      setActive(index => event.key === 'Home' ? 0 : event.key === 'End' ? entries.length - 1 :
        Math.max(0, Math.min(entries.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))))
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open) choose(active); else show()
    } else if (event.key === 'Tab') close()
    else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now()
      const search = now - typeahead.current.time < 700 ? typeahead.current.text + event.key : event.key
      typeahead.current = {text: search, time: now}
      const index = entries.findIndex(([, text]) => String(text).toLocaleLowerCase('ru').startsWith(search.toLocaleLowerCase('ru')))
      if (index >= 0) { setActive(index); setOpen(true) }
    }
  }
  return <div className="input-field">
    <label id={id + '-label'} htmlFor={id}>{label}</label>
    <select hidden aria-hidden="true" tabIndex={-1} ref={native} name={name} required={!optional}
      {...extra} value={value} onChange={event => change(event.target.value)} onInvalid={event => {
        event.preventDefault(); setInvalid(true)
        if (event.currentTarget.form?.querySelector(':invalid') === event.currentTarget) { trigger.current.focus(); show() }
      }}>
      {entries.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
    <button id={id} ref={trigger} type="button" className="picker-trigger" role="combobox"
      disabled={extra.disabled} aria-labelledby={id + '-label'} aria-expanded={open}
      aria-controls={open ? id + '-list' : undefined} aria-haspopup="listbox" aria-required={!optional}
      aria-invalid={invalid || undefined} aria-describedby={invalid ? id + '-error' : undefined}
      aria-activedescendant={open ? id + '-option-' + active : undefined}
      data-placeholder={!value} onClick={() => open ? close() : show()} onKeyDown={keydown}>
      <span>{entries[selected][1]}</span><ChevronDown size={16} aria-hidden="true"/>
    </button>
    {invalid && <ErrorMessage id={id + '-error'} className="field-error">Выберите значение из списка.</ErrorMessage>}
    {open && <FieldPopover anchor={trigger} onClose={close} className="select-popover"
      id={id + '-list'} role="listbox" aria-labelledby={id + '-label'}>
      <div ref={menu}>{entries.map(([key, text], index) => <div key={key} role="option"
        id={id + '-option-' + index} aria-selected={value === key} data-active={index === active}
        className="picker-option" onPointerMove={() => setActive(index)} onPointerDown={event => event.preventDefault()}
        onClick={() => choose(index)}>
        <span>{text}</span>{value === key && <Check size={16} aria-hidden="true"/>}
      </div>)}</div>
    </FieldPopover>}
  </div>
}
