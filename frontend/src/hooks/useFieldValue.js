import {useEffect, useRef, useState} from 'react'

export function useFieldValue(initial) {
  const native = useRef(null)
  const [value, setValue] = useState(String(initial ?? ''))
  const [invalid, setInvalid] = useState(false)
  useEffect(() => {
    const form = native.current?.form
    function reset() {
      const next = String(initial ?? '')
      setValue(next); setInvalid(false)
      // The browser resets native controls after dispatching the reset event.
      queueMicrotask(() => { if (native.current) native.current.value = next })
    }
    form?.addEventListener('reset', reset)
    return () => form?.removeEventListener('reset', reset)
  }, [initial])
  function change(next) { setValue(next); setInvalid(false) }
  return {native, value, change, invalid, setInvalid}
}
