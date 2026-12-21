# Walk around the pack's showcase level: WASD or arrows, camera from the previews' angle.
# Up on the keyboard walks toward the top of the screen; fall off the edge and you start again.
extends Node3D

const VIEW := Vector3(1, 0.85, 1) # the previews look from +x/+z

var player: Walker
var cam: Camera3D
var start: Vector3

func _ready() -> void:
	var m := Level.meta()
	Level.build(self, m, Level.scenes(m))
	Level.lights(self, m.background)
	cam = Level.camera(self, 6.0)
	start = Level.free_spot(m) + Vector3(0, 0.6, 0)
	player = Walker.new()
	add_child(player)
	player.position = start

func _physics_process(_delta: float) -> void:
	var up := Input.is_physical_key_pressed(KEY_W) or Input.is_physical_key_pressed(KEY_UP)
	var down := Input.is_physical_key_pressed(KEY_S) or Input.is_physical_key_pressed(KEY_DOWN)
	var left := Input.is_physical_key_pressed(KEY_A) or Input.is_physical_key_pressed(KEY_LEFT)
	var right := Input.is_physical_key_pressed(KEY_D) or Input.is_physical_key_pressed(KEY_RIGHT)
	# screen up is world -x-z, screen right is +x-z
	var f := Vector3(-1, 0, -1).normalized()
	var r := Vector3(1, 0, -1).normalized()
	player.wish = f * (float(up) - float(down)) + r * (float(right) - float(left))
	if player.position.y < -3: player.position = start
	cam.look_at_from_position(player.position + VIEW.normalized() * 50, player.position)
