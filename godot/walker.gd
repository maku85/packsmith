# A player-sized capsule that walks where `wish` points: the keyboard in play.gd, a script in playtest.gd.
# Sized for the packs' scale: doors are ~0.6 m tall, so a person is ~0.9 m.
class_name Walker
extends CharacterBody3D

const HEIGHT := 0.9
const RADIUS := 0.18
const SPEED := 1.6
const PUSH := 400.0 # newtons on a `dynamic` asset it walks into: ~30 kg slides, a heavy one stays

var wish := Vector3.ZERO

func _init() -> void:
	var shape := CapsuleShape3D.new()
	shape.radius = RADIUS
	shape.height = HEIGHT
	var col := CollisionShape3D.new()
	col.shape = shape
	add_child(col)
	var body := MeshInstance3D.new()
	var mesh := CapsuleMesh.new()
	mesh.radius = RADIUS
	mesh.height = HEIGHT
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#e04a3a")
	mesh.material = mat
	body.mesh = mesh
	add_child(body)
	floor_snap_length = 0.1 # stay on the ground over the 5 cm step down to a water tile

func _physics_process(delta: float) -> void:
	var dir := Vector3(wish.x, 0, wish.z).limit_length(1.0)
	velocity.x = dir.x * SPEED
	velocity.z = dir.z * SPEED
	velocity.y = 0.0 if is_on_floor() else velocity.y - 9.8 * delta
	move_and_slide()
	# a CharacterBody3D does not push rigid bodies by itself
	for i in get_slide_collision_count():
		var hit := get_slide_collision(i)
		var body := hit.get_collider() as RigidBody3D
		var away := -hit.get_normal() * Vector3(1, 0, 1)
		if body and body.linear_velocity.dot(away) < SPEED:
			body.apply_impulse(away * PUSH * delta, hit.get_position() - body.global_position)
