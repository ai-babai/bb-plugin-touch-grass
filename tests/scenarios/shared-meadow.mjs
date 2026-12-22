// One meadow for all chats, and one meadow open in several places at once.
import assert from "node:assert/strict";
import { clockKey, KEY, NO_BLOOM, openMeadow, THREAD, turns, withMeadow } from "../harness/meadow.mjs";

const OTHER = "thr_other";
const SHARED_GARDEN = "bb-touch-grass:garden:shared";
const quiet = { ...NO_BLOOM(), [KEY.guests]: '{"bee":false,"butterfly":false}' };
const garden = [{ at: 0.3, kind: 0 }, { at: 0.7, kind: 3 }];
const opts = { size: "full", reducedMotion: "reduce", ages: { [THREAD]: 20, [OTHER]: 0 },
  threads: { [THREAD]: turns(3), [OTHER]: turns(1) }, storage: { ...quiet, [KEY.garden]: JSON.stringify(garden) } };
const choose = (m, name) => m.root.getByRole("button", { name, exact: true }).click();
const share = async (m, zone = [0, 1]) => (await m.share(zone))[0];
const openThread = async (m, threadId) => {
  await m.bb(id => window.bb.setScope({ kind: "thread", threadId: id }), threadId);
  await m.run(1500);
};
const near = (a, b, message) => assert.ok(Math.abs(a - b) < 0.07, `${message}: ${a} vs ${b}`);
async function pickScope(m, name) {
  await m.toggle.click();
  await choose(m, name);
  await m.run(100);
  assert.equal(await m.toggle.getAttribute("aria-expanded"), "true", "the settings stay open");
  await m.toggle.click();
  await m.run(200);
}

