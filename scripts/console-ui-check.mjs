import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { seasons } from '../dist/server/engine.js';
import { createRng } from '@bgx/game-kit/random';

const root = fileURLToPath(new URL('../', import.meta.url));
const config = path.join(root, '.local-test/host.json');
const host = process.env.BGX_HOST_ROOT || (fs.existsSync(config)
  ? JSON.parse(fs.readFileSync(config, 'utf8')).root : path.resolve(root, '..'));
const webRoot = path.join(host, 'apps/web');
const requireWeb = createRequire(path.join(webRoot, 'package.json'));
const playwright = await import(pathToFileURL(requireWeb.resolve('playwright')).href);
const chromium = playwright.chromium ?? playwright.default.chromium;
const { createServer } = await import(pathToFileURL(requireWeb.resolve('vite')).href);
const out = path.join(root, '.local-test/console-check');
fs.mkdirSync(out, { recursive: true });
const ctx = { now: 0, rng: createRng('console-browser-action') };
let state, viewer = 0;
let frames = [];
function fixture(name, seat = 0) {
  viewer = seat;
  const initial = seasons.setup(2, { consoleMode: name === 'off' ? [] : ['enabled'] }, createRng('console-browser'));
  state = { ...initial, phase: 'play', turnOwner: 0, currentPicker: 0, dicePicked: [0, 1],
    deck: initial.deck.filter((card) => card.i !== 73), pendingChoice: null, pendingQueue: [], pendingCards: null,
    season: { index: 0, dice: [
      { id: 1, letter: 'w', face: 1, pip: 1, rewards: {}, pickedBy: 0 },
      { id: 2, letter: 'w', face: 1, pip: 1, rewards: {}, pickedBy: 1 },
      { id: 3, letter: 'w', face: 1, pip: 1, rewards: {}, pickedBy: null },
    ] },
    players: initial.players.map((player) => ({ ...player, hand: [], played: [], cardMarks: {},
      energies: { water: name === 'overflow' ? 6 : 0, air: 0, fire: 0, earth: 0 },
      maxEnergy: 7, gauge: 8, crystals: 100, badgesUsed: 0, canTransmute: true,
      organizeDone: true, library2: [], library3: [], drafted: [], draftHand: [] })),
  };
  if (name === 'other-turn') state.turnOwner = 1;
  if (name === 'pending') state.pendingChoice = { kind: 'element_alloc', key: 'extension_energy', choosingSeat: 0,
    options: { title: '获得元素', amount: 2, target: 'reserve' } };
  frames = [structuredClone(state)];
  if (name === 'finished') {
    for (const action of [{ type: 'console-crystals', value: 246 }, { type: 'console-hand', cardIds: [3, 94] }]) {
      const result = seasons.reduce(state, 0, action, ctx);
      assert.equal(result.ok, true);
      state = result.state;
      frames.push(structuredClone(state));
    }
    state = { ...state, phase: 'ended' };
  }
}
function wrap(value = state, seat = viewer, replay = false) {
  const game = replay ? seasons.replay.project(value, seat, value.log.length) : seasons.view(value, seat);
  return { matchId: 'console-audit', gameId: 'seasons', gameName: '四季物语',
    status: state.phase === 'ended' ? 'finished' : 'active', seq: value.actionSeq, version: 1,
    players: value.players.map((player) => ({ seat: player.seat, userId: `p${player.seat}`,
      name: player.seat ? 'Peer' : 'Angel', isYou: player.seat === seat })),
    hostId: 'p0', minPlayers: 2, maxPlayers: 4, options: { consoleMode: ['enabled'] }, visibility: 'private',
    you: { userId: seat === null ? 'observer' : `p${seat}`, seat, spectator: seat === null },
    currentSeat: value.turnOwner, winner: null, canResign: true, aborted: false,
    createdAt: 0, startedAt: 0, endedAt: null, game };
}
const client = `
import React from 'react';
import {createRoot} from 'react-dom/client';
import {plugin} from '@bgx/seasons/web';
import {seasonsCatalog} from '@bgx/seasons/protocol/seasons';
import {GameOptions,defaultOptionValues} from '/src/components/GameOptions.tsx';
import '/src/styles.css';
function App(){
  const [view,setView]=React.useState(null);
  const [options,setOptions]=React.useState(defaultOptionValues(seasonsCatalog.options));
  const [room,setRoom]=React.useState(false);
  window.consoleReset=async(name,seat=0)=>{
    const result=await fetch('/bgx/__console/state?name='+name+'&seat='+seat).then(r=>r.json());
    setRoom(name==='room');setView(result);
  };
  window.consoleOptions=()=>options;
  React.useEffect(()=>{window.consoleReset('play')},[]);
  const action=async(action)=>{
    const result=await fetch('/bgx/__console/action',{method:'POST',body:JSON.stringify(action)}).then(r=>r.json());
    if(result.error)throw new Error(result.error);
    setView(result);
  };
  if(room)return React.createElement('div',{style:{maxWidth:900,padding:16}},
    React.createElement(GameOptions,{definitions:seasonsCatalog.options,values:options,onChange:patch=>setOptions(v=>({...v,...patch}))}));
  return view?React.createElement(plugin.Panel,{view,mySeat:view.you.seat,disabled:false,onAction:action}):null;
}
createRoot(document.getElementById('root')).render(React.createElement(App));`;
const server = await createServer({ root: webRoot, configFile: path.join(webRoot, 'vite.config.ts'),
  cacheDir: path.join(root, '.local-test/vite-console'),
  server: { host: '127.0.0.1', port: 5192, strictPort: false, fs: { allow: [host, root] } },
  plugins: [{ name: 'console-ui-check',
    resolveId: (id) => id === 'virtual:console-check' ? '\0console-check' : undefined,
    load: (id) => id === '\0console-check' ? client : undefined,
    configureServer(vite) {
      vite.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        if (url.pathname.includes('/api/matches/console-audit/replay')) {
          const step = Number(url.searchParams.get('step') ?? frames.length - 1);
          const seat = Number(url.searchParams.get('seat') ?? 0);
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ view: wrap(frames[step], seat, true), step, totalSteps: frames.length,
            currentRound: 1, rounds: [{ round: 1, year: 1, month: 1, step: 0 }] }));
          return;
        }
        if (!url.pathname.includes('__console')) return next();
        res.setHeader('content-type', 'application/json');
        if (url.pathname.endsWith('/state')) {
          const seat = url.searchParams.get('seat');
          fixture(url.searchParams.get('name'), seat === 'null' ? null : Number(seat));
          res.end(JSON.stringify(wrap()));
        } else if (url.pathname.endsWith('/action')) {
          let body = '';
          for await (const chunk of req) body += chunk;
          const result = seasons.reduce(state, viewer, JSON.parse(body), ctx);
          if (result.ok) state = result.state;
          res.end(JSON.stringify(result.ok ? wrap() : { error: result.message }));
        } else {
          res.setHeader('content-type', 'text/html');
          res.end(await vite.transformIndexHtml('/bgx/__console', '<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><div id="root"></div><script type="module" src="/@id/virtual:console-check"></script></body></html>'));
        }
      });
    },
  }],
});
await server.listen();
const port = server.httpServer.address().port;
const installed = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
const executablePath = fs.existsSync(chromium.executablePath()) ? chromium.executablePath()
  : fs.readdirSync(installed).filter((name) => /^chromium-\d+$/.test(name)).sort().reverse()
    .map((name) => path.join(installed, name, 'chrome-win64/chrome.exe')).find(fs.existsSync);
