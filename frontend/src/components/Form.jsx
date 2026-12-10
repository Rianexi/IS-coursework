import React, {useState} from 'react'
import {Check, ChevronDown, LoaderCircle} from 'lucide-react'
import {formValues, validateFields} from '../domain/businessRules.js'

export function Form({onSave, children, title, button = 'Сохранить', collapsible = false}) {
  const [pending,setPending] = useState(false)
  const [message,setMessage] = useState('')
  const [success,setSuccess] = useState('')
  const content = <form className="form" aria-busy={pending} onSubmit={async e => {
    e.preventDefault()
    const form = e.currentTarget
    const fields = formValues(form)
    const invalid = validateFields(fields, form)
    if (invalid) { setMessage(invalid); setSuccess(''); return }
    setPending(true); setMessage(''); setSuccess('')
    try { await onSave(fields); setSuccess('Сохранено') }
    catch (err) { setMessage(err.message) }
    finally { setPending(false) }
  }}>
    {children}<div className="form-end"><button className="primary" disabled={pending}>
      {pending && <LoaderCircle className="spinner" size={17} aria-hidden="true"/>}
      {pending?'Подождите…':button}
    </button>
    {message && <span role="alert" className="error">{message}</span>}
    {success && <span role="status" className="success"><Check size={17} aria-hidden="true"/>{success}</span>}</div>
  </form>
  return collapsible ? <details className="action"><summary>{title}<ChevronDown size={18} aria-hidden="true"/></summary>{content}</details> :
    <section className="panel">{title && <h2>{title}</h2>}{content}</section>
}
