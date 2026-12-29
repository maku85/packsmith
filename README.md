# <img src="docs/logo.svg" width="48" align="top" alt=""> packsmith

**Describe a theme to your coding agent, get a coherent, engine-ready 3D asset pack. Swap one
JSON and the whole pack changes style.**

![The same village pack in four styles](docs/hero.gif)

Free asset packs are great until your game needs a lumber camp by an alpine lake, or a desert
oasis at dusk, and every pack you find is medieval, or pastel, or both. packsmith is a skill for
the coding agent you already use: you describe the theme and the look, the agent writes every
asset as code from one style kit, and packsmith renders, checks and exports them as `.glb` files.
It runs on your machine, with your agent and your own subscription: no service, no account, no
image model.

## From a sentence to a pack

This is the prompt behind the lumber camp below, given to an agent that had never seen packsmith
before and only read [SKILL.md](SKILL.md):

> Make a game asset pack for an alpine lakeside lumber camp: a mountain lake with an irregular
> shoreline, log cabins, a sawmill, a jetty, a canoe, stacked logs, pine and birch trees,
> boulders, stumps, a campfire, tiles. Trees, rocks and cabins should come in variants that
> look different. Then make it in two different styles.

![Every asset of the lumber camp pack, with variants](docs/lumbercamp-sheet.png)

What came out: 20 assets and 35 files with variants (tiles, cabins, sawmill, jetty, pines,
birches, boulders, props), a curved lake shore, colliders, and the same theme in two styles the
agent designed itself, a soft one and a low-poly dusk one, without touching the assets in
between. It took the agent about 7 minutes and ~120k tokens, including looking
at its own renders and fixing what looked wrong. Every file passed the automatic checks and the
import check in Godot 4. The pictures show the theme as it is now: as the kit grew, it got burning
fires, chimney smoke, grass tufts and dead trees.

