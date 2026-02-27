const fs = require("fs");
const path = require("path");

const root = process.cwd();
const srcDir = path.join(root, "src");
const dataDir = path.join(root, "data");
const outDir = path.join(root, "Untitled", "project", "lotd-conversion");

function stripComments(input) {
  return input
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
}

function findBlock(text, signatureRegex) {
  const m = signatureRegex.exec(text);
  if (!m) return null;
  const start = text.indexOf("{", m.index);
  if (start < 0) return null;
  let depth = 0;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return text.slice(start + 1, i);
      }
    }
  }
  return null;
}

function splitEntries(block) {
  const entries = [];
  let depth = 0;
  let entryStart = -1;
  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (ch === "{") {
      if (depth === 0) entryStart = i + 1;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && entryStart >= 0) {
        const raw = block.slice(entryStart, i).trim();
        if (raw && !/^END\b/.test(raw)) entries.push(raw);
        entryStart = -1;
      }
    }
  }
  return entries;
}

function splitCsvTopLevel(raw) {
  const parts = [];
  let current = "";
  let depthParen = 0;
  let inStr = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const prev = i > 0 ? raw[i - 1] : "";
    if (ch === '"' && prev !== "\\") inStr = !inStr;
    if (!inStr) {
      if (ch === "(") depthParen++;
      else if (ch === ")" && depthParen > 0) depthParen--;
      else if (ch === "," && depthParen === 0) {
        parts.push(current.trim());
        current = "";
        continue;
      }
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function parseArray(text, type, name) {
  const block = findBlock(
    text,
    new RegExp(`static\\s+const\\s+${type}\\s+${name}\\s*\\[\\]\\s*=`, "m")
  );
  if (!block) return [];
  const entries = splitEntries(block);
  return entries
    .map((e) => splitCsvTopLevel(e))
    .filter((fields) => fields.length && fields[0] !== "END");
}

function loadIncbinMap() {
  const files = fs
    .readdirSync(dataDir)
    .filter((f) => /^bank\d+\.c$/i.test(f));

  const map = {};
  for (const file of files) {
    const text = fs.readFileSync(path.join(dataDir, file), "utf8");
    const re = /INCBIN\(([^,]+),\s*"([^"]+)"\)/g;
    let m;
    while ((m = re.exec(text))) {
      map[m[1].trim()] = m[2].trim();
    }
  }
  return map;
}

function toObjMaps(rows, incbin) {
  return rows.map((f) => ({
    id: f[0],
    bank: f[1],
    dataSymbol: f[2],
    width: Number(f[3]),
    height: Number(f[4]),
    sourceTilemap: incbin[f[2]] || null,
  }));
}

function toObjChests(rows) {
  return rows.map((f) => ({
    id: f[0],
    map: f[1],
    x: Number(f[2]),
    y: Number(f[3]),
    locked: f[4],
    magicKeyUnlock: f[5],
    openMessage: f[6] || null,
    items: f[7] || null,
    onOpen: f[8] || null,
  }));
}

function toObjExits(rows) {
  return rows.map((f) => ({
    map: f[0],
    x: Number(f[1]),
    y: Number(f[2]),
    toMap: f[3],
    toX: Number(f[4]),
    toY: Number(f[5]),
    heading: f[6],
    exitType: f[7] || null,
    toFloorBank: f[8] || null,
  }));
}

function toObjSigns(rows) {
  return rows.map((f) => ({
    map: f[0],
    x: Number(f[1]),
    y: Number(f[2]),
    direction: f[3],
    message: f[4] || null,
  }));
}

function toObjLevers(rows) {
  return rows.map((f) => ({
    id: f[0],
    map: f[1],
    x: Number(f[2]),
    y: Number(f[3]),
    oneShot: f[4],
    stuck: f[5],
    onPull: f[6] || null,
  }));
}

function toObjDoors(rows) {
  return rows.map((f) => ({
    id: f[0],
    map: f[1],
    x: Number(f[2]),
    y: Number(f[3]),
    type: f[4],
    magicKeyUnlock: f[5],
    startsOpen: f[6],
  }));
}

function toObjSconces(rows) {
  return rows.map((f) => ({
    id: f[0],
    map: f[1],
    x: Number(f[2]),
    y: Number(f[3]),
    startsLit: f[4],
    flameColor: f[5],
    onLit: f[6] || null,
  }));
}

function toObjNpcs(rows) {
  return rows.map((f) => ({
    id: f[0],
    map: f[1],
    x: Number(f[2]),
    y: Number(f[3]),
    monsterType: f[4],
    powerTier: f[5],
    onAction: f[6] || null,
  }));
}

const MAP_TILE_LOOKUP = [
  0x00, 0x02, 0x04, 0x06, 0x08, 0x0a, 0x0c, 0x0e,
  0x20, 0x22, 0x24, 0x26, 0x28, 0x2a, 0x2c, 0x2e,
  0x40, 0x42, 0x44, 0x46, 0x48, 0x4a, 0x4c, 0x4e,
  0x60, 0x62, 0x64, 0x66, 0x68, 0x6a, 0x6c, 0x6e,
  0x80, 0x82, 0x84, 0x86, 0x88, 0x8a, 0x8c, 0x8e,
  0xa0, 0xa2, 0xa4, 0xa6, 0xa8, 0xaa, 0xac, 0xae,
  0xc0, 0xc2, 0xc4, 0xc6, 0xc8, 0xca, 0xcc, 0xce,
  0xe0, 0xe2, 0xe4, 0xe6, 0xe8, 0xea, 0xec, 0xee,
];

function mapAttrName(v) {
  if (v === 0) return "MAP_WALL";
  if (v === 1) return "MAP_GROUND";
  if (v === 2) return "MAP_EXIT";
  if (v === 3) return "MAP_SPECIAL";
  return "UNKNOWN";
}

function decodeTilemap(mapEntry) {
  if (!mapEntry || !mapEntry.sourceTilemap) return null;
  const tilemapPath = path.join(root, mapEntry.sourceTilemap);
  if (!fs.existsSync(tilemapPath)) return null;

  const buf = fs.readFileSync(tilemapPath);
  const expected = mapEntry.width * mapEntry.height * 2;
  if (buf.length < expected) return null;

  const cells = [];
  const collisions = [];

  for (let y = 0; y < mapEntry.height; y++) {
    const row = [];
    const collisionRow = [];

    for (let x = 0; x < mapEntry.width; x++) {
      const off = (x + y * mapEntry.width) * 2;
      const t = buf[off];
      const attr = buf[off + 1];
      const tileIndex = t & 0x3f;
      const mapAttr = (t >> 6) & 0x03;

      row.push({
        x,
        y,
        tileIndex,
        tileBase: MAP_TILE_LOOKUP[tileIndex],
        mapAttr,
        mapAttrName: mapAttrName(mapAttr),
        cgbAttr: attr,
      });
      collisionRow.push(mapAttr === 0 ? 1 : 0);
    }

    cells.push(row);
    collisions.push(collisionRow);
  }

  return {
    mapId: mapEntry.id,
    width: mapEntry.width,
    height: mapEntry.height,
    sourceTilemap: mapEntry.sourceTilemap,
    cells,
    collisions,
  };
}

function parseFloor(file, incbin) {
  const full = path.join(srcDir, file);
  const raw = fs.readFileSync(full, "utf8");
  const text = stripComments(raw);

  const floorNumMatch = file.match(/floor(\d+)\.c$/);
  const floorNumber = floorNumMatch ? Number(floorNumMatch[1]) : null;

  const idMatch = text.match(/#define\s+ID\s+([^\r\n]+)/);
  const defaultXMatch = text.match(/#define\s+DEFAULT_X\s+([^\r\n]+)/);
  const defaultYMatch = text.match(/#define\s+DEFAULT_Y\s+([^\r\n]+)/);

  const maps = toObjMaps(parseArray(text, "Map", "maps"), incbin);
  const chests = toObjChests(parseArray(text, "Chest", "chests"));
  const exits = toObjExits(parseArray(text, "Exit", "exits"));
  const signs = toObjSigns(parseArray(text, "Sign", "signs"));
  const levers = toObjLevers(parseArray(text, "Lever", "levers"));
  const doors = toObjDoors(parseArray(text, "Door", "doors"));
  const sconces = toObjSconces(parseArray(text, "Sconce", "sconces"));
  const npcs = toObjNpcs(parseArray(text, "NPC", "npcs"));

  return {
    sourceFile: `src/${file}`,
    floorNumber,
    id: idMatch ? idMatch[1].trim() : null,
    defaultX: defaultXMatch ? Number(defaultXMatch[1].trim()) : null,
    defaultY: defaultYMatch ? Number(defaultYMatch[1].trim()) : null,
    maps,
    chests,
    exits,
    signs,
    levers,
    doors,
    sconces,
    npcs,
  };
}

function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const decodedDir = path.join(outDir, "decoded-maps");
  fs.mkdirSync(decodedDir, { recursive: true });

  const incbin = loadIncbinMap();
  const floorFiles = fs
    .readdirSync(srcDir)
    .filter((f) => /^floor\d+\.c$/i.test(f))
    .sort((a, b) => {
      const na = Number(a.match(/\d+/)[0]);
      const nb = Number(b.match(/\d+/)[0]);
      return na - nb;
    });

  const floors = floorFiles.map((f) => parseFloor(f, incbin));

  for (const floor of floors) {
    const out = path.join(outDir, `floor${floor.floorNumber}.json`);
    fs.writeFileSync(out, JSON.stringify(floor, null, 2) + "\n", "utf8");

    for (const mapEntry of floor.maps) {
      const decoded = decodeTilemap(mapEntry);
      if (!decoded) continue;

      const mapTag = `${floor.floorNumber}_${mapEntry.id}`.toLowerCase();
      const jsonOut = path.join(decodedDir, `floor${mapTag}.json`);
      fs.writeFileSync(jsonOut, JSON.stringify(decoded, null, 2) + "\n", "utf8");

      const csvOut = path.join(decodedDir, `floor${mapTag}.collisions.csv`);
      const csv = decoded.collisions.map((r) => r.join(",")).join("\n") + "\n";
      fs.writeFileSync(csvOut, csv, "utf8");
    }
  }

  const summary = {
    generatedAt: new Date().toISOString(),
    floorCount: floors.length,
    floors: floors.map((f) => ({
      floor: f.floorNumber,
      maps: f.maps.length,
      chests: f.chests.length,
      exits: f.exits.length,
      signs: f.signs.length,
      levers: f.levers.length,
      doors: f.doors.length,
      sconces: f.sconces.length,
      npcs: f.npcs.length,
    })),
  };

  fs.writeFileSync(
    path.join(outDir, "summary.json"),
    JSON.stringify(summary, null, 2) + "\n",
    "utf8"
  );

  const all = { generatedAt: summary.generatedAt, floors };
  fs.writeFileSync(
    path.join(outDir, "all-floors.json"),
    JSON.stringify(all, null, 2) + "\n",
    "utf8"
  );

  console.log(`Wrote ${floors.length} floor files to ${outDir}`);
}

main();
