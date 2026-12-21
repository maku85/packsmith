# Loads every .glb of the pack, checks size, base, tile span, materials, lights and animations against pack.json,
# rebuilds the showcase layout and saves a screenshot from the preview's camera angle.
extends Node3D

const TOL := 0.25 + 0.02

func meshes(n: Node, out: Array) -> Array:
	if n is MeshInstance3D: out.append(n)
	for c in n.get_children(): meshes(c, out)
	return out

# Measured on the vertices: a rotated part's own box overstates its size by up to √2.
func bounds(root: Node3D) -> AABB:
	var box := AABB()
	var first := true
	for m in meshes(root, []):
		for s in m.mesh.get_surface_count():
			for p in m.mesh.surface_get_arrays(s)[Mesh.ARRAY_VERTEX]:
				var q: Vector3 = m.global_transform * p
				box = AABB(q, Vector3.ZERO) if first else box.expand(q)
				first = false
	return box

func tris(root: Node) -> int:
	var t := 0
	for m in meshes(root, []):
		for s in m.mesh.get_surface_count():
			var a: Array = m.mesh.surface_get_arrays(s)
			t += (a[Mesh.ARRAY_INDEX].size() if a[Mesh.ARRAY_INDEX] else a[Mesh.ARRAY_VERTEX].size()) / 3
	return t

func _ready() -> void:
	var meta: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://pack/pack.json"))
	var scenes := {}
	var bad := 0
	var files := []
	for a in meta.assets:
		for v in int(a.variants):
			files.append([a, a.name if v == 0 else "%s-%d" % [a.name, v + 1]])
	for f in files:
		var a: Dictionary = f[0]
		var file: String = f[1]
		var ps: PackedScene = load("res://pack/%s.glb" % file)
		if ps == null:
			print("FAIL %s: not imported" % file); bad += 1; continue
		scenes[file] = ps
		var inst: Node3D = ps.instantiate()
		add_child(inst)
		var b := bounds(inst)
		var mats := {}
		for m in meshes(inst, []):
			for s in m.mesh.get_surface_count():
				var mat = m.mesh.surface_get_material(s)
				mats[mat.resource_name if mat else "NONE"] = true
		var issues := []
		if b.size.x > a.footprint[0] + TOL or b.size.z > a.footprint[1] + TOL: issues.append("size %.2fx%.2f vs %s" % [b.size.x, b.size.z, a.footprint])
		if a.kind != "tile" and absf(b.position.y - a.base) > 0.03: issues.append("base %.3f vs %s" % [b.position.y, a.base])
		if a.kind == "tile" and (absf(b.position.x + 0.5) > 0.011 or absf(b.end.x - 0.5) > 0.011 or absf(b.position.z + 0.5) > 0.011 or absf(b.end.z - 0.5) > 0.011): issues.append("tile span x %.3f..%.3f z %.3f..%.3f" % [b.position.x, b.end.x, b.position.z, b.end.z])
		if mats.has("NONE"): issues.append("missing material")
		var shapes := inst.find_children("*", "CollisionShape3D", true, false)
		var col := "no collider"
		if not shapes.is_empty():
			var cs: CollisionShape3D = shapes[0]
			var bs = cs.shape.size if cs.shape is BoxShape3D else Vector3.ZERO
			col = "%s %.2fx%.2fx%.2f in %s" % [cs.shape.get_class(), bs.x, bs.y, bs.z, cs.get_parent().get_class()]
			# a declared collider stands on the base centre; the default one is the asset's bounds
			# a tile's tops out at the walking surface, y = 0, water too
			var top := 0.0 if a.kind == "tile" else b.end.y
			if a.collider is Array and a.collider[0] is Dictionary:
				# a list of boxes (a walkway's deck, ramps, rails): one shape each
				if shapes.size() != a.collider.size(): issues.append("colliders: %d of %d" % [shapes.size(), a.collider.size()])
			else:
				var want: Vector3 = Vector3(0, a.base + a.collider[1] / 2.0, 0) if a.collider is Array else Vector3(b.get_center().x, (b.position.y + top) / 2, b.get_center().z)
				if cs.global_position.distance_to(want) > 0.1:
					issues.append("collider off centre: %s vs %s" % [cs.global_position, want])
		# a `dynamic` asset is a rigid body a player can push, any other stands still
		var body := shapes[0].get_parent().get_class() if not shapes.is_empty() else ""
		var wants_body := "RigidBody3D" if a.get("dynamic", false) else "StaticBody3D"
		if body and body != wants_body: issues.append("%s, wants %s" % [body, wants_body])
		var kinds := {"box": "BoxShape3D", "cylinder": "CylinderShape3D", "capsule": "CapsuleShape3D", "sphere": "SphereShape3D", "hull": "ConvexPolygonShape3D"}
		if not shapes.is_empty() and not (a.collider is Array and a.collider[0] is Dictionary):
			var want_shape: String = kinds[a.get("shape", "box")]
			if shapes[0].shape.get_class() != want_shape: issues.append("%s, wants %s" % [shapes[0].shape.get_class(), want_shape])
		# a light source ships its light, a moving asset its looping animation
		var lights := inst.find_children("*", "OmniLight3D", true, false)
		if bool(a.get("light", false)) == lights.is_empty():
			issues.append("light: %d found" % lights.size())
		var players := inst.find_children("*", "AnimationPlayer", true, false)
		var anim = a.get("animation")
		if anim != null and not (f[1] in a.get("still", [])):
			anim = String(anim).trim_suffix("-loop") # Godot drops the suffix when it sets the loop
			if players.is_empty() or not players[0].has_animation(anim):
				issues.append("no animation %s" % anim)
			elif players[0].get_animation(anim).loop_mode == Animation.LOOP_NONE:
				issues.append("animation %s does not loop" % anim)
		var wants_collider: bool = not (a.collider is bool and a.collider == false)
		if wants_collider == shapes.is_empty():
			issues.append("collider: %s" % col)
		print("%s %s\t%d tris\t%.2fx%.2fx%.2f m\tmin y %.3f\t%s\t%s" % ["OK  " if issues.is_empty() else "FAIL", file, tris(inst), b.size.x, b.size.y, b.size.z, b.position.y, col, ",".join(issues) if issues else ",".join(mats.keys())])
		if not issues.is_empty(): bad += 1
		inst.free()
	print("assets: %d, files: %d, failing: %d" % [meta.assets.size(), files.size(), bad])

	for p in meta.layout:
		var inst: Node3D = scenes[p.file].instantiate()
		inst.position = Vector3(p.cell[0] - 4.5, p.get("y", 0.0), p.cell[1] - 4.5)
		inst.rotation.y = p.rot
		add_child(inst)
	if DisplayServer.get_name() == "headless":
		print("scene: layout rebuilt; screenshot skipped in headless mode")
		get_tree().quit(1 if bad else 0)
		return
	var sun := DirectionalLight3D.new()
	sun.shadow_enabled = true
	add_child(sun)
	sun.look_at_from_position(Vector3(-9, 14.4, 7.2), Vector3.ZERO)
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color(meta.background)
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color(1, 1, 1)
	env.environment.ambient_light_energy = 0.6
	add_child(env)
	var cam := Camera3D.new()
	cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	cam.size = 10.8
	cam.far = 200
	add_child(cam)
	var c := Vector3(0, 0.6, 0)
	cam.look_at_from_position(c + Vector3(1, 0.85, 1).normalized() * 50, c)
	for i in 10: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("res://scene.png")
	get_tree().quit(1 if bad else 0)
