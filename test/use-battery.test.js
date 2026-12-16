import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { act, create } from "react-test-renderer";
import { useBattery } from "../index.js";

function Probe() {
  useBattery();
  return null;
}

test("useBattery only subscribes while mounted", async () => {
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const listeners = new Set();
  let resolveBattery;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      getBattery: () => new Promise((resolve) => { resolveBattery = resolve; }),
    },
  });
  const battery = {
    addEventListener: (event) => listeners.add(event),
    removeEventListener: (event) => listeners.delete(event),
  };

  try {
    let probe;
    act(() => { probe = create(createElement(Probe)); });
    act(() => probe.unmount());
    await act(async () => resolveBattery(battery));
    assert.equal(listeners.size, 0);

    act(() => { probe = create(createElement(Probe)); });
    await act(async () => resolveBattery(battery));
    assert.equal(listeners.size, 4);
    act(() => probe.unmount());
    assert.equal(listeners.size, 0);
  } finally {
    if (navigatorDescriptor) {
      Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
    } else {
      delete globalThis.navigator;
    }
  }
});
