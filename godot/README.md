# Godot check

Imports an exported pack in Godot 4, checks every asset against `pack.json` (footprint, base,
tile span, materials, colliders, lights, animations), rebuilds the showcase layout and saves
`scene.png` from the preview angle.

```sh
rm -rf out/godot-check && cp -R godot out/godot-check && cp -R out/pack/<theme>-<style> out/godot-check/pack
godot --headless --path out/godot-check --import
godot --path out/godot-check     # exit code 1 if any asset fails
```

## Play it

```sh
godot --path out/godot-check play.tscn       # walk the showcase level: WASD or arrows
godot --path out/godot-check playtest.tscn   # exit code 1 if a player would get stuck
```

`playtest.tscn` plays the pack the way a game would:

- **Collisions**: a player-sized walker heads at every asset from the front and from the side.
  Assets with a collider must stop it, assets with `collider: false` must let it through.
  Walkways (bridges, piers) must let it along from the front, up the ramp onto the deck, and
  stop it from the side.
- **Tiles**: a walker crosses a row of every tile; it must not get stuck on a seam or fall.
- **Cost**: the showcase level 3×3 times, animated: objects, draw calls, triangles, CPU and GPU
  render time a frame, and the assets with the most meshes; saved as `level.png`. Reported, not
  judged (it depends on the machine). With `--headless` this part is skipped.
