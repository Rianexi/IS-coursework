'use client'
import React from 'react'
import {motion, useReducedMotion} from 'motion/react'
import {Archive, ArrowLeftRight, ClipboardList, Landmark, LogOut, MapPin, Plus} from 'lucide-react'
import {Brand} from './PageElements.jsx'
import {roles} from '../domain/collection.js'
import {pages} from '../app/navigation.js'
import {motionTokens} from '../app/motion.js'

const icons = {registry: Archive, map: MapPin, submissions: Plus, movements: ArrowLeftRight,
  directory: Landmark, audit: ClipboardList}

export function Sidebar({account, nav, page, route, logout}) {
  const reduced = useReducedMotion()
  const initials = account.name.trim().split(/\s+/).slice(0, 2).map(name => name[0]).join('')
  return <aside className="sidebar">
    <Brand/>
    <nav aria-label="Разделы реестра">
      {nav.map(section => {
        const Icon = icons[section]
        const selected = page === section
        return <button key={section} aria-current={selected ? 'page' : undefined} onClick={() => route(section)}>
          {selected && (reduced ? <span className="nav-highlight"/> :
            <motion.span className="nav-highlight" layoutId="nav-highlight"
              transition={{duration: motionTokens.normal, ease: motionTokens.ease}}/>)}
          <Icon size={19} aria-hidden="true"/><span className="nav-label">{pages[section]}</span>
        </button>
      })}
    </nav>
    <div className="profile">
      <div className="avatar" aria-hidden="true">{initials}</div>
      <div className="profile-name"><strong>{account.name}</strong><small>{roles[account.role]}</small></div>
      <button className="logout icon-button" title="Выйти" aria-label="Выйти" onClick={logout}>
        <LogOut size={19} aria-hidden="true"/>
      </button>
    </div>
  </aside>
}
