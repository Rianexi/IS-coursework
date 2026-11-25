import {useEffect, useState} from 'react'
import {api} from '../api/client.js'

export function useData(path, revision) {
  const [state,setState] = useState({data:null,error:''})
  useEffect(() => {
    let active = true
    api(path).then(data => {if (active) setState({data,error:''})})
      .catch(err => {if (active) setState({data:null,error:err.message})})
    return () => { active=false }
  },[path,revision])
  return state
}
