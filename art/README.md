# Art

Generated sprites for Purrrfect Crime go here. The full spec (sizes, facing directions, animation lists)
is in [§12.1 of the design doc](../docs/GAME_DESIGN.md#121-generated-sprites-what-to-produce).

## Quick spec

- 2:1 isometric. Floor tiles 128 × 64 px; full walls 128 × 192 px.
- Characters about 96 px tall on a 128 × 128 canvas, feet at the bottom center.
- Transparent PNG, no baked-in shadows, neutral night lighting from the top left.
- Characters in 4 facing directions: `ne`, `se`, `sw`, `nw`.
- Name files `group_name_direction_animation_frame.png`, for example `leo_se_walk_03.png`.

Don't worry if your files don't follow the naming yet; upload them as they are and they'll be sorted and
renamed when they're wired into the game.

## Folders

```
art/characters/   Leo, the guards (bulldogs), rivals, NightClaw, narrator
art/tiles/        floors and walls, by district
art/props/        display cases, plinths, paintings, furniture
art/loot/         item icons, in-world sprites, newspaper photos
art/security/     cameras, lasers, plates, panels, vault doors
art/screens/      city map, lair stages, newspaper, letters, ending art
art/models/       3D models (.glb), rendered into sprites
```

## Uploading

The web uploader takes at most 100 files at a time, and 25 MB per file. For a big set:

- **Zip it.** Put the files in a few zips of up to 25 MB each and upload the zips; they'll be unpacked into
  the folders above. Open a folder first (for example `art/models/`) so the files land there.
- At the bottom of the upload page, choose **Commit directly to the main branch**. The other option makes a
  side branch and a pull request, and nothing reaches the game until that's merged.
- For hundreds of files, GitHub Desktop (or `git push`) has no file-count limit, and allows up to 100 MB per file.

`art/models/` holds 3D models (`.glb`). `node tools/bake.mjs [name ...]` renders each one from the game's
camera at eight turns, with an ink outline, into a sprite strip in `art/sprites/` (plus `manifest.json`).
Per-model settings (size, wall or floor, which way is the front) are in `tools/bake/catalog.json`; the
props the game uses, and which district gets what, are listed in `src/render/props.ts`.

The characters are paintings in the style of the title art (`keyart.webp`). Their side views
(`anim_<name>_a.webp`, facing left) are cut into pieces that move by `python3 tools/puppets/make.py [name ...]`
(it needs `pip install opencv-python-headless pillow`), into `art/sprites/puppets/`. The joints and outlines
are in `tools/puppets/rigs.py`; after changing a painting, check them there.
Their backs (`back_<name>.webp`) are painted by `python3 tools/puppets/backs.py [name ...]` (it needs `skia-python`);
to replace one with your own, draw the head and body only, over the side view, and run `make.py` again.

`node tools/prep-art.mjs` prepares the rest: loot pictures (`loot_*.webp`) into `art/sprites/loot/`, floor and
wall textures into `art/sprites/tex/` at 256 × 256 (which heist uses which is in `src/render/surfaces.ts`), and
the paintings for the menus and the story into `art/sprites/pics/`. `node tools/prep-art.mjs pics` does only
the paintings.

`tools/plates/loot.py` and `tools/plates/props.py` (Blender, `pip install bpy`) model the loot and a few props
(slot machines, theater seats, kennels) and render them. `python3 tools/puppets/canvases.py` then paints the
cast into the framed pictures among the loot, from their own paintings.

Every piece of loot without a painted picture gets a simple drawing made from its name (`src/ui/lootIcons.ts`).
To replace one, upload a picture named as [LOOT_LIST.md](LOOT_LIST.md) says (`loot_<name>.webp` or `.png`).
