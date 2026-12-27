// Keep the pending click separate from the drag. Once the pointer travels
// past the threshold, orbit and pan can never place an item on release.
export function gestures(canvas, controls) {
  const lifetime = new AbortController()
  const listen = (type, fn) => canvas.addEventListener(type, fn, { signal: lifetime.signal })
  let active
  function start(e) {
    if (active || !e.isPrimary || e.button > 2 || controls.busy()) return
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    const mode = e.button !== 0 ? 'pan' : e.shiftKey ? 'paint' : controls.mode()
    active = { id: e.pointerId, button: e.button, mode, x: e.clientX, y: e.clientY, dragged: false }
    if (mode === 'paint') {
      controls.begin()
      controls.paint(e.clientX, e.clientY)
    }
  }
  function move(e) {
    if (!active) {
      if (e.pointerType !== 'touch') controls.hover(e.clientX, e.clientY)
      return
    }
    if (e.pointerId !== active.id) return
    const dx = e.clientX - active.x,
      dy = e.clientY - active.y
    if (!active.dragged && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 7 : 4)) return
    active.dragged = true
    if (active.mode === 'paint') {
      const steps = Math.ceil(Math.hypot(dx, dy) / 3)
      for (let i = 1; i <= steps; i++)
        controls.paint(active.x + (dx * i) / steps, active.y + (dy * i) / steps)
    } else {
      canvas.style.cursor = 'grabbing'
      controls.drag(active.mode, dx, dy)
    }
    active.x = e.clientX
    active.y = e.clientY
  }
  function finish(e) {
    if (!active || active.id !== e.pointerId) return
    const { mode, button, dragged } = active
    active = null
    canvas.style.cursor = ''
    if (mode === 'paint') controls.commit()
    else if (dragged) controls.release()
    else if (e.type === 'pointerup' && button !== 1) {
      controls.begin()
      controls.paint(e.clientX, e.clientY, button === 2)
      controls.commit()
    }
  }
  // The canvas owns its swipe. Prevent momentum scrolling from consuming
  // the subsequent tap on the editor toolbar in mobile Chromium.
  listen('touchstart', (e) => e.preventDefault())
  listen('pointerdown', start)
  listen('pointermove', move)
  listen('pointerup', finish)
  listen('pointercancel', finish)
  listen('lostpointercapture', finish)
  listen('pointerleave', () => controls.hover())
  listen('contextmenu', (e) => e.preventDefault())
  listen('wheel', (e) => {
    e.preventDefault()
    if (active || controls.busy()) return
    const rect = canvas.getBoundingClientRect()
    controls.zoom(
      Math.exp(-Math.sign(e.deltaY) * 0.18),
      (e.clientX - rect.left) / rect.width - 0.5,
      (e.clientY - rect.top) / rect.height - 0.5,
    )
  })
  return () => lifetime.abort()
}
