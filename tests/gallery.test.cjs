const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");

// Exercise the shipped event handlers without a browser dependency. Visual,
// native-dialog, and focus behavior are also checked in Safari.
function gallery() {
  const element = () => {
    const listeners = new Map();
    return {
      addEventListener(type, handler) {
        listeners.set(type, handler);
      },
      fire(type, values = {}) {
        listeners.get(type)?.({ preventDefault() {}, ...values });
      },
    };
  };
  const parts = Object.fromEntries(
    [
      "img",
      "#dialog-caption",
      ".dialog-count",
      ".dialog-previous",
      ".dialog-next",
      ".dialog-close",
    ].map((key) => [key, element()]),
  );
  const links = ["combat", "house", "hideout"].map((name) => ({
    ...element(),
    href: `/assets/images/${name}.webp`,
    querySelector: () => ({ alt: name }),
    focus() {},
  }));
  const dialog = {
    ...element(),
    querySelector: (selector) => parts[selector],
    showModal() {},
    close() {},
  };
  runInNewContext(readFileSync(require.resolve("../assets/site.js"), "utf8"), {
    document: {
      body: { classList: { add() {} } },
      querySelector: (selector) =>
        selector === "#image-dialog" ? dialog : null,
      querySelectorAll: (selector) => (selector === ".screenshot" ? links : []),
    },
    window: {},
    matchMedia: () => ({ matches: false }),
  });
  links[0].fire("click");
  return { parts, links, dialog };
}

test("viewer navigation updates the image, description, and count and wraps both ways", () => {
  const { parts, dialog } = gallery();
  parts[".dialog-previous"].fire("click");
  assert.equal(parts.img.src, "/assets/images/hideout.webp");
  assert.equal(parts[".dialog-count"].textContent, "3 of 3");
  parts[".dialog-next"].fire("click");
  assert.equal(parts.img.src, "/assets/images/combat.webp");
  dialog.fire("keydown", { key: "ArrowRight" });
  assert.equal(parts["#dialog-caption"].textContent, "house");
  dialog.fire("keydown", { key: "End" });
  assert.equal(parts.img.alt, "hideout");
  dialog.fire("keydown", { key: "Home" });
  assert.equal(parts.img.alt, "combat");
});

test("horizontal touch gestures navigate while vertical, short, cancelled, and mouse gestures do not", () => {
  const { parts } = gallery();
  const image = parts.img;
  const pointer = { pointerId: 1, isPrimary: true, pointerType: "touch" };
  const gesture = (dx, dy, extra = {}) => {
    image.fire("pointerdown", {
      ...pointer,
      clientX: 200,
      clientY: 200,
      ...extra,
    });
    image.fire("pointerup", {
      ...pointer,
      clientX: 200 + dx,
      clientY: 200 + dy,
      ...extra,
    });
  };
  gesture(-100, 10);
  assert.equal(image.alt, "house");
  gesture(100, 10);
  assert.equal(image.alt, "combat");
  gesture(-10, 5);
  gesture(-70, 130);
  gesture(-100, 0, { pointerType: "mouse" });
  image.fire("pointerdown", { ...pointer, clientX: 200, clientY: 200 });
  image.fire("pointercancel");
  image.fire("pointerup", { ...pointer, clientX: 20, clientY: 200 });
  assert.equal(image.alt, "combat");
});
