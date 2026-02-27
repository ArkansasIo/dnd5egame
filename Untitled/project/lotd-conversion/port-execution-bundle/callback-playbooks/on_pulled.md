# Callback Playbook: on_pulled

## Source References
- src/floor2.c:139
- src/floor2.c:182
- src/floor2.c:183
- src/floor2.c:184
- src/floor2.c:185
- src/floor6.c:162
- src/floor6.c:198
- src/floor6.c:199
- src/floor6.c:200
- src/floor6.c:201
- src/floor7.c:163
- src/floor7.c:206
- src/floor7.c:207

## Target Scenes
- F2_MAP_A_S0_1
- F2_MAP_B_S0_0
- F2_MAP_B_S1_0
- F6_MAP_A_S0_0
- F6_MAP_A_S0_1
- F7_MAP_A_S0_1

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
