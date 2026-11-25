import React, {useState} from 'react'
import {Grid2X2, List, RotateCcw, Search, SlidersHorizontal} from 'lucide-react'
import {CatalogueHero} from '../components/CatalogueHero.jsx'
import {FindsMap} from '../components/FindsMap.jsx'
import {Input} from '../components/Input.jsx'
import {Header, wait} from '../components/PageElements.jsx'
import {Reveal} from '../components/Reveal.jsx'
import {SpecimenResults} from '../components/SpecimenResults.jsx'
import {objectStates, statuses} from '../domain/collection.js'
import {useData} from '../hooks/useData.js'

export function Registry({page, directory, mapsKey, open, revision, admin, onNew, onMap}) {
  const [filters, setFilters] = useState({})
  const [index, setIndex] = useState(0)
  const [view, setView] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches ? 'cards' : 'table')
  const mapView = page === 'map'
  const activeFilters = Object.entries(filters).filter(([, value]) => value)
  const query = new URLSearchParams({...Object.fromEntries(activeFilters), page: index})
  const state = useData('/objects?' + query, revision)
  const finders = [...new Map(directory.memberships.filter(member => member.role === 'PALEONTOLOGIST')
    .map(member => [member.user_id, member.full_name]))]

  function applyFilters(event) {
    event.preventDefault()
    setFilters(Object.fromEntries(new FormData(event.currentTarget)))
    setIndex(0)
  }

  function resetFilters() {
    setFilters({})
    setIndex(0)
  }

  return <>
    {mapView ? <Header title="Карта находок"
      description="Места обнаружения объектов из доступной вам части коллекции."/> :
      <CatalogueHero onMap={onMap} onNew={admin ? onNew : null}/>}
    <form className="filter-panel panel" onSubmit={applyFilters} onReset={resetFilters}>
      <div className="filter-title">
        <SlidersHorizontal size={18} aria-hidden="true"/><h2>Фильтры коллекции</h2>
      </div>
      <div className="filters">
        <Input name="q" label="Поиск" placeholder="Название, номер или таксон" icon={Search} optional/>
        <Input name="status" label="Статус" placeholder="Все статусы" options={objectStates.map(s => [s, statuses[s]])} optional/>
        <Input name="org" label="Текущее хранение" placeholder="Все организации"
          options={directory.organizations.map(o => [o.id, o.name])} optional/>
        <Input name="finder" label="Палеонтолог" placeholder="Все специалисты" options={finders} optional/>
        <div className="filter-actions">
          <button className="primary">Найти</button>
          <button type="reset" className="secondary icon-button" title="Сбросить фильтры" aria-label="Сбросить фильтры">
            <RotateCcw size={17} aria-hidden="true"/>
          </button>
        </div>
      </div>
    </form>
    <section className="panel results-panel">
      <div className="section-head results-head">
        <div className="results-title">
          <h2>{mapView ? 'География коллекции' : 'Объекты реестра'}</h2>
          {state.data && <span className="results-count" title="Объектов на странице">{state.data.length}</span>}
        </div>
        {!mapView && <div className="view-switch" role="group" aria-label="Вид коллекции">
          <button className="icon-button" aria-label="Таблица" title="Таблица" aria-pressed={view === 'table'} onClick={() => setView('table')}>
            <List size={18} aria-hidden="true"/>
          </button>
          <button className="icon-button" aria-label="Карточки" title="Карточки" aria-pressed={view === 'cards'} onClick={() => setView('cards')}>
            <Grid2X2 size={17} aria-hidden="true"/>
          </button>
        </div>}
      </div>
      {!state.data ? wait(state) : <>
        {mapView ? <FindsMap items={state.data} {...{mapsKey, open}}/> :
          <Reveal key={query.toString() + view} distance={6}>
            <SpecimenResults items={state.data} {...{view, open}} filtered={activeFilters.length > 0}/>
          </Reveal>}
        {(index > 0 || state.data.length === 50) && <div className="pager">
          <button className="secondary" disabled={index === 0} onClick={() => setIndex(i => i - 1)}>Назад</button>
          <span>Страница {index + 1}</span>
          <button className="secondary" disabled={state.data.length < 50} onClick={() => setIndex(i => i + 1)}>Далее</button>
        </div>}
      </>}
    </section>
  </>
}
