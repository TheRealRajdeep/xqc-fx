import type { PromptDecoration } from 'claude-code'
import type { Effect, Hit } from './phrases'

export const FRAME_MS = 48
export const FRAME_COUNT = 16

// Eight small pixel drawings per burst. The light travels over the actual
// letters at twice the sprite rate, so the prompt stays legible as it moves.
type Animation = {
  colors: [string, string, string]
  motion: 'sweep' | 'inward' | 'outward' | 'scatter' | 'reverse'
  sprites: [string, string, string, string, string, string, string, string]
}

const animations: Record<Effect, Animation> = {
  heat: {
    colors: ['#f26827', '#ff9c32', '#ffe685'],
    motion: 'sweep',
    sprites: ['⢀', '▁▂▁', '▂▅▃', '▅█▃', '▃▆▅', '⠏⣾⠃', '⠂⠋⠁', ' ⠁'],
  },
  blaze: {
    colors: ['#fa395d', '#ff832e', '#fff3a3'],
    motion: 'outward',
    sprites: ['⢀⡀', '⢀⣾⣆', '⣤⢿⣿⣴', '⣾⣿⢿⣿⣦', '⢿⡟⣿⠻⣿', '⠋⠱⠏⡇⠃', '⠂⠁ ⠈⠁', '  ˙'],
  },
  smoke: {
    colors: ['#9c94bf', '#c2b8dc', '#eeeafa'],
    motion: 'reverse',
    sprites: ['⣀⣀⣀', '⣠⣤⣄', '⠈⣳⠁', ' ⠹⣄', ' ⣠⠏', ' ⠹⢄', '  ⠊', ' ˙'],
  },
  cursors: {
    colors: ['#5fa8ff', '#92e1ff', '#f2fcff'],
    motion: 'inward',
    sprites: ['↘     ↖', ' ↗   ↙', '↘ ↘ ↖ ↖', ' ↗↘ ↖↙', '  ↗✦↙', '   ✳', '  ˙·˙', '   ·'],
  },
  bugs: {
    colors: ['#aa67ff', '#d790ff', '#f8c8ff'],
    motion: 'inward',
    sprites: ['     ⣀', '    ╭◉╮', '   ╱◉╲', '  ╭◉╮ ·', ' ╱◉╲╭◉╮', '╭◉╮╱◉╲', '  ╭◉╮', ' ·˙·'],
  },
  hello: {
    colors: ['#f65a9d', '#ff9ac5', '#ffe696'],
    motion: 'outward',
    sprites: ['·', '!', '!!', '‼', '✧‼✧', '˙!˙', ' !', ' ˙'],
  },
  focus: {
    colors: ['#28b984', '#69e3b8', '#c5ffdf'],
    motion: 'inward',
    sprites: ['[     ]', ' [   ]', ' [ · ]', '  [·]', '  [◆]', '  [■]', '  [▪]', '   ·'],
  },
  gauntlet: {
    colors: ['#9967ff', '#aa97ff', '#e8dcff'],
    motion: 'inward',
    sprites: ['⠁', '⠋', '⠙', '⠹', '⠼', '⠴', '⠦', '⠇'],
  },
  climb: {
    colors: ['#16ab9c', '#55dfc1', '#b7ffe4'],
    motion: 'sweep',
    sprites: ['▁', '▁▂', '▁▂▄', '▁▂▄▆', '▁▂▄▆█', ' ▂▄▆█✧', '   ▆█✦', '     ˙'],
  },
  launch: {
    colors: ['#287afa', '#50cfff', '#bff8ff'],
    motion: 'sweep',
    sprites: ['›', '»', '─➤', ' ──➤', '  ───➤', '   ───➤', '     ─›', '      ·'],
  },
  tokens: {
    colors: ['#ea9133', '#ffcf50', '#fff1ab'],
    motion: 'inward',
    sprites: ['◈     ◈', ' ◈   ◈', '  ◈ ◈', '   ✷', '  +✦+', ' ˚+ +˚', '· ˙ ˙ ·', '˙     ˙'],
  },
  magnet: {
    colors: ['#ed6276', '#ff8a9e', '#ffd2da'],
    motion: 'reverse',
    sprites: ['⊂     ◆', '⊂─────◆', '⊂────◆', '⊂──◆', '⊂◆', '⊆', '✦', '·'],
  },
  eye: {
    colors: ['#129eac', '#3edadf', '#c5fcff'],
    motion: 'sweep',
    sprites: [' ───', ' ‹─›', '‹ ● ›', '‹●  ›', '‹  ●›', '‹ ● ›', ' ‹─›', '  ─'],
  },
  glint: {
    colors: ['#cf8a2f', '#ffc85a', '#fff2bd'],
    motion: 'sweep',
    sprites: ['·', '✧', '✦ ·', '✧ ✦ ·', '˙ ✧ ✦', '  ˙ ✧', '    ˚', '     ·'],
  },
  crew: {
    colors: ['#3ead75', '#8ddf80', '#e6ffab'],
    motion: 'sweep',
    sprites: ['⣤', '⣾⡀', '⣿⣤⡀', '⣶⣿⣦⡀', '⣤⣶⣿⣷⣄', '⡀⣤⣶⣿⣷', '  ⡀⣤⣾', '    ⠉'],
  },
  brake: {
    colors: ['#dd8451', '#ffb76a', '#ffe0a8'],
    motion: 'reverse',
    sprites: ['»    ║', ' »   ║', '  »  ║', '   » ║', '    »║', '   ‹ ║', '     ║', '     ·'],
  },
  proof: {
    colors: ['#25aa66', '#63df92', '#ceffbf'],
    motion: 'sweep',
    sprites: ['[ ]', '[·]', '[⠂]', '[⡀]', '[⡠]', '[✓]', '[✓] ✧', ' ✓'],
  },
  chaos: {
    colors: ['#cc63e6', '#35ccd3', '#fba5ef'],
    motion: 'scatter',
    sprites: ['░', '▒⌁', '▓▒░', '░▓▒░', '▒░▓', '⌁ ░', ' ░', '  ·'],
  },
  rage: {
    colors: ['#ff4757', '#ff795b', '#ffc27f'],
    motion: 'outward',
    sprites: ['!', '!!', '‼!', '╱‼╲', '╱╱‼╲╲', ' !‼!', '  ‼', '  ·'],
  },
  fired: {
    colors: ['#ed4564', '#ff6886', '#ffc1aa'],
    motion: 'sweep',
    sprites: ['[×]', ' ×›', '  ×»', '   ×»', '    ×»', '     ✷', '    ˙ ˙', '      ·'],
  },
  hired: {
    colors: ['#3fb670', '#7fe8b2', '#dcff9e'],
    motion: 'outward',
    sprites: [' ⣀', ' ⣤', ' ⣾', ' ↑', ' ↑↑', '✧↑↑✧', ' ˚˚', '  ˙'],
  },
  spell: {
    colors: ['#826bfa', '#c592fc', '#ffe3ff'],
    motion: 'scatter',
    sprites: [' ·', ' ∘', ' ⊹', ' ✦', '✧✦✧', '✦ ◇ ✦', '˙ ✧ ˙', '  ˙'],
  },
}

