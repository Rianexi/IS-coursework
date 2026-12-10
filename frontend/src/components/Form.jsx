import React, {useRef, useState} from 'react'
import {Check, ChevronDown, LoaderCircle} from 'lucide-react'
import {ErrorMessage, animateInvalid} from './ErrorMessage.jsx'
import {HoldSubmitButton} from './HoldSubmitButton.jsx'
import {formValues, validateFields} from '../domain/businessRules.js'

export function Form({onSave, children, title, button = 'Сохранить', collapsible = false, holdToSubmit = false, successLabel = 'Данные отправлены', onSaved}) {
  const formRef = useRef(null), saving = useRef(false)
  const [pending,setPending] = useState(false)
  const [message,setMessage] = useState('')
  const [failure, setFailure] = useState(0)
  function showError(text) { setMessage(text); setFailure(n => n + 1) }
  const [success,setSuccess] = useState('')
  async function submit(form) {
    if (saving.current || !form.reportValidity()) return null
    const fields = formValues(form)
    const invalid = validateFields(fields, form)
    if (invalid) { showError(invalid); setSuccess(''); return null }
    saving.current = true
    setPending(true); setMessage(''); setSuccess('')
    try { const result = await onSave(fields); setSuccess(holdToSubmit ? '' : 'Сохранено'); return {result} }
    catch (err) { showError(err.message); return null }
    finally { saving.current = false; setPending(false) }
  }
  const content = <form ref={formRef} noValidate onInvalidCapture={event => { event.preventDefault(); animateInvalid(event.target) }} className="form" aria-busy={pending} onSubmit={async e => {
    e.preventDefault()
    if (holdToSubmit) return
    const outcome = await submit(e.currentTarget)
    if (outcome) onSaved?.(outcome.result)
  }}>
    {children}<div className="form-end">{holdToSubmit ?
      <HoldSubmitButton label={button} successLabel={successLabel} onConfirm={() => submit(formRef.current)} onDone={outcome => onSaved?.(outcome.result)}/> : <button className="primary" disabled={pending}>
      {pending && <LoaderCircle className="spinner" size={17} aria-hidden="true"/>}
      {pending?'Подождите…':button}
    </button>}
    {message && <ErrorMessage key={failure}>{message}</ErrorMessage>}
    {success && <span role="status" className="success"><Check size={17} aria-hidden="true"/>{success}</span>}</div>
  </form>
  return collapsible ? <details className="action"><summary>{title}<ChevronDown size={18} aria-hidden="true"/></summary>{content}</details> :
    <section className="panel">{title && <h2>{title}</h2>}{content}</section>
}
