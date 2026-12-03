/**
 * obs-overlay-kit
 * Tiny, zero-dependency toolkit for building OBS / browser-source stream overlays.
 */

/**
 * Turn the current document into a proper transparent overlay:
 * no margins, no scrollbars, transparent background, optional fixed canvas size.
 *
 * @param {Object} [options]
 * @param {number} [options.width]  Fixed canvas width in px (e.g. 1920). Omit to fill the viewport.
 * @param {number} [options.height] Fixed canvas height in px (e.g. 1080).
 * @param {string} [options.background] Background color. Defaults to "transparent".
 * @returns {HTMLElement} The overlay root element (a centered stage when width/height are given, else document.body).
 */
export function setupOverlay(options = {}) {
  if (typeof document === 'undefined') {
    throw new Error('setupOverlay() must run in a browser (OBS browser source).')
  }
  const { width, height, background = 'transparent' } = options

  const root = document.documentElement
  const body = document.body
  for (const el of [root, body]) {
    el.style.margin = '0'
    el.style.padding = '0'
    el.style.width = '100%'
    el.style.height = '100%'
    el.style.overflow = 'hidden'
  }
  body.style.background = background

  if (width && height) {
    const stage = document.createElement('div')
    stage.setAttribute('data-overlay-stage', '')
    Object.assign(stage.style, {
      position: 'fixed',
      top: '50%',
      left: '50%',
      width: width + 'px',
      height: height + 'px',
      transform: 'translate(-50%, -50%)',
      overflow: 'hidden',
    })
    body.appendChild(stage)
    return stage
  }
  return body
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * A serial alert queue: plays items one at a time, in order, with
 * enter -> hold -> exit timing. Never overlaps two alerts.
 *
 * You provide `show(item)` (render + enter animation) and `hide(item)`
 * (exit animation + cleanup). Both may return a Promise; the queue waits
 * for them. This keeps the queue DOM-agnostic and easy to test.
 */
export class AlertQueue {
  /**
   * @param {Object} opts
   * @param {(item: any) => (void | Promise<void>)} opts.show  Render + enter animation.
   * @param {(item: any) => (void | Promise<void>)} opts.hide  Exit animation + cleanup.
   * @param {number} [opts.holdMs=4000] How long each alert stays visible after show().
   * @param {number} [opts.gapMs=400]   Pause between two alerts.
   */
  constructor(opts = {}) {
    if (typeof opts.show !== 'function' || typeof opts.hide !== 'function') {
      throw new Error('AlertQueue requires show(item) and hide(item) functions.')
    }
    this.show = opts.show
    this.hide = opts.hide
    this.holdMs = opts.holdMs ?? 4000
    this.gapMs = opts.gapMs ?? 400
    this._queue = []
    this._running = false
  }

  /** Number of alerts still waiting (not counting the one on screen). */
  get size() {
    return this._queue.length
  }

  /** Whether an alert is currently playing. */
  get isPlaying() {
    return this._running
  }

  /** Enqueue an alert. It plays automatically once earlier ones finish. */
  push(item) {
    this._queue.push(item)
    if (!this._running) this._drain()
    return this
  }

  /** Drop every pending alert (the one currently on screen still finishes). */
  clear() {
    this._queue.length = 0
    return this
  }

  async _drain() {
    this._running = true
    try {
      while (this._queue.length > 0) {
        const item = this._queue.shift()
        await this.show(item)
        if (this.holdMs > 0) await wait(this.holdMs)
        await this.hide(item)
        if (this._queue.length > 0 && this.gapMs > 0) await wait(this.gapMs)
      }
    } finally {
      this._running = false
    }
  }
}

export default { setupOverlay, AlertQueue }
