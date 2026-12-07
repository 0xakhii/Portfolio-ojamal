import assert from "node:assert/strict";
import test from "node:test";
import { detectUnsupportedReason } from "../../src/features/demos/support";

const canvas = (gl: string[]) => ({
  getContext: (k: string) => (gl.includes(k) ? {} : null),
});
const env = (o: Record<string, unknown> = {}) => ({
  WebAssembly: {},
  document: { createElement: () => canvas(["webgl2", "webgl"]) },
  ...o,
});

test("supported browser", () =>
  assert.equal(detectUnsupportedReason(["WebAssembly", "WebGL"], env()), null));
test("no WebAssembly", () =>
  assert.match(
    detectUnsupportedReason(["WebAssembly"], env({ WebAssembly: undefined }))!,
    /WebAssembly/,
  ));
test("no WebGL", () =>
  assert.match(
    detectUnsupportedReason(
      ["WebAssembly", "WebGL"],
      env({ document: { createElement: () => canvas([]) } }),
    )!,
    /WebGL/,
  ));
test("WebGL2 required but only WebGL1", () =>
  assert.match(
    detectUnsupportedReason(
      ["WebGL2"],
      env({ document: { createElement: () => canvas(["webgl"]) } }),
    )!,
    /WebGL 2/,
  ));
test("getContext throwing is treated as unsupported", () =>
  assert.match(
    detectUnsupportedReason(
      ["WebGL"],
      env({
        document: {
          createElement: () => ({
            getContext: () => {
              throw new Error("x");
            },
          }),
        },
      }),
    )!,
    /WebGL/,
  ));
test("audio / gamepad", () => {
  assert.match(detectUnsupportedReason(["WebAudio"], env())!, /Web Audio/);
  assert.equal(
    detectUnsupportedReason(["WebAudio"], env({ AudioContext: class {} })),
    null,
  );
  assert.match(
    detectUnsupportedReason(["Gamepad"], env({ navigator: {} }))!,
    /Gamepad/,
  );
});