export default [
  ["the open chat lends its meadow to all chats; every chat gets its own back", ctx => withMeadow(ctx, opts, async m => {
    const own = await share(m);
    await pickScope(m, "Один на все чаты");
    assert.equal(await m.root.getAttribute("aria-label"), "Общий луг всех чатов");
    near(await share(m), own, "the meadow on screen became the shared one");
    assert.deepEqual(JSON.parse(await m.storage(SHARED_GARDEN)), garden, "with its flowers");
    await openThread(m, OTHER);
    near(await share(m), own, "the other chat shows the same grass");
    await m.mowButton.click();
    await m.run(300);
    await openThread(m, THREAD);
    assert.ok(await share(m) < 0.1, "mown in one chat, mown in all");
    assert.deepEqual(JSON.parse(await m.storage(SHARED_GARDEN)), []);
    await pickScope(m, "Свой в каждом чате");
    assert.equal(await m.root.getAttribute("aria-label"), "Луг этого чата");
    near(await share(m), own, "its own grass was not touched");
    assert.deepEqual(await m.garden(), garden, "nor its flowers");
    await openThread(m, OTHER);
    assert.ok(await share(m) < 0.1, "the other chat has its own young lawn again");
    // The shared meadow already exists: a second visit returns to it instead of copying this chat over.
    await openThread(m, THREAD);
    await pickScope(m, "Один на все чаты");
    assert.ok(await share(m) < 0.1);
    await m.reload();
    assert.ok(await share(m) < 0.1, "the choice survives a reload");
  })],

  ["a new chat in a shared meadow has room for a full flower bed", ctx => withMeadow(ctx, {
    ...opts, rows: turns(0), threads: undefined, ages: {}, age: 20,
    storage: { ...quiet, [KEY.bloom]: "", [KEY.scope]: "shared", [clockKey("shared")]: "", "bb-touch-grass:bloom:shared": "1",
      [SHARED_GARDEN]: JSON.stringify([.2, .3, .4, .5, .6].map(at => ({ at, kind: 0 }))) },
  }, async m => {
    await m.run(3000);
    assert.ok(JSON.parse(await m.storage(SHARED_GARDEN)).length > 5, "a sixth flower grows where a new chat alone would hold three");
  })],

  ["two panes of a shared meadow follow each other", ctx => withMeadow(ctx, {
    ...opts, ages: { [THREAD]: 30, [OTHER]: 0 }, panes: [THREAD, OTHER],
  }, async m => {
    const left = m.pane(THREAD), right = m.pane(OTHER);
    assert.ok(await share(left) > await share(right) + 0.3, "separate meadows first");
    await pickScope(left, "Один на все чаты");
    near(await share(right), await share(left), "the choice reaches the other pane");

    const box = await left.box(), y = box.y + box.height - 10;
    await left.scytheButton.click();
    await m.page.mouse.move(box.x + box.width * .4, y);
    await m.page.mouse.down();
    await m.page.mouse.move(box.x + box.width * .6, y, { steps: 10 });
    await m.page.mouse.up();
    await m.page.keyboard.press("Escape");
    await m.run(1200);
    assert.ok(await share(right, [.45, .55]) < 0.35, "a scythed path appears in both");

    await right.toggle.click();
    await choose(right, "Вырастить сейчас");
    await m.run(300);
    assert.ok(await share(left) > 0.65, "Grow now raises both");
    await right.toggle.click();
    await choose(right, "Размер: компактный");
    await m.run(100);
    assert.ok(await left.height() < 45, "settings apply to both");
  })],

  ["the same chat in two windows keeps one state instead of overwriting it", ctx => withMeadow(ctx, { ...opts, age: 60, ages: {} }, async m => {
    const second = await openMeadow(ctx, { ...opts, context: m.context });
    assert.ok(await share(second) > 0.65, "both windows open the grown lawn");
    await m.mowButton.click();
    await m.run(300);
    await second.page.waitForFunction(() => {
      const canvas = document.querySelector(".tg-canvas");
      const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height / 2);
      return data.every(value => value === 0);
    });
    assert.ok(await share(second) < 0.1, "mown in the first window, mown in the second");
    // The second window saves the state it shows: it must not bring the old lawn and flowers back.
    await second.toggle.click();
    await second.root.getByRole("slider").press("Home");
    await second.toggle.click();
    await m.run(300);
    assert.deepEqual(await m.garden(), []);
    await m.reload();
    assert.ok(await share(m) < 0.1);
    await second.collect();
    assert.deepEqual(second.errors, []);
  })],

  ["flowers known to both windows stay, new and changed ones arrive", ctx => withMeadow(ctx, { ...opts, age: 60, ages: {},
    storage: { ...quiet, [KEY.garden]: JSON.stringify([...garden, { at: 0.5, kind: 4 }]) } }, async m => {
    await m.forget();
    await m.bb(key => {
      const next = JSON.stringify([{ at: 0.3, kind: 0 }, { at: 0.5, kind: 4, ripe: true }, { at: 0.9, kind: 1 }]);
      localStorage.setItem(key, next);
      window.dispatchEvent(new StorageEvent("storage", { key, newValue: next }));
    }, KEY.garden);
    await m.run(200);
    const petals = await m.bb(() => Object.keys(window.__seen));
    assert.ok(petals.includes("#5d82d8"), "the new cornflower is drawn");
    assert.ok(petals.includes("#d8333b"), "the berry turned red");
    assert.ok(!petals.includes("#f3c531"), "the buttercup is gone");
  })],

  ["without storage both switches still work until the chat closes", ctx => withMeadow(ctx, { blockStorage: true, reducedMotion: "reduce" }, async m => {
    await m.toggle.click();
    await choose(m, "Разом по таймеру");
    await choose(m, "Один на все чаты");
    for (const name of ["Разом по таймеру", "Один на все чаты"]) {
      assert.equal(await m.root.getByRole("button", { name, exact: true }).getAttribute("aria-pressed"), "true");
    }
    await choose(m, "Вырастить сейчас");
    await m.run(300);
    assert.ok(await share(m) > 0.95);
  })],
];
