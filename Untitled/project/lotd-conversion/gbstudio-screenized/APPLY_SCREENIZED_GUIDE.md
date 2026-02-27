# Screenized Apply Guide

This folder contains a GB Studio-friendly split of the original maps into 20x18 screens.

## What Was Generated
- `screens.index.json`: Full list of generated screens.
- `screens/*.json`: One JSON file per screen with:
  - `collisions` (20x18)
  - `objects` (chests, doors, levers, signs, sconces, NPCs) with local coords
  - `exits` for explicit floor/map transitions
- `collision-csv/*.csv`: Collision grids for each screen.
- `transitions.hints.json`: Suggested screen-to-screen and exit transitions.

## Recommended Apply Flow in GB Studio
1. Create one scene per `screens/*.json` entry.
2. Set each scene to 20x18 and apply collisions from matching `collision-csv/*.csv`.
3. Add actors from each screen JSON `objects` list.
4. Add trigger events using `transitions.hints.json`:
   - `EDGE`: scene-to-scene transitions (split-map movement)
   - `EXIT`: authored game exits/stairs between maps/floors
5. Implement object scripts using `gbstudio-stubs/custom_logic_map.json` and `gbstudio-stubs/callback_references.json`.

## Notes
- This split is deterministic from source map coordinates.
- Door/battle/callback behavior still requires custom event scripting.
