// @vitest-environment jsdom
// Tone Levels in the interface's language (Safelight 3.2.11, #326). Its text is
// keyed by the English: the panel reads it through api.i18n, and what it
// registers (the panel's title) Safelight translates under the same key. Every
// locale file translates every key the extension shows. Undo's step names stay
// in English, because they are saved with the edit.

/// <reference types="vite/client" />

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { activate, deactivate } from "../src/index";
import { LevelsPanel } from "../src/Panel";
import { initRuntime } from "../src/runtime";
import { initStore } from "../src/store";
import { fakeApi, type Rig } from "./support/fake-api";

const FILES = import.meta.glob<Record<string, string>>("../locales/*.json", { eager: true, import: "default" });
const codeOf = (path: string) => path.replace(/^.*\/|\.json$/g, "");
const locale = (code: string): Record<string, string> => {
  const table = Object.entries(FILES).find(([path]) => codeOf(path) === code)?.[1];
  if (!table) throw new Error(`no locales/${code}.json`);
  return table;
};
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => {
  cleanup();
  deactivate();
});

function mount(rig: Rig): Rig {
  initRuntime(rig.api);
  initStore();
  render(React.createElement(LevelsPanel));
  return rig;
}

/** Every key Tone Levels shows: what it registers, and what its panel asks
 *  for in the dock and in a mask. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  const rig = fakeApi();
  activate(rig.api);
  for (const p of rig.panels) keys.add(p.title);
  render(React.createElement(LevelsPanel));
  cleanup();
  rig.inMask();
  render(React.createElement(LevelsPanel));
  for (const k of rig.asked) keys.add(k);
  return keys;
}

describe("Tone Levels in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = Object.keys(FILES).map(codeOf).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels its sections, channels and fields in the language in use", () => {
    const fr = locale("fr");
    mount(fakeApi({}, undefined, undefined, { language: "fr", messages: fr }));
    expect(screen.getByRole("heading", { name: fr["Input Levels"] })).toBeTruthy();
    expect(screen.getByRole("option", { name: fr.Red })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: fr.Gamma })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: fr["Clamp output"] })).toBeTruthy();
    expect(screen.getByRole("button", { name: fr["Pick white point for all channels"] }).title).toBe(
      fr["{action} (Esc cancels)"].replace("{action}", fr["Pick white point for all channels"]),
    );
    expect(screen.queryByRole("heading", { name: "Input Levels" })).toBeNull();
  });

  it("keeps Undo's step names in English", () => {
    const de = locale("de");
    const rig = mount(fakeApi({}, undefined, undefined, { language: "de", messages: de }));
    fireEvent.click(screen.getByRole("button", { name: de.Reset }));
    expect(rig.commits).toEqual(["Tone Levels reset channel"]);
    expect(rig.details).toEqual(["Tone Levels reset channel: Value"]);
  });
});
