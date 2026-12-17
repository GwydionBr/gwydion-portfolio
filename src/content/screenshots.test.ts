import { describe, expect, it } from 'vite-plus/test'
import { fixtureSource } from '#/test/contentFixtures'
import { createContent } from '.'
import { localScreenshotSet, pickScreenshotUrls, screenshotsIn } from './screenshots'

const closeUp = {
  view: 'timer',
  size: { width: 440, height: 360 },
  caption: { en: 'Timer', de: 'Timer' },
  alt: { en: 'A timer', de: 'Ein Timer' },
}

/** What the Self-Engine repo's `screenshotUrls.json` lists: every file of the close-up, and others. */
const everyFile = {
  'timer-en-light.webp': 'https://blob/timer-en-light-a.webp',
  'timer-en-light-440w.webp': 'https://blob/timer-en-light-440w-b.webp',
  'timer-en-dark.webp': 'https://blob/timer-en-dark-c.webp',
  'timer-en-dark-440w.webp': 'https://blob/timer-en-dark-440w-d.webp',
  'timer-de-light.webp': 'https://blob/timer-de-light-e.webp',
  'timer-de-light-440w.webp': 'https://blob/timer-de-light-440w-f.webp',
  'timer-de-dark.webp': 'https://blob/timer-de-dark-g.webp',
  'timer-de-dark-440w.webp': 'https://blob/timer-de-dark-440w-h.webp',
  'calendar-en-light.webp': 'https://blob/calendar-en-light-i.webp',
}

describe('Syncing the screenshot URLs from the Self-Engine repo', () => {
  it('picks each screenshot in every Site language and theme, at 1× and 2×, and nothing else', () => {
    const { urls, missing } = pickScreenshotUrls([closeUp], everyFile)

    expect(missing).toEqual([])
    expect(Object.keys(urls).sort()).toEqual(
      Object.keys(everyFile)
        .filter((file) => file.startsWith('timer-'))
        .sort(),
    )
    expect(urls['timer-de-dark-440w.webp']).toBe('https://blob/timer-de-dark-440w-h.webp')
  })

  it('reports the files the Self-Engine repo lacks', () => {
    const {
      'timer-de-dark.webp': _dropped,
      'timer-en-light-440w.webp': _alsoDropped,
      ...rest
    } = everyFile

    expect(pickScreenshotUrls([closeUp], rest).missing).toEqual([
      'timer-en-light-440w.webp',
      'timer-de-dark.webp',
    ])
  })
})

describe('Screenshots kept in this repo', () => {
  const set = localScreenshotSet('/screenshots/fixture-portal', 'de', [closeUp])

  it('expects each screenshot in its one language and every theme, at 1× and 2×', () => {
    expect(set.urls).toEqual({
      'timer-de-light-440w.webp': '/screenshots/fixture-portal/timer-de-light-440w.webp',
      'timer-de-light.webp': '/screenshots/fixture-portal/timer-de-light.webp',
      'timer-de-dark-440w.webp': '/screenshots/fixture-portal/timer-de-dark-440w.webp',
      'timer-de-dark.webp': '/screenshots/fixture-portal/timer-de-dark.webp',
    })
  })

  it('shows the same images in every Site language, with the texts in that language', () => {
    const [english] = screenshotsIn(set, 'en')
    const [german] = screenshotsIn(set, 'de')

    expect(english!.images).toEqual(german!.images)
    expect(english!.images.dark!.src).toBe('/screenshots/fixture-portal/timer-de-dark.webp')
    expect([english!.alt, german!.alt]).toEqual(['A timer', 'Ein Timer'])
  })
})

describe('Where the screenshots are hosted', () => {
  it('lists each origin outside the site once, and not the files kept in this repo', () => {
    const source = fixtureSource()
    const content = createContent({
      ...source,
      screenshots: {
        ...source.screenshots,
        'self-engine': { shots: [closeUp], language: 'en', urls: everyFile },
        'fixture-portal': localScreenshotSet('/screenshots/fixture-portal', 'de', [closeUp]),
      },
    })

    expect(content.getImageOrigins()).toEqual(['https://blob'])
  })
})
