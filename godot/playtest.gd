# Plays the pack the way a game would and reports what a player would hit:
#   1. collisions: a walker heads straight at each asset from the front and from the side; it must
#      be stopped by every asset with a collider and walk through every asset without one. A
#      walkway (bridge, pier) is walked end to end from the front, up its ramp and over its deck;
#      a platform (landing pad, stage) from the front and from the side.
#   2. tiles: a walker crosses a row of every tile, back to back; it must not get stuck on a seam
#      or fall through a gap.
#   3. cost: the showcase level 3×3 times (900 cells, as a small game level), animated, with the
#      draw calls, objects and CPU/GPU render time it takes. Reported, not judged: it depends on the machine.
# Exit code 1 if 1 or 2 fails. Needs a window for 3 (headless skips it).
extends Node3D

const LANE := 4.0   # metres between test lanes, so walkers never meet
const RUN := 2.5    # each walker starts this far from the asset's centre
const SECONDS := 3.0

var bad := 0

func floor_body(size: Vector3, at: Vector3) -> void:
	var body := StaticBody3D.new()
	var col := CollisionShape3D.new()
	col.shape = BoxShape3D.new()
	col.shape.size = size
	body.add_child(col)
	body.position = at - Vector3(0, size.y / 2, 0)
	add_child(body)

## Run every walker for SECONDS of physics frames; returns the highest each one's feet got.
func walk(walkers: Array) -> Dictionary:
	var top := {}
	for i in int(SECONDS * Engine.physics_ticks_per_second):
		await get_tree().physics_frame
		for w: Walker in walkers: top[w] = maxf(top.get(w, -INF), w.position.y - Walker.HEIGHT / 2)
	return top

# Whether the declared collider boxes cross the walker's line through the centre (x = 0 from the
# front, z = 0 from the side): a gateway's two pillars leave a passage open, a wall does not.
func covers(a: Dictionary, side: int) -> bool:
	if not (a.collider is Array and a.collider[0] is Dictionary): return true
	var axis := 0 if side == 0 else 2
	for c in a.collider:
		if not c.has("size"): return true # a hull of the whole asset
		if c.at[1] - c.size[1] / 2.0 > Walker.HEIGHT: continue # overhead: a raised floor, a lintel
		var at: float = c.get("at", [0, 0, 0])[axis]
		if absf(at) - c.size[axis] / 2.0 < Walker.RADIUS: return true
	return false

