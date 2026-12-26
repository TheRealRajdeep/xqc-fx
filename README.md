# xqc-fx

Type `megacook` and an orange heat wave rolls over the letters. Try `swarm it` for converging pointers or `zerg it` for a pair of purple bugs. The effects start as you type in Claude Code's terminal, before you press Enter.

![Preview of megacook, swarm it, zerg it, yoink, lock it in and hill climb loop](assets/demo.gif)

*Preview rendered from the plugin's animation frames. The terminal font determines how the symbols look.*

## Install from GitHub

Run this in your terminal with Claude Code **2.1.332 or later** and mods enabled. This version lets the plugin detect screen reader mode even when you set it with a command-line flag.

```sh
claude plugin install xqc-fx --marketplace "TheRealRajdeep/xqc-fx#v1.0.2"
```

Start `claude` or run `/reload-plugins` in an open session. Type `megacook` in the main prompt and pause for a moment. Use `/xqc-fx words` to browse all 413 triggers.

### Upgrade from v1.0.0 or v1.0.1

Those versions can appear active while Claude Code rejects their animation frames. If you installed an older tag, replace the pinned marketplace and run `/reload-plugins` in any open session.

```sh
claude plugin marketplace remove xqc-fx
claude plugin install xqc-fx --marketplace "TheRealRajdeep/xqc-fx#v1.0.2"
```

### Try it for one session

To try a local copy, run these commands from the folder where you want the checkout.

```sh
git clone --depth 1 --branch v1.0.2 https://github.com/TheRealRajdeep/xqc-fx.git
claude --plugin-dir ./xqc-fx
```

If you already have the packaged ZIP, run `claude --plugin-dir ./xqc-fx.zip` from its download folder.

## Typing effects

| Try typing | What happens |
| --- | --- |
| `megacook`, `let claude cook`, `hypercook` | Heat rolls across the text or flares from the center. |
| `swarm it`, `mass swarming`, `hyper swarm` | Blue pointers converge. |
| `zerg it`, `mass zerg` | Purple bugs scuttle in. |
| `yoink`, `observe`, `enhance` | A hook pulls a diamond in, an eye scans, or gold stars sparkle. |
| `lock it in`, `show proof` | A target snaps shut or a check mark appears. |
| `gauntlet loop`, `hill climb loop` | A ring spins or a staircase climbs. |
| `ayo`, `you're fired`, `promoted` | A quick reaction, ejection or promotion plays. |

**22 effects** cover the full list. Matching ignores case and accepts variations in spacing, hyphens and apostrophes. A new match takes over from the previous one. For a paste, the matcher looks near the end and picks the last matching phrase, preferring the longest match at that position. Slash commands and drafts starting with `!` skip matching.

The mod uses Claude Code's prompt decorations. A burst lasts about 0.8 seconds. At the end of a draft, temporary symbols appear beside the word. Inside a sentence, only the letters light up so the rest of the line stays in place. Your draft, cursor and submitted text stay intact. The effects run locally without model requests, network calls or prompt storage.

Use `/xqc-fx off` and `/xqc-fx on` for the current session. The mod respects **Reduce motion** in `/config` and skips animation when screen reader mode is on or its status is unavailable. To check that the mod loaded, find `xqc-fx` among active mods in `/plugin`.

## Vocabulary

The original clip shows `ayo`, `megacook`, `swarm it` and `zerg it`. The rest of the vocabulary draws on public caption files, community video indexes and extra typing variants. The transcripts mix speakers and have gaps. The guide links each caption match to its source and labels the extra phrases. [Original clip](https://x.com/0xCagin/status/2136632089198174325) · [All phrases and sources](PHRASES.md)

## Development

Add phrases in [the dictionary](hooks/phrases.ts) and animations in [the frame renderer](hooks/effects.ts). Update the phrase guide when changing the dictionary. Run Claude Code's validator and tests from the repository root.

```sh
claude plugin validate .claude-plugin/plugin.json --strict
claude plugin validate .claude-plugin/marketplace.json --strict
claude plugin test .
```

The tests use Claude Code's mock composer and clock to check matching, prompt integrity, animation timing, cancellation, accessibility and commands. [Claude Code mods](https://code.claude.com/docs/en/plugins/mods/overview)

[MIT license](LICENSE)
