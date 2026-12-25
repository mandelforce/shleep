# Meadow in three.js (meadow3d/)

Open index.html over http. Same storybook kits as moonlight/, now drawn by three.js (WebGL, r188, vendored in vendor/, MIT).

- layout.js: where things sit (adapted from moonlight/scene.js) + per item depth (parallax), sway (breeze), breathe (sheep);
  mist bands are slotted into the draw order (`at`).
- scene3d.js: Meadow3D. Each kit sprite is baked once to a texture on a flat plane (orthographic camera, scene units,
  height 1000). Shaders: breeze bend (vertex), gentle night grade + moon-facing side, warm pools from up to 24 lights
  (lanterns + fireflies); mist = domain-warped fbm bands; sky gradient + moon halo; twinkling star points; firefly points.
  Clouds drift and dim the moon. Selective bloom: glowing objects are also on layer 1, rendered alone, bloomed, added.
  Final pass: vignette + light grain.
- URL params: seed, phase, mx/my (moon), k, mist, wind, glow (slider values), ff=0, still=<seconds> (no loop, for screenshots).
- lib/ = SNAPSHOT of drawkit kits (copied from moonlight/lib, Dec 21 2026).

## The level's code (level/)
level.js builds the level and draws each frame. Its methods live by subject in camera.js, tiles.js (loading and dropping tiles), heaven.js (sky, moon,
clouds, light on water, mist), scenery.js (what stands on the ground), flock.js (sheep), visits.js (ways in and out) and curtain.js (the clouds between summit and cloud world). level.js joins them.
paints.js and shaders.js hold shaders, feeder.js sends pictures to the graphics card, bounds.js the measures, util.js the small helpers.
The level uses nothing from scene3d.js, pond.js, wilds.js, layout.js or lib/ in this folder: those belong to the earlier scenes.

## Signature scene (signature.html, signature.js)
The night-meadow scene traced from the original painting (snapshot in signature/: scene.js + background.js; scene.js
patched for moon o.outline and extra exports). The painting is one texture (crowns removed) plus a depth map (sky 0,
ground by screen height, trees flat at trunk base) driving haze, parallax and dew. Crowns, sheep (open/blink textures),
daisies, stems, moon, sparkles, dialog are separate planes. Published as its own artifact (signature.html -> index.html).

## Signature trees (Dec 21)
Christian picked mockup D: the signature scene's trees are now drawing-kit trees (refined oak, round tree, side tree),
fitted to the width of the painting's crowns. They come from `treekit/`, a snapshot of `drawkit/` (engine, elements,
kits, trunks, elements/oak.json); re-copy it to pick up later kit changes. Mockups: `mockups/trees.html`.

## Flat sheep (Dec 25)
Every scene now draws the flat sheep (`sheep2d.js`, pictures in `sheep/`), cut out of `sheep3d.js` by `tools/bake-sheep.mjs`; the 3D model is no longer loaded.
Where the notes below say 3D sheep, that is the look it was cut from.

## 3D sheep in the signature scene (Dec 22)
All three sheep and the dialog portrait are the approved 3D sheep in its 2D look, each a tiny bit different (LOOKS in signature.js; options in Sheep3D).
`sheep3d.js` is a COPY of `../sheep3d/sheep.js` (edit there, copy here). `sheeplife.js` (LivingSheep) gives it a life (glances, blinks,
naps, hops, tap to hop) and renders it to a small texture per frame, which signature.js uses as a normal layer. `?sheep=drawn` = the old drawings.
`mendHill` and `mendPeek` in signature.js paints over the old sheep outline on the hill (seen when the sheep hops); it is part of the baked background.
