const fs = require("fs");
const path = require("path");

const root = process.cwd();
const baseDir = path.join(
  root,
  "Untitled",
  "project",
  "lotd-conversion"
);
const screenizedDir = path.join(baseDir, "gbstudio-screenized");
const stubsDir = path.join(baseDir, "gbstudio-stubs");
const outDir = path.join(baseDir, "port-execution-bundle");

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function writeJson(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function walk(start, edges) {
  const q = [start];
  const seen = new Set([start]);
  const order = [];
  while (q.length) {
    const cur = q.shift();
    order.push(cur);
    const next = edges.get(cur) || [];
    for (const n of next) {
      if (!seen.has(n)) {
        seen.add(n);
        q.push(n);
      }
    }
  }
  return order;
}

function loadScenes() {
  const dir = path.join(screenizedDir, "screens");
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();
  return files.map((f) => readJson(path.join(dir, f)));
}

function build() {
  fs.mkdirSync(outDir, { recursive: true });

  const scenes = loadScenes();
  const transitions = readJson(path.join(screenizedDir, "transitions.hints.json"));
  const callbackRefs = readJson(path.join(stubsDir, "callback_references.json"));
  const customLogic = readJson(path.join(stubsDir, "custom_logic_map.json"));

  const sceneIds = new Set(scenes.map((s) => s.id));
  const byId = new Map(scenes.map((s) => [s.id, s]));

  const edgeMap = new Map();
  const unresolved = [];
  for (const t of transitions) {
    if (!t.toScreen || !sceneIds.has(t.toScreen)) {
      unresolved.push(t);
      continue;
    }
    if (!edgeMap.has(t.fromScreen)) edgeMap.set(t.fromScreen, []);
    edgeMap.get(t.fromScreen).push(t.toScreen);
  }

  const startScene = "F1_MAP_A_S0_0";
  const bfsOrder = walk(startScene, edgeMap);
  const remaining = scenes
    .map((s) => s.id)
    .filter((id) => !bfsOrder.includes(id))
    .sort();
  const creationOrder = [...bfsOrder, ...remaining];

  const sceneSummaries = scenes.map((s) => {
    const exits = s.exits || [];
    const objects = s.objects || [];
    const todoCallbacks = new Set();
    for (const o of objects) {
      if (o.onOpen) todoCallbacks.add(o.onOpen);
      if (o.onPull) todoCallbacks.add(o.onPull);
      if (o.onLit) todoCallbacks.add(o.onLit);
      if (o.onAction) todoCallbacks.add(o.onAction);
    }
    return {
      id: s.id,
      floor: s.floor,
      mapId: s.mapId,
      screenX: s.screenX,
      screenY: s.screenY,
      objectCount: objects.length,
      exitCount: exits.length,
      callbackCount: todoCallbacks.size,
      callbacks: [...todoCallbacks].sort(),
      hasCrossFloorExit: exits.some((e) => e.toFloor !== s.floor),
    };
  });

  const callbackToScenes = {};
  for (const cb of customLogic.callbacks || []) {
    callbackToScenes[cb] = [];
  }
  for (const s of scenes) {
    for (const o of s.objects || []) {
      const refs = [o.onOpen, o.onPull, o.onLit, o.onAction].filter(Boolean);
      for (const cb of refs) {
        if (!callbackToScenes[cb]) callbackToScenes[cb] = [];
        if (!callbackToScenes[cb].includes(s.id)) callbackToScenes[cb].push(s.id);
      }
    }
  }

  const batches = [];
  const floors = [...new Set(scenes.map((s) => s.floor))].sort((a, b) => a - b);
  for (const floor of floors) {
    const floorScenes = creationOrder.filter((id) => byId.get(id)?.floor === floor);
    batches.push({
      name: `Floor ${floor}`,
      scenes: floorScenes,
      count: floorScenes.length,
    });
  }

  const qualityChecklist = [
    "Every screen scene created with 20x18 dimensions",
    "Collision CSV applied for each scene",
    "All EDGE transitions created",
    "All EXIT transitions created (including cross-floor)",
    "All object actors placed at local coords",
    "Callback scripts ported for chest/lever/sconce/npc actions",
    "Start scene set to F1_MAP_A_S0_0 equivalent",
  ];

  const executionPlan = {
    generatedAt: new Date().toISOString(),
    startScene,
    sceneCount: scenes.length,
    transitionHintCount: transitions.length,
    unresolvedTransitionCount: unresolved.length,
    creationOrder,
    batches,
    qualityChecklist,
  };

  writeJson(path.join(outDir, "execution_plan.json"), executionPlan);
  writeJson(path.join(outDir, "scene_summaries.json"), sceneSummaries);
  writeJson(path.join(outDir, "callback_to_scenes.json"), callbackToScenes);
  writeJson(path.join(outDir, "unresolved_transitions.json"), unresolved);

  const csvHeader = [
    "scene_id",
    "floor",
    "map_id",
    "screen_x",
    "screen_y",
    "object_count",
    "exit_count",
    "callback_count",
    "has_cross_floor_exit",
  ].join(",");
  const csvRows = sceneSummaries.map((s) =>
    [
      s.id,
      s.floor,
      s.mapId,
      s.screenX,
      s.screenY,
      s.objectCount,
      s.exitCount,
      s.callbackCount,
      s.hasCrossFloorExit ? "true" : "false",
    ].join(",")
  );
  fs.writeFileSync(
    path.join(outDir, "scene_build_sheet.csv"),
    [csvHeader, ...csvRows].join("\n") + "\n",
    "utf8"
  );

  const markdown = [
    "# Port Execution Summary",
    "",
    `- Start scene: \`${startScene}\``,
    `- Scene count: ${scenes.length}`,
    `- Transition hints: ${transitions.length}`,
    `- Unresolved transitions: ${unresolved.length}`,
    "",
    "## Floor Batches",
    ...batches.map((b) => `- ${b.name}: ${b.count} scenes`),
    "",
    "## Callback Coverage",
    ...Object.keys(callbackToScenes)
      .sort()
      .map((k) => `- ${k}: ${callbackToScenes[k].length} scenes`),
    "",
    "## Quality Checklist",
    ...qualityChecklist.map((q) => `- [ ] ${q}`),
    "",
  ].join("\n");
  fs.writeFileSync(path.join(outDir, "PORT_EXECUTION_SUMMARY.md"), markdown, "utf8");

  const manifest = {
    generatedAt: executionPlan.generatedAt,
    files: [
      "execution_plan.json",
      "scene_summaries.json",
      "scene_build_sheet.csv",
      "callback_to_scenes.json",
      "unresolved_transitions.json",
      "PORT_EXECUTION_SUMMARY.md",
    ],
  };
  writeJson(path.join(outDir, "manifest.json"), manifest);

  console.log(
    `Built execution bundle: ${scenes.length} scenes, ${transitions.length} transitions, ${unresolved.length} unresolved.`
  );
}

build();
