# Callback Playbook: on_lever_pulled

## Source References
- src/floor5.c:133
- src/floor5.c:183
- src/floor5.c:186
- src/floor5.c:189

## Target Scenes
- F5_MAP_A_S0_0
- F5_MAP_A_S1_1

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
