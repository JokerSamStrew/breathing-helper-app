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

const favicon = async () => {
  const href = await page
    .locator('link[rel="icon"]')
    .getAttribute('href')
  const svg = decodeURIComponent(href.replace('data:image/svg+xml,', ''))
  const hues = [...svg.matchAll(/hsl\((\d+) /g)].map((match) => match[1])
  return {
    uniqueHues: [...new Set(hues)],
    dim: / 42% 44%/.test(svg),
    length: href.length,
  }
}

await page.goto('http://localhost:5173/')
await page.evaluate(() => localStorage.clear())
await page.reload()
await page.waitForTimeout(500)
console.log('idle box', await favicon())

await page.getByRole('button', { name: /begin session/i }).click()
await page.waitForTimeout(400)
console.log('inhale', await favicon())

await page.waitForTimeout(4200)
console.log('hold', await favicon())

await page.waitForTimeout(4000)
console.log('exhale', await favicon())

await page.waitForTimeout(4000)
console.log('rest', await favicon())

await page.getByRole('button', { name: /pause/i }).click()
await page.waitForTimeout(200)
console.log('paused', await favicon())

await page.getByRole('button', { name: /reset session/i }).click()
await page.waitForTimeout(300)
console.log('idle again', await favicon())

// Switching technique while idle should adopt that technique's hue (4–7–8 = 264)
await page.getByRole('button', { name: /4.?7.?8 Relax/i }).click()
await page.waitForTimeout(300)
console.log('idle 4-7-8', await favicon())

// Completion: use the 1-minute option and fast-forward the clock
await page.getByRole('button', { name: /1 minute session/i }).click()
await page.getByRole('button', { name: /begin session/i }).click()
await page.waitForTimeout(200)
await page.clock.install()
await page.clock.fastForward(61_000)
await page.waitForTimeout(500)
const completeButton = await page
  .getByRole('button', { name: /begin again|begin session|pause/i })
  .innerText()
console.log('complete', { button: completeButton, favicon: await favicon() })

console.log('errors', errors)
await browser.close()
