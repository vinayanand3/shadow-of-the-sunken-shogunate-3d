# Characters in Blender

Open Ren.blend, Scout.blend, Guard.blend or Pilgrim.blend in Blender 5.3.1 or later. The modeled garments have editable subdivision modifiers and skin weights on the Ren armature. Select the armature in the Outliner and use Pose Mode to inspect the joints. The neutral pose is intentional. Running, jumping, the trailing scarf panels and the HD material overrides are handled by src/village/ren.js.

To regenerate both the source and game asset from the project root on macOS, run the following command. This overwrites both files. Save any manual edits separately first.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python tools/ren3d/build.py
```

The default profile builds Ren. Append `-- Scout`, `-- Guard` or `-- Pilgrim` after `build.py` to regenerate the hooded, armored and robed characters separately. Each profile writes its own editable Blender file and matching lowercase GLB. Run `node tools/rig-check.mjs` to check the 19 required joints and weights of all four exports.

Lumbar and Spine share a pivot to keep the original accessory sockets aligned. HemL and HemR move the split panels. The runtime solves both arms against the Moonfall mesh in the ready pose, during attacks and while guarding. Running and jumping blend out the supporting arm.

The script saves the Blender project before applying subdivision and combining the meshes for the GLB export. When exporting manual changes, preserve bone names, material names and rest axes. Export with skinning enabled and Y up.

## Ren 3.0 study

The [comparison viewer](../../ren.html#compare) places the current player on the left and the study on the right. The campaign continues to load `ren.glb`. Open [Ren3.blend](Ren3.blend) to edit the study. The file opens in a posed A stance. Clear the pose before editing the bind mesh.

Append `-- Ren3` to the Blender command above to rebuild just this version. The builder runs [study.py](study.py) for the new surfaces and writes [ren3.glb](../../src/village/ren3.glb) with the common skeleton and 20 extra finger joints. Digit indices 0 through 4 run from index to little finger, then thumb. The viewer generates material maps in [study-materials.js](../../src/village/study-materials.js) and animates the fingers and cloth at runtime. The Blender scene and GLB contain base materials. The viewer adds the separate Moonfall asset.

## Moonfall

The player-only accessory is in [Moonfall.blend](Moonfall.blend). Export the three named objects with their shared origin intact to [moonfall.glb](../../src/village/moonfall.glb). The game animates the draw, palm target and blade trail in [moonfall.js](../../src/village/moonfall.js). To regenerate both accessory files from the procedural source, use the Blender command above with `tools/ren3d/moon.py` as the script.
