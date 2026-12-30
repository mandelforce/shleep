# shleep

A narrative engine and the opening night of *shleep*. Stage 1 of the architecture in
"shleep: narrative system architecture" (the design doc).

## Run it

Needs Node.js 20 or newer.

```sh
npm install
npm run dev        # play at http://localhost:5173 (the dev panel is the "dev" button)
npm test           # engine, content and scenario tests
npm run build      # static build in dist/, relative paths, runs from any folder
npm run build:level # the engine and all content as one file for the wide meadow: dist-level/story.js, and the dev menu's compiler: dist-dev/ink.js
npm run level       # tests, then build:level, and copies both into meadow3d/
```

Add `?dev` to the URL of a build to show the dev panel there too.

## Where things are

| Folder | What lives there |
| --- | --- |
| `content/` | Everything a writer edits: characters, events, Ink dialogue, phases, counting nights, flags |
| `src/engine/` | The narrative engine. Pure TypeScript, no React or DOM |
| `src/presentation/` | React views. They only draw what the engine says |
| `src/level/` | The engine without React for the wide meadow (three.js), with the Ink already compiled |
| `tests/` | Unit tests and full playthrough scenarios |

## Writing content

**Dialogue** goes in `content/dialogue/*.ink`. Lines written `Name: text` are spoken by that sheep.
Tags on a line:

| Tag | Effect |
| --- | --- |
| `# address: player` | The sheep speaks straight to the player |
| `# timeout: 20` | The next choice picks its `#default` option after 20 seconds of silence |
| `# anim: earFlick` | Plays an animation on the speaker |
| `# mood: worried` | The speaker's face during this line (evenings at the fence): `happy`, `excited`, `calm`, `worried`, `sad`, `cross`, `skeptical`, `afraid`. Anything else fails `npm test` |
| `# pose: crossed` | The front legs of a sheep that stands on its hind feet, until the next `# pose`: `glass`, `down`, `crossed`, `hip`, `hips`, `together`, `up`, `shrug`, `think`, `wave`; `auto` leaves it to the mood |
| `# fx: name`, `# glitch: 1`, `# skin: game` | Presentation effects |

Mark the silent option with `#default` inside the choice brackets: `* [Keep tapping #default]`.

Functions Ink can call (declared automatically, no `EXTERNAL` lines needed):

| Function | Does |
| --- | --- |
| `get("counters.ignored")` | Read a state value |
| `set_flag("strike", true)` | Set a flag declared in `content/world/flags.json` |
| `inc("ignored", 1)` | Add to a counter declared in `content/world/counters.json` |
| `change_relationship("philosopher", 1)` | Up to ±3 per call |
| `remember("philosopher", "scolded_plea", -1)` | Give a sheep a memory |
| `know("philosopher", "player_listened", true)` | Record what a sheep knows or believes |
| `set_refusing("dreamer", true)` | A sheep refuses to jump the fence |
| `set_count_target(12)` | How many sheep must be counted tonight |
| `trigger_event("event_id")` | Ask the director to play an event next |
| `add_dream_ingredient("tentacle")` | Feed tonight's dream (used from stage 4) |

Ink variables (`VAR ignored = 0`) are filled from game state before each conversation through
`inkBindings` in the character files. Ink can't change them directly; it uses the functions.

**Events** go in `content/events/*.json`. Each lists the triggers it listens to (`phaseEnter`,
`countBeat`, `refusal`, `conversationEnd`, ...), its conditions, priority, content (an Ink knot or a
command) and effects. Essential events (`"essential": true` or `mandatory_story`) are never left to
chance; optional ones at the same priority are picked by `weight`.

All content is checked at startup. Broken references, unknown condition or effect types, missing
knots and Ink errors are listed on screen with the file, and the game doesn't start until they're fixed.

**Side trips.** A location with `"anytime": true` can be visited in every phase, even while counting:
`goTo` plays the event that lists `arrive` as a trigger and names that `location`. The day and night cycle
doesn't move. An event marked `"leavable": true` can be broken off with `leaveConversation`; what happened
so far stays, but the event's `effects` are not applied.

## The evenings at the fence (wide meadow)

The meadow opens with `content/dialogue/fence.ink`: the start screens, the sheep's words, how many sheep it takes and the order of the
scenes. It reads like a play; its head explains the speakers, tags and scene names. The scenes themselves are drawn in
`meadow3d/level/story.js` (`SCENES`). After a change, the same commands as for the deep wood below.

## The deep wood (wide meadow)

The walk behind the bluebell path runs on this engine. `content/dialogue/deepwood.ink` holds every word,
question and the order of the scenes; its head lists the scene names and tags. The scenes themselves are drawn in
`meadow3d/level/deep/deep.js` (`SCENES`). After changing any content:

```sh
npm run level   # tests, builds, and copies the result into meadow3d/
```

Two tags are only used there: `# hold: 2` (seconds a line stays) and `# gap: 0.7` (the words fade, then it stays quiet).
