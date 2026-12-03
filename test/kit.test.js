import assert from 'node:assert'
import { setupOverlay, AlertQueue } from '../index.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function waitUntil(fn, timeout = 1000) {
  const start = Date.now()
  while (!fn()) {
    if (Date.now() - start > timeout) throw new Error('waitUntil timed out')
    await sleep(2)
  }
}

let failures = 0
async function test(name, fn) {
  try {
    await fn()
    console.log('  ✓ ' + name)
  } catch (e) {
    failures++
    console.error('  ✗ ' + name + '\n      ' + e.message)
  }
}

await test('AlertQueue plays items one at a time, in order', async () => {
  const log = []
  const q = new AlertQueue({
    show: (i) => { log.push('show:' + i) },
    hide: (i) => { log.push('hide:' + i) },
    holdMs: 5,
    gapMs: 1,
  })
  q.push('a').push('b').push('c')
  await waitUntil(() => !q.isPlaying && q.size === 0)
  assert.deepStrictEqual(log, [
    'show:a', 'hide:a', 'show:b', 'hide:b', 'show:c', 'hide:c',
  ])
})

await test('never overlaps: every show is closed by its hide before the next show', async () => {
  const log = []
  const q = new AlertQueue({
    show: async (i) => { await sleep(3); log.push('show:' + i) },
    hide: async (i) => { await sleep(3); log.push('hide:' + i) },
    holdMs: 2,
    gapMs: 0,
  })
  q.push(1).push(2)
  await waitUntil(() => !q.isPlaying && q.size === 0)
  for (let k = 0; k < log.length; k += 2) {
    assert.ok(log[k].startsWith('show:'), 'expected show at ' + k)
    assert.ok(log[k + 1].startsWith('hide:'), 'expected hide at ' + (k + 1))
    assert.strictEqual(log[k].slice(5), log[k + 1].slice(5), 'show/hide must match')
  }
})

await test('clear() drops pending alerts but the current one finishes', async () => {
  const played = []
  const q = new AlertQueue({
    // async so all three pushes land in the queue before the first show runs
    show: async (i) => { await sleep(1); played.push(i); if (i === 'first') q.clear() },
    hide: () => {},
    holdMs: 3,
    gapMs: 1,
  })
  q.push('first').push('second').push('third')
  await waitUntil(() => !q.isPlaying && q.size === 0)
  assert.deepStrictEqual(played, ['first'])
})

await test('size reflects pending count', async () => {
  const q = new AlertQueue({ show: () => sleep(20), hide: () => {}, holdMs: 20, gapMs: 1 })
  q.push(1).push(2).push(3)
  assert.strictEqual(q.size, 2) // one is being shown, two pending
  await waitUntil(() => !q.isPlaying && q.size === 0)
})

await test('AlertQueue requires show and hide functions', () => {
  assert.throws(() => new AlertQueue({}), /requires show/)
})

await test('setupOverlay throws outside a browser', () => {
  assert.throws(() => setupOverlay(), /browser/)
})

if (failures > 0) {
  console.error('\n' + failures + ' test(s) failed')
  process.exit(1)
}
console.log('\n✓ all tests passed')
