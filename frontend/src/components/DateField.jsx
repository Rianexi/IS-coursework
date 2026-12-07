import React, {useCallback, useEffect, useId, useRef, useState} from 'react'
import {CalendarDays, ChevronLeft, ChevronRight} from 'lucide-react'
import {FieldPopover} from './FieldPopover.jsx'
import {useFieldValue} from '../hooks/useFieldValue.js'
import './field-pickers.css'

const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const dateAt = (year, month, day = 1) => new Date(year, month, day, 12)
const iso = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const fromIso = value => { const [y, m, d] = value.split('-').map(Number); return dateAt(y, m - 1, d) }
const spoken = date => date.toLocaleDateString('ru-RU', {day: 'numeric', month: 'long', year: 'numeric'})

export function DateField({name, label, initial, optional, min, max, disabled, ...extra}) {
  const id = useId()
  const trigger = useRef(null)
  const panel = useRef(null)
  const {native, value, change, invalid, setInvalid} = useFieldValue(initial)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState('days')
  const [cursor, setCursor] = useState(() => initial ? fromIso(initial) : new Date())
  const today = iso(new Date())
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const yearStart = Math.floor(year / 12) * 12
  const allowed = day => (!min || day >= min) && (!max || day <= max)
  const close = useCallback((focus = false) => {
    setOpen(false)
    if (focus) trigger.current?.focus()
  }, [])
  function show() {
    let next = value || today
    if (min && next < min) next = min
    if (max && next > max) next = max
    setCursor(fromIso(next)); setView('days'); setOpen(true)
  }
  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => panel.current?.querySelector('[data-calendar-focus=true]')?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open, cursor, view])
  function choose(day) { change(day); close(true) }
  function shift(direction) {
    setCursor(dateAt(year + (view === 'years' ? direction * 12 : view === 'months' ? direction : 0),
      month + (view === 'days' ? direction : 0)))
  }
  function dayKey(event) {
    const offsets = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
      Home: -((cursor.getDay() + 6) % 7), End: 6 - ((cursor.getDay() + 6) % 7)}
    if (event.key in offsets) {
      event.preventDefault()
      const next = dateAt(year, month, cursor.getDate() + offsets[event.key])
      if (allowed(iso(next))) setCursor(next)
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault()
      const targetMonth = month + (event.key === 'PageUp' ? -1 : 1)
      const lastDay = new Date(year, targetMonth + 1, 0).getDate()
      const next = dateAt(year, targetMonth, Math.min(cursor.getDate(), lastDay))
      if (allowed(iso(next))) setCursor(next)
    }
  }
  const first = (dateAt(year, month).getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  return <div className="input-field">
    <label id={id + '-label'} htmlFor={id}>{label}</label>
    <input hidden aria-hidden="true" tabIndex={-1} ref={native} type="date" name={name}
      required={!optional} min={min} max={max} disabled={disabled} {...extra} value={value}
      onChange={event => change(event.target.value)} onInvalid={event => {
        event.preventDefault(); setInvalid(true)
        if (event.currentTarget.form?.querySelector(':invalid') === event.currentTarget) { trigger.current.focus(); show() }
      }}/>
    <button id={id} ref={trigger} type="button" className="picker-trigger" disabled={disabled}
      aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id + '-calendar' : undefined}
      aria-labelledby={id + '-label'} aria-describedby={invalid ? id + '-error' : undefined}
      aria-invalid={invalid || undefined} data-placeholder={!value}
      onClick={() => open ? close() : show()} onKeyDown={event => {
        if (event.key === 'ArrowDown') { event.preventDefault(); show() }
      }}>
      <span>{value ? fromIso(value).toLocaleDateString('ru-RU') : 'Выберите дату'}</span>
      <CalendarDays size={18} aria-hidden="true"/>
    </button>
    {invalid && <span id={id + '-error'} className="field-error">Выберите допустимую дату.</span>}
    {open && <FieldPopover anchor={trigger} onClose={close} className="calendar-popover"
      id={id + '-calendar'} role="dialog" aria-label={label + ' — календарь'}>
      <div ref={panel}>
        <div className="calendar-heading">
          <button type="button" className="calendar-nav" aria-label="Предыдущий период" onClick={() => shift(-1)}><ChevronLeft size={18}/></button>
          <button type="button" className="calendar-period" aria-live="polite"
            data-calendar-focus={view !== 'days'} onClick={() => setView(view === 'days' ? 'months' : view === 'months' ? 'years' : 'days')}>
            {view === 'days' ? months[month] + ' ' + year : view === 'months' ? year : `${yearStart}–${yearStart + 11}`}
          </button>
          <button type="button" className="calendar-nav" aria-label="Следующий период" onClick={() => shift(1)}><ChevronRight size={18}/></button>
        </div>
        {view === 'days' ? <>
          <div className="calendar-weekdays" aria-hidden="true">{weekdays.map(day => <span key={day}>{day}</span>)}</div>
          <div className="calendar-days" role="group" aria-label="Дни месяца" onKeyDown={dayKey}>
            {Array.from({length: first}, (_, i) => <span key={'blank-' + i}/>)}
            {Array.from({length: days}, (_, i) => {
              const date = dateAt(year, month, i + 1)
              const key = iso(date)
              return <button type="button" key={key} className="calendar-day" aria-label={spoken(date)}
                aria-pressed={key === value} aria-current={key === today ? 'date' : undefined}
                disabled={!allowed(key)} tabIndex={key === iso(cursor) ? 0 : -1}
                data-calendar-focus={key === iso(cursor)} onClick={() => choose(key)}>{i + 1}</button>
            })}
          </div>
        </> : <div className="calendar-periods">
          {Array.from({length: 12}, (_, index) => <button type="button" key={index}
            onClick={() => {
              setCursor(view === 'years' ? dateAt(yearStart + index, month) : dateAt(year, index))
              setView(view === 'years' ? 'months' : 'days')
            }}>{view === 'years' ? yearStart + index : months[index]}</button>)}
        </div>}
        <div className="calendar-footer">
          <button type="button" disabled={!allowed(today)} onClick={() => choose(today)}>Сегодня</button>
          <button type="button" onClick={() => choose('')}>Очистить</button>
        </div>
      </div>
    </FieldPopover>}
  </div>
}
