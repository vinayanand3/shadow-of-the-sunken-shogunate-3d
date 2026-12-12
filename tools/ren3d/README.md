# Ren in Blender

Open Ren.blend in Blender 5.3.1 or later. The modeled garments have editable subdivision modifiers and skin weights on the Ren armature. Select the armature in the Outliner and use Pose Mode to inspect the joints. The neutral pose is intentional. Running, jumping, the trailing scarf panels and the HD material overrides are handled by src/village/ren.js.

To regenerate both the source and game asset from the project root on macOS, run the following command. This overwrites both files. Save any manual edits separately first.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python tools/ren3d/build.py
```

The script saves the Blender project before applying subdivision and combining the meshes for the GLB export. When exporting manual changes, preserve bone names, material names and rest axes. Export with skinning enabled and Y up.

## Moonfall

The player-only accessory is in [Moonfall.blend](Moonfall.blend). Export the three named objects with their shared origin intact to [moonfall.glb](../../src/village/moonfall.glb). The game animates the draw, palm target and blade trail in [moonfall.js](../../src/village/moonfall.js). To regenerate both accessory files from the procedural source, use the Blender command above with `tools/ren3d/moon.py` as the script.
