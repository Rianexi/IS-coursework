import React from 'react'
import {MapPin, Plus} from 'lucide-react'
import photo from '../assets/ammonite.webp'
import {Reveal} from './Reveal.jsx'
import {motionTokens} from '../app/motion.js'

export function CatalogueHero({onMap, onNew}) {
  return <section className="catalogue-hero" aria-labelledby="collection-title">
    <img className="catalogue-image" src={photo} alt="" fetchPriority="high"/>
    <div className="catalogue-shade"/>
    <Reveal className="catalogue-copy" slow>
      <h1 id="collection-title">Палеонтологическая<br/>коллекция</h1>
      <p>Места находок, фонды и история перемещений.</p>
    </Reveal>
    <Reveal className="catalogue-actions" delay={motionTokens.stagger * 2}>
      {onNew && <button className="primary hero-primary" onClick={onNew}>
        <Plus size={18} aria-hidden="true"/>Зарегистрировать находку
      </button>}
      <button className="hero-secondary" onClick={onMap}>
        <MapPin size={18} aria-hidden="true"/>Карта находок
      </button>
    </Reveal>
  </section>
}
