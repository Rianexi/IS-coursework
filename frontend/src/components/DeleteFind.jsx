import React, {useEffect, useId, useRef, useState} from 'react'
import {Trash2, X} from 'lucide-react'
import {api} from '../api/client.js'
import {Form} from './Form.jsx'
import {Input} from './Input.jsx'
import './delete-find.css'

export function DeleteFind({object, onDeleted}) {
  const [open, setOpen] = useState(false)
  return <div className="delete-find">
    <button className="secondary delete-find-trigger" type="button" onClick={() => setOpen(true)}><Trash2 size={17}/>Удалить находку</button>
    {open && <Confirmation object={object} onClose={() => setOpen(false)} onDeleted={onDeleted}/>}
  </div>
}

function Confirmation({object, onClose, onDeleted}) {
  const dialog = useRef(null), title = useId()
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog ref={dialog} className="delete-find-dialog" aria-labelledby={title} onCancel={event => {event.preventDefault(); onClose()}}>
    <div className="delete-find-heading"><h2 id={title}>Удалить находку?</h2>
      <button type="button" className="icon-button" aria-label="Закрыть подтверждение удаления" onClick={onClose}><X size={20}/></button></div>
    <p><strong>{object.name}</strong> исчезнет из коллекции и карты. Данные и история сохранятся для учёта и аудита.</p>
    <p>Для подтверждения введите <strong>{object.inventory_number}</strong> и удерживайте кнопку.</p>
    <Form button="Подтвердить удаление" holdToSubmit successLabel="Находка удалена"
      onSave={fields => api('/objects/' + object.id + '/delete', fields)} onSaved={onDeleted}>
      <Input name="inventoryNumber" label="Инвентарный номер для подтверждения" maxLength={100} autoComplete="off"/>
    </Form>
    <button type="button" className="secondary" onClick={onClose}>Отмена</button>
  </dialog>
}
