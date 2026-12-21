# Godot check

## Automated verification

After exporting a pack with `node scripts/export.mjs <style> <theme>`, run:

```sh
node scripts/verify-godot.mjs <style> <theme>
```

For example, `node scripts/verify-godot.mjs sunbaked oasis` imports the pack in a temporary
Godot project, checks every asset and rebuilds the layout, then runs the collision and tile
playtest. It prints each command's output and exits with an error code if a check fails or
times out. The temporary project is removed after the run. Use `--keep` to retain it for
inspection, or `--godot /path/to/godot` or `GODOT=/path/to/godot` if Godot is not on `PATH`.
This needs Godot 4.8 or newer.

The headless asset check validates the files and rebuilds the layout without waiting for a
rendered frame. It skips only the visual screenshot. Run `godot --path <project>` in a desktop
session to save and inspect `scene.png`.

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
