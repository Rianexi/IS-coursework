import {ErrorMessage} from './ErrorMessage.jsx'
import React, {useState} from 'react'
import {downloadAttachment} from '../api/client.js'

export function AttachmentLink({path, filename}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  return <><a href={'/api' + path} aria-disabled={pending} onClick={async event => {
    event.preventDefault()
    if (pending) return
    setPending(true); setError('')
    try { await downloadAttachment(path, filename) }
    catch (failure) { setError(failure.message) }
    finally { setPending(false) }
  }}>{filename} {pending ? '…' : '↓'}</a>{error && <ErrorMessage>{error}</ErrorMessage>}</>
}