func _ready() -> void:
	var m := Level.meta()
	var files := []
	for a in m.assets:
		for v in int(a.variants):
			files.append([a, a.name if v == 0 else "%s-%d" % [a.name, v + 1]])

	# 1. collisions, all lanes at once
	var runs := []
	var i := 0
	var props := files.filter(func(f): return f[0].kind != "tile")
	floor_body(Vector3(props.size() * LANE + 10, 1, 2 * LANE + 10), Vector3(props.size() * LANE / 2, 0, LANE / 2))
	for f in props:
		var a: Dictionary = f[0]
		var blocks: bool = not (a.collider is bool and a.collider == false)
		for side in 2:
			var centre := Vector3(i * LANE, 0, side * LANE)
			var inst: Node3D = load("res://pack/%s.glb" % f[1]).instantiate()
			inst.position = centre
			add_child(inst)
			# from the front (+z) toward -z, then from the side (+x) toward -x
			var dir := Vector3(0, 0, -1) if side == 0 else Vector3(-1, 0, 0)
			var w := Walker.new()
			add_child(w)
			w.position = centre - dir * RUN + Vector3(0, Walker.HEIGHT / 2 + 0.05, 0)
			w.wish = dir
			# a walkway lets you along it (front) and keeps you off it from the side; a platform lets
			# you on from both
			var stops := blocks and not (bool(a.get("walkway", false)) and (side == 0 or bool(a.get("platform", false)))) and covers(a, side)
			# the deck's top: the highest floor of a walkway's collider list (its ramps are lower)
			var deck := 0.0
			if not stops and a.get("walkway", false):
				for c in a.collider:
					if c.get("walk", false): deck = maxf(deck, c.at[1] + c.size[1] / 2.0)
			runs.append([f[1], stops, centre, dir, w, ["front", "side"][side], deck, inst])
		i += 1
	var top := await walk(runs.map(func(r): return r[4]))
	for r in runs:
		var w: Walker = r[4]
		var past: float = (w.position - r[2]).dot(r[3]) # > 0: beyond the asset's centre
		var issue := ""
		# a `dynamic` asset gives way: it must be pushed along, ahead of the walker
		var pushed := r[7].find_children("*", "RigidBody3D", true, false) as Array
		if not pushed.is_empty():
			var moved: Vector3 = pushed[0].global_position - r[2]
			past -= moved.dot(r[3])
			if moved.length() < 0.1: issue = "does not move when pushed (too heavy?)"
			elif pushed[0].global_position.y < -0.5: issue = "fell through the floor when pushed"
		# pushed aside, the walker slid round a round or slanted shape; straight on, nothing stopped it
		var aside: float = ((w.position - r[2]) * (Vector3.ONE - r[3].abs()) * Vector3(1, 0, 1)).length()
		if r[1] and past > 0 and aside < 0.1: issue = "walks through it (collider missing or too small)"
		elif not r[1] and past < RUN * 0.5: issue = "blocks the way, but it should let the player through"
		if r[6] > 0 and top[w] < r[6] - 0.03: issue = "passed without getting onto the deck (%.2f m, feet at most %.2f)" % [r[6], top[w]]
		if w.position.y < -0.5: issue = "fell through the floor"
		if issue:
			bad += 1
			print("FAIL collision %s from the %s: %s" % [r[0], r[5], issue])
	print("collisions: %d runs, %d failing" % [runs.size(), bad])
	for r in runs: r[4].queue_free()

	# 2. tiles: a row of every tile, crossed along +x
	var before := bad
	var tiles := files.filter(func(f): return f[0].kind == "tile")
	var row := Vector3(0, 0, -3 * LANE)
	for t in tiles.size():
		var inst: Node3D = load("res://pack/%s.glb" % tiles[t][1]).instantiate()
		inst.position = row + Vector3(t, 0, 0)
		add_child(inst)
	var walker := Walker.new()
	add_child(walker)
	walker.position = row + Vector3(0, Walker.HEIGHT / 2 + 0.1, 0)
	walker.wish = Vector3(1, 0, 0)
	var need := (tiles.size() - 1) / Walker.SPEED + 1.0
	var lowest := INF
	for f in int(need * Engine.physics_ticks_per_second):
		await get_tree().physics_frame
		if walker.position.x - row.x >= tiles.size() - 1: walker.wish = Vector3.ZERO # stop on the last tile
		lowest = minf(lowest, walker.position.y - Walker.HEIGHT / 2)
	var reached := walker.position.x - row.x
	if reached < tiles.size() - 1.2:
		bad += 1
		print("FAIL tiles: stuck at %.2f m, on %s" % [reached, tiles[clampi(roundi(reached), 0, tiles.size() - 1)][1]])
	if lowest < -0.3:
		bad += 1
		print("FAIL tiles: fell to y %.2f" % lowest)
	print("tiles: %d crossed in a row, %s" % [tiles.size(), "ok" if bad == before else "failing"])
	walker.queue_free()

	# 3. cost of a level
	if DisplayServer.get_name() != "headless":
		for c in get_children(): c.queue_free()
		await get_tree().process_frame
		var s := Level.scenes(m)
		var placed := 0
		for x in 3: for z in 3:
			Level.build(self, m, s, Vector3((x - 1) * 10, 0, (z - 1) * 10))
			placed += m.layout.size()
		Level.lights(self, m.background)
		var cam := Level.camera(self, 32.0)
		cam.look_at_from_position(Vector3(1, 0.85, 1).normalized() * 80, Vector3.ZERO)
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
		Engine.max_fps = 0
		# the window's refresh caps the frame rate, so measure the work of a frame, not the wait
		var vp := get_viewport().get_viewport_rid()
		RenderingServer.viewport_set_measure_render_time(vp, true)
		for f in 30: await RenderingServer.frame_post_draw
		var cpu := 0.0
		var gpu := 0.0
		var frames := 120
		for f in frames:
			await RenderingServer.frame_post_draw
			cpu += RenderingServer.viewport_get_measured_render_time_cpu(vp) + RenderingServer.get_frame_setup_time_cpu()
			gpu += RenderingServer.viewport_get_measured_render_time_gpu(vp)
		cpu /= frames
		gpu /= frames
		var calls := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
		var objects := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_OBJECTS_IN_FRAME)
		var prims := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)
		print("level: %d pieces, %d objects, %d draw calls, %d triangles, render %.1f ms CPU, %.1f ms GPU a frame (16.7 ms = 60 fps)" % [placed, objects, calls, prims, cpu, gpu])
		# the pieces that cost the most draw calls: one mesh each, one call each (and more for shadows)
		var parts := []
		for f in files:
			var inst: Node3D = load("res://pack/%s.glb" % f[1]).instantiate()
			parts.append([inst.find_children("*", "MeshInstance3D", true, false).size(), f[1]])
			inst.free()
		parts.sort_custom(func(p, q): return p[0] > q[0])
		print("meshes per asset, most first: %s" % ", ".join(parts.slice(0, 6).map(func(p): return "%s %d" % [p[1], p[0]])))
		get_viewport().get_texture().get_image().save_png("res://level.png")
	get_tree().quit(1 if bad else 0)
