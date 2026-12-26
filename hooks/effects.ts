import type { PromptDecoration } from 'claude-code'
import type { Effect, Hit } from './phrases'

export const FRAME_MS = 40

// Start with three quick poses, hold the impact, then let the particles settle.
// The highlight advances on every tick, even when a drawing holds its pose.
const poses = [0, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11] as const
export const FRAME_COUNT = poses.length
const SWEEP_END = 18

type Animation = {
  colors: [base: string, accent: string, highlight: string, glow: string]
  motion: 'sweep' | 'inward' | 'outward' | 'ripple' | 'reverse'
  sprites: [string, string, string, string, string, string, string, string, string, string, string, string]
}

const animations: Record<Effect, Animation> = {
  heat: {
    colors: ['#f85b24', '#ff9d24', '#fff398', '#772a0b'],
    motion: 'sweep',
    sprites: [
      '▂▅▂', '▃▆▄▂', '▂▅█▃▄', '▃▇▄▆▂', '▅▃▆█▅▂', '▂▆█▅▇▃',
      '▃▇▄▆█▂', '▂▄▆█▃˙', ' ˙▅▂▆˙', '  ▂˙▃ ˚', '  ˙ · ˙', '      ·',
    ],
  },
  blaze: {
    colors: ['#fb385b', '#ff7926', '#fff6b2', '#80132d'],
    motion: 'outward',
    sprites: [
      '  ▃▆▃', ' ▂▅█▅▂', ' ⣴▇▅▇⣦', '▁▆▃█▃▆▁', '⣴▇▅█▅▇⣦', '▆█⢿▇⡿█▆',
      '⠻▅▇▄▇▅⠟', '▅⡿▃✦▃⢿▅', '˙⠏▂ ▂⠹˙', '✧ ▂˙▂ ✧', ' · ˚ ·', '˙     ˙',
    ],
  },
  smoke: {
    colors: ['#9887b4', '#d0bce1', '#fff4ee', '#463851'],
    motion: 'reverse',
    sprites: [
      '▅▃▅▃', '▃▅▂▅', '▂▂▃▂˙', '˙▁♨▁', ' ∿♨∿', ' ∫ ∫ ˚',
      '  ∫ ∫', ' ˚ ∿ ∫', '   ∿  ˚', '    ˚∿', '    ˙ ˚', '       ·',
    ],
  },
  cursors: {
    colors: ['#498dff', '#77deff', '#f1fdff', '#194675'],
    motion: 'inward',
    sprites: [
      '↘     ↙', ' ↘ · ↙', '↗ ↘·↙ ↖', ' ↗↘·↙↖', '  ↗◆↖', '  ↘✦↙',
      '  ↗✳↖', ' ˙ ✦ ˙', '↖  ✧  ↗', '·  ˚  ·', ' ˙   ˙', '   ·',
    ],
  },
  bugs: {
    colors: ['#9d59ff', '#d891ff', '#ffdaff', '#562182'],
    motion: 'reverse',
    sprites: [
      '     ╭◉╮', '    ╱◉╲', '   ╭◉╮', '  ╱◉╲╭◉╮', ' ╭◉╮╱◉╲', '╱◉╲╭◉╮',
      '╭◉╮ ╱◉╲', '╱◉╲  ╭◉╮', ' ˙ ╭◉╮', '  ╱◉╲ ·', ' ╭◉╮ ˙', ' ·˙·',
    ],
  },
  hello: {
    colors: ['#f45099', '#ff9ac5', '#fff39a', '#79224e'],
    motion: 'outward',
    sprites: [
      '  !', '  !!', '  ‼', ' ‹‼›', '╲ ‼ ╱', '✧ ‼ ✧',
      '˙╲!╱˙', '  !!', '  ! ˚', ' ˙!˙', '  ·', '  ˙',
    ],
  },
  focus: {
    colors: ['#19b884', '#62e9ad', '#dbffdf', '#145c43'],
    motion: 'inward',
    sprites: [
      '[  ·  ]', '[  +  ]', ' [ + ]', '  [+]', '  [○]', '  [◉]',
      '  [◆]', '  [◉]', '  [✓]', '   ✓', '   ▪', '   ·',
    ],
  },
  gauntlet: {
    colors: ['#965eff', '#bda5ff', '#f6ecff', '#473677'],
    motion: 'ripple',
    sprites: [
      '●──⠋──·', '─●─⠙──·', '──●⠹──·', '───⠸───', '·──⠼●──', '·──⠴─●─',
      '·──⠦──●', '·──⠧─●─', '·──⠇●──', ' ──⠏──', '  ‹↻›', '   ∘',
    ],
  },
  climb: {
    colors: ['#10b398', '#4ae8c4', '#ebffbd', '#0d5547'],
    motion: 'sweep',
    sprites: [
      '▁●', '▁▂●', '▁▂▃●', '▁▂▃▄●', '▁▂▃▄▅●', '▁▂▃▄▅▆●',
      '▁▂▃▄▅▆█✦', ' ▂▃▄▅▆█✧', '   ▄▅▆█˙', '     ▆█', '      ✦', '       ˙',
    ],
  },
  launch: {
    colors: ['#3386ff', '#4ac8ff', '#d5ffff', '#184b78'],
    motion: 'sweep',
    sprites: [
      '››', '»›', '─➤', '═─➤', ' ─═─➤', '  ─═─➤',
      '   ─═─➤', '    ─═─➤', '   ˙  ─›', '     ˙ ›', '      ˙', '       ·',
    ],
  },
  tokens: {
    colors: ['#eb8c2a', '#ffbf46', '#fff7b7', '#734208'],
    motion: 'inward',
    sprites: [
      '◈     ◈', ' ◈   ◈', ' ˙◈ ◈˙', '  ◈◈', '  ╲✷╱', ' ˚+✦+˚',
      ' + ◈ +', '+  ◆  +', '˙ + + ˙', ' ˚ + ˚', '   ˚', '   ·',
    ],
  },
  magnet: {
    colors: ['#ee4b72', '#ff879d', '#fff4d6', '#7b243a'],
    motion: 'reverse',
    sprites: [
      '⊂     ◆', '⊂─    ◆', '⊂───  ◆', '⊂─────◆', '⊂═════◆', '⊂────◆',
      '⊂───◆', '⊂─◆', '⊂◆', '✦ ˙', '✧', '·',
    ],
  },
  eye: {
    colors: ['#10a6b6', '#2ddddf', '#d8ffff', '#11515c'],
    motion: 'ripple',
    sprites: [
      ' ───', ' ‹─›', '‹ ○ ›', '‹ ● ›', '‹●  ›', '‹ ● ›',
      '‹  ●›', '‹ ◉ ›', '‹ ◎ ›', ' ‹○›', ' ──', '  ˙',
    ],
  },
  glint: {
    colors: ['#e58d28', '#ffc94b', '#fffbd7', '#714308'],
    motion: 'sweep',
    sprites: [
      '✧ ·', '✦ ˙', '✧ ✧ ·', '˙ ✦ ˚', '· ✧ ✦ ·', '  ˚ ✦ ✧',
      '  · ✧ ✦', '    ˚ ✧', '    · ✦', '      ✧', '      ˙', '       ·',
    ],
  },
  crew: {
    colors: ['#2eb474', '#82e77d', '#f1ffa4', '#1c562d'],
    motion: 'sweep',
    sprites: [
      '▣', '▣·□', '▣─▣', '▣─▣·□', '▣─▣─▣', '▣─▣─▣·□',
      '▣─▣─▣─▣', '▣═▣═▣═▣', '✓ ▣─▣─▣', '✓ ✓ ▣─▣', '✓ ✓ ✓ ✓', '· · · ·',
    ],
  },
  brake: {
    colors: ['#e77638', '#ffb553', '#fff2b1', '#763316'],
    motion: 'reverse',
    sprites: [
      '»    ║', ' ››  ║', '  »  ║', '   » ║', '   ─»║', '   ╲✷║',
      '  ‹˙ ║', ' ‹   ║', ' ˙   ║', '     ║', '     ▪', '     ·',
    ],
  },
  proof: {
    colors: ['#28b96c', '#75ea86', '#e3ffc3', '#155936'],
    motion: 'sweep',
    sprites: [
      '[·  ]', '[●  ]', '[─● ]', '[──●]', '[ ■ ]', '[ ✓ ]',
      '[ ✓ ] ✧', '[ ✓ ] ✦', '[ ✓ ] ˙', '  ✓', '  ✓', '  ·',
    ],
  },
  chaos: {
    colors: ['#bf55ff', '#32d6dc', '#ffbcf4', '#55346c'],
    motion: 'ripple',
    sprites: [
      '░▒░', '▒▓▒░', '░▓▒░▓', '▒█░▓▒░', '▓▒█░▒▓', '▒▓░█▒░▓',
      '░▒▓░█▒░', ' ░▒▓░█▒', '  ░▒▓░▒', '   ░▒░', '    ░', '    ·',
    ],
  },
  rage: {
    colors: ['#ff3857', '#ff723f', '#ffea97', '#821839'],
    motion: 'outward',
    sprites: [
      '   !', '  !!!', '  ‼‼', '  ╱‼╲', ' ╱╱‼╲╲', '╱╱╱‼╲╲╲',
      '╱╱ ‼ ╲╲', '╱  !  ╲', '·  ‼  ·', ' ˙ ! ˙', '   !', '   ·',
    ],
  },
  fired: {
    colors: ['#ff405d', '#ff8a76', '#ffe2be', '#822134'],
    motion: 'sweep',
    sprites: [
      '[×]', '[×]›', ' [×]»', ' ─[×]»', '  ─[×]»', '   ─[×]»',
      '    ─×»', '      ✷', '     ✧ ✧', '     ˙ ˙', '      ·', '       ˙',
    ],
  },
  hired: {
    colors: ['#25bb72', '#73f0a4', '#f5ffa7', '#195632'],
    motion: 'outward',
    sprites: [
      '  ▁', '  ▅', '  █', '  ↑', ' ↑↑↑', '✧↑↑↑✧',
      '✦ ↑ ✦', '˙ ↑ ˙', '  ✧', ' ˚ ˚', '  ˙', '  ·',
    ],
  },
  spell: {
    colors: ['#8764ff', '#ca90fe', '#ffebff', '#482877'],
    motion: 'outward',
    sprites: [
      '   ✧', '  ‹✦›', '  ∘✦∘', ' ✧ ◇ ✧', '✦ ˙◆˙ ✦', '˙ ✧✦✧ ˙',
      '✧ ˚◇˚ ✧', ' ˙ ✦ ˙', ' · ✧ ·', ' ˚ ∘ ˚', '   ˙', '   ·',
    ],
  },
  juice: {
    colors: ['#49bb49', '#b4f13f', '#fffa9a', '#3d5615'],
    motion: 'outward',
    sprites: [
      '  ▂▅▂', '  ╭●╮', '  ╲│╱', ' ╲ │ ╱', '• ╲│╱ •', '˚ •│• ˚',
      '·˚ ◉ ˚·', '• ˙○˙ •', '˙• ▂ •˙', '  ∿∿∿', ' · ˚ ·', '   ˙',
    ],
  },
  git: {
    colors: ['#f05b3c', '#ff9751', '#ffebbd', '#78331a'],
    motion: 'sweep',
    sprites: [
      '●', '●─', '●──○', '●──●', '●─┬●─', '●─┬●──○',
      '●─┬●──●', '●─┬●─┴●', '●──●──●', '·──●──✓', '   ·──✓', '      ·',
    ],
  },
  rewind: {
    colors: ['#467bfe', '#9f9aff', '#e1eeff', '#332d7e'],
    motion: 'reverse',
    sprites: [
      '│    ◀◀', '│   ◀◀·', '│  ◀◀─', '│ ◀◀──', '│◀◀───', '◉◀──˙',
      '✦──˙', '◉─', '◉', '○', '∘', '·',
    ],
  },
  shutter: {
    colors: ['#4e9ac9', '#7cdeed', '#ffffff', '#185360'],
    motion: 'inward',
    sprites: [
      '┌  ○  ┐', '└  ○  ┘', ' [ ○ ]', ' [ ◉ ]', ' [═●═]', ' [▓█▓]',
      ' [─◆─]', ' [ ◉ ]', ' [ ○ ]', ' ‹ · ›', '   ˚', '   ·',
    ],
  },
  play: {
    colors: ['#19ba91', '#42e7c3', '#e0ffe3', '#11574c'],
    motion: 'sweep',
    sprites: [
      '[▌   ]', '[█   ]', '[█▌  ]', '[██  ]', '[███ ]', '[████]',
      ' [▶]', '  ▶', '  ▶›', '   ▶›', '     ›', '      ·',
    ],
  },
  oneshot: {
    colors: ['#ed465f', '#ff9670', '#fff2b5', '#792336'],
    motion: 'sweep',
    sprites: [
      '➤     ◎', '─➤    ◎', '──➤   ◎', ' ──➤  ◎', '   ──➤◎', '    ──◉',
      '     ╲✷╱', '    ˙ ◉˙', '      ◉', '      ◎', '      ○', '      ·',
    ],
  },
  audio: {
    colors: ['#9957fd', '#e886ff', '#fff2ff', '#582287'],
    motion: 'ripple',
    sprites: [
      '▂▃▂▁▁▁▁', '▃▅▃▂▁▁▁', '▂▄▇▃▂▁▁', '▁▃▅█▄▂▁', '▂▅▂▇█▃▂', '▅█▅▃▆█▅',
      '▃▅█▄▃▆▃', '▂▃▅▇▅▂▁', '▁▂▃▄▆▃▂', '▁▁▂▃▄▃▁', '▁▁▁▂▁▁▁', ' ─────',
    ],
  },
  crown: {
    colors: ['#df822b', '#ffc538', '#fffac1', '#79440b'],
    motion: 'outward',
    sprites: [
      '  ▃', '  ▆', '  ♛', ' ˙♛˙', '✧ ♛ ✧', '✦ ♛ ✦',
      '✧ ♛ ✧', '˙ ♛ ˙', '  ♛', '  ♕', '  ✧', '  ˙',
    ],
  },
  boost: {
    colors: ['#328bff', '#26e3da', '#ffff99', '#144969'],
    motion: 'sweep',
    sprites: [
      '▰▱▱▱▱', '▰▰▱▱▱', '▰▰▰▱▱', '▰▰▰▰▱', '▰▰▰▰▰', '▰▰▰▰▰»',
      ' ▰▰▰▰»›', '  ▰▰▰»›', '   ▰▰»›', '    ▰»›', '      »', '       ·',
    ],
  },
  heart: {
    colors: ['#f64b85', '#ff87bf', '#ffe2e8', '#84204b'],
    motion: 'outward',
    sprites: [
      '  ♡', '  ♥', ' ‹♥›', '· ♥ ·', '  ♡', '  ♥',
      ' ‹♥›', '✧ ♥ ✧', '˚ ♥ ˚', '˙ ♡ ˙', '  ˙', '  ·',
    ],
  },
  combo: {
    colors: ['#5699ff', '#bb73ff', '#ffe3ff', '#3d3374'],
    motion: 'inward',
    sprites: [
      '↘ ╭◉╮ ↙', ' ↘╱◉╲↙', '  ╭◉╮', '↗ ╱◉╲ ↖', ' ↗╭◉╮↖', '  ╲✦╱',
      '╭◉╮✦╭◉╮', '╱◉╲ ╱◉╲', ' ↖ ✧ ↗', '↖  ˚  ↗', '˙     ˙', '   ·',
    ],
  },
}

