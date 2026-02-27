const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = process.cwd();
const untitledDir = path.join(root, "Untitled");
const projectDir = path.join(untitledDir, "project");
const screenizedDir = path.join(projectDir, "lotd-conversion", "gbstudio-screenized");
const execDir = path.join(projectDir, "lotd-conversion", "port-execution-bundle");

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function writeJson(p, obj) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + "\n", "utf8");
}

function toFileSlug(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "entity";
}

function compress8bitNumberArray(arr) {
  if (!arr || arr.length === 0) return "";
  let lastValue = -1;
  let output = "";
  let count = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] !== lastValue) {
      if (count === 1) output += "!";
      else if (count > 0) output += `${count.toString(16)}+`;
      count = 0;
      lastValue = arr[i];
      output += (lastValue % 256).toString(16).padStart(2, "0");
    }
    count++;
  }
  if (count === 1) output += "!";
  else if (count > 0) output += `${count.toString(16)}+`;
  return output;
}

function event(command, args = undefined) {
  const e = { id: crypto.randomUUID(), command };
  if (args && Object.keys(args).length > 0) e.args = args;
  return e;
}

function directionToLower(dir) {
  if (!dir) return "";
  const d = String(dir).toLowerCase();
  if (d === "up" || d === "down" || d === "left" || d === "right") return d;
  return "";
}

function makeActorScript(obj) {
  const lines = [];
  if (obj.objectType === "SIGN") {
    lines.push(event("EVENT_TEXT", { text: String(obj.message || "Sign") }));
    return lines;
  }
  if (obj.objectType === "CHEST") {
    if (obj.openMessage && obj.openMessage !== "NULL") {
      lines.push(event("EVENT_TEXT", { text: String(obj.openMessage) }));
    } else {
      lines.push(event("EVENT_TEXT", { text: "Chest opened." }));
    }
    if (obj.onOpen) {
      lines.push(event("EVENT_COMMENT", { text: `TODO callback: ${obj.onOpen}` }));
    }
    return lines;
  }
  if (obj.objectType === "LEVER" && obj.onPull) {
    lines.push(event("EVENT_COMMENT", { text: `TODO callback: ${obj.onPull}` }));
    return lines;
  }
  if (obj.objectType === "SCONCE" && obj.onLit) {
    lines.push(event("EVENT_COMMENT", { text: `TODO callback: ${obj.onLit}` }));
    return lines;
  }
  if (obj.objectType === "NPC" && obj.onAction) {
    lines.push(event("EVENT_COMMENT", { text: `TODO callback: ${obj.onAction}` }));
    return lines;
  }
  if (obj.objectType === "DOOR") {
    lines.push(event("EVENT_COMMENT", { text: `Door type: ${obj.doorType || obj.type || "DOOR"}` }));
    return lines;
  }
  return [];
}

function makeTriggerScript(t, sceneIdByScreen) {
  const targetSceneId = sceneIdByScreen.get(t.toScreen);
  if (!targetSceneId) {
    return [event("EVENT_COMMENT", { text: "TODO unresolved transition target" })];
  }
  return [
    event("EVENT_SWITCH_SCENE", {
      sceneId: targetSceneId,
      x: Number(t.toLocal?.x ?? t.spawnHint?.x ?? 0),
      y: Number(t.toLocal?.y ?? t.spawnHint?.y ?? 0),
      direction: directionToLower(t.direction),
      fadeSpeed: "2",
    }),
  ];
}

