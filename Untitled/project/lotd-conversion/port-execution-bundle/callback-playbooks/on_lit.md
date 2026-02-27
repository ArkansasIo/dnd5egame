# Callback Playbook: on_lit

## Source References
- src/floor1.c:165
- src/floor1.c:185
- src/floor1.c:188
- src/floor1.c:189
- src/floor1.c:195
- src/floor2.c:225
- src/floor4.c:263
- src/floor4.c:292
- src/floor4.c:293
- src/floor4.c:296
- src/floor4.c:297
- src/floor4.c:300
- src/floor4.c:301
- src/floor5.c:226
- src/floor5.c:251
- src/floor7.c:241
- src/floor7.c:275
- src/floor7.c:280

## Target Scenes
- F1_MAP_A_S0_0
- F1_MAP_A_S0_1
- F4_MAP_A_S0_0
- F5_MAP_A_S0_0
- F7_MAP_A_S0_0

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
