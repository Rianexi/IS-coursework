import React from 'react'
import {Input} from './Input.jsx'

export function DiscoveryFields({discoverers, holders, defaults = {}}) {
  return <>
    <Input label="Название находки" name="name" initial={defaults.name} maxLength={255}/>
    <Input label="Таксон" name="taxon" initial={defaults.taxon} maxLength={255}/>
    <Input label="Палеонтолог и организация находки" name="discoverer" options={discoverers} initial={defaults.discoverer}/>
    {holders && <Input label="Ответственный сотрудник и организация" name="holder" options={holders}/>}
    <Input label="Дата обнаружения" name="date" type="date" initial={defaults.date}/>
    <Input label="Место обнаружения" name="location" initial={defaults.location} maxLength={500}/>
    <Input label="Широта" name="latitude" type="number" step="0.000001" min={-90} max={90} initial={defaults.latitude}/>
    <Input label="Долгота" name="longitude" type="number" step="0.000001" min={-180} max={180} initial={defaults.longitude}/>
    <Input label="Описание" name="description" initial={defaults.description} area/>
    <Input label="Состояние" name="condition" initial={defaults.condition} area/>
    <Input label="Полевые сведения" name="notes" initial={defaults.notes} area optional/>
  </>
}
