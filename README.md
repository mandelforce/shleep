<img src="meadow3d/logo/logo.png" width="180" alt="A drowsy sheep with a blue nightcap jumps over a fence in front of the moon">

# shleep

If you can't sleep, just count the sheep.

shleep is an interactive story that starts out as a sleep aid. The sheep jump the fence, you count them, and then something in the bay takes one.

## Play it

There is nothing to install or build. Serve the folder and open the level:

```sh
cd meadow3d
python3 -m http.server 8173
```

Then open <http://localhost:8173/level.html>. It needs a browser with WebGL; opening the file directly without a server doesn't work.

`?view=kraken|bay|fence|pond|oak|village|wood|clearing|stream|all` starts somewhere else.

The game opens with a title screen in the night sky. The first time it asks for a name (kept in your browser only) and says a few words about sleep and counting sheep; later it greets you by name. The texts are in `meadow3d/level/title.js`. `?open=0` skips it.

Tap each sheep as it jumps (or press the space bar) to count it. Every one plays the next bar of a lullaby and makes your eyes heavier; after a while they fall shut. The first night brings a dream about work; what is in it can be touched. Many show a trick when they are counted. Which one depends on where you catch them; there is a perfect moment. A tap wakes you up.

On the high mountain is a shop, Naptime. Tap a hat or the folded scarves, take what the shopkeeper tries on, and give it to a sheep outside. It wears it from then on, also tomorrow (kept in your browser).

All sound is made in the code. It begins with the first tap.

## What is where

| Folder | What it holds |
| --- | --- |
| `meadow3d/` | The game level, drawn with three.js (included in `vendor/`). `level.html` is the page, `level/` its code and pictures. |
| `meadow3d/level/deep/` | The dark walk behind the bluebell path. Its text comes from the story engine. |
| `shleep/` | The story engine and all story content (TypeScript, Ink), with tests. See [its README](shleep/README.md). |
| `deep-forest/src/` | The painters of the pictures in `meadow3d/level/deep/art/`. |

`meadow3d/archive/` holds the earlier scenes. The level's three big trees in `treekit/baked/` are baked from its `wide.html`. [meadow3d/README.md](meadow3d/README.md) says which file does what.

## Change it

**Story.** Edit `shleep/content/`, then:

```sh
cd shleep
npm install
npm run level   # tests the script and builds it into the game
```

**Dialogue, from within the game.** Open `level.html?dev=1` once on your device to unlock the dev menu (`?dev=0` locks it again). Then press and hold anywhere for two seconds (or press the `` ` `` key) to open it. It goes to any evening, scene or line, shows the script as Ink and as a tree, and copies the state of the game. Tap a line to change it, hold it to play from there; or hold what somebody says in the game to change just that line. A line can get a condition (“Only if”), an answer can be remembered and asked for on a later evening, and every line can carry a note for Claude. “What if” has switches for everything the story remembers, so that a scene can be played as if it had happened. Changes are checked at once and stay in your browser; "Copy for Claude" under Edits puts them on the clipboard as a patch with instructions, to be pasted into a Claude session that commits them. Once they are published, they disappear from the menu. `level.html?at=fence:142` opens the game at a line of `fence.ink`.

**Pictures of the level.** The painters in `meadow3d/level/painters/` are cut into tiles. Run this in `meadow3d/` (needs Playwright; `CHROME=/path/to/chrome` uses a browser of your own):

```sh
node tools/bake-level.mjs            # everything
node tools/bake-level.mjs main:15-18 # some tiles of one layer
```

**The sheep.** The game draws a flat sheep, cut out of the 3D model `meadow3d/sheep3d.js`, which is only a tool. After changing the model, serve `meadow3d/` on port 8173 and run this in `meadow3d/`:

```sh
node tools/bake-sheep.mjs
```

`http://localhost:8173/tools/sheep.html` shows both side by side in any pose and light. Colours are worked out in `sheep2d.js`, so a change of colour or shading has to be made in both files.

**The logo.** `node tools/bake-logo.mjs` in `meadow3d/` cuts it from the same sheep and the same hat (`tools/logo.html`) into `logo/`.

**Checking the level.** In `meadow3d/`, `node tools/check.mjs` opens 23 views, compares them with the pictures in `tools/check/` and holds the scene to a budget (draws, triangles, picture memory, download). After a change that is meant to be seen, look at `tools/check/out/`, then run it with `--update`. `npm run lint` (after `npm install`) finds names that don't exist. GitHub runs the lint, the build and the story tests on every push, but not the picture check.

**A smaller version for publishing.** In `meadow3d/`, `npm install && npm run build` writes `dist/`: the level in a few code files instead of about ninety. While working, `level.html` runs without it. `ROOT=dist node tools/check.mjs` checks the built one.

**Pictures of the dark walk.** After changing `meadow3d/level/deep/art/`, run `python3 pack.py` in `meadow3d/level/deep/`.

The scripts in `meadow3d/tools/` and `deep-forest/src/` were written for one machine. They expect Playwright and Chrome at fixed paths, and some of them other ports or folders (`localhost:8190/lvl/m`, `/home/user/...`). Adjust those lines before running them elsewhere.
