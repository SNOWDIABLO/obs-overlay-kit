# obs-overlay-kit

Tiny, **zero-dependency** toolkit for building **OBS / browser-source** stream overlays.

It handles the two boring, always-rewritten parts of an overlay:

1. **`setupOverlay()`** — makes the page a proper transparent, full-canvas overlay (no margins, no scrollbars).
2. **`AlertQueue`** — plays alerts (follow / sub / donation) **one at a time**, in order, with enter → hold → exit timing. Never overlaps two alerts.

Framework-agnostic: works with plain HTML, React, Vue, Svelte — anything that runs in an OBS browser source.

## Install

```bash
npm install obs-overlay-kit
```

Or load it straight from a CDN in a browser source:

```html
<script type="module">
  import { setupOverlay, AlertQueue } from 'https://esm.sh/obs-overlay-kit'
</script>
```

## Quick start

```js
import { setupOverlay, AlertQueue } from 'obs-overlay-kit'

// 1. Transparent canvas, sized to your OBS scene (optional width/height).
const stage = setupOverlay({ width: 1920, height: 1080 })

// 2. One alert box, reused for every alert.
const box = document.createElement('div')
box.className = 'alert'
stage.appendChild(box)

const alerts = new AlertQueue({
  show: (data) => {
    box.textContent = `${data.user} just ${data.type}!`
    box.classList.add('is-visible')            // your enter animation
    return new Promise((r) => setTimeout(r, 500)) // wait for it to finish
  },
  hide: () => {
    box.classList.remove('is-visible')         // your exit animation
    return new Promise((r) => setTimeout(r, 500))
  },
  holdMs: 4000, // keep each alert on screen 4s
  gapMs: 400,   // small pause between alerts
})

// 3. Fire alerts from anywhere (chat events, webhooks, obs-websocket...).
alerts.push({ user: 'Maxou', type: 'followed' })
alerts.push({ user: 'Nova', type: 'subscribed' })
// -> they play back to back, never overlapping.
```

## API

### `setupOverlay(options?)`

| Option | Type | Default | Description |
|---|---|---|---|
| `width` | `number` | — | Fixed canvas width (px). Omit to fill the viewport. |
| `height` | `number` | — | Fixed canvas height (px). |
| `background` | `string` | `"transparent"` | Page background. |

Returns a centered **stage** element when `width`/`height` are given, otherwise `document.body`.

### `new AlertQueue(options)`

| Option | Type | Default | Description |
|---|---|---|---|
| `show(item)` | `fn` | — | Render + enter animation. May return a Promise. |
| `hide(item)` | `fn` | — | Exit animation + cleanup. May return a Promise. |
| `holdMs` | `number` | `4000` | Visible duration after `show()`. |
| `gapMs` | `number` | `400` | Pause between two alerts. |

Methods: `push(item)` (enqueue, plays automatically), `clear()` (drop pending), `size` (pending count), `isPlaying` (bool).

Because `show`/`hide` are your callbacks, the queue stays DOM-agnostic — use any animation library or framework you like.

## License

MIT © SnowDiablo
