extends Node3D

const STYLES := ["lanternstone", "rimestone"]
const START := Vector3(1.0, 0.04, 3.0)
const ROOMS := [
	Rect2i(0, 0, 7, 7), Rect2i(11, 0, 7, 7),
	Rect2i(11, 11, 7, 7), Rect2i(0, 11, 7, 7),
]
const PASSAGES := [
	Rect2i(7, 2, 4, 3), Rect2i(13, 7, 3, 4),
	Rect2i(7, 13, 4, 3), Rect2i(2, 7, 3, 4),
]
const ROOM_NAMES := ["Ingresso", "Corpo di guardia", "Cripta", "Reliquiario"]
const FLOOR_VARIANTS := ["tile-floor", "tile-floor-2", "tile-floor-3"]
const EDGES := [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]
var floor_cells: Dictionary = {}
var environment: Environment
var camera: Camera3D
var last_room := ""
var style_index := 0
var level_root: Node3D
var player: CharacterBody3D
var status_label: Label


func _ready() -> void:
	_make_environment()
	_make_player()
	_make_hud()
	_rebuild_level()
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_ESCAPE:
			Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		elif event.keycode == KEY_R:
			_reset_player()
		elif event.keycode == KEY_1:
			_set_style(0)
		elif event.keycode == KEY_2:
			_set_style(1)
	elif event is InputEventMouseButton and event.pressed:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	elif event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		player.rotate_y(-event.relative.x * 0.0025)
		camera.rotate_x(-event.relative.y * 0.0025)
		camera.rotation.x = clampf(camera.rotation.x, deg_to_rad(-82), deg_to_rad(82))


func _physics_process(delta: float) -> void:
	var movement := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	if Input.mouse_mode != Input.MOUSE_MODE_CAPTURED:
		movement = Vector2.ZERO
	var direction := player.basis * Vector3(movement.x, 0.0, movement.y)
	var speed := 4.0 if Input.is_key_pressed(KEY_SHIFT) else 2.65
	player.velocity.x = move_toward(player.velocity.x, direction.x * speed, 18.0 * delta)
	player.velocity.z = move_toward(player.velocity.z, direction.z * speed, 18.0 * delta)
	player.velocity.y = -1.0 if player.is_on_floor() else player.velocity.y - 20.0 * delta
	player.move_and_slide()
	if player.position.y < -2.0:
		_reset_player()
	var room := "Passaggio"
	var cell := Vector2i(roundi(player.position.x), roundi(player.position.z))
	for index in ROOMS.size():
		if ROOMS[index].has_point(cell):
			room = ROOM_NAMES[index]
			break
	if room != last_room:
		last_room = room
		_update_hud()


func _reset_player() -> void:
	player.position = START
	player.rotation.y = -PI * 0.5
	camera.rotation.x = -0.035
	player.velocity = Vector3.ZERO


func _make_environment() -> void:
	environment = Environment.new()
	environment.background_mode = Environment.BG_COLOR
	environment.background_color = Color("10121a")
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_energy = 0.34
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	var world_environment := WorldEnvironment.new()
	world_environment.environment = environment
	add_child(world_environment)


func _make_player() -> void:
	for action in ["move_forward", "move_back", "move_left", "move_right"]:
		if not InputMap.has_action(action):
			InputMap.add_action(action)
	_add_key("move_forward", KEY_W)
	_add_key("move_forward", KEY_UP)
	_add_key("move_back", KEY_S)
	_add_key("move_back", KEY_DOWN)
	_add_key("move_left", KEY_A)
	_add_key("move_left", KEY_LEFT)
	_add_key("move_right", KEY_D)
	_add_key("move_right", KEY_RIGHT)
	player = CharacterBody3D.new()
	player.name = "Explorer"
	player.floor_snap_length = 0.18
	var collision := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = 0.29
	capsule.height = 1.72
	collision.position.y = 0.86
	collision.shape = capsule
	player.add_child(collision)
	camera = Camera3D.new()
	camera.name = "Camera3D"
	camera.position.y = 1.55
	camera.fov = 78.0
	camera.near = 0.045
	camera.current = true
	player.add_child(camera)
	add_child(player)
	_reset_player()


func _add_key(action: String, key: Key) -> void:
	var event := InputEventKey.new()
	event.physical_keycode = key
	InputMap.action_add_event(action, event)


func _make_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	status_label = Label.new()
	status_label.position = Vector2(22, 18)
	status_label.add_theme_font_size_override("font_size", 16)
	status_label.add_theme_color_override("font_color", Color("eee7dc"))
	status_label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.9))
	status_label.add_theme_constant_override("shadow_offset_x", 2)
	status_label.add_theme_constant_override("shadow_offset_y", 2)
	layer.add_child(status_label)
	status_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_update_hud()


