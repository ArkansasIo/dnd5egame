# Port Execution Summary

- Start scene: `F1_MAP_A_S0_0`
- Scene count: 37
- Transition hints: 157
- Unresolved transitions: 0

## Floor Batches
- Floor 1: 4 scenes
- Floor 2: 6 scenes
- Floor 3: 4 scenes
- Floor 4: 4 scenes
- Floor 5: 6 scenes
- Floor 6: 5 scenes
- Floor 7: 4 scenes
- Floor 8: 4 scenes

## Callback Coverage
- chest_add_magic_key: 9 scenes
- chest_add_torch: 1 scenes
- floor7_chest_on_open: 2 scenes
- on_lever_pull: 1 scenes
- on_lever_pulled: 2 scenes
- on_lit: 5 scenes
- on_npc_action: 11 scenes
- on_pull: 1 scenes
- on_pulled: 6 scenes

## Quality Checklist
- [ ] Every screen scene created with 20x18 dimensions
- [ ] Collision CSV applied for each scene
- [ ] All EDGE transitions created
- [ ] All EXIT transitions created (including cross-floor)
- [ ] All object actors placed at local coords
- [ ] Callback scripts ported for chest/lever/sconce/npc actions
- [ ] Start scene set to F1_MAP_A_S0_0 equivalent
