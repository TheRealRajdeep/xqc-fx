import type { On, PromptEditInput, PromptPaintArgs } from 'claude-code'
import type { Engine, EngineCall } from 'claude-code/testing'
import { expect, mock, test } from 'claude-code/testing'
import { FRAME_COUNT, FRAME_MS } from '../hooks/effects'

function edit(text: string, inputText: string, start = text.length, end = start): PromptEditInput {
  return { origin: { kind: 'composer' }, text, inputText, cursor: start, start, end }
}

type Options = {
  reduced?: boolean
  session?: { isScreenReader?: boolean }
  stale?: boolean
  hiddenDraft?: boolean
  spaceArrivesDuring?: 'read' | 'paint'
}

function editor($: Engine, on: On, options: Options = {}) {
  // The test runner exposes composer events, but its EngineNoun declaration
  // only lists events that a plugin can dispatch itself.
  const prompt = $.prompt as typeof $.prompt & {
    edit: EngineCall<'prompt.edit'>
    change: EngineCall<'prompt.change'>
  }
  const clock = mock.clock(on)
  const paints: PromptPaintArgs[] = []
  let draft = { text: '', cursor: 0 }
  on('prompt.edit', (_, e) => {
    draft = {
      text: e.text.slice(0, e.start) + e.inputText + e.text.slice(e.end),
      cursor: e.start + e.inputText.length,
    }
    return draft
  })
  on('prompt.read', () => {
    if (options.hiddenDraft) return { value: { text: '', cursor: 0 } }
    if (options.spaceArrivesDuring === 'read' && !draft.text.endsWith(' ')) {
      return { value: { text: draft.text + ' ', cursor: draft.cursor + 1 } }
    }
    return { value: draft }
  })
  on('prompt.change', (_, e) => ({ text: e.text }))
  on('settings.read', () => ({ value: { prefersReducedMotion: options.reduced ?? false } }))
  const session = options.session ?? { isScreenReader: false }
  on('session.info', () => ({ value: { transcriptPath: '', ...session } }))
  on('prompt.paint', (_, e) => {
    paints.push(e)
    if (options.spaceArrivesDuring === 'paint' && !draft.text.endsWith(' ')) {
      return { value: { isPainted: false, text: draft.text + ' ', cursor: draft.cursor + 1 } }
    }
    return { value: { isPainted: !options.stale, text: e.text ?? '', cursor: 0 } }
  })
  return { clock, paints, prompt }
}

test('a keystroke starts a finite animation before Enter, preserving the prompt and cursor', async ($, on) => {
  const { clock, paints, prompt } = editor($, on)
  let text = ''
  for (const key of 'megacook') {
    const box = await prompt.edit(edit(text, key))
    text += key
    expect(box).toEqual({ text, cursor: text.length })
    await clock.advance(FRAME_MS)
  }
  expect(paints).toHaveLength(1)
  expect(paints[0]!.text).toBe('megacook')
  expect(paints[0]!.decorations.some(run => run.virtualText)).toBe(true)
  await clock.advance(3000)
  expect(paints).toHaveLength(FRAME_COUNT + 1)
  expect(paints[4]!.decorations).not.toEqual(paints[0]!.decorations)
  expect(paints[FRAME_COUNT]!.decorations).toEqual([])
})

test('an edit in the middle lights the right characters without displacing the suffix', async ($, on) => {
  const { clock, paints, prompt } = editor($, on)
  const result = await prompt.edit(edit('please fix that', 'zerg it', 7, 10))
  expect(result).toEqual({ text: 'please zerg it that', cursor: 14 })
  await clock.advance(FRAME_MS)
  expect(paints[0]!.decorations[0]!.start).toBe(7)
  expect(paints[0]!.decorations.some(run => run.virtualText)).toBe(false)
})

test('a space or punctuation keeps the sprite beside the cursor until the next word', async ($, on) => {
  const { clock, paints, prompt } = editor($, on)
  await prompt.edit(edit('', 'juice it'))
  await clock.advance(FRAME_MS)
  const result = await prompt.edit(edit('juice it', '! '))
  expect(result).toEqual({ text: 'juice it! ', cursor: 10 })
  await clock.advance(FRAME_MS)
  const sprite = paints[1]!.decorations.filter(run => run.virtualText)
  expect(new Set(sprite.map(run => run.color)).size).toBeGreaterThan(1)
  expect(sprite.every(run => run.start === 10 && run.end === 10)).toBe(true)
  await prompt.edit(edit('juice it! ', 'n'))
  await clock.advance(FRAME_MS)
  expect(paints[2]!.decorations.every(run => run.end <= 8 && !run.virtualText)).toBe(true)
})

