# Callback Playbook: on_npc_action

## Source References
- src/floor1.c:230
- src/floor1.c:255
- src/floor2.c:300
- src/floor2.c:331
- src/floor2.c:332
- src/floor3.c:252
- src/floor3.c:281
- src/floor3.c:282
- src/floor4.c:356
- src/floor4.c:385
- src/floor4.c:387
- src/floor4.c:388
- src/floor5.c:316
- src/floor5.c:345
- src/floor5.c:346
- src/floor6.c:300
- src/floor6.c:329
- src/floor6.c:330
- src/floor7.c:334
- src/floor7.c:363
- src/floor7.c:364
- src/floor7.c:365
- src/floor8.c:358
- src/floor8.c:383
- src/floor8.c:384

## Target Scenes
- F1_MAP_A_S0_0
- F2_MAP_A_S0_0
- F3_MAP_A_S0_0
- F4_MAP_A_S0_0
- F4_MAP_A_S1_1
- F5_MAP_B_S0_0
- F6_MAP_A_S1_0
- F6_MAP_B_S0_0
- F7_MAP_A_S0_0
- F7_MAP_A_S1_0
- F8_MAP_A_S0_0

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
