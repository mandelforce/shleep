# The level (meadow3d/)

`level.html` is the game: one wide night landscape in three.js (r188, in `vendor/`, MIT), without a build. How to serve, change, bake and check it: [the README above](../README.md).

## level/ by subject

| What | Files |
| --- | --- |
| The level itself | `level.js` builds it and draws each frame. Its methods live in `camera.js`, `tiles.js` (loading and dropping tiles), `heaven.js` (sky, moon, clouds, mist), `scenery.js` (what stands on the ground; `geese.js` crosses the sky), `flock.js` (sheep), `visits.js` (taps, ways in and out) and `gifts.js` (hats and scarves) |
| Places and measures | `plan.js`, `bounds.js`, `climbplan.js`, `homeplan.js`, `airplan.js`, `wilds.js` |
| Rooms | `hollow.js` (the cave), `rooms.js` (mill, lighthouse), `shoproom.js` (Naptime), `air.js` (over the clouds), `deep/` (the dark walk; `deepdoor.js` fetches it only when somebody goes near) |
| Sound | `audio.js` (the one way out), `loops.js` (wind, waves, crickets: painted into buffers once), `sound.js` (what is heard where, and every short sound), `deep/sound.js` |
| Counting and sleep | `flock.js` `tell()` counts a sheep, `tricks.js` has what it does then (a wiggle, and depending on where it is counted a somersault, once unlocked (`keep.cape`) a flight with a cape, a roll ...), `sleep.js` turns that into heavy eyes, `sound.js` plays the next bar of the lullaby |
| The story | every word and the order of things stand in the ink script `../shleep/content/dialogue/fence.ink` (after a change: `cd ../shleep && npm test && npm run build:level && cp dist-level/story.js ../meadow3d/level/deep/story.js`); `story.js` has the scenes the script calls by name (`yield 2` waits two seconds), `title.js` shows its App lines as the start screen. After every night a day goes by (`day.js`: sun, moon, and the app waiting to be opened); its messages are the `day_1` … `day_4` knots at the end of the script, `?day=1` … `?day=4` shows them. The page opens with it and shows only the fence; `?round=1`, `2` or `3` starts with that evening, `?world=1` opens the whole world, `?dream=1` goes straight into the first dream, `?dream=mist` into the second, `?dream=ball` into the third |
| The search | evening 4 has a file of its own, `level/search.js`, fetched when it is near. `roam` is how far the player may look about (null: not at all), `eye` where the view goes by itself; a choice written `(Name)` in the script is a sheep to tap |
| The bubbles | evening 5 is `level/bubbles.js`, on top of `search.js`: the koi blows pictures (`PICTURE`, drawn on 240 x 240; a tapped bubble bursts and comes again), then the laps at the fence (`lap()`, `sneak()`: over it, round, back through the gate; `GAP`, `RUN`, `TIPTOE` set the pace). All taps of this evening go to `poke()` |
| The page's side | `level.html` (view, buttons), `title.js` (title screen, name, welcome; the moon's arc behind it), `titlesheep.js` (the live 3D sheep on every page of it: leaping, lying or napping; its hat can be pulled off), `ui.js` (first tap for the sound, bag), `talk.js` (words as in a comic: a sheep speaks in a bubble, `M.talk.say(sheep, text)`, whispered or shouted if need be; the player answers with the bubbles of `M.talk.ask(choices, done)`) |
| Mouths | `speech.js` turns a line into a moving mouth: which sounds (from the spelling), how long, which words are stressed, and the feeling of each sentence (from its words and marks, `# shout`, `# whisper`, or `# mood: worried` in the script). `../sheepmouth.js` draws it on the flat and on the 3D sheep; from afar it opens a little wider. `sheep.q.speak(speech(text))`, `sheep.q.bleat()` for a mere baa. `ODD` holds words that are spoken differently from how they are spelled, `FEEL` how words feel. For recorded voices later: `speech(text, { within: length, fill: true })`, and ask `at()` with the place where the recording plays |
| Faces and front legs | also in `speech.js`: `MOODS` (`# mood: skeptical`) is the whole face for one line, `POSES` (`# pose: crossed`) what the front legs of a standing sheep (`StandingSheep`) do until the next `# pose`. Without a pose the mood brings its own. `sheeplife.js` lets one turn softly into the other. A new one is one line there, and its name in `shleep/src/engine/validation/validateContent.ts` |
| What stays until tomorrow | `keep.js` (localStorage `shleep`: name, bag, who wears what, the shop's hats) |
| Painters | `painters/`: only for baking (`tools/bake-level.mjs`), the game never loads them. Files that hold both a painter and its measures (`cave.js`, `crag.js`, `props.js` ...) stay in `level/` |

## Sleep

`M.sleep.s` runs from 0 (awake) to 1 (asleep); whatever changes with tiredness reads it: light, lids, the herd lying down, sounds, the pace of the sheep that jump.
It takes `M.sleep.need` sheep (10 for now; the player is never told and sees no numbers: they count in their mind). Each plays one bar of a lullaby (Brahms, 1868); `barOf()` in `sound.js` shortens or lengthens the song so that the last sheep always gets the last bar. Without counting it wears off. While the eyes are shut the world is not drawn at all.

## Dreams

`# fx: dream` in the script, before `# fx: sleep`, lets the player dream once the eyes are shut (`dream.js`; then it is dark until a tap). What every dream needs (the clouds, the sleepy eye) is in `slumber.js`; how the child draws (wax on rough paper, people, sheep, letters) is in `crayon.js`, for both dreams. It is a small 3D scene of its own, seen through a hole in the clouds (`rim()`, the vignette of the dream). The first one is about work, and it is the player's own: their name is on the desk and on the papers.
It is calm until the player takes the chair (`sit()`; after `ALONE` seconds it comes by itself). Then it goes on as in the evening: sheep jump, the player taps (`count()`). But each brings a sheet, every tap stamps it DONE, and for one that is done two more come (`WAVES`). Who does not tap sees the hand do it alone. The last sheet is a child's drawing (`drawing()`), and it is always stamped LATER. Nobody says what that means; the drawing is meant to come back on the last night, and then nobody stamps it.
`heat` rises with the sheets, and with it the towers, the pace of the clock, the colour of the sky. `TOWERS` says where the paper stands, `SEATS` where the sheep with the nightcap looks out. The picture frame lies on its face; touched, it stands up for a moment, and the photo should become clearer from dream to dream (`photo()`). Everything can be touched; it never wakes the player. Its sounds are at the end of `sound.js`, all behind one low-pass.

The second one, `# fx: dream mist` (`dreammist.js`), is hardly a dream yet: `THINGS` from home drift by out of focus (`PAINT` paints them); a touch makes one almost sharp, then it slips away. The `ROUND` glow between them is each time something else, at last the ball of the third dream. Then a sheep in the mist, from behind; a bell, and it walks on. The next dream's module needs a class called `Dream`; `Level.startDream` knows the files.

The third one, `# fx: dream ball` (`dreamball.js`), is the night after evening 3. There nobody counts: the player says good night, and `Sleep.fall()` shuts the eyes (`nodOff()` in `story.js`). The sixth evening is not written; until then evening 5 comes again (`LAST`). It is the child's drawing come alive: the three of them play ball. A tap when the ring closes round the ball catches it, otherwise it drops and is picked up; nobody can lose. `THROWS` is who throws to whom. The last throw does not come down again. In the dark the ball comes back, turns grey, turns into the moon, and the kraken's own arms (`Arm`, `ARMS`, `idle` in `kraken.js`) reach round it (`REACH`); the picture is cut off before they have it. `DARK … OVER` are the moments of that, in seconds after the ball has gone missing.

The fourth one, `# fx: dream train` (`dreamtrain.js`), is the way home after evening 4. The same house comes past three times (`PASS`: when, and how near); what the display says and when is `SAYS` and `LINES`; what happens after the train has stopped is timed by `OPEN` … `OVER`. A tap on the STOP button (or the space bar) gets an answer, a tap on a sheep makes it look up, and nothing has to be done. `?dream=train` shows it.

The fifth one, `# fx: dream bubble` (`dreambubble.js`), is the night after the koi, without a word. Sheep, the koi, clocks, letters and phones float up in bubbles (`ORDER`, `KIND`), more and faster; a tap bursts one, and what was in it falls. At `DAY` the child's family comes in a bubble of its own: burst, it is back after `AWAY` seconds; left alone, it comes near and the rest drifts off. After `STAY` seconds the player's own bubble is seen from outside, and an arm of the kraken bursts it (`EDGE` … `OVER`, `outside()`; its shape is `bend()`). `?dream=bubble` shows it.

## Gifts

A gift is a name: `hat:ember`, `hat:plum:stars`, `scarf:moss` (what, cloth, pattern; cloths and patterns in `hats.js`). `gifts.js` makes the picture and hangs it on the sheep's head.
Sheep are remembered as `h<n>` (the herd, in the order of `scenery.js`), `j<n>` (those that jump) and `c` (the one that climbs): adding a sheep in the middle of the list moves the hats, so add at the end.

`archive/` holds the scenes that came before.
