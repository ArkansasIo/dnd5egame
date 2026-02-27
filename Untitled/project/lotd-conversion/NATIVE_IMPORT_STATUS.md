# Native Import Status

## Completed
- Generated native GB Studio scene resources under `project/scenes/*`:
  - `scene.gbsres`
  - `actors/*.gbsres`
  - `triggers/*.gbsres`
- Converted and compressed collisions into scene-native `collisions` strings.
- Wired inter-screen and inter-floor transitions as trigger scripts using `EVENT_SWITCH_SCENE`.
- Updated `project/settings.gbsres`:
  - `startSceneId` set to Floor 1 start screen
  - `startX`, `startY`, `startDirection` set.
- Populated `project/variables.gbsres` with 221 generated variables.
- Generated scene ID mapping:
  - `project/lotd-conversion/native-scene-map.json`

## Auto-Generated Behavior
- Signs: show dialogue text placeholder from source message keys.
- Chests/Levers/Sconces/NPCs/Doors: converted to actors with comment-based TODO stubs where callbacks exist.
- Exits and screen edges: converted to trigger-based scene transitions.

## Still Manual (Custom Logic Port)
- Full callback behavior parity from C systems:
  - dynamic door logic
  - chest item distribution details
  - sconce puzzle state machines
  - NPC encounter and battle orchestration
- Battle engine logic cannot be auto-ported 1:1; implement via custom events/scenes/plugins.

## Source Tools Used
- `tools/export_floor_data_to_gbstudio.js`
- `tools/generate_gbstudio_stubs.js`
- `tools/split_maps_to_gbstudio_screens.js`
- `tools/build_port_execution_bundle.js`
- `tools/generate_callback_playbooks.js`
- `tools/generate_native_gbstudio_resources.js`
