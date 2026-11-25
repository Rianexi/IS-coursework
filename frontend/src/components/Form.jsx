import React, {useState} from 'react'

export function Form({onSave, children, title, button = 'Сохранить', collapsible = false}) {
  const [pending,setPending] = useState(false)
  const [message,setMessage] = useState('')
  const [success,setSuccess] = useState('')
  const content = <form className="form" onSubmit={async e => {
    e.preventDefault()
    const form = e.currentTarget
    const fields = Object.fromEntries(new FormData(form))
    for (const input of form.querySelectorAll('input[type=checkbox]')) fields[input.name] = input.checked
    setPending(true); setMessage(''); setSuccess('')
    try { await onSave(fields); setSuccess('Сохранено') }
    catch (err) { setMessage(err.message) }
    finally { setPending(false) }
  }}>
    {children}<div className="form-end"><button className="primary" disabled={pending}>{pending?'Сохраняем…':button}</button>
    {message && <span role="alert" className="error">{message}</span>}
    {success && <span role="status" className="success">{success}</span>}</div>
  </form>
  return collapsible ? <details className="action"><summary>{title}</summary>{content}</details> :
    <section className="panel">{title && <h2>{title}</h2>}{content}</section>
}
