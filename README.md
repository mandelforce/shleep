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

## What is where

| Folder | What it holds |
| --- | --- |
| `meadow3d/` | The game level, drawn with three.js (included in `vendor/`). `level.html` is the page, `level/` its code and pictures. |
| `meadow3d/level/deep/` | The dark walk behind the bluebell path. Its text comes from the story engine. |
| `shleep/` | The story engine and all story content (TypeScript, Ink), with tests. See [its README](shleep/README.md). |
| `deep-forest/src/` | The painters of the pictures in `meadow3d/level/deep/art/`. |

`meadow3d/` also holds the earlier scenes (`index.html`, `signature.html`, `wide.html`). The level's three big trees in `treekit/baked/` are baked from `wide.html`.

## Change it

**Story.** Edit `shleep/content/`, then:

```sh
cd shleep
npm install
npm test && npm run build:level
cp dist-level/story.js ../meadow3d/level/deep/story.js
```

**Pictures of the level.** The painters in `meadow3d/level/` are cut into tiles. Serve `meadow3d/` on port 8173, then run this in `meadow3d/`:

```sh
node tools/bake-level.mjs            # everything
node tools/bake-level.mjs main:15-18 # some tiles of one layer
```

**The sheep.** The game draws a flat sheep, cut out of the 3D model `meadow3d/sheep3d.js`, which is only a tool. After changing the model, serve `meadow3d/` on port 8173 and run this in `meadow3d/`:

```sh
node tools/bake-sheep.mjs
```

`http://localhost:8173/tools/sheep.html` shows both side by side in any pose and light. Colours are worked out in `sheep2d.js`, so a change of colour or shading has to be made in both files.

**Pictures of the dark walk.** After changing `meadow3d/level/deep/art/`, run `python3 pack.py` in `meadow3d/level/deep/`.

The scripts in `meadow3d/tools/` and `deep-forest/src/` were written for one machine. They expect Playwright and Chrome at fixed paths, and some of them other ports or folders (`localhost:8190/lvl/m`, `/home/user/...`). Adjust those lines before running them elsewhere.
