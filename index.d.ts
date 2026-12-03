export interface SetupOverlayOptions {
  /** Fixed canvas width in px (e.g. 1920). Omit to fill the viewport. */
  width?: number
  /** Fixed canvas height in px (e.g. 1080). */
  height?: number
  /** Background color. Defaults to "transparent". */
  background?: string
}

/**
 * Turn the current document into a transparent, full-canvas overlay.
 * Returns a centered stage element when width/height are given, else document.body.
 */
export function setupOverlay(options?: SetupOverlayOptions): HTMLElement

export interface AlertQueueOptions<T = unknown> {
  /** Render + enter animation for an item. May be async. */
  show: (item: T) => void | Promise<void>
  /** Exit animation + cleanup for an item. May be async. */
  hide: (item: T) => void | Promise<void>
  /** How long each alert stays visible after show(). Default 4000. */
  holdMs?: number
  /** Pause between two alerts. Default 400. */
  gapMs?: number
}

/** Serial alert queue: plays items one at a time with enter -> hold -> exit timing. */
export class AlertQueue<T = unknown> {
  constructor(options: AlertQueueOptions<T>)
  /** Number of alerts still waiting (excluding the one on screen). */
  readonly size: number
  /** Whether an alert is currently playing. */
  readonly isPlaying: boolean
  /** Enqueue an alert; it plays once earlier ones finish. */
  push(item: T): this
  /** Drop every pending alert (the current one still finishes). */
  clear(): this
}

declare const _default: { setupOverlay: typeof setupOverlay; AlertQueue: typeof AlertQueue }
export default _default
