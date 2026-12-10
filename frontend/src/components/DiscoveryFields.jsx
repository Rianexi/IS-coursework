import React from 'react'
import {Input} from './Input.jsx'

export function DiscoveryFields({discoverers, holders, defaults = {}}) {
  return <>
    <Input label="Название находки" name="name" initial={defaults.name}/>
    <Input label="Таксон" name="taxon" initial={defaults.taxon}/>
    <Input label="Палеонтолог и организация находки" name="discoverer" options={discoverers} initial={defaults.discoverer}/>
    {holders && <Input label="Ответственный сотрудник и организация" name="holder" options={holders}/>}
    <Input label="Дата обнаружения" name="date" type="date" initial={defaults.date}/>
    <Input label="Место обнаружения" name="location" initial={defaults.location}/>
    <Input label="Широта" name="latitude" type="number" initial={defaults.latitude}/>
    <Input label="Долгота" name="longitude" type="number" initial={defaults.longitude}/>
    <Input label="Описание" name="description" initial={defaults.description} area/>
    <Input label="Состояние" name="condition" initial={defaults.condition} area/>
    <Input label="Полевые сведения" name="notes" initial={defaults.notes} area optional/>
  </>
}
