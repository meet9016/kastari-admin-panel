const listeners = new Set()
let activeCount = 0
let currentText = 'Loading...'
let showTimer = null
let hideTimer = null
let isVisible = false

const emit = () => {
  listeners.forEach((fn) => fn({ visible: isVisible, text: currentText }))
}

export const getLoaderLabel = (method = 'get') => {
  const m = String(method || 'get').toLowerCase()
  if (m === 'delete') return 'Deleting...'
  if (m === 'post' || m === 'put' || m === 'patch') return 'Saving...'
  return 'Loading...'
}

export const startGlobalLoader = (text = 'Loading...', immediate = false) => {
  activeCount += 1
  if (text) currentText = text

  // Cancel any pending hide so back-to-back requests don't flicker ("jatko")
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }

  if (isVisible) {
    emit()
    return
  }

  if (immediate) {
    if (showTimer) {
      clearTimeout(showTimer)
      showTimer = null
    }
    isVisible = true
    emit()
    return
  }

  if (!showTimer) {
    showTimer = setTimeout(() => {
      showTimer = null
      if (activeCount > 0) {
        isVisible = true
        emit()
      }
    }, 100)
  }
}

export const stopGlobalLoader = () => {
  activeCount = Math.max(0, activeCount - 1)
  if (activeCount === 0) {
    if (showTimer) {
      clearTimeout(showTimer)
      showTimer = null
    }
    if (isVisible && !hideTimer) {
      // Short grace period prevents abrupt flash between chained requests
      hideTimer = setTimeout(() => {
        hideTimer = null
        if (activeCount === 0 && isVisible) {
          isVisible = false
          emit()
        }
      }, 90)
    }
  }
}

export const subscribeGlobalLoader = (listener) => {
  listeners.add(listener)
  listener({ visible: isVisible, text: currentText })
  return () => listeners.delete(listener)
}

export const isGlobalLoaderVisible = () => isVisible

export const isGlobalLoaderActive = () => activeCount > 0 || isVisible
