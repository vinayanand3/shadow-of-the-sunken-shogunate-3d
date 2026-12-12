# Shadow of the Sunken Shogunate 3D

**[Play the campaign on GitHub Pages](https://vinayanand3.github.io/shadow-of-the-sunken-shogunate-3d/)** in a WebGL 2 browser.

[Inspect Ren in 3D](https://vinayanand3.github.io/shadow-of-the-sunken-shogunate-3d/ren.html) or [compare the previous Ren with the playable Ren 3.0](https://vinayanand3.github.io/shadow-of-the-sunken-shogunate-3d/ren.html#compare) from the front, back or profile. Both models share the same camera and animation controls. Drag to turn him and scroll to zoom.

One year after the flood, Ren returns to ring the bells that never warned the valley. This standalone Three.js adaptation of the [HD game](https://github.com/vinayanand3/shadow-of-the-sunken-shogunate) condenses its locations into five connected chapters. Each has three bells and a guardian. Recover all twelve Drowned Letters for an additional epilogue.

| Chapter | Route |
| --- | --- |
| Sunken Village | Cross Bellbridge, then jump the gaps on the two side bridges. |
| Bamboo Mist Gorge | Jump again in the air to scale the terraces. |
| Crimson Lantern District | Use the gold rings to travel between roofs. |
| Flooded Catacombs | Mist Step lets you cross the flooded floor. |
| Sky Pagoda | Combine jumps and grapples to reach the summit. |

## Controls

| Action | Keyboard and mouse |
|---|---|
| Move and look | WASD, drag or left/right arrows, scroll to zoom |
| Jump and dash | Space, Shift |
| Ring, read, grapple or travel | E |
| Draw or sheathe Moonfall | F or the touch button |
| Chain strikes | Hold J |
| Parry | K when the warning changes from gold to red |
| Shadow burst | Q with half a blue bar |
| Toggle stealth | C |
| Travel map | M |
| Pause, journal, assist and sound | Esc |

Ren draws automatically when you attack or parry. Gold trails mark his swings, and guardian attacks leave orange trails. A gold strip shows recent damage. The thin bar below a guardian’s health counts down the stun after a parry. Enable reduced motion in your operating system to reduce camera effects.

Touch controls include a left stick, camera drag and action buttons. Rest unseen away from lights to recover health. Every three letters raise maximum health. Assist makes parries easier and reduces guardian damage.

Progress saves in this browser on this site. Use the map to revisit unlocked regions from their entrances. Starting a new journey replaces your save after confirmation.

## Graphics

The game uses moving lights and animated gold arcs for Ren’s attacks. Desktop browsers with floating-point render targets add HDR bloom. Touch-first devices and browsers without that support use the lighter direct rendering path. Both paths retain the combat lighting, trails and impact timing.

## Run locally

Run `python3 tools/serve.py` from the project root and open [localhost](http://127.0.0.1:8000/). The repository includes the runtime, models and artwork. GitHub Pages serves the root of main directly.

Run `node tools/rig-check.mjs` to check all character skins and joints. Run `node tools/campaign-check.mjs` with Node 24 to simulate the complete route, including traversal, bells, letters and duels.

## Project files

- [Campaign](src/village/campaign.js), [journey](src/village/journey.js) and [combat](src/village/combat.js) define progression and encounters.
- [World](src/village/village.js), [weather](src/village/weather.js) and [HD artwork](src/assets/) supply the scenery and lighting.
- [Ren](src/village/ren.js) and [actors](src/village/actors.js) use four distinct Blender models with a shared skeleton layout. The [Blender source and build instructions](tools/ren3d/) are included.
- Three.js r170 and its bundled utilities are distributed under the [MIT license](src/village/vendor/LICENSE).