let browser;
const errors = [], results = [];
try {
  browser = await chromium.launch({ executablePath, headless: true });
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${port}/bgx/__console`);
    const reset = async (name, seat = 0) => {
      await page.evaluate(async ({ name, seat }) => window.consoleReset(name, seat), { name, seat });
      await page.waitForTimeout(100);
    };
    const open = async (mode) => {
      await page.getByRole('button', { name: '控制台', exact: true }).click();
      await page.getByRole('button', { name: mode, exact: true }).click();
      assert.equal(await page.locator('.ss-console-dialog').evaluate((dialog) => {
        const box = dialog.getBoundingClientRect();
        return box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight ||
          dialog.scrollWidth > dialog.clientWidth + 1;
      }), false);
    };
    await page.locator('.ss-console-button').waitFor();
    const button = await page.locator('.ss-console-button').boundingBox();
    const log = await page.locator('.ss-log').boundingBox();
    if (viewport.width > 900) assert.ok(button.x + button.width <= log.x);
    assert.equal(await page.locator('.ss-log .ss-console-button').count(), 0);
    await reset('room');
    await page.getByRole('checkbox', { name: '启用控制台', exact: true }).check();
    assert.deepEqual(await page.evaluate(() => window.consoleOptions().consoleMode), ['enabled']);
    if (viewport.width > 900) {
      const cols = await page.locator('.game-options > .option-row').evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().x));
      assert.ok(cols[0] < cols[1] && cols[1] < cols[2]);
    }
    await page.screenshot({ path: path.join(out, `room-${viewport.width}.png`), fullPage: true });
    for (const name of ['other-turn', 'pending']) {
      await reset(name);
      assert.equal(await page.locator('.ss-console-button').isDisabled(), true);
    }
    for (const [name, seat] of [['off', 0], ['play', null]]) {
      await reset(name, seat);
      assert.equal(await page.locator('.ss-console-button').count(), 0);
    }
    await reset('play');
    await open('修改玩家面板');
    await page.getByRole('spinbutton', { name: '水晶数', exact: true }).fill('-1');
    assert.equal(await page.getByRole('button', { name: '修改水晶数', exact: true }).isDisabled(), true);
    await page.getByRole('spinbutton', { name: '水晶数', exact: true }).fill('246');
    await page.screenshot({ path: path.join(out, `panel-${viewport.width}.png`), fullPage: true });
    await page.getByRole('button', { name: '修改水晶数', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.ss-console-dialog'));
    assert.equal(state.players[0].crystals, 246);
    assert.match(await page.locator('.ss-log li').first().innerText(), /Angel通过控制台，将水晶数改为 246/);
    await page.getByRole('button', { name: /撤回/ }).click();
    assert.equal(state.players[0].crystals, 100);
    await open('修改玩家面板');
    await page.getByRole('spinbutton', { name: '召唤等级', exact: true }).fill('14');
    await page.getByRole('button', { name: '增加召唤等级', exact: true }).click();
    await page.getByRole('button', { name: '修改召唤等级', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.ss-console-dialog'));
    assert.equal(state.players[0].gauge, 15);
    await open('修改玩家面板');
    await page.getByRole('spinbutton', { name: '特权徽章使用次数', exact: true }).fill('2');
    await page.getByRole('button', { name: '增加特权徽章使用次数', exact: true }).click();
    await page.getByRole('button', { name: '修改特权徽章', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.ss-console-dialog'));
    assert.equal(state.players[0].badgesUsed, 3);
    await open('修改玩家面板');
    await page.getByRole('button', { name: '增加水元素', exact: true }).click();
    await page.getByRole('button', { name: '增加火元素', exact: true }).click({ clickCount: 2 });
    await page.getByRole('button', { name: '获得元素', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.ss-console-dialog'));
    assert.equal(await page.locator('.ss-log li').first().locator('.ss-log-element').count(), 2);
    assert.deepEqual(state.players[0].energies, { water: 1, air: 0, fire: 2, earth: 0 });
    await reset('overflow');
    await open('修改玩家面板');
    await page.getByRole('button', { name: '增加火元素', exact: true }).click({ clickCount: 3 });
    await page.getByRole('button', { name: '获得元素', exact: true }).click();
    await page.locator('.ss-opbar .ss-reserve').waitFor();
    assert.equal(await page.locator('.ss-console-button').isDisabled(), true);
    await page.locator('.ss-opbar').getByRole('button', { name: '储备水元素 1', exact: true }).click();
    await page.locator('.ss-opbar').getByRole('button', { name: '储备水元素 2', exact: true }).click();
    await page.getByRole('button', { name: '弃置所选', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.ss-inline-choice'));
    assert.equal(state.players[0].energies.water, 4);
    await reset('play');
    await open('修改手牌');
    assert.equal(await page.locator('.ss-console-card').count(), 94);
    await page.getByRole('button', { name: '选择土之护符', exact: true }).click();
    await page.getByRole('button', { name: '选择叛逃者斯毕德威', exact: true }).click();
    assert.equal(await page.locator('.ss-console-selected li').count(), 2);
    for (let index = 0; index < 94; index++) await page.locator('.ss-console-card').nth(index).scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll('.ss-console-card img')].every((img) => img.complete && img.naturalWidth > 0));
    assert.equal(await page.locator('.ss-console-gallery').evaluate((gallery) => {
      const cards = [...gallery.querySelectorAll('.ss-console-card')];
      return cards.some((card, index) => {
        const box = card.getBoundingClientRect(), image = card.querySelector('img').getBoundingClientRect();
        if (image.height < image.width * 1.3 || image.bottom > box.bottom + 1) return true;
        return cards.slice(index + 1).some((other) => {
          const next = other.getBoundingClientRect();
          return Math.min(box.right, next.right) - Math.max(box.left, next.left) > 1 &&
            Math.min(box.bottom, next.bottom) - Math.max(box.top, next.top) > 1;
        });
      });
    }), false);
    assert.equal(await page.locator('.ss-console-card[aria-pressed="true"]').count(), 2);
    await page.locator('.ss-console-gallery').evaluate((node) => { node.scrollTop = 0; });
    await page.screenshot({ path: path.join(out, `cards-${viewport.width}.png`), fullPage: true });
    const bad = await page.locator('.ss-console-dialog').evaluate((dialog) => {
      const box = dialog.getBoundingClientRect();
      return box.x < 0 || box.right > innerWidth || box.y < 0 || box.bottom > innerHeight ||
        dialog.scrollWidth > dialog.clientWidth + 1;
    });
    assert.equal(bad, false);
    await page.getByRole('button', { name: '加入手牌（2）', exact: true }).click();
    await page.waitForFunction(() => !document.querySelector('.ss-console-dialog'));
    assert.deepEqual(state.players[0].hand.map((card) => card.i), [3, 94]);
    assert.match(await page.locator('.ss-log li').first().innerText(), /Angel通过控制台，将「土之护符」、「叛逃者斯毕德威」加入手牌/);
    await reset('finished');
    await page.getByRole('button', { name: '回放', exact: true }).click();
    await page.getByRole('button', { name: '退出回放', exact: true }).waitFor();
    await page.getByRole('button', { name: '下一步', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.ss-replay-position')?.textContent === '2 / 3');
    await page.getByRole('button', { name: '下一步', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.ss-replay-position')?.textContent === '3 / 3');
    await page.getByRole('combobox', { name: '回放视角', exact: true }).selectOption('1');
    await page.waitForFunction(() => document.querySelector('.ss-replay-position')?.textContent === '3 / 3');
    await page.getByRole('button', { name: '上一步', exact: true }).click();
    assert.equal(await page.locator('.ss-console-button').count(), 0);
    assert.equal(await page.locator('.ss-console-dialog').count(), 0);
    results.push({ viewport, roomCheckbox: true, timing: true, panel: true, elementIcons: true,
      overflow: true, all94Images: true, multiSelect: true, publicLog: true, undo: true, readOnlyReplay: true });
    await page.close();
  }
  if (process.env.BGX_LIVE_URL) {
    for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport });
      page.on('pageerror', (error) => errors.push(error.message));
      let roomId;
      try {
        await page.goto(process.env.BGX_LIVE_URL);
        await page.locator('.pv-fold > summary').click();
        await page.getByRole('checkbox', { name: '启用控制台', exact: true }).check();
        if (viewport.width > 900) {
          const cols = await page.locator('.pv-options > .pv-option').evaluateAll((rows) =>
            rows.map((row) => row.getBoundingClientRect().x));
          assert.ok(cols[0] < cols[1] && cols[1] < cols[2]);
        }
        await page.locator('.pv-options').screenshot({ path: path.join(out, `live-room-${viewport.width}.png`) });
        const created = page.waitForResponse((response) =>
          response.url().endsWith('/api/matches') && response.request().method() === 'POST');
        await page.getByRole('button', { name: '私密房间 ↗', exact: true }).click();
        const response = await created;
        assert.equal(response.ok(), true);
        const data = await response.json();
        roomId = data.match.id;
        assert.deepEqual(response.request().postDataJSON().options.consoleMode, ['enabled']);
        await page.waitForURL(`**/m/${roomId}`);
        await page.locator('#option-consoleMode input').waitFor();
        assert.equal(await page.locator('#option-consoleMode input').isChecked(), true);
        results.push({ liveViewport: viewport, defaultLobbyColumns: true, persistedConsoleOption: true });
      } finally {
        if (roomId) {
          const response = await page.request.post(new URL(`api/matches/${roomId}/abort`, process.env.BGX_LIVE_URL).href);
          assert.equal(response.ok(), true);
        }
        await page.close();
      }
    }
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ results, errors }, null, 2) + '\n');
  console.log(JSON.stringify({ results, errors }));
} finally {
  await browser?.close();
  await server.close();
}
