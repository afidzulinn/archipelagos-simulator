#!/usr/bin/env node
'use strict';
// Local smoke test for Kepulauan Seribu 3D:
// verifies deterministic build, dataset integrity, 110-island terrain/BATNAS/piers/reefs/wrecks/NPC batching,
// OBIS species distribution, and speedboat A* navigation.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'src');
const fullRes = process.argv.includes('--full-res');
const checkDist = process.argv.includes('--check-dist');
const t0 = Date.now();
const ok = msg => console.log('  [PASS] ' + msg);
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');

function readSrc(name) {
  return fs.readFileSync(path.join(srcDir, name), 'utf8').replace(/\r/g, '');
}

// Minimal 2D canvas mock with exact scanline polygon fill so geo.js localField() + edt() run natively in Node.
function makeMockCanvas() {
  const el = { width: 1, height: 1 };
  let buf = null, polys = [], cur = [];
  const ctx = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, textAlign: 'left', font: '',
    beginPath() { cur = []; },
    moveTo(x, y) { cur.push([x, y]); },
    lineTo(x, y) { cur.push([x, y]); },
    closePath() { if (cur.length >= 3) polys.push(cur); cur = []; },
    arc() {},
    fillRect() {}, strokeRect() {}, fillText() {},
    fill() {
      if (cur.length >= 3) { polys.push(cur); cur = []; }
      const W = el.width | 0, H = el.height | 0;
      if (!buf || buf.length !== W * H * 4) buf = new Uint8ClampedArray(W * H * 4);
      for (const ring of polys) {
        let minY = H, maxY = -1;
        for (const p of ring) { if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1]; }
        const y0 = Math.max(0, Math.floor(minY)), y1 = Math.min(H - 1, Math.ceil(maxY));
        for (let y = y0; y <= y1; y++) {
          const sy = y + 0.5, xs = [];
          for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [ax, ay] = ring[j], [bx, by] = ring[i];
            if ((ay > sy) !== (by > sy)) xs.push(ax + (sy - ay) * (bx - ax) / (by - ay));
          }
          xs.sort((a, b) => a - b);
          for (let k = 0; k + 1 < xs.length; k += 2) {
            const x0 = Math.max(0, Math.ceil(xs[k] - 0.5)), x1 = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
            for (let x = x0; x <= x1; x++) buf[(y * W + x) * 4 + 3] = 255;
          }
        }
      }
      polys = [];
    },
    getImageData(x, y, w, h) {
      const W = el.width | 0, H = el.height | 0;
      if (!buf || buf.length !== W * H * 4) buf = new Uint8ClampedArray(W * H * 4);
      return { data: buf, width: w, height: h };
    }
  };
  el.getContext = () => ctx;
  return el;
}

function makeMockEl() {
  const el = {
    textContent: '', innerHTML: '', value: '', hidden: false, disabled: false, title: '',
    style: {}, dataset: {},
    classList: { contains: () => false, toggle() {}, add() {}, remove() {} },
    setAttribute() {}, getAttribute: () => '', addEventListener() {}, click() {},
    replaceChildren() {}, add() {}, querySelector: () => el, querySelectorAll: () => []
  };
  el.firstElementChild = { style: {} };
  return el;
}