func _update_hud() -> void:
	status_label.text = "%s  ·  %s\nWASD / frecce   Shift   1 / 2 palette   R ritorna   Esc mouse" % [
		last_room, STYLES[style_index].capitalize()
	]


func _set_style(index: int) -> void:
	if index == style_index:
		return
	style_index = index
	_rebuild_level()
	_update_hud()


func _add_asset(asset_name: String, x: float, z: float, turn := 0.0, height := 0.0, decor := false) -> void:
	var path := "res://assets/%s/%s.glb" % [STYLES[style_index], asset_name]
	var packed := load(path) as PackedScene
	if packed == null:
		push_error("Missing dungeon asset: " + path)
		return
	var instance := packed.instantiate() as Node3D
	instance.position = Vector3(x, height, z)
	instance.rotation.y = turn
	var nodes := instance.find_children("*", "", true, false)
	nodes.push_front(instance)
	for node in nodes:
		if node is Light3D:
			# The demo lights the assembled rooms independently of the asset previews.
			node.visible = false
		elif node is CollisionObject3D and decor:
			node.collision_layer = 0
			node.collision_mask = 0
			if node is RigidBody3D:
				node.freeze = true
		elif node is RigidBody3D:
			node.freeze = true
	level_root.add_child(instance)


func _rebuild_level() -> void:
	if is_instance_valid(level_root):
		remove_child(level_root)
		level_root.queue_free()
	level_root = Node3D.new()
	level_root.name = "DungeonModules"
	add_child(level_root)
	environment.ambient_light_color = Color("b1bec3") if style_index == 0 else Color("a9c5e0")

	floor_cells.clear()
	for area: Rect2i in ROOMS + PASSAGES:
		_add_floor_collision(area)
		for x in range(area.position.x, area.end.x):
			for z in range(area.position.y, area.end.y):
				floor_cells[Vector2i(x, z)] = true

	for cell: Vector2i in floor_cells:
		_add_asset(_floor_asset(cell), cell.x, cell.y, 0.0, 0.0, true)
		if not ROOMS[3].has_point(cell):
			_add_asset("ceiling-flat", cell.x, cell.y, 0.0, 2.67, true)
		for edge: Vector2i in EDGES:
			if floor_cells.has(cell + edge):
				continue
			var center := Vector2(cell) + Vector2(edge) * 0.5
			var wall := "wall-straight"
			if cell in [Vector2i(12, 0), Vector2i(16, 11)] and edge == Vector2i.UP:
				wall = "wall-barred"
			elif cell in [Vector2i(1, 0), Vector2i(5, 17)] and edge.x == 0:
				wall = "wall-niche"
			elif (cell.x + cell.y * 2) % 11 == 0:
				wall = "wall-scarred"
			elif (cell.x + cell.y * 2) % 3 == 0:
				wall = "wall-straight-2"
			_add_asset(wall, center.x, center.y, PI * 0.5 if edge.x else 0.0)

	_dress_ceilings()
	_dress_rooms()
	for p: Vector2 in [Vector2(8.5, 3), Vector2(14, 8.5), Vector2(8.5, 14), Vector2(3, 8.5)]:
		_light(Vector3(p.x, 2.35, p.y), Color("ffbe81"), Color("94b6ed"), 0.75, 4.1)


func _floor_asset(cell: Vector2i) -> String:
	if cell.x == 3 and cell.y >= 11:
		return "tile-rune" if cell.y == 14 else "tile-carpet"
	if cell.x == 14 and cell.y in [8, 10, 12]:
		return "tile-grate"
	if cell.x >= 16 and cell.y >= 15:
		return "tile-moss"
	if (cell.x * 5 + cell.y * 3) % 17 == 0:
		return "tile-cracked"
	return FLOOR_VARIANTS[(cell.x * 5 + cell.y * 7 + cell.x * cell.y) % FLOOR_VARIANTS.size()]


func _add_floor_collision(area: Rect2i) -> void:
	# The visible tiles have relief. A flat slab per room keeps that relief out of the walking surface.
	var body := StaticBody3D.new()
	body.position = Vector3(area.position.x + (area.size.x - 1) * 0.5, -0.1,
		area.position.y + (area.size.y - 1) * 0.5)
	var shape := BoxShape3D.new()
	shape.size = Vector3(area.size.x, 0.2, area.size.y)
	var collider := CollisionShape3D.new()
	collider.shape = shape
	body.add_child(collider)
	level_root.add_child(body)