test('typing continues the burst on the new draft and another trigger takes over', async ($, on) => {
  const { clock, paints, prompt } = editor($, on)
  await prompt.edit(edit('', 'swarm it'))
  await clock.advance(FRAME_MS)
  await prompt.edit(edit('swarm it', ' now '))
  await clock.advance(FRAME_MS)
  expect(paints[1]!.text).toBe('swarm it now ')
  await prompt.edit(edit('swarm it now ', 'zerg it'))
  await clock.advance(2000)
  expect(paints[2]!.decorations[0]!.start).toBe(13)
  expect(paints).toHaveLength(2 + FRAME_COUNT + 1)
})

test('backspace and history changes cancel timers', async ($, on) => {
  const { clock, paints, prompt } = editor($, on)
  await prompt.edit(edit('', 'megacook'))
  await clock.advance(FRAME_MS)
  await prompt.edit(edit('megacook', '', 7, 8))
  expect(paints[1]!.decorations).toEqual([])
  await clock.advance(1000)
  expect(paints.filter(p => p.decorations.length)).toHaveLength(1)
  await prompt.edit(edit('megacoo', 'k'))
  await prompt.change({ text: 'other draft', cursor: 11, origin: { kind: 'history' } })
  await clock.advance(1000)
  expect(paints.filter(p => p.decorations.length)).toHaveLength(1)
})

test('a draft hidden from prompt.read stops the burst before the first paint', async ($, on) => {
  const { clock, paints, prompt } = editor($, on, { hiddenDraft: true })
  await prompt.edit(edit('', 'megacook'))
  await clock.advance(2000)
  expect(paints).toHaveLength(0)
})

test('a space can reach the first read or paint before its edit hook', async ($, on) => {
  const options: Options = {}
  const { clock, paints, prompt } = editor($, on, options)
  for (const phase of ['read', 'paint'] as const) {
    options.spaceArrivesDuring = phase
    await prompt.edit(edit('', 'megacook'))
    await clock.advance(FRAME_MS)
    expect(paints).toHaveLength(phase === 'paint' ? 1 : 0)
    paints.length = 0
    await prompt.edit(edit('megacook', ' '))
    await clock.advance(2000)
    expect(paints).toHaveLength(FRAME_COUNT + 1)
    expect(paints[0]!.text).toBe('megacook ')
    expect(paints[0]!.decorations.some(run => run.virtualText && run.start === 9)).toBe(true)
    expect(paints[FRAME_COUNT]!.decorations).toEqual([])
    paints.length = 0
  }
})

test('a stale draft stops after one refused paint', async ($, on) => {
  const { clock, paints, prompt } = editor($, on, { stale: true })
  await prompt.edit(edit('', 'ayo'))
  await clock.advance(2000)
  expect(paints).toHaveLength(1)
})

test('reduced motion suppresses the burst', async ($, on) => {
  const { clock, paints, prompt } = editor($, on, { reduced: true })
  await prompt.edit(edit('', 'zerg it'))
  await clock.advance(2000)
  expect(paints).toHaveLength(0)
})

test('screen reader mode suppresses the burst', async ($, on) => {
  const { clock, paints, prompt } = editor($, on, { session: { isScreenReader: true } })
  await prompt.edit(edit('', 'swarm it'))
  await clock.advance(2000)
  expect(paints).toHaveLength(0)
})

test('missing screen reader status suppresses the burst', async ($, on) => {
  const { clock, paints, prompt } = editor($, on, { session: {} })
  await prompt.edit(edit('', 'megacook'))
  await clock.advance(2000)
  expect(paints).toHaveLength(0)
})

test('the session command lists words, disables effects and enables them again', async ($, on) => {
  const { clock, paints, prompt } = editor($, on)
  const registered: string[] = []
  on('session.start', () => ({ cwd: '/work' }))
  on('command.register', (_, e) => {
    registered.push(e.name)
    return { value: { command: e.name } }
  })
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
  expect(registered).toEqual(['xqc-fx'])
  const command = (args: string) => $.command.run({
    command: 'xqc-fx', args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  })
  const words = await command('words')
  expect(words.text).toContain('hypercook')
  expect(words.text).toContain('juice the graphics')
  expect(words.text).toContain('swarm and zerg')
  expect(words.isTextDisplayOnly).toBe(true)
  await command('off')
  await prompt.edit(edit('', 'megacook'))
  await clock.advance(1000)
  expect(paints).toHaveLength(0)
  await command('on')
  await prompt.edit(edit('', 'megacook'))
  await clock.advance(FRAME_MS)
  expect(paints).toHaveLength(1)
  await command('off')
  await clock.advance(1000)
  expect(paints).toHaveLength(2)
  expect(paints[1]!.decorations).toEqual([])
})