console.log('1. Checking deterministic build & single-HTML invariants...');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'seribu-smoke-'));
const buildA = path.join(tmpDir, 'a.html');
const buildB = path.join(tmpDir, 'b.html');
try {
  execFileSync(process.execPath, [path.join(srcDir, 'build.cjs'), buildA], { cwd: root, stdio: 'pipe' });
  execFileSync(process.execPath, [path.join(srcDir, 'build.cjs'), buildB], { cwd: root, stdio: 'pipe' });
  const htmlA = fs.readFileSync(buildA);
  const htmlB = fs.readFileSync(buildB);
  const hashA = sha256(htmlA);
  assert.equal(hashA, sha256(htmlB), 'Two consecutive builds must produce byte-identical HTML');
  const htmlText = htmlA.toString('utf8');
  assert(!/<script[^>]+src=["']https?:/i.test(htmlText), 'Built HTML must not load external scripts');
  assert(!/<link[^>]+href=["']https?:/i.test(htmlText), 'Built HTML must not load external stylesheets');
  assert(htmlText.includes('const geoExtra='), 'Built HTML must embed geoExtra');
  ok(`Deterministic build verified (${(htmlA.length / 1e6).toFixed(2)} MB, sha256 ${hashA.slice(0, 12)})`);
  if (checkDist) {
    const distPath = path.join(root, 'index.html');
    assert(fs.existsSync(distPath), 'index.html must exist when --check-dist is set');
    assert.equal(sha256(fs.readFileSync(distPath)), hashA, 'index.html is stale; run node src/build.cjs');
    ok('index.html matches fresh build');
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

console.log('2. Validating src/data/islands.json & src/data/geo-extra.json...');
const islands = JSON.parse(readSrc('data/islands.json'));
const chunks = JSON.parse(readSrc('data/island-detail.json'));
const metadata = JSON.parse(fs.readFileSync(path.join(root, 'seribu_datasets', 'processed', 'islands_metadata.json'), 'utf8'));
assert.equal(metadata.length, islands.length);
const mappedPiers = Object.values(chunks).filter(v => v.pier);
assert.equal(mappedPiers.length, 37, 'Review pier coverage and update map attribution after a dataset refresh');
assert(chunks[48].poi.some(([kind]) => kind === 'turtle'), 'Missing Pramuka hatchery');
let footprints = 0;
for (const [id, chunk] of Object.entries(chunks)) {
  const bytes = Buffer.from(chunk.houses || '', 'base64');
  assert.equal(bytes.length % 7, 0, 'Invalid house stride on island ' + id);
  footprints += bytes.length / 7;
  for (const line of [...(chunk.pier || []), ...(chunk.roads || []), ...[chunk.link, chunk.main].filter(Boolean)]) {
    assert(line.length >= 2 && line.every(pt => pt.length === 2 && pt.every(Number.isFinite)));
    for (let j = 1; j < line.length; j++) assert.notDeepEqual(line[j], line[j-1], 'Degenerate segment ' + id);
  }
}
assert(footprints > 5000);
ok(footprints + ' compact OSM footprints, 37 mapped piers and finite road coordinates');
const geoExtra = JSON.parse(readSrc('data/geo-extra.json'));
assert.equal(islands.length, 110, 'Expected 110 islands');
islands.forEach((isle, idx) => {
  assert.equal(isle.id, idx + 1, `Island ID mismatch at index ${idx}`);
  assert(Array.isArray(isle.poly) && isle.poly.length >= 4, `Island ${isle.id} polygon too short`);
  const first = isle.poly[0], last = isle.poly[isle.poly.length - 1];
  assert.equal(first[0], last[0], `Island ${isle.id} polygon not closed (lon)`);
  assert.equal(first[1], last[1], `Island ${isle.id} polygon not closed (lat)`);
  assert(Number.isFinite(isle.lon) && Number.isFinite(isle.lat) && isle.ha > 0, `Island ${isle.id} invalid coords/ha`);
});
assert.equal(islands[56].name, 'Nirwana', 'id=57 must be verified as Pulau Nirwana');
for (const id of [3, 24, 47, 70]) {
  assert.equal(islands[id - 1].name, null, `id=${id} shoal/reef must stay unnamed`);
  assert(geoExtra.features[String(id)], `id=${id} must have verified feature label`);
}
const settledIds = islands.filter(i => i.settled).map(i => i.id);
assert.equal(settledIds.length, 11, 'Expected 11 settled islands');
for (const id of settledIds) {
  assert(Array.isArray(geoExtra.jetties[String(id)]), `Settled island ${id} missing pier in geoExtra.jetties`);
}
const jettyIds = Object.keys(geoExtra.jetties);
assert(jettyIds.length >= 60, `Expected >=60 verified jetties, got ${jettyIds.length}`);
const bathyBytes = Buffer.from(geoExtra.bathy.data, 'base64');
assert.equal(bathyBytes.length, geoExtra.bathy.w * geoExtra.bathy.h, 'BATNAS grid byte length mismatch');
const obisZones = geoExtra.obis.zones || {};
assert(Object.keys(obisZones).length >= 80, 'Expected >=80 OBIS-verified species');
ok(`Data OK: 110 islands, 11/11 settled piers (${jettyIds.length} total), ${geoExtra.bathy.w}x${geoExtra.bathy.h} BATNAS, ${Object.keys(obisZones).length} OBIS species`);

console.log('3. Running headless engine simulation (all 110 islands)...');
const engine = '!' + readSrc('vendor/three.min.js').slice(readSrc('vendor/three.min.js').indexOf('/**'));
const modules = [
  'main.js', 'field.js', 'geo.js', 'utility.js', 'terrain.js', 'trees.js',
  'species.js', 'journal.js', 'places.js', 'arch.js', 'port.js', 'garden.js',
  'walk.js', 'model.js', 'cutter.js', 'helm.js', 'fauna.js', 'wreck.js', 'people.js', 'village.js', 'island.js', 'coastal.js', 'traffic.js', 'explore.js', 'sound.js'
];
const appCode = modules.map(f => readSrc('js/' + f)).join('\n').replace(/\/\*@([\w.]+)\*\//g, (_, name) => '`\n' + readSrc('shaders/' + name) + '`');
const els = new Map();
const mockDoc = {
  body: { classList: { contains: () => false, toggle() {} } },
  getElementById(id) { if (!els.has(id)) els.set(id, makeMockEl()); return els.get(id); },
  createElement(tag) { return tag === 'canvas' ? makeMockCanvas() : makeMockEl(); }
};
const THREE = {};
new Function('exports', 'module', engine)(THREE, { exports: THREE });
const harness = [
  `'use strict';`,
  `const source = ${readSrc('data/islands.json')};`,
  `const shorelines = ${readSrc('data/mainland.json')};`,
  `const geoExtra = ${readSrc('data/geo-extra.json')};`,
  `const islandDetail = ${readSrc('data/island-detail.json')};`,
  `const assets = {}, icons = {};`,
  `function updateCam(){}`,
  `function islandsFish(){}`,
  `function boatMessage(){}`,
  `let angler = false;`,
  appCode,
  `world = new THREE.Group();`,
  `view = new THREE.PerspectiveCamera(50, 16 / 9, near, far);`,
  `sail = new THREE.Group();`,
  `controls = { target: new THREE.Vector3(), minDistance: 3, maxDistance: 1000, update(){} };`,
  `atlasMode = false;`,
  // Speed up 110-island sweep with 256px EDT unless --full-res is passed (still runs real geo.js + edt).
  fullRes ? '' : `const _realLocalField = localField; localField = (cx, cz, side, n) => _realLocalField(cx, cz, side, Math.min(n, 256));`,
  `return {`,
  `  isles, getIsle, bathyAt, geo, project, loadIsland, sitePoints, makeGarden, clearGarden,`,
  `  spawnHumans, animateTown, villageStatus, fishHere, homeFor, records, liveFish, fishCSV,`,
  `  findBerth, planLeg, clearSea, deckHeight, geographic, releaseIsland, updateFacades,`,
  `  scene:world, streamIsles, updateTraffic, clearSailing, logSailing, exploration,`,
  `  prepareSailing(){ nauticalSky = new THREE.Group(); return nauticalScene(); },`,
  `  getLocal3: () => local3, getGarden: () => garden,`,
  `  setChosen: i => { chosen = i; },`,
  `  setClock: t => { clock = t; },`,
  `  setTrip: t => { trip = t; },`,
  `  view`,
  `};`
].join('\n');
let capturedCsv = '';
const mockBlob = class { constructor(parts) { this.text = parts.join(''); } };
const mockURL = {
  createObjectURL(blob) { capturedCsv = blob.text || ''; return 'blob:smoke'; },
  revokeObjectURL() {}
};
const sim = new Function('THREE', 'document', 'window', 'self', 'localStorage', 'innerWidth', 'innerHeight', 'Blob', 'URL', harness)(
  THREE, mockDoc, {}, {}, { getItem: () => null, setItem() {} }, 1280, 720, mockBlob, mockURL
);

// 3a. BATNAS sanity & realistic depth contrast.
let minBat = Infinity, maxBat = -Infinity;
for (const isle of sim.isles) {
  const b = sim.bathyAt(isle.lon, isle.lat);
  assert(Number.isFinite(b) && b >= 0 && b <= 130, `Invalid bathyAt at island ${isle.id}: ${b}`);
  if (b < minBat) minBat = b;
  if (b > maxBat) maxBat = b;
}
const shallowSouth = sim.bathyAt(106.734, -6.034); // Onrust/Kelor shallow zone
const deepChannel = sim.bathyAt(106.50, -5.78);    // Deep channel north of Tidung
assert(deepChannel > shallowSouth + 10, `Expected deeper mid-channel (${deepChannel}m) than Onrust (${shallowSouth}m)`);
ok(`BATNAS verified: Onrust/Kelor ~${shallowSouth.toFixed(1)}m vs Tidung channel ~${deepChannel.toFixed(1)}m`);

// 3b. Sweep all 110 islands: terrain, piers, dive spots, wrecks, reefs, and NPC instancing.
let totalSpots = 0, minSpots = Infinity, piersPlaced = 0, reefChecked = 0;
let npcTotalWalkers = 0, npcMaxBatches = 0, npcIslands = 0;
const reefSample = new Set([...settledIds, 3, 24, 47, 57, 70, 84, 94]);

for (const isle of sim.isles) {
  const entry = metadata[isle.id-1];
  assert.equal(entry.id, isle.id);
  assert.equal(entry.chunk, chunks[isle.id] ? 'src/data/island-detail.json#/' + isle.id : null);
  assert(Math.abs(entry.x-isle.box.mx*128) < .001 && Math.abs(entry.z-isle.box.mz*128) < .001, 'Stale detail origin');
  assert(isle.ring.every(([x,z])=>Math.hypot(x*128-entry.x,z*128-entry.z) < entry.radius+.001), 'Invalid chunk radius');
  const ti = Date.now();
  sim.setChosen(isle);
  sim.loadIsland();
  const ms = Date.now() - ti;
  if (ms > 1500) console.log(`    [slow] island ${isle.id} (${isle.name || 'unnamed'}): ${ms}ms`);
  if (isle.id % 25 === 0) console.log(`    ... checked ${isle.id}/110 islands (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  const loc = sim.getLocal3();
  assert(loc.spots && loc.spots.length >= 1, `Island ${isle.id} (${isle.name}) has 0 dive spots`);
  for (const s of loc.spots) {
    assert(Number.isFinite(s.x) && Number.isFinite(s.z) && s.depth > 0, `Invalid dive spot on island ${isle.id}`);
  }
  totalSpots += loc.spots.length;
  if (loc.spots.length < minSpots) minSpots = loc.spots.length;

  assert(loc.wreck && Array.isArray(loc.wreck.hull) && loc.wreck.depth > 0, `Invalid wreck on island ${isle.id}`);
  assert(loc.wreck.hull.every(Number.isFinite) && Number.isFinite(loc.wreck.eye), `NaN wreck coords on island ${isle.id}`);

  if (geoExtra.jetties[String(isle.id)]) {
    assert(loc.town.pier, `Island ${isle.id} has jetty in geoExtra but streetPlan produced no pier`);
    piersPlaced++;
  }

  if (isle.settled) {
    assert(chunks[isle.id].main.length >= 2 && loc.roads.length > 0, 'Missing OSM spine ' + isle.id);
    assert(loc.town.homes.some(o => o.mapped), 'Missing mapped buildings on ' + isle.id);
    assert(loc.shops.length > 0, 'Missing visitable food stall on ' + isle.id);
    if (isle.id === 1 || isle.id === 48) {
      assert(loc.facades.length > 1, 'Dense settlement should be tiled');
      const tile = loc.facades[0];
      sim.view.position.copy(tile.geometry.boundingSphere.center);
      sim.updateFacades();
      assert(tile.visible);
      let freed = false;
      tile.geometry.addEventListener('dispose', () => { freed = true; });
      sim.view.position.y += 500;
      sim.updateFacades();
      assert(freed && !tile.visible, 'Distant facade buffers were not released');
    }
  }
  if (loc.town.bridge) {
    const other = sim.getIsle(chunks[isle.id].to);
    const row = loc.town.bridge, opposite = chunks[other.id].link;
    assert.equal(row.length, opposite.length);
    row.forEach((p, k) => {
      const [x,z] = sim.geographic(isle,p);
      const [u,v] = sim.geographic(other,opposite.at(-1-k).map(m => m*.128));
      assert(Math.hypot(x-u,z-v) < .0015, 'Bridge differs between island frames');
      assert(sim.deckHeight(...p) > .7, 'Missing walkable bridge deck');
    });
  }
  if (chunks[isle.id]?.pier) {
    for (const line of loc.town.piers) for (const p of line) assert(sim.deckHeight(...p) > 0, 'Missing pier platform');
  }
  if (reefSample.has(isle.id)) {
    sim.makeGarden();
    const g = sim.getGarden();
    if (isle.id === 48) {
      for (const kind of [0,2,5,7]) assert(loc.colonies[kind] > 0, 'Missing Pramuka habitat ' + kind);
    }
    assert(g && g.children.length > 0, `makeGarden empty on island ${isle.id}`);
    for (const child of g.children) {
      if (child.isInstancedMesh) {
        assert(child.count > 0, `Empty InstancedMesh in garden on island ${isle.id} (would break USE_INSTANCING_COLOR)`);
      }
    }
    sim.clearGarden();
    assert.equal(sim.getGarden(), null, 'clearGarden did not clear garden');
    reefChecked++;
  }

  if (isle.settled || loc.town.bridge) {
    npcIslands++;
    assert(loc.walkers && loc.walkers.length > 0, `No NPCs spawned on island ${isle.id}`);
    assert(loc.crowdBatches && loc.crowdBatches.length > 0 && loc.crowdBatches.length <= 7,
      `Expected 1..7 NPC InstancedMesh batches on island ${isle.id}, got ${loc.crowdBatches?.length}`);
    npcTotalWalkers += loc.walkers.length;
    npcMaxBatches = Math.max(npcMaxBatches, loc.crowdBatches.length);
    const phases = new Set();
    for (const batch of loc.crowdBatches) {
      assert.equal(batch.userData.shared, true, `NPC InstancedMesh missing userData.shared on island ${isle.id}`);
      assert.equal(batch.frustumCulled, false, `NPC InstancedMesh missing frustumCulled=false on island ${isle.id}`);
      assert(batch.instanceColor, `NPC InstancedMesh missing instanceColor phase attribute on island ${isle.id}`);
      for (let k = 0; k < batch.count; k++) {
        const ph = batch.instanceColor.array[k * 3];
        const rt = batch.instanceColor.array[k * 3 + 1];
        assert(Number.isFinite(ph) && rt > 0.5 && rt < 1.5, `Invalid phase/rate on island ${isle.id}`);
        phases.add(ph.toFixed(4));
      }
    }
    if (loc.walkers.length > 1) {
      assert(phases.size > 1, `NPC step phases must vary across individuals on island ${isle.id}`);
    }
    // Exercise animateTown + villageStatus greeting path (walking near first walker & distant cull).
    const first = loc.walkers[0];
    sim.setClock(5.25);
    sim.view.position.set(first.x + 0.5, first.y + 0.6, first.z + 0.5);
    const fakeTrip = { x: first.x + 0.5, y: first.y + 0.6, z: first.z + 0.5, sub: false, riding: false, shop: null, time: 1, dishTime: 0 };
    sim.setTrip(fakeTrip);
    sim.animateTown(false);
    if (isle.settled) {
      sim.villageStatus(fakeTrip, false);
      assert(fakeTrip.contact, `Expected greetable NPC near walker on settled island ${isle.id}`);
    }
    sim.setTrip(null);
  }
}
ok(`110/110 islands built: ${totalSpots} dive spots (min ${minSpots}/island), 110 wrecks, ${piersPlaced}/${jettyIds.length} verified piers, ${reefChecked} reef checks`);
ok(`NPC batching OK across ${npcIslands} islands: ${npcTotalWalkers} NPCs batched into <=${npcMaxBatches} InstancedMeshes/island with per-instance step phases`);

// Repeated transitions must remove GPU resources, including instance buffers.
const last = sim.getLocal3();
let disposed = false;
last.buildings.geometry.addEventListener('dispose', () => { disposed = true; });
sim.loadIsland(true);
assert(disposed && sim.getLocal3().preview && !sim.getLocal3().buildings);
sim.releaseIsland();
assert.equal(sim.scene.children.length, 0, 'Orphaned landscape mesh');
const chart = sim.prepareSailing();
const origin = sim.getIsle(48), berth = sim.findBerth(origin, sim.getIsle(62));
const captain = {east:berth[0],south:berth[1],dir:0};
sim.streamIsles(captain);
const nearMesh = chart.coasts.get(origin);
assert.equal(nearMesh.userData.lod, 2);
for (let f=0; f<24; f++) {
  sim.updateTraffic(captain, .05);
  sim.logSailing(captain);
  captain.east -= .003;
}
assert(chart.traffic.count > 0 && chart.traffic.count <= 4);
assert.equal(sim.exploration.tracks.length, 1);
for (const boat of chart.lanes.filter(Boolean)) assert(sim.clearSea(boat.x,boat.z,.025));
let unloaded = false;
nearMesh.geometry.addEventListener('dispose', () => { unloaded = true; });
for (const [km,lod] of [[1,1],[4,0],[12,-1]]) {
  sim.streamIsles({east:origin.box.r+km,south:origin.z});
  assert.equal(chart.coasts.get(origin)?.userData.lod ?? -1, lod);
}
assert(unloaded);
sim.clearSailing();
assert(!chart.traffic && !chart.coasts.size && chart.scene.children.length === 2);
ok('Preview disposal, sailing LOD, AI launches, travel log, mapped streets, bridges and dive habitats');

// 3c. Species catalog & OBIS zone weighting.
assert.equal(sim.records.length, 150, 'Expected 150 catalog species');
assert.equal(sim.liveFish.length, 30, 'Expected 30 liveFish species');
sim.liveFish.forEach((f, idx) => assert.equal(f.id, idx, `liveFish ID drift at ${idx}`));
let obisCount = 0;
for (const r of sim.records) if (r.obis) obisCount++;
assert(obisCount >= 80, `Expected >=80 records enriched with OBIS data, got ${obisCount}`);
for (const isle of sim.isles) {
  const list = sim.fishHere(isle);
  assert.equal(list.length, 12, `Island ${isle.id} expected 12 fish`);
  assert.equal(new Set(list.map(f => f.id)).size, 12, `Duplicate fish on island ${isle.id}`);
}
for (const f of sim.liveFish) {
  assert(sim.homeFor(f).length > 0, `liveFish ${f.id} (${f.local}) appears on 0 islands`);
}
sim.fishCSV();
assert(capturedCsv.includes('Catatan OBIS (Utara/Selatan)'), 'CSV export must include OBIS column');
assert(capturedCsv.split('\n').length >= 150, 'CSV export must list all 150 species');
ok(`Species OK: 150 catalog (${obisCount} OBIS-tagged), 30/30 liveFish present across 110 islands, CSV export valid`);

// 3d. Speedboat navigation (findBerth for all 110 + planLeg from Pramuka to all 109 + cross-archipelago).
const pramuka = sim.getIsle(48);
for (const isle of sim.isles) {
  const berth = sim.findBerth(isle, isle.id === 48 ? sim.getIsle(62) : pramuka);
  assert(berth && sim.clearSea(berth[0], berth[1], 0.02), `Invalid berth for island ${isle.id}`);
}
const startBerth = sim.findBerth(pramuka, sim.getIsle(62));
let legs = 0, maxWaypoints = 0;
for (const dst of sim.isles) {
  if (dst.id === 48) continue;
  const route = sim.planLeg(startBerth[0], startBerth[1], dst);
  assert(route.length >= 1, `planLeg failed: Pramuka -> island ${dst.id} (${dst.name})`);
  for (const wp of route) {
    assert(Number.isFinite(wp[0]) && Number.isFinite(wp[1]), `NaN waypoint to island ${dst.id}`);
    assert(sim.clearSea(wp[0], wp[1], 0.02), `Waypoint collides with land on route to island ${dst.id}`);
  }
  legs++;
  if (route.length > maxWaypoints) maxWaypoints = route.length;
}
for (const [aId, bId] of [[73, 84], [93, 42], [61, 40], [42, 48]]) {
  const a = sim.getIsle(aId), b = sim.getIsle(bId), b0 = sim.findBerth(a, b);
  const r = sim.planLeg(b0[0], b0[1], b);
  assert(r.length >= 1, `Cross-route planLeg failed: ${aId} -> ${bId}`);
  legs++;
}
ok(`Speedboat A* OK: 110/110 berths + ${legs} routes verified (max ${maxWaypoints} waypoints, 0 collisions)`);

console.log(`\nALL SMOKE TESTS PASSED in ${((Date.now() - t0) / 1000).toFixed(2)}s`);
