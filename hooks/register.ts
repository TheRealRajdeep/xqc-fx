import type { Register, Timer } from 'claude-code'
import { FRAME_COUNT, FRAME_MS, render } from './effects'
import { findHit, stillMatches, wordList } from './phrases'
import type { Hit } from './phrases'

type Burst = {
  hit: Hit
  text: string
  timer?: Timer
}

export const register: Register = (on) => {
  let enabled = true
  let active: Burst | undefined

  function stop() {
    active?.timer?.cancel()
    active = undefined
  }

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'xqc-fx',
      description: 'Browse xQc typing effects or switch them on or off for this session',
      argumentHint: '[words | on | off]',
    })
    return next(e)
  })

  on('command.run', { command: 'xqc-fx' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'words') return { text: wordList(), isTextDisplayOnly: true }
    if (arg === 'on' || arg === 'off') {
      enabled = arg === 'on'
      if (!enabled && active) {
        stop()
        await $.prompt.paint({ decorations: [] })
      }
    }
    return {
      text: 'xqc-fx is ' + (enabled ? 'on' : 'off') + '. Try megacook, swarm it or zerg it. /xqc-fx words | on | off',
      isTextDisplayOnly: true,
    }
  })

  on('prompt.change', ($, e, next) => {
    // History, undo, plugin fills and clearing the box already drop paint.
    stop()
    return next(e)
  })

  on('prompt.edit', async ($, e, next) => {
    const box = await next(e)
    if (!enabled || box.text === e.text) return box

    const hit = e.inputText && findHit(box.text, e.start, e.start + e.inputText.length)
    if (!hit) {
      if (active && stillMatches(box.text, active.hit)) {
        active.text = box.text
      } else if (active) {
        stop()
        await $.prompt.paint({ decorations: [] })
      }
      return box
    }

    stop()

    // Only paint after the editor commits. Keep API calls off the keystroke
    // path, and give each timer a single owner so stale ticks cannot repaint.
    const burst: Burst = { hit, text: box.text }
    active = burst
    let frame = 0
    let painting = false
    burst.timer = $.clock.every(FRAME_MS, async () => {
      if (painting || active !== burst) return
      painting = true
      try {
        const text = burst.text
        if (frame === 0) {
          // Claude Code only accepts paint over a draft from modules that
          // call prompt.read. Verify the committed text once per burst.
          const [draft, reducedMotion, session] = await Promise.all([
            $.prompt.read(),
            $.settings.read({ key: 'prefersReducedMotion' }),
            $.session.info(),
          ])
          if (active !== burst || burst.text !== text) return
          // Older hosts omit this flag even with --ax-screen-reader enabled.
          if (draft.text !== text || reducedMotion === true || session.isScreenReader !== false) {
            stop()
            return
          }
        }
        const decorations = render(hit, frame, hit.end === text.length)
        const result = await $.prompt.paint({ text, decorations })
        if (active !== burst) return
        if (frame === FRAME_COUNT || (!result.isPainted && burst.text === text)) stop()
        frame++
      } catch {
        // A closed or unavailable prompt must not leave a repeating timer.
        if (active === burst) stop()
      } finally {
        painting = false
      }
    })
    return box
  })
}
