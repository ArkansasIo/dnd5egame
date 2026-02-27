# Callback Playbook: chest_add_magic_key

## Source References
- src/floor1.c:53
- src/floor2.c:58
- src/floor2.c:64
- src/floor3.c:45
- src/floor4.c:61
- src/floor5.c:48
- src/floor5.c:49
- src/floor6.c:44
- src/floor6.c:45
- src/floor7.c:48
- src/floor7.c:49

## Target Scenes
- F1_MAP_A_S1_0
- F2_MAP_B_S1_0
- F3_MAP_A_S0_0
- F4_MAP_A_S0_0
- F5_MAP_A_S0_0
- F5_MAP_A_S0_1
- F6_MAP_A_S0_1
- F6_MAP_A_S1_1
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
