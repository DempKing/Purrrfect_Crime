# Graph Report - Purrrfect_Crime  (2026-12-24)

## Corpus Check
- 153 files · ~183,078 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 132 file(s) not represented in the graph (top: .glb 120, .woff2 5, (none) 3)

## Summary
- 2289 nodes · 6589 edges · 105 communities (100 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 81 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bd59cd1a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- sight.ts
- Heist App: HUD, Turns & Loot
- Music & Sound
- Controls, Gamepad & Settings
- Floor & Wall Textures
- Walls, Furniture & Props Drawing
- Lair & Progression
- Profile, Saves & Newspaper
- Heist Actions & Level Parsing
- Web Deploy Workflow
- Levels & Districts
- Menus & Story Screens
- Loot Icons
- Heist View & Projection
- Floor Marks & Overlays
- walls.ts
- Portraits & Key Art
- intro.ts
- noticed.ts
- key
- Museum Exhibits
- Browser Playthrough Test
- Character Drawing
- prep-art.mjs
- steps
- solve.ts
- meta/letters.ts
- TypeScript Config
- Sprite Manifest
- package.json
- light.ts
- loot.py
- make.py
- Steam Art Script
- report.ts
- 3D Model Baker Page
- 3D Model Baker
- Prop sprite: classic_laptop
- Prop sprite: ClassicConsole_01
- Prop sprite: coffee_table_round_01
- Steam Screenshot Script
- Build Script
- Prop sprite: CoffeeCart_01
- Prop sprite: concrete_cat_statue
- Prop sprite: concrete_road_barrier
- Prop sprite: covered_car
- Prop sprite: dining_chair_02
- Prop sprite: dining_table
- Prop sprite: drawer_cabinet
- Prop sprite: drill_press_01
- Prop sprite: exterior_aircon_unit
- Prop sprite: fancy_picture_frame_01
- Prop sprite: fancy_picture_frame_02
- Prop sprite: fire_alarm
- Prop sprite: fire_hydrant
- Prop sprite: garden_gnome
- Prop sprite: gothic_coffee_table
- Prop sprite: gothic_statue
- Prop sprite: GothicCabinet_01
- Prop sprite: hand_truck
- Prop sprite: hanging_picture_frame_01
- Prop sprite: horse_statue_01
- Prop sprite: industrial_microscope
- Prop sprite: industrial_pastic_container
- Prop sprite: industrial_storage_cart
- Prop sprite: island_tree_01
- Prop sprite: korean_fire_extinguisher_01
- Prop sprite: lambis_shell
- Prop sprite: Lantern_01
- Prop sprite: lifebuoy
- Prop sprite: lion_head
- Prop sprite: mantel_clock_01
- Prop sprite: marble_bust_01
- Prop sprite: medical_box
- Prop sprite: metal_jerrycan
- Prop sprite: metal_office_desk
- Prop sprite: metal_tool_chest
- Easel
- Prop sprite: Shelf_01
- Prop sprite: Sofa_01
- Prop sprite: Ukulele_01
- Prop sprite: WetFloorSign_01
- Prop sprite: WoodenTable_02
- Test Runner
- Lock Picking Test
- backs.py
- .prettierrc.json
- motion.ts
- lights.ts
- flats.ts
- assets.d.ts
- cast.ts
- movement.test.ts
- poseFor
- puppet.ts
- devDependencies
- scripts
- build
- kennel
- lootPictures.ts
- eslint.config.mjs
- bones
- eslint@9.14.0
- @fontsource/patrick-hand@5.3.0

## God Nodes (most connected - your core abstractions)
1. `project()` - 88 edges
2. `$` - 72 edges
3. `key()` - 68 edges
4. `mat()` - 54 edges
5. `tileNow()` - 47 edges
6. `w` - 45 edges
7. `d` - 45 edges
8. `h` - 45 edges
9. `blob()` - 39 edges
10. `Point` - 38 edges

## Surprising Connections (you probably didn't know these)
- `solve()` --calls--> `actionsHere()`  [EXTRACTED]
  tools/solve.ts → src/core/actions.ts
- `solve()` --calls--> `doAction()`  [EXTRACTED]
  tools/solve.ts → src/core/actions.ts
- `distanceMap()` --calls--> `blocksMove()`  [EXTRACTED]
  tools/solve.ts → src/core/level.ts
- `solve()` --calls--> `blocksMove()`  [EXTRACTED]
  tools/solve.ts → src/core/level.ts
- `solve()` --calls--> `moveAp()`  [EXTRACTED]
  tools/solve.ts → src/core/movement.ts

## Import Cycles
- 2-file cycle: `src/app/between.ts -> src/app/turn.ts -> src/app/between.ts`
- 2-file cycle: `src/app/hud.ts -> src/app/turn.ts -> src/app/hud.ts`
- 2-file cycle: `src/app/notices.ts -> src/app/turn.ts -> src/app/notices.ts`
- 2-file cycle: `src/app/actions.ts -> src/app/hud.ts -> src/app/actions.ts`
- 2-file cycle: `src/app/actions.ts -> src/app/moves.ts -> src/app/actions.ts`
- 2-file cycle: `src/app/camera.ts -> src/app/loot.ts -> src/app/camera.ts`
- 2-file cycle: `src/app/hud.ts -> src/app/loot.ts -> src/app/hud.ts`
- 2-file cycle: `src/app/loot.ts -> src/app/preview.ts -> src/app/loot.ts`
- 2-file cycle: `src/app/moves.ts -> src/app/notices.ts -> src/app/moves.ts`
- 2-file cycle: `src/app/clicks.ts -> src/app/hud.ts -> src/app/clicks.ts`
- 2-file cycle: `src/meta/profile.ts -> src/meta/progression.ts -> src/meta/profile.ts`
- 2-file cycle: `src/core/actions.ts -> src/core/noticed.ts -> src/core/actions.ts`
- 2-file cycle: `src/core/sight.ts -> src/core/state.ts -> src/core/sight.ts`
- 2-file cycle: `src/core/light.ts -> src/core/sight.ts -> src/core/light.ts`
- 3-file cycle: `src/app/between.ts -> src/app/notices.ts -> src/app/turn.ts -> src/app/between.ts`
- 3-file cycle: `src/app/between.ts -> src/app/turn.ts -> src/app/hud.ts -> src/app/between.ts`
- 3-file cycle: `src/app/hud.ts -> src/app/turn.ts -> src/app/loot.ts -> src/app/hud.ts`
- 3-file cycle: `src/app/hud.ts -> src/app/turn.ts -> src/app/notices.ts -> src/app/hud.ts`
- 3-file cycle: `src/app/hud.ts -> src/app/turn.ts -> src/app/restart.ts -> src/app/hud.ts`
- 3-file cycle: `src/app/actions.ts -> src/app/hud.ts -> src/app/clicks.ts -> src/app/actions.ts`

## Communities (105 total, 5 thin omitted)

### Community 0 - "sight.ts"
Cohesion: 0.07
Nodes (45): AbilityInfo, dropLoot(), near4(), near8(), take(), Ability, BARK_RANGE, CAPTAIN_CALL (+37 more)

### Community 1 - "Heist App: HUD, Turns & Loot"
Cohesion: 0.06
Nodes (146): cancelTargeting(), JOB, performAction(), pinsNeeded(), runAbility(), runAction(), startAbility(), leo (+138 more)

### Community 2 - "Music & Sound"
Cohesion: 0.06
Nodes (69): introMusic(), finaleTheme(), HEIST_SCENES, heistTheme(), lairTheme(), menuTheme(), midi(), MUSIC (+61 more)

### Community 3 - "Controls, Gamepad & Settings"
Cohesion: 0.06
Nodes (45): actionForButton(), cleanKeys(), cleanPad(), defaultKeys(), defaultPad(), KEY_ACTIONS, KEY_NAMES, KeyAction (+37 more)

### Community 5 - "Floor & Wall Textures"
Cohesion: 0.04
Nodes (26): AQUA, CARPET, CHECKER, COBBLE, CONCRETE, CREAK, DISTRICT_LOOKS, FILES (+18 more)

### Community 6 - "Walls, Furniture & Props Drawing"
Cohesion: 0.15
Nodes (44): exhibitAt(), tileHash(), sprite(), column(), crate(), crateStack(), desk(), displayCase() (+36 more)

### Community 7 - "Lair & Progression"
Cohesion: 0.10
Nodes (37): collectorWants(), demand(), DOLLARS_PER_CATNIP, priceOf(), attributeCost(), AttributeInfo, attributeInfo(), ATTRIBUTES (+29 more)

### Community 8 - "Profile, Saves & Newspaper"
Cohesion: 0.10
Nodes (25): Exhibit, LootCategory, finalePaper(), HeistFacts, MASTHEAD, money(), Photo, pick() (+17 more)

### Community 9 - "Heist Actions & Level Parsing"
Cohesion: 0.10
Nodes (48): canSteal(), steal(), actionsHere(), doAction(), ALARM_TURNS, BASE_PERKS, GuardDef, parseLevel() (+40 more)

### Community 10 - "Web Deploy Workflow"
Cohesion: 0.06
Nodes (37): outputs, runs-on, steps, concurrency, cancel-in-progress, group, environment, if (+29 more)

### Community 11 - "Levels & Districts"
Cohesion: 0.10
Nodes (33): CameraDef, LampDef, LEGEND, LevelDef, SpotlightDef, CASINO, GRAND_BANK, MINT (+25 more)

### Community 12 - "Menus & Story Screens"
Cohesion: 0.13
Nodes (31): delivery(), LAIR_PRICE, cityMap(), CARD_SVG, CATEGORY_NAMES, catnip(), esc(), face() (+23 more)

### Community 13 - "Loot Icons"
Cohesion: 0.18
Nodes (29): bell(), bone(), book(), box(), coins(), crown(), cushion(), egg() (+21 more)

### Community 14 - "Heist View & Projection"
Cohesion: 0.13
Nodes (24): drawDust(), drawEffects(), drawLootHops(), drawSpotlights(), drawViewCones(), beacon(), ceilingLight(), cameraItems() (+16 more)

### Community 15 - "Floor Marks & Overlays"
Cohesion: 0.20
Nodes (29): drawCachedTile(), drawFloor(), drawFloorMarks(), drawLayerPlan(), floorColor(), SHADOWING, belt(), paint() (+21 more)

### Community 16 - "walls.ts"
Cohesion: 0.05
Nodes (17): FACADE_H, LIGHT_ON_WALL, NEIGHBORS, controlBox(), onWall(), SIDES, ClockFace, DECOR_DENSITY (+9 more)

### Community 17 - "Portraits & Key Art"
Cohesion: 0.03
Nodes (8): ABILITY_ICONS, CITY_PICTURE, Face, KEY_ART, LANDMARKS, MUGSHOTS, PORTRAITS, RIVAL_ROOFTOP

### Community 18 - "intro.ts"
Cohesion: 0.11
Nodes (19): W(), clamp01(), Ctx, ease(), IntroHooks, lerp(), Look, NEWS (+11 more)

### Community 19 - "noticed.ts"
Cohesion: 0.14
Nodes (43): ABILITY_NAMES, ABILITY_RANGE, ABILITY_TARGET, BOTTLE_CAP_NOISE, useAbility(), disturbances(), guardWalkable(), nextStepToward() (+35 more)

### Community 20 - "key"
Cohesion: 0.16
Nodes (35): abilityTargets(), blocksThrow(), throwable(), lootGone(), AP_PER_TURN, MOVE_PER_AP, GuardStep, blocksMove() (+27 more)

### Community 21 - "Museum Exhibits"
Cohesion: 0.09
Nodes (25): allLoot(), BUST, BY_DISTRICT, BY_LEVEL, CAT_IDOL, CAT_STATUE, CHEST, CONCH (+17 more)

### Community 22 - "Browser Playthrough Test"
Cohesion: 0.15
Nodes (14): action(), clickTile(), COIN, endTurnIfStill(), errors, idle(), keyboard, letterTitles (+6 more)

### Community 23 - "Character Drawing"
Cohesion: 0.33
Nodes (15): actorTint(), drawGuard(), drawLeo(), drawNightClaw(), drawRival(), drawRobo(), faceSprite(), figure() (+7 more)

### Community 24 - "prep-art.mjs"
Cohesion: 0.22
Nodes (5): picsOnly, PICTURES, require, root, src

### Community 25 - "steps"
Cohesion: 0.08
Nodes (23): concurrency, cancel-in-progress, group, GRAPHIFY_BACKEND, GRAPHIFY_FORCE, runs-on, steps, jobs (+15 more)

### Community 26 - "solve.ts"
Cohesion: 0.20
Nodes (11): ActionKind, pathTo(), args, distanceMap(), formatRoute(), Heap, levelPeriod(), planOf() (+3 more)

### Community 27 - "meta/letters.ts"
Cohesion: 0.11
Nodes (23): RivalId, Achievement, CHALLENGE_ITEM, CHALLENGE_PLACE, challengeDone(), challengeProgress(), deliverLetters(), hasLetter() (+15 more)

### Community 28 - "TypeScript Config"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals, noUnusedParameters (+6 more)

### Community 29 - "Sprite Manifest"
Cohesion: 0.14
Nodes (13): croissant, ax, ay, h, mount, scale, size, w (+5 more)

### Community 30 - "package.json"
Cohesion: 0.15
Nodes (12): description, @fontsource/nunito@5.3.0, @types/three@0.170.0, typescript@5.9.3, license, name, private, productName (+4 more)

### Community 31 - "light.ts"
Cohesion: 0.33
Nodes (10): beaconCache, beaconFacing(), beaconTiles(), lightAt(), lightCache, lightMap(), lightNow(), spotlightsNow() (+2 more)

### Community 32 - "loot.py"
Cohesion: 0.05
Nodes (122): _add(), ball(), box(), brick(), _bsdf(), camera(), city(), cloth() (+114 more)

### Community 33 - "make.py"
Cohesion: 0.16
Nodes (13): backdrop(), canvas_corners(), main(), poker(), portrait(), sitter(), asleep(), capsule() (+5 more)

### Community 34 - "Steam Art Script"
Cohesion: 0.17
Nodes (6): ART, { chromium }, KEYART, out, root, sizes

### Community 35 - "report.ts"
Cohesion: 0.36
Nodes (8): fenceRate(), callingCard(), heistReport(), lootPic(), photoSvg(), reportPhoto(), rivalRooftop(), rooftopPicture()

### Community 36 - "3D Model Baker Page"
Cohesion: 0.18
Nodes (9): three@0.170.0, three, Baked, BakeOptions, key, loader, renderer, rim (+1 more)

### Community 37 - "3D Model Baker"
Cohesion: 0.20
Nodes (9): esbuild@0.24.2, esbuild, catalog, DEFAULTS, manifestFile, models, out, require (+1 more)

### Community 38 - "Prop sprite: classic_laptop"
Cohesion: 0.22
Nodes (9): classic_laptop, ax, ay, h, mount, scale, size, w (+1 more)

### Community 39 - "Prop sprite: ClassicConsole_01"
Cohesion: 0.22
Nodes (9): ClassicConsole_01, ax, ay, h, mount, scale, size, w (+1 more)

### Community 40 - "Prop sprite: coffee_table_round_01"
Cohesion: 0.22
Nodes (9): coffee_table_round_01, ax, ay, h, mount, scale, size, w (+1 more)

### Community 41 - "Steam Screenshot Script"
Cohesion: 0.25
Nodes (5): { chromium }, HEISTS, out, root, STASH

### Community 42 - "Build Script"
Cohesion: 0.22
Nodes (7): dev, fontFaces, FONTS, html, js, out, root

### Community 43 - "Prop sprite: CoffeeCart_01"
Cohesion: 0.25
Nodes (8): CoffeeCart_01, ax, ay, h, mount, scale, size, w

### Community 44 - "Prop sprite: concrete_cat_statue"
Cohesion: 0.25
Nodes (8): concrete_cat_statue, ax, ay, h, mount, scale, size, w

### Community 45 - "Prop sprite: concrete_road_barrier"
Cohesion: 0.25
Nodes (8): concrete_road_barrier, ax, ay, h, mount, scale, size, w

### Community 46 - "Prop sprite: covered_car"
Cohesion: 0.25
Nodes (8): covered_car, ax, ay, h, mount, scale, size, w

### Community 47 - "Prop sprite: dining_chair_02"
Cohesion: 0.25
Nodes (8): dining_chair_02, ax, ay, h, mount, scale, size, w

### Community 48 - "Prop sprite: dining_table"
Cohesion: 0.25
Nodes (8): dining_table, ax, ay, h, mount, scale, size, w

### Community 49 - "Prop sprite: drawer_cabinet"
Cohesion: 0.25
Nodes (8): drawer_cabinet, ax, ay, h, mount, scale, size, w

### Community 50 - "Prop sprite: drill_press_01"
Cohesion: 0.25
Nodes (8): drill_press_01, ax, ay, h, mount, scale, size, w

### Community 51 - "Prop sprite: exterior_aircon_unit"
Cohesion: 0.25
Nodes (8): exterior_aircon_unit, ax, ay, h, mount, scale, size, w

### Community 52 - "Prop sprite: fancy_picture_frame_01"
Cohesion: 0.25
Nodes (8): fancy_picture_frame_01, ax, ay, h, mount, scale, size, w

### Community 53 - "Prop sprite: fancy_picture_frame_02"
Cohesion: 0.25
Nodes (8): fancy_picture_frame_02, ax, ay, h, mount, scale, size, w

### Community 54 - "Prop sprite: fire_alarm"
Cohesion: 0.25
Nodes (8): fire_alarm, ax, ay, h, mount, scale, size, w

### Community 55 - "Prop sprite: fire_hydrant"
Cohesion: 0.25
Nodes (8): fire_hydrant, ax, ay, h, mount, scale, size, w

### Community 56 - "Prop sprite: garden_gnome"
Cohesion: 0.25
Nodes (8): garden_gnome, ax, ay, h, mount, scale, size, w

### Community 57 - "Prop sprite: gothic_coffee_table"
Cohesion: 0.25
Nodes (8): gothic_coffee_table, ax, ay, h, mount, scale, size, w

### Community 58 - "Prop sprite: gothic_statue"
Cohesion: 0.25
Nodes (8): gothic_statue, ax, ay, h, mount, scale, size, w

### Community 59 - "Prop sprite: GothicCabinet_01"
Cohesion: 0.25
Nodes (8): GothicCabinet_01, ax, ay, h, mount, scale, size, w

### Community 60 - "Prop sprite: hand_truck"
Cohesion: 0.25
Nodes (8): hand_truck, ax, ay, h, mount, scale, size, w

### Community 61 - "Prop sprite: hanging_picture_frame_01"
Cohesion: 0.25
Nodes (8): hanging_picture_frame_01, ax, ay, h, mount, scale, size, w

### Community 62 - "Prop sprite: horse_statue_01"
Cohesion: 0.25
Nodes (8): horse_statue_01, ax, ay, h, mount, scale, size, w

### Community 63 - "Prop sprite: industrial_microscope"
Cohesion: 0.25
Nodes (8): industrial_microscope, ax, ay, h, mount, scale, size, w

### Community 64 - "Prop sprite: industrial_pastic_container"
Cohesion: 0.25
Nodes (8): industrial_pastic_container, ax, ay, h, mount, scale, size, w

### Community 65 - "Prop sprite: industrial_storage_cart"
Cohesion: 0.25
Nodes (8): industrial_storage_cart, ax, ay, h, mount, scale, size, w

### Community 66 - "Prop sprite: island_tree_01"
Cohesion: 0.25
Nodes (8): island_tree_01, ax, ay, h, mount, scale, size, w

### Community 67 - "Prop sprite: korean_fire_extinguisher_01"
Cohesion: 0.25
Nodes (8): korean_fire_extinguisher_01, ax, ay, h, mount, scale, size, w

### Community 68 - "Prop sprite: lambis_shell"
Cohesion: 0.25
Nodes (8): lambis_shell, ax, ay, h, mount, scale, size, w

### Community 69 - "Prop sprite: Lantern_01"
Cohesion: 0.25
Nodes (8): Lantern_01, ax, ay, h, mount, scale, size, w

### Community 70 - "Prop sprite: lifebuoy"
Cohesion: 0.25
Nodes (8): lifebuoy, ax, ay, h, mount, scale, size, w

### Community 71 - "Prop sprite: lion_head"
Cohesion: 0.25
Nodes (8): lion_head, ax, ay, h, mount, scale, size, w

### Community 72 - "Prop sprite: mantel_clock_01"
Cohesion: 0.25
Nodes (8): mantel_clock_01, ax, ay, h, mount, scale, size, w

### Community 73 - "Prop sprite: marble_bust_01"
Cohesion: 0.25
Nodes (8): marble_bust_01, ax, ay, h, mount, scale, size, w

### Community 74 - "Prop sprite: medical_box"
Cohesion: 0.25
Nodes (8): medical_box, ax, ay, h, mount, scale, size, w

### Community 75 - "Prop sprite: metal_jerrycan"
Cohesion: 0.25
Nodes (8): metal_jerrycan, ax, ay, h, mount, scale, size, w

### Community 76 - "Prop sprite: metal_office_desk"
Cohesion: 0.25
Nodes (8): metal_office_desk, ax, ay, h, mount, scale, size, w

### Community 77 - "Prop sprite: metal_tool_chest"
Cohesion: 0.25
Nodes (8): metal_tool_chest, ax, ay, h, mount, scale, size, w

### Community 78 - "Easel"
Cohesion: 0.13
Nodes (3): main(), Easel, paint_of()

### Community 79 - "Prop sprite: Shelf_01"
Cohesion: 0.25
Nodes (8): Shelf_01, ax, ay, h, mount, scale, size, w

### Community 80 - "Prop sprite: Sofa_01"
Cohesion: 0.25
Nodes (8): Sofa_01, ax, ay, h, mount, scale, size, w

### Community 81 - "Prop sprite: Ukulele_01"
Cohesion: 0.25
Nodes (8): Ukulele_01, ax, ay, h, mount, scale, size, w

### Community 82 - "Prop sprite: WetFloorSign_01"
Cohesion: 0.25
Nodes (8): WetFloorSign_01, ax, ay, h, mount, scale, size, w

### Community 83 - "Prop sprite: WoodenTable_02"
Cohesion: 0.25
Nodes (8): WoodenTable_02, ax, ay, h, mount, scale, size, w

### Community 84 - "Test Runner"
Cohesion: 0.25
Nodes (5): entries, files, outdir, res, root

### Community 85 - "Lock Picking Test"
Cohesion: 0.25
Nodes (4): { chromium }, errors, require, root

### Community 86 - "backs.py"
Cohesion: 0.13
Nodes (10): guard(), leo(), luna(), mittens(), prof(), rivet(), robot(), rope() (+2 more)

### Community 87 - ".prettierrc.json"
Cohesion: 0.50
Nodes (3): printWidth, singleQuote, trailingComma

### Community 88 - "motion.ts"
Cohesion: 0.11
Nodes (19): PuppetData, Gait, ACROSS, Act, ankleHeight(), CRAWL, Joint, Leg (+11 more)

### Community 89 - "lights.ts"
Cohesion: 0.22
Nodes (12): pixi.js, camera(), exitSign(), glow(), glowTex(), COL, COLORBLIND, hatchVision (+4 more)

### Community 90 - "flats.ts"
Cohesion: 0.09
Nodes (6): FILES, FlatName, PILLAR_FLATS, STANDING_FLATS, textures, WALL_FLATS

### Community 93 - "movement.test.ts"
Cohesion: 0.18
Nodes (10): PuppetName, PUPPETS, Heading, shapeOf(), TILE, ACROSS, DIAGONALS, feet() (+2 more)

### Community 94 - "poseFor"
Cohesion: 0.27
Nodes (12): blend(), climbing(), leaping(), mix(), poseFor(), scaleOf(), smooth(), standing() (+4 more)

### Community 95 - "puppet.ts"
Cohesion: 0.17
Nodes (9): Pose, BEHIND, CAPED, cast, FIGURE, FRONT, Part, Puppet (+1 more)

### Community 96 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, @fontsource/homemade-apple@5.3.0, @fontsource/luckiest-guy@5.3.0, @fontsource/unifrakturmaguntia@5.3.0, pixi.js@8.21.0, prettier@3.4.2, @types/node@22.15.0, @fontsource/homemade-apple (+4 more)

### Community 97 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, balance, build, dev, format, format:check, lint, solve (+4 more)

### Community 98 - "build"
Cohesion: 0.26
Nodes (10): build(), add(), arm(), weigh(), at(), body_weights(), limb(), fill() (+2 more)

### Community 99 - "kennel"
Cohesion: 0.25
Nodes (8): kennel, ax, ay, h, mount, scale, size, w

### Community 100 - "lootPictures.ts"
Cohesion: 0.39
Nodes (7): NAMED_LOOT_ART, icons, loadLootIcons(), loot, lootPictureUrl(), lootIconUrl(), lootSlug()

### Community 101 - "eslint.config.mjs"
Cohesion: 0.29
Nodes (6): @eslint/js@9.14.0, globals@15.12.0, typescript-eslint@8.13.0, @eslint/js, globals, typescript-eslint

### Community 102 - "bones"
Cohesion: 0.70
Nodes (5): bones(), chain(), move(), reach(), turn()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `pixi.js` connect `lights.ts` to `devDependencies`, `Heist App: HUD, Turns & Loot`, `lootPictures.ts`, `Floor & Wall Textures`, `Walls, Furniture & Props Drawing`, `Heist View & Projection`, `Floor Marks & Overlays`, `walls.ts`, `Character Drawing`, `flats.ts`, `package.json`, `puppet.ts`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `sight.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06972789115646258 - nodes in this community are weakly interconnected._
- **Why does `$` connect `Heist App: HUD, Turns & Loot` to `Music & Sound`, `Controls, Gamepad & Settings`, `Profile, Saves & Newspaper`, `Menus & Story Screens`, `Heist View & Projection`, `lights.ts`, `meta/letters.ts`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `Heist App: HUD, Turns & Loot` be split into smaller, more focused modules?**
  _Cohesion score 0.059030712876866724 - nodes in this community are weakly interconnected._
- **Why does `Playing` connect `Music & Sound` to `Heist App: HUD, Turns & Loot`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `Music & Sound` be split into smaller, more focused modules?**
  _Cohesion score 0.05711086226203808 - nodes in this community are weakly interconnected._
- **Should `Controls, Gamepad & Settings` be split into smaller, more focused modules?**
  _Cohesion score 0.06308610400682012 - nodes in this community are weakly interconnected._