// All runs in a sprite share a single insertion point. Claude Code draws
// them in order, so highlights and trails never become part of the draft.
function spriteRuns(sprite: string, at: number, colors: Animation['colors'], fading: boolean) {
  const runs: PromptDecoration[] = []
  let space = ' ' // Leave the block cursor clear.
  for (const glyph of sprite) {
    if (glyph === ' ') {
      space += ' '
      continue
    }

    let color = colors[1]
    if (/[█▇▓◉◆●✦✳✷✓➤♛♥‼▶◀»]/.test(glyph)) color = colors[2]
    if (/[▁▂▃░▱˙·˚─═│┬┴↖↗↘↙]/.test(glyph)) color = colors[0]

    const previous = runs[runs.length - 1]
    if (previous && previous.color === color) {
      previous.virtualText += space + glyph
    } else {
      runs.push({ start: at, end: at, virtualText: space + glyph, color, bold: true, dimColor: fading })
    }
    space = ''
  }
  return runs
}

function distance(motion: Animation['motion'], position: number, progress: number): number {
  switch (motion) {
    case 'sweep': return Math.abs(position - progress)
    case 'reverse': return Math.abs(1 - position - progress)
    case 'inward': return Math.abs(1 - Math.abs(2 * position - 1) - progress)
    case 'outward': return Math.abs(Math.abs(2 * position - 1) - progress)
    case 'ripple': return Math.abs(position - (1 - Math.abs(2 * progress - 1)))
  }
}

