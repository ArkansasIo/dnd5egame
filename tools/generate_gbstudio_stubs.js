const fs = require("fs");
const path = require("path");

const root = process.cwd();
const convDir = path.join(root, "Untitled", "project", "lotd-conversion");
const decodedDir = path.join(convDir, "decoded-maps");
const outDir = path.join(convDir, "gbstudio-stubs");
const perSceneDir = path.join(outDir, "scenes");

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function sceneKey(floor, mapId) {
  return `F${floor}_${mapId}`;
}

function normalizeNullable(v) {
  if (v == null) return null;
  if (v === "NULL") return null;
  return v;
}

function parseFloorFromBankSymbol(symbol) {
  if (!symbol) return null;
  const m = String(symbol).match(/floor(\d+)/i);
  return m ? Number(m[1]) : null;
}

function loadDecodedMap(floor, mapId) {
  const file = `floor${floor}_${mapId.toLowerCase()}.json`;
  const p = path.join(decodedDir, file);
  if (!fs.existsSync(p)) return null;
  return readJson(p);
}

function generateChestScript(floor, chest) {
  const openVar = `chest_open_f${floor}_${chest.id.toLowerCase()}`;
  const lines = [];
  lines.push({ cmd: "IF_VARIABLE_FALSE", variable: openVar });
  lines.push({ cmd: "SET_VARIABLE_TRUE", variable: openVar });

  if (chest.locked === "true") {
    lines.push({
      cmd: "TODO",
      note: "Locked chest logic: require key variable check before opening",
    });
  }

  if (normalizeNullable(chest.onOpen)) {
    lines.push({
      cmd: "TODO_CALLBACK",
      callback: chest.onOpen,
      note: "Implement callback with equivalent GB Studio custom events",
    });
  }

  if (normalizeNullable(chest.items)) {
    lines.push({
      cmd: "TODO_ITEM_GRANT",
      itemSource: chest.items,
      note: "Grant item(s) using inventory variable model",
    });
  }

  if (normalizeNullable(chest.openMessage)) {
    lines.push({ cmd: "TEXT", textRef: chest.openMessage });
  } else {
    lines.push({ cmd: "TEXT", text: "Chest opened." });
  }

  lines.push({ cmd: "END_IF" });
  return lines;
}

function generateLeverScript(floor, lever) {
  const leverVar = `lever_on_f${floor}_${lever.id.toLowerCase()}`;
  return [
    { cmd: "TOGGLE_VARIABLE", variable: leverVar },
    {
      cmd: "TODO_CALLBACK",
      callback: normalizeNullable(lever.onPull),
      note: "Apply linked door/sconce changes",
    },
  ];
}

function generateDoorScript(floor, door) {
  const doorVar = `door_open_f${floor}_${door.id.toLowerCase()}`;
  const script = [];

  if (door.startsOpen === "true") {
    script.push({ cmd: "SET_VARIABLE_TRUE", variable: doorVar });
  }

  script.push({
    cmd: "TODO_DOOR_INTERACT",
    doorType: door.type,
    magicKeyUnlock: door.magicKeyUnlock === "true",
    note: "Use trigger/interaction checks and variables for door state",
  });

  return script;
}

function generateSconceScript(floor, sconce) {
  const sconceVar = `sconce_lit_f${floor}_${sconce.id.toLowerCase()}_${sconce.x}_${sconce.y}`;
  return [
    { cmd: "SET_VARIABLE_TRUE", variable: sconceVar, when: "ON_LIGHT" },
    {
      cmd: "TODO_CALLBACK",
      callback: normalizeNullable(sconce.onLit),
      note: "Handle special on_lit puzzle logic",
    },
  ];
}

function generateNpcScript(floor, npc) {
  return [
    {
      cmd: "TODO_NPC_ACTION",
      callback: normalizeNullable(npc.onAction),
      monsterType: npc.monsterType,
      powerTier: npc.powerTier,
      note: "Map NPC interaction + potential battle start",
    },
  ];
}

