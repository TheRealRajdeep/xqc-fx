import { expect, test } from 'claude-code/testing'
import { FRAME_COUNT, render } from '../hooks/effects'
import { findHit, phrases } from '../hooks/phrases'

test('each listed phrase can fire on its final keystroke', () => {
  for (const [effect, words] of Object.entries(phrases)) {
    for (const word of words) {
      const text = 'please ' + word
      expect(findHit(text, text.length - 1, text.length)).toEqual({
        effect, start: 7, end: text.length,
      })
    }
  }
})

test('edits preserve UTF-16 offsets and prefer the longest matching phrase', () => {
  const draft = '🚀 now DON’T   OVERCOOK!'
  expect(findHit(draft, 0, draft.length)).toEqual({
    effect: 'smoke', start: 7, end: draft.length - 1,
  })
  expect(findHit('mega-cook', 4, 5)).toEqual({ effect: 'heat', start: 0, end: 9 })
  expect(findHit('swarm IT hard', 12, 13)).toEqual({ effect: 'cursors', start: 0, end: 13 })
  expect(findHit('try zerg it next', 6, 7)).toEqual({ effect: 'bugs', start: 4, end: 11 })
  expect(findHit('swarm it, then lock it in', 0, 25)?.effect).toBe('focus')
  const combo = 'please SWARM-and-ZERG'
  expect(findHit(combo, combo.length - 1, combo.length)).toEqual({
    effect: 'combo', start: 7, end: combo.length,
  })
})

test('avoids partial words, unrelated edits, commands and shell input', () => {
  for (const draft of ['cookbook', 'megacooks', 'reswarm', 'zerg_id', 'ézerg', 'cook42',
    'swarm\nitself', '/foo megacook', '!echo swarm it']) {
    expect(findHit(draft, draft.length - 1, draft.length)).toBeUndefined()
  }
  expect(findHit('swarm it!', 8, 9)).toBeUndefined()
  expect(findHit('megacook and more', 16, 17)).toBeUndefined()
  const paste = 'a '.repeat(100_000) + 'zerg it'
  expect(findHit(paste, 0, paste.length)?.start).toBe(200_000)
})

test('closing punctuation keeps the sprite at the end of the draft', () => {
  for (const draft of ['(megacook)', '“megacook”', '"megacook" ', '[megacook]!', '`megacook`']) {
    const hit = findHit(draft, 0, draft.length)!
    const runs = render(hit, 4, draft)
    expect(runs.some(run => run.virtualText && run.start === draft.length && run.end === draft.length)).toBe(true)
    for (const suffix of [' next', '\n', '         ']) {
      expect(render(hit, 4, draft + suffix).some(run => run.virtualText)).toBe(false)
    }
  }
})

test('every effect has a distinct animation, bounded runs and a clean final frame', () => {
  const animations = new Set<string>()
  for (const words of Object.values(phrases)) {
    const word = words[0]
    const hit = findHit(word, 0, word.length)!
    const frames = []
    const colors = new Set()
    for (let frame = 0; frame < FRAME_COUNT; frame++) {
      const runs = render(hit, frame, word)
      const sprite = runs.map(run => run.virtualText).join('')
      expect(sprite.startsWith(' ') && sprite.length <= 9).toBe(true)
      frames.push(sprite)
      for (const run of runs) {
        expect(run.start >= 0 && run.end >= run.start && run.end <= word.length).toBe(true)
        if (run.virtualText) {
          expect(run.start).toBe(word.length)
          colors.add(run.color)
        }
      }
    }
    expect(new Set(frames).size).toBeGreaterThan(8)
    expect(colors.size).toBeGreaterThan(1)
    animations.add(frames.join('/'))
    expect(render(hit, FRAME_COUNT, word)).toEqual([])
    expect(render(hit, 3, word + ' next').some(run => run.virtualText)).toBe(false)
  }
  expect(animations.size).toBe(Object.keys(phrases).length)
})