// Return a distance from the moving highlight. It crosses the word just
// before the last few frames so the colors settle as the particles disperse.
function distance(motion: Animation['motion'], position: number, frame: number): number {
  const progress = frame / 12
  switch (motion) {
    case 'sweep': return Math.abs(position - progress)
    case 'reverse': return Math.abs(1 - position - progress)
    case 'inward': return Math.abs(1 - Math.abs(2 * position - 1) - progress)
    case 'outward': return Math.abs(Math.abs(2 * position - 1) - progress)
    case 'scatter': return ((Math.floor(position * 47) + frame * 7) % 13) / 13
  }
}

export function render(hit: Hit, frame: number, atEnd: boolean): PromptDecoration[] {
  if (frame >= FRAME_COUNT) return []
  const { start, end, effect } = hit
  const { colors, motion, sprites } = animations[effect]
  const runs: PromptDecoration[] = []
  const length = end - start
  for (let i = 0; i < length; i++) {
    const position = i / Math.max(1, length - 1)
    const d = distance(motion, position, frame)
    const color = d < 0.13 ? colors[2] : d < 0.36 ? colors[1] : colors[0]
    const previous = runs[runs.length - 1]
    if (previous && previous.color === color) {
      previous.end++
    } else {
      runs.push({ start: start + i, end: start + i + 1, color, bold: frame < 13 })
    }
  }

  // Never move existing text around to make room for the particles.
  if (atEnd) {
    runs.push({
      start: end,
      end,
      virtualText: ' ' + sprites[Math.floor(frame / 2)],
      color: frame < 12 ? colors[1] : colors[0],
      bold: true,
    })
  }
  return runs
}
