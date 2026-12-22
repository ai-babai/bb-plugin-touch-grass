// "All at once": the grass waits at the roots until the countdown ends, then shoots up.
import assert from "node:assert/strict";
import { CLOCK_START, clockEntry, COLORS, KEY, NO_BLOOM, turns, withMeadow } from "../harness/meadow.mjs";
import { ageMeadow, chooseSize } from "../harness/overgrown.mjs";

const quiet = { [KEY.guests]: '{"bee":false,"butterfly":false}', ...NO_BLOOM() };
const sudden = { ...quiet, [KEY.growth]: "sudden" };
const choose = (m, name) => m.root.getByRole("button", { name, exact: true }).click();
const countdown = async m => (await m.root.getByRole("timer").innerText()).replace(/\s+/g, " ");
const share = async m => (await m.share())[0];
const setHidden = (m, hidden) => m.bb(value => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (value ? "hidden" : "visible") });
  document.dispatchEvent(new Event("visibilitychange"));
}, hidden);

export default [
  ["the grass stays at the roots for the whole period and is full right after it, in every size", async ctx => {
    for (const size of ["compact", "full", "overgrown"]) for (const reducedMotion of ["reduce", "no-preference"]) {
      await withMeadow(ctx, { size, reducedMotion, age: 0, storage: sudden }, async m => {
        const heights = [await share(m)];
        for (const minutes of [20, 19]) { await ageMeadow(m, minutes); heights.push(await share(m)); }
        assert.ok(Math.max(...heights) < 0.1, `${size}: waits at the roots: ${heights}`);
        await ageMeadow(m, 1);
        await m.run(1500);
        const grown = await share(m);
        assert.ok(grown > 0.65, `${size}, ${reducedMotion}: full once the 40 minutes are over: ${grown}`);
        await m.reload();
        assert.ok(Math.abs(await share(m) - grown) < 0.05, "and stays full after a reload");
      });
    }
  }],

  ["the jump lands on the countdown, not on the next slow redraw", ctx =>
    withMeadow(ctx, { size: "full", reducedMotion: "reduce", storage: { ...sudden, [KEY.clock]: JSON.stringify({ v: 1, p: 40, s: CLOCK_START - 40 * 60_000 + 60_000, c: [] }) } }, async m => {
      await m.page.clock.pauseAt(new Date(CLOCK_START + 59_500));
      assert.ok(await share(m) < 0.1, "half a second before the end it still waits");
      await m.run(700);
      assert.ok(await share(m) > 0.65, "just after the end it is full");
    })],

  ["Overgrown covers the whole chat, gradual growth a third of it; switching keeps the countdown", ctx =>
    withMeadow(ctx, { size: "overgrown", reducedMotion: "reduce", age: 20, storage: quiet }, async m => {
      const third = await m.height(), half = await share(m);
      const { y: ground, height } = await m.root.boundingBox();
      await m.toggle.click();
      assert.match(await countdown(m), /^До зрелости (19:5\d|20:00)$/);
      await choose(m, "Разом по таймеру");
      assert.match(await countdown(m), /^Вырастет через (19:[45]\d|20:00)$/, "the same time is left");
      await m.toggle.click();
      await m.run(200);
      assert.ok(await share(m) < 0.05, "half-grown grass goes back to the roots and waits");
      const whole = await m.height();
      assert.ok(whole > ground + height - 30 && whole > third * 2, `up to the top of the chat: ${third} -> ${whole}`);
      await m.toggle.click();
      await choose(m, "Постепенно");
      await m.toggle.click();
      await m.run(200);
      assert.equal(await m.height(), third);
      assert.ok(Math.abs(await share(m) - half) < 0.08, "no growing time was lost");
      assert.equal(await m.storage(KEY.growth), "gradual");
    })],

  ["a scythed path keeps its height and rises with the countdown; mowing starts it over", ctx =>
    withMeadow(ctx, { size: "full", reducedMotion: "reduce", age: 41, storage: sudden }, async m => {
      const box = await m.box(), zones = [[.24, .32], [.44, .52], [.7, .9]];
      await m.scytheButton.click();
      for (const [from, to, above] of [[.2, .35, 30], [.4, .55, 12]]) {
        const y = box.y + box.height - above;
        await m.page.mouse.move(box.x + box.width * from, y);
        await m.page.mouse.down();
        await m.page.mouse.move(box.x + box.width * to, y, { steps: 14 });
        await m.page.mouse.up();
      }
      await m.page.keyboard.press("Escape");
      await m.run(1200);
      const [high, low, intact] = await m.share(...zones);
      assert.ok(low < high - 0.15 && high < intact - 0.15, `two heights of cut: ${[high, low, intact]}`);
      await ageMeadow(m, 15);
      await m.reload();
      const waiting = await m.share(...zones);
      assert.ok(Math.abs(waiting[0] - high) < 0.05 && Math.abs(waiting[1] - low) < 0.05, `both wait where they were cut: ${waiting}`);
      await m.toggle.click();
      const [minutes, seconds] = (await countdown(m)).match(/(\d+):(\d\d)/).slice(1).map(Number);
      await m.toggle.click();
      await ageMeadow(m, minutes - 1);
      assert.ok((await m.share(zones[0]))[0] < high + 0.05, "the higher cut does not run ahead");
      await ageMeadow(m, 1 + (seconds + 2) / 60);
      const risen = await m.share(...zones);
      assert.ok(risen.every(value => value > 0.6), `everything is full together: ${risen}`);
      await m.mowButton.click();
      await m.run(300);
      assert.ok(await share(m) < 0.1);
      await m.toggle.click();
      assert.match(await countdown(m), /^Вырастет через (39:|40:00)/);
    })],

  ["a jump missed behind settings or in a hidden tab plays on return", async ctx => {
    for (const place of ["settings", "hidden tab"]) await withMeadow(ctx, { size: "overgrown", age: 39, storage: sudden }, async m => {
      if (place === "settings") await m.toggle.click();
      else await setHidden(m, true);
      await m.page.clock.pauseAt(new Date(CLOCK_START + 5 * 60_000));
      if (place === "settings") {
        assert.equal(await countdown(m), "Луг вырос");
        await m.toggle.click();
      } else await setHidden(m, false);
      await m.run(100);
      const rising = await share(m);
      await m.run(1500);
      const grown = await share(m);
      assert.ok(rising > 0.02 && rising < 0.9 && grown > 0.95, `${place}: seen rising, then full: ${rising} -> ${grown}`);
    });
  }],

  ["a resting butterfly sits on the standing grass, not in the air above a mown lawn", async ctx => {
    for (const [name, storage] of Object.entries({ gradual: {}, sudden: { [KEY.growth]: "sudden" } })) {
      await withMeadow(ctx, { size: "overgrown", reducedMotion: "reduce", age: 0,
        storage: { ...NO_BLOOM(), ...storage, [KEY.guests]: '{"bee":false,"butterfly":true}' } }, async m => {
        let spot;
        for (let i = 0; i < 40 && !spot; i++) { await m.run(500); [spot] = await m.seen(COLORS.butterflies); }
        assert.ok(spot, "a butterfly came");
        const above = await m.height() - spot.y;
        assert.ok(above < 30, `${name}: ${above}px above the ground`);
      });
    }
  }],

  ["on a low screen the settings scroll inside the chat instead of leaving it", ctx =>
    withMeadow(ctx, { size: "overgrown", age: 0, rows: turns(3), hasTouch: true, isMobile: true, viewport: { width: 780, height: 360 },
      storage: { ...quiet, [KEY.clock]: clockEntry(0) } }, async m => {
      await m.toggle.tap();
      const panel = m.root.locator(".tg-timer");
      assert.ok((await panel.boundingBox()).y >= 0, "the top of the panel is on the screen");
      const grow = m.root.getByRole("button", { name: "Вырастить сейчас" });
      await grow.scrollIntoViewIfNeeded();
      await grow.tap();
      assert.equal(await m.toggle.getAttribute("aria-expanded"), "false");
    })],
];
