# Shadow of the Sunken Shogunate 3D

**v0.1.0 · Sunken Village** is a standalone third-person exploration prototype built with Three.js and Blender. Guide Ren through a flooded village at night and restore its three temple bells.

## Play locally

From the repository root, run `python3 tools/serve.py` and open [Sunken Village](http://127.0.0.1:8000/) in a WebGL 2 browser. The game includes its runtime dependencies, character model and HD artwork. No package installation or build step is required.

Cross Bellbridge and look for the gold marker. Ring the bell in the central courtyard, then follow the side bridges to Blossom Court and Lantern Pier. Jump or dash just before each broken span. The red bar shows when dash is ready. Falling in the water returns you to dry ground. Progress resets on replay or reload.

| Action | Desktop | Touch |
|---|---|---|
| Move | WASD | Left stick |
| Look | Drag or left/right arrows | Drag outside the controls |
| Zoom | Wheel or trackpad scroll | — |
| Jump | Space | Jump |
| Dash | Shift | Dash |
| Ring a bell | E nearby | Ring |
| Pause | Esc | Ⅱ |

## Project files

- [Game and camera](src/village/game.js) handle movement, checkpoints and the bell quest.
- [Village](src/village/village.js) and [weather](src/village/weather.js) build the scenery, moonlight, rain and water reflections.
- [HD assets](src/assets/) include the painted materials used by the [atlas loader](src/village/hd.js).
- [Ren](src/village/ren.js) loads the rigged GLB and animates the joints and scarf. The [Blender source and build instructions](tools/ren3d/) are included for editing.
- Three.js r170, GLTFLoader and BufferGeometryUtils are bundled under [their MIT license](src/village/vendor/LICENSE).

The playable area covers the bridges and courtyards. Houses and the distant shrine are scenery. Combat, enemies and the other regions are outside this prototype. The [original 2D HD game](https://github.com/vinayanand3/shadow-of-the-sunken-shogunate) is maintained separately.