func _dress_ceilings() -> void:
	for z in range(11, 18):
		var vault := "vault-span" if z % 2 == 0 else "vault-span-2"
		_add_asset(vault, 3.0, z, 0.0, 2.66, true)
	for z in [11.5, 13.5, 15.5, 17.35]:
		_add_asset("vault-rib", 3.0, z, 0.0, 2.63, true)
	_add_asset("vault-end", 3.0, 10.51, 0.0, 2.66, true)
	_add_asset("vault-end", 3.0, 17.49, PI, 2.66, true)
	for z in [7.6, 9.5]:
		_add_asset("ceiling-beam", 3.0, z, 0.0, 2.49, true)
		_add_asset("ceiling-beam", 14.0, z, 0.0, 2.49, true)
	for x in [7.6, 9.5]:
		_add_asset("ceiling-beam", x, 3.0, PI * 0.5, 2.49, true)
		_add_asset("ceiling-beam", x, 14.0, PI * 0.5, 2.49, true)
	for x in [12.5, 15.5]:
		_add_asset("ceiling-beam", x, 1.65, 0.0, 2.50, true)


func _dress_rooms() -> void:
	# Entry: a torch and a bench mark an abandoned rest stop.
	_add_asset("bench", 1.4, 0.35)
	_add_asset("bedroll", 2.9, 0.45)
	_add_asset("sack-pile", 4.0, 0.4)
	_add_asset("chest-open", 0.55, 1.2, PI * 0.5)
	_add_asset("cup-set", 1.4, 0.35, 0.0, 0.46, true)
	_add_asset("supply-tray", 1.28, 1.07, 0.23)
	_add_asset("hanging-lantern", 1.7, 3.0, 0.0, 2.19, true)
	_add_asset("rubble", 0.4, 5.3)
	_add_asset("pillar-broken", 5.8, 5.9)
	_torch(2.0, -0.22, PI)
	_torch(4.0, 6.22, 0.0)
	_light(Vector3(4.8, 2.25, 2.4), Color("e2d4bd"), Color("b4d7ff"), 0.65, 5.0)

	# Guard room: a long working wall and an open path through the room.
	_add_asset("weapon-rack", 12.2, 0.05)
	_add_asset("weapon-rack", 13.35, 0.05)
	_add_asset("workbench", 15.0, 1.05)
	_add_asset("stool-2", 15.3, 1.75)
	_add_asset("flask-rack", 14.6, 1.0, 0.0, 0.91, true)
	_add_asset("chest", 16.8, 0.1)
	_add_asset("crate", 16.8, 3.9)
	_add_asset("crate", 16.75, 3.9, 0.2, 0.52, true)
	_add_asset("barrel", 16.8, 4.6)
	_add_asset("barrel", 16.15, 4.45)
	_add_asset("bookshelf", 17.12, 5.7, -PI * 0.5)
	_add_asset("open-book", 15.3, 1.04, 0.14, 0.91, true)
	_add_asset("oil-lamp", 14.37, 0.81, 0.20, 0.91, true)
	_light(Vector3(14.37, 1.23, 0.81), Color("ffaf77"), Color("ffd2a1"), 0.54, 2.4)
	_add_asset("shield-kite", 11.46, 0.25, PI * 0.5, 0.9, true)
	_add_asset("shackles", 17.22, 2.45, -PI * 0.5, 1.08, true)
	_torch(14.1, -0.22, PI)
	_torch(17.23, 3.0, -PI * 0.5)

	# Crypt: cold light around the remains, warm candlelight on the way out.
	_add_asset("sarcophagus", 15.95, 16.6)
	_add_asset("sarcophagus", 17.0, 14.8, PI * 0.5)
	_add_asset("fragmented-tablet", 16.74, 15.96, -0.5)
	_add_asset("wall-relief", 15.95, 17.22, PI, 1.06, true)
	_add_asset("burial-recess", 11.25, 16.3, PI * 0.5)
	_add_asset("candle-trio", 16.25, 16.64, 0.2, 0.68, true)
	_add_asset("iron-cage", 16.65, 12.1)
	_add_asset("burial-bundle", 16.6, 12.05, 0.4)
	_add_asset("bone-pile", 16.5, 15.6)
	_add_asset("urn", 12.0, 16.4)
	_add_asset("urn-2", 12.6, 16.8)
	_add_asset("amphora", 15.4, 16.7)
	_add_asset("candelabra", 13.55, 16.55)
	_add_asset("candelabra", 14.8, 16.55)
	_add_asset("pillar-square", 12.0, 12.0)
	_light(Vector3(16.3, 2.25, 12.2), Color("9bb2c5"), Color("92c9ff"), 1.1, 5.5, true)
	_light(Vector3(14.2, 1.65, 16.1), Color("ffd2a1"), Color("ffc397"), 1.2, 5.0, true)

	# Reliquary: framed view from the north passage, clear space before the altar.
	_add_asset("altar", 3.0, 16.2)
	_add_asset("reliquary", 3.0, 16.13, 0.0, 0.93, true)
	_add_asset("stone-plinth", 1.0, 15.83)
	_add_asset("offering-tray", 1.0, 15.83, 0.15, 0.47, true)
	_add_asset("incense-burner", 4.0, 16.24)
	_add_asset("wall-relief", 3.0, 17.23, PI, 1.14, true)
	_add_asset("wall-medallion", 3.0, 17.29, PI, 2.78, true)
	_add_asset("cistern", 0.72, 12.65, PI * 0.5)
	_add_asset("pillar-round", 1.5, 16.7)
	_add_asset("pillar-round", 4.5, 16.7)
	_add_asset("banner", 0.75, 16.7)
	_add_asset("banner", 5.25, 16.7, PI)
	_add_asset("crystal", 0.62, 16.18)
	_add_asset("crystal-2", 5.0, 15.7, 0.8)
	_add_asset("brazier", 1.5, 14.8)
	_add_asset("brazier", 4.5, 15.4)
	_light(Vector3(3.0, 2.40, 15.65), Color("f6dbab"), Color("adcfff"), 1.25, 5.5, true)
	_light(Vector3(3.0, 3.62, 16.58), Color("91c5b9"), Color("9cd4ff"), 0.95, 4.0, true)
	_light(Vector3(1.5, 1.25, 14.8), Color("ffa954"), Color("88bbff"), 0.85, 3.5)
	_light(Vector3(4.5, 1.25, 15.4), Color("ffa954"), Color("88bbff"), 0.85, 3.5)

	_dress_details()


