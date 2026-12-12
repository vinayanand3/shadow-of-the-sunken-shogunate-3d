# Characters in Blender

Open Ren.blend, Scout.blend, Guard.blend or Pilgrim.blend in Blender 5.3.1 or later. The modeled garments have editable subdivision modifiers and skin weights on the Ren armature. Select the armature in the Outliner and use Pose Mode to inspect the joints. The neutral pose is intentional. Running, jumping, the trailing scarf panels and the HD material overrides are handled by src/village/ren.js.

To regenerate both the source and game asset from the project root on macOS, run the following command. This overwrites both files. Save any manual edits separately first.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python tools/ren3d/build.py
```

The default profile builds the previous Ren for comparison. Append `-- Ren3` for the playable character. Append `-- Scout`, `-- Guard` or `-- Pilgrim` after `build.py` to regenerate the hooded, armored and robed characters separately. Each profile writes its own editable Blender file and matching lowercase GLB. Run `node tools/rig-check.mjs` to check the shared joints and weights of all five exports and the additional finger joints on Ren 3.0.

Lumbar and Spine share a pivot to keep the original accessory sockets aligned. HemL and HemR move the split panels. The runtime solves both arms against the Moonfall mesh in the ready pose, during attacks and while guarding. Running and jumping blend out the supporting arm.

The script saves the Blender project before applying subdivision and combining the meshes for the GLB export. When exporting manual changes, preserve bone names, material names and rest axes. Export with skinning enabled and Y up.

## Playable Ren 3.0

The [comparison viewer](../../ren.html#compare) places the previous Ren on the left and the current player on the right. The campaign loads `ren3.glb`. Open [Ren3.blend](Ren3.blend) to edit the player. The file opens in a posed A stance. Clear the pose before editing the bind mesh.

Append `-- Ren3` to the Blender command above to rebuild just this version. The builder runs [study.py](study.py) for the new surfaces and writes [ren3.glb](../../src/village/ren3.glb) with the common skeleton and 20 extra finger joints. Digit indices 0 through 4 run from index to little finger, then thumb. The game and viewer generate material maps in [study-materials.js](../../src/village/study-materials.js) and animate the fingers and cloth at runtime. The Blender scene and GLB contain base materials. Both add the separate Moonfall asset.

## Moonfall

The player-only accessory is in [Moonfall.blend](Moonfall.blend). Export the three named objects with their shared origin intact to [moonfall.glb](../../src/village/moonfall.glb). The game animates the draw, palm target and blade trail in [moonfall.js](../../src/village/moonfall.js). To regenerate both accessory files from the procedural source, use the Blender command above with `tools/ren3d/moon.py` as the script.
