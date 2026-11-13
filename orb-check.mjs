import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath:
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
})
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const errors = []
page.on('pageerror', (error) => errors.push(String(error)))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})

const startCollector = () =>
  page.evaluate(() => {
    window.__samples = []
    const element = document.querySelector('.breath-orb')
    const loop = () => {
      const matrix = new DOMMatrixReadOnly(
        getComputedStyle(element).transform,
      )
      window.__samples.push({ t: performance.now(), s: matrix.a })
      window.__raf = requestAnimationFrame(loop)
    }
    window.__raf = requestAnimationFrame(loop)
  })

const stopCollector = () =>
  page.evaluate(() => {
    cancelAnimationFrame(window.__raf)
    return window.__samples
  })

const analyse = (samples, fromIndex = 0) => {
  let maxDelta = 0
  let jumpAt = null
  for (let i = Math.max(1, fromIndex); i < samples.length; i += 1) {
    const delta = Math.abs(samples[i].s - samples[i - 1].s)
    if (delta > maxDelta) {
      maxDelta = delta
      jumpAt = { t: Math.round(samples[i].t), s: samples[i].s }
    }
  }
  const scales = samples.map((sample) => sample.s)
  return {
    frames: samples.length,
    maxDelta: Number(maxDelta.toFixed(4)),
    jumpAt,
    minScale: Number(Math.min(...scales).toFixed(3)),
    maxScale: Number(Math.max(...scales).toFixed(3)),
  }
}

await page.goto('http://localhost:5173/')
await page.evaluate(() => localStorage.clear())
await page.reload()
await page.waitForTimeout(400)

const idleTransform = await page
  .locator('.breath-orb')
  .evaluate((element) => getComputedStyle(element).transform)
console.log('idle transform', idleTransform)

// Run a full box cycle (16s) and watch for jumps at phase boundaries.
await startCollector()
await page.getByRole('button', { name: /begin session/i }).click()
await page.waitForTimeout(17_000)
const samples = await stopCollector()
console.log('box cycle', analyse(samples))

// Pause: the orb must freeze (compare shortly after pausing, once settled).
await page.getByRole('button', { name: /pause/i }).click()
await page.waitForTimeout(150)
const beforePause = await page
  .locator('.breath-orb')
  .evaluate((element) => getComputedStyle(element).transform)
await page.waitForTimeout(700)
const afterPause = await page
  .locator('.breath-orb')
  .evaluate((element) => getComputedStyle(element).transform)
console.log('pause freeze', { frozen: beforePause === afterPause, beforePause })

// Resume continues smoothly.
await startCollector()
await page.getByRole('button', { name: /resume/i }).click()
await page.waitForTimeout(3000)
const resumed = await stopCollector()
console.log('resume', analyse(resumed))

// Fast rhythm (breath of fire at 1.5x) — hardest case for transitions.
await page.getByRole('button', { name: /reset session/i }).click()
await page.getByRole('button', { name: /Breath of Fire/i }).click()
await page.locator('#pace').evaluate((element) => {
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  ).set
  setter.call(element, '1.5')
  element.dispatchEvent(new Event('input', { bubbles: true }))
})
await page.waitForTimeout(200)
await startCollector()
await page.getByRole('button', { name: /begin session/i }).click()
await page.waitForTimeout(6000)
const fast = await stopCollector()
console.log('breath of fire 1.5x', analyse(fast))

// Technique switch mid-session should restart from the beginning (a deliberate
// snap, not a glitch) and then keep running.
await page.getByRole('button', { name: /Coherent Breathing/i }).click()
await page.waitForTimeout(300)
const afterSwitch = await page
  .getByRole('button', { name: /pause|begin session/i })
  .innerText()
console.log('switch keeps running', afterSwitch)

console.log('errors', errors)
await browser.close()