function build() {
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(perSceneDir, { recursive: true });

  const all = readJson(path.join(convDir, "all-floors.json"));
  const scenes = [];
  const transitions = [];
  const customCallbacks = new Set();
  const variables = new Set();
  const sceneIndex = new Map();

  for (const floor of all.floors) {
    for (const map of floor.maps) {
      const key = sceneKey(floor.floorNumber, map.id);
      sceneIndex.set(`${floor.floorNumber}:${map.id}`, key);

      const decoded = loadDecodedMap(floor.floorNumber, map.id);
      const scene = {
        id: key,
        name: `Floor ${floor.floorNumber} ${map.id}`,
        floor: floor.floorNumber,
        mapId: map.id,
        sourceTilemap: map.sourceTilemap,
        width: map.width,
        height: map.height,
        defaultStart:
          map.id === "MAP_A"
            ? { x: floor.defaultX, y: floor.defaultY }
            : { x: 1, y: 1 },
        collisions: decoded ? decoded.collisions : null,
        actors: [],
        triggers: [],
      };

      for (const chest of floor.chests.filter((x) => x.map === map.id)) {
        const v = `chest_open_f${floor.floorNumber}_${chest.id.toLowerCase()}`;
        variables.add(v);
        if (normalizeNullable(chest.onOpen)) customCallbacks.add(chest.onOpen);

        scene.actors.push({
          type: "CHEST",
          id: chest.id,
          x: chest.x,
          y: chest.y,
          script: generateChestScript(floor.floorNumber, chest),
        });
      }

      for (const sign of floor.signs.filter((x) => x.map === map.id)) {
        scene.actors.push({
          type: "SIGN",
          id: `SIGN_${sign.x}_${sign.y}`,
          x: sign.x,
          y: sign.y,
          direction: sign.direction,
          script: [{ cmd: "TEXT", textRef: normalizeNullable(sign.message) }],
        });
      }

      for (const lever of floor.levers.filter((x) => x.map === map.id)) {
        const v = `lever_on_f${floor.floorNumber}_${lever.id.toLowerCase()}`;
        variables.add(v);
        if (normalizeNullable(lever.onPull)) customCallbacks.add(lever.onPull);

        scene.actors.push({
          type: "LEVER",
          id: lever.id,
          x: lever.x,
          y: lever.y,
          script: generateLeverScript(floor.floorNumber, lever),
        });
      }

      for (const door of floor.doors.filter((x) => x.map === map.id)) {
        const v = `door_open_f${floor.floorNumber}_${door.id.toLowerCase()}`;
        variables.add(v);

        scene.actors.push({
          type: "DOOR",
          id: door.id,
          x: door.x,
          y: door.y,
          script: generateDoorScript(floor.floorNumber, door),
        });
      }

      for (const sconce of floor.sconces.filter((x) => x.map === map.id)) {
        const v = `sconce_lit_f${floor.floorNumber}_${sconce.id.toLowerCase()}_${sconce.x}_${sconce.y}`;
        variables.add(v);
        if (normalizeNullable(sconce.onLit)) customCallbacks.add(sconce.onLit);

        scene.actors.push({
          type: "SCONCE",
          id: sconce.id,
          x: sconce.x,
          y: sconce.y,
          flameColor: sconce.flameColor,
          startsLit: sconce.startsLit === "true",
          script: generateSconceScript(floor.floorNumber, sconce),
        });
      }

      for (const npc of floor.npcs.filter((x) => x.map === map.id)) {
        if (normalizeNullable(npc.onAction)) customCallbacks.add(npc.onAction);

        scene.actors.push({
          type: "NPC",
          id: npc.id,
          x: npc.x,
          y: npc.y,
          monsterType: npc.monsterType,
          powerTier: npc.powerTier,
          script: generateNpcScript(floor.floorNumber, npc),
        });
      }

      scenes.push(scene);
    }
  }

  for (const floor of all.floors) {
    for (const exit of floor.exits) {
      const fromKey = sceneIndex.get(`${floor.floorNumber}:${exit.map}`);

      let destFloor = floor.floorNumber;
      if (normalizeNullable(exit.toFloorBank)) {
        const parsed = parseFloorFromBankSymbol(exit.toFloorBank);
        if (parsed != null) destFloor = parsed;
      }

      const toKey = sceneIndex.get(`${destFloor}:${exit.toMap}`) || null;

      const tr = {
        floor: floor.floorNumber,
        fromScene: fromKey,
        x: exit.x,
        y: exit.y,
        toScene: toKey,
        toFloor: destFloor,
        toMap: exit.toMap,
        toX: exit.toX,
        toY: exit.toY,
        heading: exit.heading,
        exitType: normalizeNullable(exit.exitType),
      };
      transitions.push(tr);

      if (fromKey) {
        const s = scenes.find((x) => x.id === fromKey);
        if (s) {
          s.triggers.push({
            type: "EXIT",
            x: exit.x,
            y: exit.y,
            script: [
              {
                cmd: "SWITCH_SCENE",
                toScene: toKey,
                toX: exit.toX,
                toY: exit.toY,
                direction: exit.heading,
                fade: normalizeNullable(exit.exitType) || "NONE",
              },
            ],
          });
        }
      }
    }
  }

  const globalCustomLogic = {
    source: "src/floor*.c callbacks requiring hand port",
    callbacks: [...customCallbacks].filter(Boolean).sort(),
    notes: [
      "Any callback using start_battle(), set_tile_at(), open_door(), toggle_door(), map_textbox_with_action() needs custom event chains.",
      "Battle generation in C cannot be 1:1 in vanilla GB Studio; represent as scene transitions to battle scenes or plugin events.",
    ],
  };

  const callbackRefs = {};
  for (const cb of globalCustomLogic.callbacks) {
    callbackRefs[cb] = [];
  }

  const srcDir = path.join(root, "src");
  const srcFiles = fs
    .readdirSync(srcDir)
    .filter((f) => /^floor\d+\.c$/i.test(f))
    .sort();

  for (const sf of srcFiles) {
    const lines = fs.readFileSync(path.join(srcDir, sf), "utf8").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      for (const cb of globalCustomLogic.callbacks) {
        if (lines[i].includes(cb)) {
          callbackRefs[cb].push(`src/${sf}:${i + 1}`);
        }
      }
    }
  }

  const variableList = {
    source: "auto-generated from floor objects",
    variables: [...variables].sort(),
  };

  fs.writeFileSync(path.join(outDir, "scenes.stub.json"), JSON.stringify(scenes, null, 2) + "\n", "utf8");
  for (const s of scenes) {
    fs.writeFileSync(
      path.join(perSceneDir, `${s.id.toLowerCase()}.json`),
      JSON.stringify(s, null, 2) + "\n",
      "utf8"
    );
  }
  fs.writeFileSync(path.join(outDir, "transitions.stub.json"), JSON.stringify(transitions, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(outDir, "variables.stub.json"), JSON.stringify(variableList, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(outDir, "custom_logic_map.json"), JSON.stringify(globalCustomLogic, null, 2) + "\n", "utf8");
  fs.writeFileSync(path.join(outDir, "callback_references.json"), JSON.stringify(callbackRefs, null, 2) + "\n", "utf8");

  const guide = [
    "# GB Studio Apply Guide (Generated)",
    "",
    "This pack contains generated stubs for all floors/maps from the C project.",
    "",
    "## Files",
    "- `scenes.stub.json`: All scenes with collisions, actors, and trigger stubs",
    "- `scenes/*.json`: One file per scene",
    "- `transitions.stub.json`: Exit trigger graph",
    "- `variables.stub.json`: Variable names to create in GB Studio",
    "- `custom_logic_map.json`: Callback names requiring custom event chains",
    "- `callback_references.json`: Source references for each callback",
    "",
    "## Apply Order",
    "1. Create variables from `variables.stub.json` in GB Studio.",
    "2. Create scenes from `scenes/*.json` with matching dimensions.",
    "3. Paint/import each scene background and apply collision grid from each scene file.",
    "4. Add trigger events from `transitions.stub.json`.",
    "5. Add actors by type (CHEST/SIGN/LEVER/DOOR/SCONCE/NPC) from each scene file.",
    "6. Implement callback-specific logic using `custom_logic_map.json` + `callback_references.json`.",
    "",
    "## Notes",
    "- C battle generation and tile mutation logic need custom event design.",
    "- Trigger and actor scripts in stubs are command-level placeholders.",
    "",
  ].join("\n");
  fs.writeFileSync(path.join(outDir, "APPLY_GUIDE.md"), guide, "utf8");

  const manifest = {
    generatedAt: new Date().toISOString(),
    sceneCount: scenes.length,
    triggerCount: transitions.length,
    variableCount: variableList.variables.length,
    callbackCount: globalCustomLogic.callbacks.length,
    files: [
      "scenes.stub.json",
      "scenes/*.json",
      "transitions.stub.json",
      "variables.stub.json",
      "custom_logic_map.json",
      "callback_references.json",
      "APPLY_GUIDE.md",
    ],
  };

  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");

  console.log(`Generated ${manifest.sceneCount} scene stubs, ${manifest.triggerCount} exits, ${manifest.variableCount} variables.`);
}

build();
