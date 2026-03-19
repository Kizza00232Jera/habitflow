import { useEffect, useState } from 'react'

export default function usePersistence() {
  const [persisted, setPersisted] = useState(null)

  useEffect(() => {
    async function requestPersistence() {
      if (navigator.storage && navigator.storage.persist) {
        const granted = await navigator.storage.persist()
        setPersisted(granted)
      }
    }
    requestPersistence()
  }, [])

  return persisted
}
