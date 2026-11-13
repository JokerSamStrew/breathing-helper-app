import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath:
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required'],
})

const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const errors = []
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
page.on('pageerror', (error) => errors.push(String(error)))

await page.addInitScript(() => {
  window.__cueCount = 0
  const Original = window.AudioContext
  const Patched = function (...args) {
    const context = new Original(...args)
    const originalCreate = context.createOscillator.bind(context)
    context.createOscillator = () => {
      const oscillator = originalCreate()
      const originalStart = oscillator.start.bind(oscillator)
      oscillator.start = (...startArgs) => {
        window.__cueCount += 1
        return originalStart(...startArgs)
      }
      return oscillator
    }
    return context
  }
  Patched.prototype = Original.prototype
  window.AudioContext = Patched
})

const status = async () => ({
  button: await page
    .getByRole('button', { name: /begin session|pause|resume|begin again/i })
    .innerText(),
  cues: await page.evaluate(() => window.__cueCount),
  elapsed: await page.locator('dd').first().innerText(),
  title: await page.locator('#technique-title').innerText(),
})

await page.goto('http://localhost:5173/')
await page.evaluate(() => localStorage.clear())
await page.reload()
await page.waitForTimeout(400)

console.log('initial', await status())

await page.getByRole('button', { name: /turn sound cues on/i }).click()
await page.waitForTimeout(150)
console.log('sound on', await status())

await page.getByRole('button', { name: /begin session/i }).click()
await page.waitForTimeout(2200)
console.log('running box', await status())

// Switch technique while running: should keep running, play a cue, reset timer
await page.getByRole('button', { name: /Coherent Breathing/i }).click()
await page.waitForTimeout(250)
console.log('switched → coherent', await status())

// Wait for a natural phase transition (5.5s inhale), cue should fire
await page.waitForTimeout(6000)
console.log('after coherent inhale', await status())

// Pause, then switch technique: should stay paused, no new cue
await page.getByRole('button', { name: /pause/i }).click()
await page.waitForTimeout(150)
const pausedBefore = await status()
await page.getByRole('button', { name: /4.?7.?8 Relax/i }).click()
await page.waitForTimeout(250)
console.log('paused session, switch → 4-7-8', {
  before: pausedBefore,
  after: await status(),
})

// Resume: session should run with the new rhythm
await page.getByRole('button', { name: /resume/i }).click()
await page.waitForTimeout(1200)
console.log('resumed', await status())

// Idle switch should stay idle (button remains Begin session)
await page.getByRole('button', { name: /reset session/i }).click()
await page.waitForTimeout(150)
await page.getByRole('button', { name: /Box Breathing/i }).click()
await page.waitForTimeout(250)
console.log('idle switch → box', await status())

// Duration change while running keeps it running
await page.getByRole('button', { name: /begin session/i }).click()
await page.waitForTimeout(600)
await page.getByRole('button', { name: /1 minute session/i }).click()
await page.waitForTimeout(250)
console.log('duration change while running', await status())

console.log('errors', errors)
await browser.close()
