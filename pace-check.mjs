import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath:
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
const errors = []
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
await page.goto('http://localhost:5173/')
await page.evaluate(() => localStorage.clear())
await page.reload()
await page.waitForTimeout(400)
await page.getByRole('button', { name: /turn sound cues on/i }).click()
await page.getByRole('button', { name: /begin session/i }).click()
await page.waitForTimeout(800)
const before = await page.evaluate(() => window.__cueCount)

for (const value of ['1.1', '1.2', '1.3', '1.4', '1.5']) {
  await page.locator('#pace').evaluate((element, next) => {
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    ).set
    setter.call(element, next)
    element.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
  await page.waitForTimeout(60)
}
await page.waitForTimeout(300)

const after = await page.evaluate(() => window.__cueCount)
const button = await page
  .getByRole('button', { name: /pause|begin session/i })
  .innerText()
const pace = await page.locator('#pace').inputValue()
const elapsed = await page.locator('dd').first().innerText()
console.log({ before, after, cuesDuringDrag: after - before, button, pace, elapsed })
console.log('errors', errors)
await browser.close()
