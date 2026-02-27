const fs = require("fs");
const path = require("path");

const root = process.cwd();
const convDir = path.join(root, "Untitled", "project", "lotd-conversion");
const outDir = path.join(convDir, "gbstudio-screenized");
const decodedDir = path.join(convDir, "decoded-maps");

const SCREEN_W = 20;
const SCREEN_H = 18;

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function writeJson(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function key(floor, mapId) {
  return `${floor}:${mapId}`;
}

function screenId(floor, mapId, sx, sy) {
  return `F${floor}_${mapId}_S${sx}_${sy}`;
}

function toDecodedPath(floor, mapId) {
  return path.join(decodedDir, `floor${floor}_${mapId.toLowerCase()}.json`);
}

function getObjectsForMap(floorObj, mapId) {
  const byMap = (arr) => arr.filter((x) => x.map === mapId);
  return {
    chests: byMap(floorObj.chests).map((x) => ({ objectType: "CHEST", ...x })),
    signs: byMap(floorObj.signs).map((x) => ({ objectType: "SIGN", ...x })),
    levers: byMap(floorObj.levers).map((x) => ({ objectType: "LEVER", ...x })),
    doors: byMap(floorObj.doors).map((x) => ({
      objectType: "DOOR",
      doorType: x.type,
      ...x,
    })),
    sconces: byMap(floorObj.sconces).map((x) => ({ objectType: "SCONCE", ...x })),
    npcs: byMap(floorObj.npcs).map((x) => ({ objectType: "NPC", ...x })),
    exits: byMap(floorObj.exits).map((x) => ({ objectType: "EXIT", ...x })),
  };
}

function chunkCollisions(decoded, sx, sy) {
  const startX = sx * SCREEN_W;
  const startY = sy * SCREEN_H;
  const grid = [];
  for (let y = 0; y < SCREEN_H; y++) {
    const row = [];
    for (let x = 0; x < SCREEN_W; x++) {
      const gx = startX + x;
      const gy = startY + y;
      if (gy >= decoded.height || gx >= decoded.width) {
        row.push(1);
      } else {
        row.push(decoded.collisions[gy][gx]);
      }
    }
    grid.push(row);
  }
  return grid;
}

function insideChunk(gx, gy, sx, sy) {
  const x0 = sx * SCREEN_W;
  const y0 = sy * SCREEN_H;
  return gx >= x0 && gx < x0 + SCREEN_W && gy >= y0 && gy < y0 + SCREEN_H;
}

function localPos(gx, gy, sx, sy) {
  return {
    x: gx - sx * SCREEN_W,
    y: gy - sy * SCREEN_H,
  };
}

function writeCollisionCsv(filePath, grid) {
  const csv = grid.map((r) => r.join(",")).join("\n") + "\n";
  fs.writeFileSync(filePath, csv, "utf8");
}

function inferDestFloor(currentFloor, toFloorBank) {
  if (!toFloorBank || toFloorBank === "NULL") return currentFloor;
  const m = String(toFloorBank).match(/floor(\d+)/i);
  return m ? Number(m[1]) : currentFloor;
}

function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const bySceneDir = path.join(outDir, "screens");
  const collDir = path.join(outDir, "collision-csv");
  fs.mkdirSync(bySceneDir, { recursive: true });
  fs.mkdirSync(collDir, { recursive: true });

  const all = readJson(path.join(convDir, "all-floors.json"));

  const mapScreens = new Map();
  const screens = [];
  const transitionHints = [];

  for (const floor of all.floors) {
    for (const map of floor.maps) {
      const decPath = toDecodedPath(floor.floorNumber, map.id);
      if (!fs.existsSync(decPath)) continue;
      const decoded = readJson(decPath);

      const sxCount = Math.ceil(decoded.width / SCREEN_W);
      const syCount = Math.ceil(decoded.height / SCREEN_H);

      mapScreens.set(key(floor.floorNumber, map.id), {
        floor: floor.floorNumber,
        mapId: map.id,
        sxCount,
        syCount,
        width: decoded.width,
        height: decoded.height,
      });

      const objects = getObjectsForMap(floor, map.id);
      const allObjects = [
        ...objects.chests,
        ...objects.signs,
        ...objects.levers,
        ...objects.doors,
        ...objects.sconces,
        ...objects.npcs,
      ];

      for (let sy = 0; sy < syCount; sy++) {
        for (let sx = 0; sx < sxCount; sx++) {
          const id = screenId(floor.floorNumber, map.id, sx, sy);
          const collisions = chunkCollisions(decoded, sx, sy);
          const chunkObjects = allObjects
            .filter((o) => insideChunk(o.x, o.y, sx, sy))
            .map((o) => ({
              ...o,
              local: localPos(o.x, o.y, sx, sy),
            }));

          const chunkExits = objects.exits
            .filter((o) => insideChunk(o.x, o.y, sx, sy))
            .map((o) => ({
              ...o,
              local: localPos(o.x, o.y, sx, sy),
              toFloor: inferDestFloor(floor.floorNumber, o.toFloorBank),
            }));

          const scene = {
            id,
            floor: floor.floorNumber,
            mapId: map.id,
            screenX: sx,
            screenY: sy,
            screenWidth: SCREEN_W,
            screenHeight: SCREEN_H,
            mapWidth: decoded.width,
            mapHeight: decoded.height,
            worldOrigin: { x: sx * SCREEN_W, y: sy * SCREEN_H },
            objects: chunkObjects,
            exits: chunkExits,
            collisions,
          };

          screens.push(scene);
          writeJson(path.join(bySceneDir, `${id.toLowerCase()}.json`), scene);
          writeCollisionCsv(
            path.join(collDir, `${id.toLowerCase()}.csv`),
            collisions
          );
        }
      }
    }
  }

  for (const scene of screens) {
    const k = key(scene.floor, scene.mapId);
    const ms = mapScreens.get(k);
    if (!ms) continue;

    const sx = scene.screenX;
    const sy = scene.screenY;

    if (sx > 0) {
      transitionHints.push({
        kind: "EDGE",
        fromScreen: scene.id,
        edge: "LEFT",
        toScreen: screenId(scene.floor, scene.mapId, sx - 1, sy),
        spawnHint: { x: SCREEN_W - 2, y: 8 },
      });
    }
    if (sx + 1 < ms.sxCount) {
      transitionHints.push({
        kind: "EDGE",
        fromScreen: scene.id,
        edge: "RIGHT",
        toScreen: screenId(scene.floor, scene.mapId, sx + 1, sy),
        spawnHint: { x: 1, y: 8 },
      });
    }
    if (sy > 0) {
      transitionHints.push({
        kind: "EDGE",
        fromScreen: scene.id,
        edge: "UP",
        toScreen: screenId(scene.floor, scene.mapId, sx, sy - 1),
        spawnHint: { x: 10, y: SCREEN_H - 2 },
      });
    }
    if (sy + 1 < ms.syCount) {
      transitionHints.push({
        kind: "EDGE",
        fromScreen: scene.id,
        edge: "DOWN",
        toScreen: screenId(scene.floor, scene.mapId, sx, sy + 1),
        spawnHint: { x: 10, y: 1 },
      });
    }

    for (const ex of scene.exits) {
      const targetMeta = mapScreens.get(key(ex.toFloor, ex.toMap));
      if (!targetMeta) {
        transitionHints.push({
          kind: "EXIT",
          fromScreen: scene.id,
          at: { x: ex.local.x, y: ex.local.y },
          toFloor: ex.toFloor,
          toMap: ex.toMap,
          toWorld: { x: ex.toX, y: ex.toY },
          toScreen: null,
          note: "Destination map not found in decoded set",
        });
        continue;
      }

      const toSX = Math.floor(ex.toX / SCREEN_W);
      const toSY = Math.floor(ex.toY / SCREEN_H);
      transitionHints.push({
        kind: "EXIT",
        fromScreen: scene.id,
        at: { x: ex.local.x, y: ex.local.y },
        toFloor: ex.toFloor,
        toMap: ex.toMap,
        toWorld: { x: ex.toX, y: ex.toY },
        toScreen: screenId(ex.toFloor, ex.toMap, toSX, toSY),
        toLocal: { x: ex.toX % SCREEN_W, y: ex.toY % SCREEN_H },
        direction: ex.heading,
        exitType: ex.exitType || null,
      });
    }
  }

  writeJson(path.join(outDir, "screens.index.json"), screens);
  writeJson(path.join(outDir, "transitions.hints.json"), transitionHints);

  const manifest = {
    generatedAt: new Date().toISOString(),
    screenCount: screens.length,
    transitionHintCount: transitionHints.length,
    screenSize: { width: SCREEN_W, height: SCREEN_H },
    files: [
      "screens.index.json",
      "screens/*.json",
      "collision-csv/*.csv",
      "transitions.hints.json",
    ],
  };
  writeJson(path.join(outDir, "manifest.json"), manifest);

  console.log(
    `Screenized ${screens.length} screens and ${transitionHints.length} transition hints.`
  );
}

main();