export function render(hit: Hit, frame: number, text: string): PromptDecoration[] {
  const pose = poses[frame]
  if (pose === undefined) return []
  const { start, end, effect } = hit
  const { colors, motion, sprites } = animations[effect]
  const runs: PromptDecoration[] = []
  const length = end - start
  const progress = frame / SWEEP_END
  const fading = pose >= 10
  // Mirrored waves cross half the span. Keep at least one cell lit
  // between steps, even on a short word like "ayo".
  const mirrored = motion === 'inward' || motion === 'outward'
  const span = Math.max(1, length - 1)
  const radius = Math.max(0.09, (mirrored ? 1 : 0.5) / span)

  for (let i = 0; i < length; i++) {
    const position = i / span
    const d = distance(motion, position, progress)
    const lit = frame <= SWEEP_END && d <= radius
    const color = lit ? colors[2] : !fading && d < 0.33 ? colors[1] : colors[0]
    const previous = runs[runs.length - 1]
    if (previous && previous.color === color) {
      previous.end++
    } else {
      runs.push({
        start: start + i,
        end: start + i + 1,
        color,
        backgroundColor: lit ? colors[3] : undefined,
        bold: !fading,
      })
    }
  }

  // Let punctuation and a trailing space keep the sprite alive. Never
  // insert it between words or scan a long suffix on each timer tick.
  if (text.length - end <= 8 && /^[ \t.,!?:;…]*$/.test(text.slice(end))) {
    runs.push(...spriteRuns(sprites[pose], text.length, colors, fading))
  }
  return runs
}
