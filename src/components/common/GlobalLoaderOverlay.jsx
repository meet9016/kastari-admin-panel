'use client'

import React, { useEffect, useState } from 'react'
import { subscribeGlobalLoader } from '../../lib/globalLoader'
import Loader from './Loader'

export default function GlobalLoaderOverlay() {
  const [state, setState] = useState({ visible: false, text: 'Loading...' })

  useEffect(() => subscribeGlobalLoader(setState), [])

  if (!state.visible) return null

  return <Loader fullScreen text={state.text} />
}