func _dress_details() -> void:
	# Entrance supplies and marks left by the former guards.
	_add_asset("rope-coil", 0.41, 2.62, 0.3, 0.04, true)
	_add_asset("supply-tag", 1.12, 1.18, 0.44, 0.04, true)
	_add_asset("chalk-marks", 4.65, 1.67, -0.22, 0.043, true)
	_add_asset("cobweb-corner", 0.17, 0.24, 0.0, 1.88, true)

	# Small tools, records and fittings on and around the workbench.
	_add_asset("tool-roll", 14.43, 1.22, 0.08, 0.91, true)
	_add_asset("tongs", 15.38, 1.28, 0.20, 0.94, true)
	_add_asset("hammer", 14.95, 0.83, -0.30, 0.94, true)
	_add_asset("repair-kit", 16.8, 3.9, 0.2, 1.125, true)
	_add_asset("key-ring", 16.8, 0.10, 0.13, 0.47, true)
	_add_asset("sealed-letter", 14.86, 1.29, -0.15, 0.91, true)
	_add_asset("ink-and-quill", 15.55, 0.77, 0.10, 0.91, true)
	_add_asset("dried-herbs", 17.23, 5.52, -PI * 0.5, 1.98, true)

	# Neglect is concentrated along the edges of the crypt.
	_add_asset("cobweb-corner", 17.25, 16.78, -PI * 0.5, 1.88, true)
	_add_asset("cobweb-drop", 17.20, 11.84, -PI * 0.5, 2.19, true)
	_add_asset("broken-pottery", 12.59, 16.03, -0.64, 0.04, true)
	_add_asset("fallen-masonry", 11.36, 12.48, 0.2, 0.032, true)
	_add_asset("wax-drips", 13.42, 16.19, -0.48, 0.036, true)
	_add_asset("melted-candle", 16.0, 16.79, 0.1, 0.69, true)

	# The offerings belong to the altar and its furnishings.
	_add_asset("coin-scatter", 1.17, 16.33, 0.6, 0.038, true)
	_add_asset("votive-tokens", 2.99, 15.90, 0.12, 0.93, true)
	_add_asset("flower-offering", 3.57, 16.20, -0.11, 0.93, true)
	_add_asset("wax-drips", 4.27, 16.52, 0.2, 0.034, true)


func _torch(x: float, z: float, turn: float) -> void:
	_add_asset("wall-torch", x, z, turn, 1.5, true)
	var offset := Vector3(0, 0, -0.42).rotated(Vector3.UP, turn)
	_light(Vector3(x, 2.20, z) + offset, Color("ffc185"), Color("b4d3ff"), 1.45, 5.5, true)


func _light(at: Vector3, warm: Color, cool: Color, energy: float, reach: float, shadows := false) -> void:
	var light := OmniLight3D.new()
	light.position = at
	light.light_color = warm if style_index == 0 else cool
	light.light_energy = energy * 0.8
	light.omni_range = reach
	light.shadow_enabled = shadows
	level_root.add_child(light)
