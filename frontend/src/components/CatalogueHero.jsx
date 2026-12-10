import React from 'react'
import {MapPin, Plus} from 'lucide-react'
import {SpecimenScan} from './SpecimenScan.jsx'
import {Typewriter} from './Typewriter.jsx'
import {collectionPhrases} from '../domain/pageMotion.js'

export function CatalogueHero({onMap, onNew}) {
  return <section className="catalogue-hero" aria-labelledby="collection-title">
    <div className="catalogue-copy">
      <h1 id="collection-title">Реестр находок</h1>
      <Typewriter phrases={collectionPhrases} className="hero-typing"/>
      <p>Палеонтологическая коллекция, места обнаружения и история перемещений образцов.</p>
      <div className="catalogue-actions">
        {onNew && <button className="primary" onClick={onNew}>
          <Plus size={18} aria-hidden="true"/>Зарегистрировать находку
        </button>}
        <button className="secondary" onClick={onMap}>
          <MapPin size={17} aria-hidden="true"/>Карта находок
        </button>
      </div>
    </div>
    <SpecimenScan/>
  </section>
}
