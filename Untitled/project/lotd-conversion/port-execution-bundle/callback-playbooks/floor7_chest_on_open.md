# Callback Playbook: floor7_chest_on_open

## Source References
- src/floor7.c:60
- src/floor7.c:68

## Target Scenes
- F7_MAP_A_S0_0
- F7_MAP_A_S1_1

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
