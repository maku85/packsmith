# Builds the pack's showcase level from pack.json, as a game would: one instance per placement,
# each with its own collider, light and looping animation.
class_name Level

static func meta() -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string("res://pack/pack.json"))

static func scenes(m: Dictionary) -> Dictionary:
	var out := {}
	for p in m.layout:
		if not out.has(p.file): out[p.file] = load("res://pack/%s.glb" % p.file)
	return out

## The 10×10 layout with its centre at `origin`.
static func build(parent: Node3D, m: Dictionary, s: Dictionary, origin := Vector3.ZERO) -> void:
	for p in m.layout:
		var inst: Node3D = s[p.file].instantiate()
		inst.position = origin + Vector3(p.cell[0] - 4.5, p.get("y", 0.0), p.cell[1] - 4.5)
		inst.rotation.y = p.rot
		parent.add_child(inst)
		# every copy moves, out of step with its neighbours (Godot imports idle-loop as idle); tiles
		# in step, so the waves of neighbouring water tiles meet
		var tile: bool = asset_of(m, p.file).kind == "tile"
		for player: AnimationPlayer in inst.find_children("*", "AnimationPlayer", true, false):
			if player.has_animation("idle"):
				player.play("idle")
				if not tile: player.seek(randf() * player.current_animation_length)

## Which asset a file is: "house-2" is a variant of "house".
static func asset_of(m: Dictionary, file: String) -> Dictionary:
	for a in m.assets:
		for v in int(a.variants):
			if file == (a.name if v == 0 else "%s-%d" % [a.name, v + 1]): return a
	return {}

## The centre of a land tile cell with no piece within 1.2 m, nearest the middle: where to start.
static func free_spot(m: Dictionary) -> Vector3:
	var pieces := []
	for p in m.layout:
		if asset_of(m, p.file).kind != "tile": pieces.append(Vector2(p.cell[0], p.cell[1]))
	var best := Vector3.ZERO
	var best_d := INF
	for p in m.layout:
		if asset_of(m, p.file).kind != "tile" or p.file.contains("water") or p.file.contains("shore"): continue
		var c := Vector2(p.cell[0], p.cell[1])
		if pieces.any(func(q: Vector2) -> bool: return q.distance_to(c) < 1.2): continue
		var d := c.distance_to(Vector2(4.5, 4.5))
		if d < best_d:
			best_d = d
			best = Vector3(c.x - 4.5, 0, c.y - 4.5)
	return best

static func lights(parent: Node3D, background: String) -> void:
	var sun := DirectionalLight3D.new()
	sun.shadow_enabled = true
	parent.add_child(sun)
	sun.look_at_from_position(Vector3(-9, 14.4, 7.2), Vector3.ZERO)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color(background)
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color(1, 1, 1)
	env.environment.ambient_light_energy = 0.6
	# a sky only for reflections, the background stays flat: without it metal and glossy roles
	# (a style's materials) mirror the background colour and read dark
	env.environment.sky = Sky.new()
	env.environment.sky.sky_material = ProceduralSkyMaterial.new()
	env.environment.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	parent.add_child(env)

## Orthographic camera from the previews' angle, framing `size` metres.
static func camera(parent: Node3D, size: float) -> Camera3D:
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = size
	cam.far = 300
	parent.add_child(cam)
	return cam