function main() {
  const screensDir = path.join(screenizedDir, "screens");
  const transitions = readJson(path.join(screenizedDir, "transitions.hints.json"));
  const executionPlan = readJson(path.join(execDir, "execution_plan.json"));
  const settingsPath = path.join(projectDir, "settings.gbsres");

  const placeholderBg = readJson(path.join(untitledDir, "assets", "backgrounds", "placeholder.png.gbsres"));
  const actorSprite = readJson(path.join(untitledDir, "assets", "sprites", "actor.png.gbsres"));

  const sceneFiles = fs
    .readdirSync(screensDir)
    .filter((f) => f.endsWith(".json"))
    .sort();
  const screens = sceneFiles.map((f) => readJson(path.join(screensDir, f)));

  const sceneByScreenId = new Map();
  for (const s of screens) {
    sceneByScreenId.set(s.id, {
      id: crypto.randomUUID(),
      name: `${s.id}`,
      symbol: `scene_${toFileSlug(s.id)}`,
      folder: toFileSlug(s.id),
    });
  }

  const transitionsByFrom = new Map();
  for (const t of transitions) {
    if (!transitionsByFrom.has(t.fromScreen)) transitionsByFrom.set(t.fromScreen, []);
    transitionsByFrom.get(t.fromScreen).push(t);
  }

  const sceneOrder = executionPlan.creationOrder || screens.map((s) => s.id);
  const screensById = new Map(screens.map((s) => [s.id, s]));

  let sceneIndex = 0;
  for (const screenId of sceneOrder) {
    const s = screensById.get(screenId);
    if (!s) continue;
    const sceneMeta = sceneByScreenId.get(screenId);
    const folder = path.join(projectDir, "scenes", sceneMeta.folder);
    const actorsFolder = path.join(folder, "actors");
    const triggersFolder = path.join(folder, "triggers");
    fs.mkdirSync(actorsFolder, { recursive: true });
    fs.mkdirSync(triggersFolder, { recursive: true });

    const collisionsFlat = (s.collisions || []).flat().map((n) => Number(n) || 0);
    const sceneRes = {
      _resourceType: "scene",
      _index: sceneIndex++,
      id: sceneMeta.id,
      type: "TOPDOWN",
      name: sceneMeta.name,
      symbol: sceneMeta.symbol,
      notes: "",
      x: Number(s.screenX + (s.floor - 1) * 4),
      y: Number(s.screenY + (s.floor - 1) * 3),
      width: 20,
      height: 18,
      backgroundId: placeholderBg.id,
      tilesetId: "",
      paletteIds: [],
      spritePaletteIds: [],
      autoFadeSpeed: 1,
      script: [],
      playerHit1Script: [],
      playerHit2Script: [],
      playerHit3Script: [],
      collisions: compress8bitNumberArray(collisionsFlat),
    };
    writeJson(path.join(folder, "scene.gbsres"), sceneRes);

    let actorIndex = 0;
    const actorNameUsed = new Map();
    for (const obj of s.objects || []) {
      const baseName = `${obj.objectType}_${obj.id || `${obj.x}_${obj.y}`}`;
      const count = (actorNameUsed.get(baseName) || 0) + 1;
      actorNameUsed.set(baseName, count);
      const name = count > 1 ? `${baseName}_${count}` : baseName;
      const actorRes = {
        _resourceType: "actor",
        _index: actorIndex++,
        id: crypto.randomUUID(),
        symbol: `actor_${toFileSlug(name)}`,
        prefabId: "",
        name,
        x: Number(obj.local?.x ?? obj.x ?? 0),
        y: Number(obj.local?.y ?? obj.y ?? 0),
        frame: 0,
        animate: false,
        spriteSheetId: actorSprite.id,
        paletteId: "",
        direction: "down",
        moveSpeed: 1,
        animSpeed: 15,
        isPinned: false,
        persistent: false,
        collisionGroup: "",
        prefabScriptOverrides: {},
        script: makeActorScript(obj),
        startScript: [],
        updateScript: [],
        hit1Script: [],
        hit2Script: [],
        hit3Script: [],
      };
      writeJson(path.join(actorsFolder, `${toFileSlug(name)}.gbsres`), actorRes);
    }

    let triggerIndex = 0;
    const triggers = transitionsByFrom.get(screenId) || [];
    for (const tr of triggers) {
      let x = 0;
      let y = 0;
      let width = 1;
      let height = 1;

      if (tr.kind === "EDGE") {
        if (tr.edge === "LEFT") {
          x = 0; y = 0; width = 1; height = 18;
        } else if (tr.edge === "RIGHT") {
          x = 19; y = 0; width = 1; height = 18;
        } else if (tr.edge === "UP") {
          x = 0; y = 0; width = 20; height = 1;
        } else if (tr.edge === "DOWN") {
          x = 0; y = 17; width = 20; height = 1;
        }
      } else {
        x = Number(tr.at?.x ?? 0);
        y = Number(tr.at?.y ?? 0);
      }

      const name = tr.kind === "EDGE"
        ? `EDGE_${tr.edge}_${tr.toScreen || "UNKNOWN"}`
        : `EXIT_${x}_${y}_${tr.toScreen || "UNKNOWN"}`;

      const triggerRes = {
        _resourceType: "trigger",
        _index: triggerIndex++,
        id: crypto.randomUUID(),
        symbol: `trigger_${toFileSlug(name)}`,
        prefabId: "",
        name,
        x,
        y,
        width,
        height,
        prefabScriptOverrides: {},
        script: makeTriggerScript(tr, new Map([...sceneByScreenId].map(([k, v]) => [k, v.id]))),
        leaveScript: [],
      };
      writeJson(path.join(triggersFolder, `${toFileSlug(name)}.gbsres`), triggerRes);
    }
  }

  const startMeta = sceneByScreenId.get(executionPlan.startScene || "F1_MAP_A_S0_0");
  if (startMeta && fs.existsSync(settingsPath)) {
    const settings = readJson(settingsPath);
    settings.startSceneId = startMeta.id;
    settings.startX = 12;
    settings.startY = 16;
    settings.startDirection = "down";
    writeJson(settingsPath, settings);
  }

  const mapping = {
    generatedAt: new Date().toISOString(),
    sceneCount: screens.length,
    startSceneScreenId: executionPlan.startScene || "F1_MAP_A_S0_0",
    startSceneId: startMeta ? startMeta.id : null,
    sceneIdMap: [...sceneByScreenId.entries()].map(([screenId, meta]) => ({
      screenId,
      sceneId: meta.id,
      folder: meta.folder,
      name: meta.name,
      symbol: meta.symbol,
    })),
  };
  writeJson(path.join(projectDir, "lotd-conversion", "native-scene-map.json"), mapping);

  console.log(`Generated native scene resources for ${screens.length} screens.`);
}

main();
