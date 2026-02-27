# Callback Playbook: on_lever_pull

## Source References
- src/floor3.c:135
- src/floor3.c:153
- src/floor5.c:133
- src/floor5.c:183
- src/floor5.c:186
- src/floor5.c:189

## Target Scenes
- F3_MAP_A_S0_1

## Port Steps
- Reproduce branch conditions from C code first.
- Port state updates (door/chest/lever/sconce/npc flags).
- Port text prompts and sequencing.
- Port transitions/battle hooks as custom events.
- Re-test all scenes listed above after each edit.

## Validation
- Trigger callback from every listed scene.
- Verify state persists correctly after scene change.
- Verify no soft-locks in puzzle/boss flows.
