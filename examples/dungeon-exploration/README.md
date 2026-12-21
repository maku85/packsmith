# The Sunken Reliquary

An explorable dungeon built by assembling Packsmith assets in Godot. The entrance, guardroom,
crypt and vaulted reliquary connect in a loop. The demo focuses on exploring the level and
seeing how individual modules fit together in a game scene.

![The vaulted reliquary in Lanternstone](reliquary.jpg)

## Play

Open [project.godot](project.godot) in Godot 4.8. Once Godot finishes importing the included
GLBs, press **F5**.

- **WASD** or **arrow keys** to move, **mouse** to look
- **Shift** to move faster
- **1** for Lanternstone, **2** for Rimestone. The palette changes in place.
- **R** to return to the entrance
- **Esc** to release the mouse. Click the view to recapture it.

## Reuse the assets

[assets/](assets/) contains both complete packs, each with a `pack.json` manifest listing
the models, dimensions, variants and colliders. Each GLB can be imported individually.
The example packs use [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
The demo code uses [MIT](../../LICENSE).

[The dungeon generator](../../themes/dungeon-masonry.js) defines the shapes and materials.
[Lanternstone](../../styles/lanternstone.json) and [Rimestone](../../styles/rimestone.json)
define the two looks. [world.gd](world.gd) places the exported modules, adds lights and
handles exploration.

To regenerate the GLBs and manifests, run these commands from the Packsmith root and replace
the contents of `assets/lanternstone/` and `assets/rimestone/` with the corresponding
exports from `out/pack/`.

```sh
node scripts/export.mjs lanternstone dungeon-masonry
node scripts/export.mjs rimestone dungeon-masonry
```
