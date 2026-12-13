"""Export the room and named cameras for the public browser preview."""
import sys
from pathlib import Path

import bpy

target = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
bpy.context.scene.frame_set(1)
bpy.data.objects["Камера A | прямо"].name = "CameraFront"
bpy.data.objects["Камера B | три четверти"].name = "CameraAngle"
bpy.data.materials["Тёмно-синяя стена"].name = "Backdrop"
bpy.ops.export_scene.gltf(
    filepath=str(target),
    export_format="GLB",
    export_cameras=True,
    export_lights=False,
    export_animations=False,
    export_extras=False,
    export_apply=True,
)
