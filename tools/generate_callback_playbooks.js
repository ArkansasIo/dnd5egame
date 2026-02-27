const fs = require("fs");
const path = require("path");

const root = process.cwd();
const baseDir = path.join(root, "Untitled", "project", "lotd-conversion");
const execDir = path.join(baseDir, "port-execution-bundle");
const stubsDir = path.join(baseDir, "gbstudio-stubs");
const outDir = path.join(execDir, "callback-playbooks");

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function sanitize(name) {
  return name.replace(/[^a-z0-9_]+/gi, "_").toLowerCase();
}

function main() {
  fs.mkdirSync(outDir, { recursive: true });

  const callbackToScenes = readJson(path.join(execDir, "callback_to_scenes.json"));
  const callbackRefs = readJson(path.join(stubsDir, "callback_references.json"));
  const logic = readJson(path.join(stubsDir, "custom_logic_map.json"));

  const files = [];
  for (const cb of logic.callbacks || []) {
    const scenes = callbackToScenes[cb] || [];
    const refs = callbackRefs[cb] || [];
    const content = [
      `# Callback Playbook: ${cb}`,
      "",
      "## Source References",
      ...(refs.length ? refs.map((r) => `- ${r}`) : ["- (none found)"]),
      "",
      "## Target Scenes",
      ...(scenes.length ? scenes.map((s) => `- ${s}`) : ["- (none mapped)"]),
      "",
      "## Port Steps",
      "- Reproduce branch conditions from C code first.",
      "- Port state updates (door/chest/lever/sconce/npc flags).",
      "- Port text prompts and sequencing.",
      "- Port transitions/battle hooks as custom events.",
      "- Re-test all scenes listed above after each edit.",
      "",
      "## Validation",
      "- Trigger callback from every listed scene.",
      "- Verify state persists correctly after scene change.",
      "- Verify no soft-locks in puzzle/boss flows.",
      "",
    ].join("\n");

    const file = `${sanitize(cb)}.md`;
    fs.writeFileSync(path.join(outDir, file), content, "utf8");
    files.push(file);
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    callbackCount: files.length,
    files,
  };
  fs.writeFileSync(
    path.join(outDir, "manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n",
    "utf8"
  );

  console.log(`Generated ${files.length} callback playbooks.`);
}

main();
