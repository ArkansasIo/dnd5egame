# GB Studio Apply Guide (Generated)

This pack contains generated stubs for all floors/maps from the C project.

## Files
- `scenes.stub.json`: All scenes with collisions, actors, and trigger stubs
- `scenes/*.json`: One file per scene
- `transitions.stub.json`: Exit trigger graph
- `variables.stub.json`: Variable names to create in GB Studio
- `custom_logic_map.json`: Callback names requiring custom event chains
- `callback_references.json`: Source references for each callback

## Apply Order
1. Create variables from `variables.stub.json` in GB Studio.
2. Create scenes from `scenes/*.json` with matching dimensions.
3. Paint/import each scene background and apply collision grid from each scene file.
4. Add trigger events from `transitions.stub.json`.
5. Add actors by type (CHEST/SIGN/LEVER/DOOR/SCONCE/NPC) from each scene file.
6. Implement callback-specific logic using `custom_logic_map.json` + `callback_references.json`.

## Notes
- C battle generation and tile mutation logic need custom event design.
- Trigger and actor scripts in stubs are command-level placeholders.