![The lumber camp in the agent's two styles](docs/lumbercamp-styles.png)

## From a photo to a pack

The request can be an image too: *"make me an asset pack from this image"*, with a photo, where it
was taken, the detail level and "two styles, one close to the photo". Again the agent had only read the skill:

![The photo, and the pack's scene in its two styles](docs/lofoten-from-photo.jpg)

It keeps what makes the place (the row of red gables, the piles, the picket screens going green
at the tide line) and adds what a level needs and the photo does not show: steps, a jetty, boats, a
fish rack. It is not a 3D copy: no reflections, no sky. We then edited the result by hand: a
missing rail added, a mountain that did not work removed.

Photo by [Daniel Diemer](https://unsplash.com/photos/a-bunch-of-houses-that-are-in-the-water-HL388rMwI5M)
on Unsplash, under the [Unsplash License](https://unsplash.com/license): this repository's MIT and
CC0 licences do not cover it.

## An explorable dungeon in Godot

![A first-person view of the vaulted reliquary, built from Packsmith assets](examples/dungeon-exploration/reliquary.jpg)

[The Sunken Reliquary](examples/dungeon-exploration/) is a standalone Godot 4.8 example.
Walk through four connected rooms and switch between two palettes in the same level. Packsmith
generated the architecture, furniture and small decorations, and Godot assembles the modules,
lights the rooms and handles first-person movement.

The project includes **100 distinct models** and **107 GLBs per palette**, including variants.
Open `examples/dungeon-exploration/project.godot` in Godot and press **F5**.

## The other examples

![Six scenes: a pirate cove, a seaside city by day and by night, a desert oasis, an outpost in space, a fantasy glade](docs/themes.jpg)

| Theme | Styles | |
|---|---|---|
| `pirates` | tortuga, kraken | a cove with a ship, a pier and a watchtower |
| `oasis` | saffron, mirage, sunbaked, violet-dusk | the original desert trading post and a second market layout with a caravan gate and lanterns |
| `scifi` | redshift | an outpost on a rust-red planet |
| `fantasy` | storybook, moonlit | a wizard's tower by an enchanted glade |
| `boulevard` | sunbleach, neontide | a sunny, slightly seedy seaside city: streets, a motel, cars |
| `lumbercamp` | edelweiss, woodcut | the alpine lake above |
| `lofoten` | vinterlys, polarnatt, havslitt | the fishing village above; `havslitt` is the same place old and mossy, its paint peeling |
| `office` | officeink, afterhours | an open-plan office: desks with lit screens and lamps, booths, a meeting corner, a kitchen, a lounge |
| `village` | meadow, ember, frost, toybox | a riverside village: timber-framed houses, a watchtower, a gate over the road, a bridge; the reference theme the skill points agents to |

All but `village` started as one request to an agent; some were improved later.

## Use it with your agent

packsmith needs an agent that can read files and run shell commands on your machine, because it
renders with headless Chrome and exports with Node. Tested with **Claude Code** and **Codex**.
Other coding agents with terminal access can use the same `SKILL.md` instructions. A chat window without a terminal (claude.ai,
chatgpt.com) cannot run it.

1. Clone this repo into your agent's skills folder, e.g. `~/.claude/skills/packsmith`
   (or anywhere, and tell your agent to read `SKILL.md`).
2. Ask for a pack: *"a desert oasis trading post, warm and rounded, then a dusk low-poly version"*,
   or give it a sketch, a photo or concept art you may use.
3. The agent writes `themes/<theme>.js` and `styles/<style>.json`, looks at the sheet and the
   scene it renders, fixes what is off, and exports to `out/pack/<theme>-<style>/`.

Needs Node 22 or later and Chrome or Chromium (found on its own on macOS, Linux and Windows;
`CHROME=/path/to/chrome` to pick another). three.js, three-mesh-bvh, simplex-noise and Manifold (the
geometry library behind Blender's booleans, as WebAssembly) load from a CDN by default.
[Godot 4](https://godotengine.org) is optional, to check and walk a pack.

Run `node scripts/dependencies.mjs` once while connected to cache the pinned browser libraries
under `out/deps/`. The local studio and command-line scripts use the matching cache automatically.
Set `PACKSMITH_OFFLINE=1` to require the cache and report a missing cache before opening Chrome.
When the viewer pins new library versions, run the cache command again while connected.

### Export smoke test

The [coastal tide station fixtures](test/fixtures/) exercise both full-pack and selective
export. Run `node --test test/export-smoke.test.js` to verify them locally.

## What you get

- **Coherent**: every asset is built from the same style kit, so they share one palette, one
  shape language and one scale.
- **Parametric**: the style is a JSON file (palette, roundness, facets, chunkiness, wobble, roof
  pitch, baked shading). Write a second one and the whole pack regenerates in it.
- **Alive in the file**: plants sway, boats bob, flags swing, waves roll, rivers run downstream, fires burn and
  chimneys smoke in one looping animation, and lamps, torches and fires carry a point light, all
  exported in the `.glb`.
- **Toon, if you want it**: a `toon` key in the style makes the pack cel-shaded, with flat light
  and shadow bands and an ink outline, both in the `.glb` (unlit materials and outline geometry), not
  a shader your engine has to supply.
- **Textures, if you want them**: a `texture` key adds procedural wood, shingle, stone, ground and
  metal textures with normal maps, as small JPEGs inside each `.glb`.
- **Peeling paint, if you want it**: a `wear` key lets the paint flake off the wooden buildings of a
  theme, with another palette colour showing underneath.
- **Shaded in the file**: contact shadows, light from above and colour variation are baked into
  vertex colours, so the assets look the same in your engine as in the preview.
- **Engine-ready**: metres on a 1 m grid, origin at the base centre, front facing +z, footprints
  checked, floating things set into the water, triangle budgets. No textures unless the style asks for them:
  colours are in the vertices and materials. Checked by importing in Godot ([godot/](godot/)); other engines read the
  same standard glTF but are untested.
- **Physics**: a collider on each asset that should stop a player (box, cylinder, capsule, sphere or
  convex hull; ramps and decks on bridges and piers), and crates, barrels and the like as bodies a
  player can push. Godot 4 imports them on its own; engines without the glTF `OMI_physics`
  extensions ignore them.
- **Light to draw**: the still parts of each colour are joined into one mesh, and so are the grass
  tufts of a tile. `--parts` keeps them separate and named, to move them one by one.
- **Level-ready**: shore tiles that turn a block of water cells into a curved pond or coast, bank
  tiles for a straight river, and
  seeded variants (`cabin`, `cabin-2`, `cabin-3`) so a level does not repeat the same tree.
- `pack.json` with each asset's footprint, base, collider and variants, and a showcase layout.

## The studio: restyle a pack in the browser

**[Open the studio](https://maku85.github.io/packsmith/)**: pick one of the example themes, move
the knobs, download the `.glb` files. It restyles existing themes; new themes come from your agent.

![The studio: knobs on the left, the pack on the right](docs/studio.png)

Every knob (roundness, facets, chunkiness, hand-made wobble, roof pitch, contact shadows, light from above, colour variation, hue, saturation and brightness of the whole palette, each colour)
changes the whole pack at once (colours and shading instantly), the panel shows what it costs in triangles against the budgets, and the link keeps your edits so you can share a style. The scene
is live: drag to orbit, scroll or pinch to zoom, run the day and night cycle, and watch the trees
sway, the boats bob and the flags swing: that motion is in the files, as a looping animation
Godot imports on its own, and lamps, torches and fires carry a real light. Press the walker
button and walk the scene with WASD or the arrows, stopped by the same colliders the files carry
(`godot/playtest.tscn` checks them in Godot itself). Found a
style you like? Download its JSON, save it as `styles/<name>.json`, then run
`node scripts/export.mjs <name> <theme>` to rebuild the pack from the terminal. The file keeps the
theme's optional `design` key and stores hue, saturation and brightness adjustments as final
palette colours, so the palette is not tuned twice.

## Ready-made packs

The example packs are in the [releases](https://github.com/maku85/packsmith/releases) as zips,
CC0: use them for anything, no credit needed.

## By hand

```sh
node scripts/serve.mjs                                           # → http://localhost:4500/ (the studio)
node scripts/check.mjs meadow village                            # sheet + triangles against budgets (per asset, showcase scene), rule errors and warnings
node scripts/capture.mjs meadow wide 'theme=village'             # sheet of every asset → out/meadow-wide-theme-village.png
node scripts/capture.mjs meadow wide 'theme=village&view=scene'  # the assets assembled into a scene
node scripts/capture.mjs meadow wide 'theme=village&view=asset&asset=house-2'  # one asset close up, front and back
node scripts/export.mjs meadow village                           # → out/pack/village-meadow/*.glb + pack.json
node scripts/export.mjs meadow village --parts                   # the same, every part its own named mesh, to move one by one
node scripts/export.mjs meadow village --asset house-2 --asset barrel  # → out/selection/village-meadow/
node scripts/release.mjs                                         # every example pack as a zip → out/release/
node --test "test/**/*.test.js"
```

Repeat `--asset` for each GLB stem you want. `house` selects `house.glb` and `house-2` selects
`house-2.glb`. Each successful run replaces the previous selection for that theme and style
and writes a `selection.json` file list. The full pack remains in `out/pack/`.

## License

Code: [MIT](LICENSE). The packs you generate are yours; the example packs are released as
[CC0](https://creativecommons.org/publicdomain/zero/1.0/). The photo in
`docs/lofoten-from-photo.jpg` is neither: see [its credit](#from-a-photo-to-a-pack).
