// @vitest-environment jsdom
// The Levels panel in a DOM: GIMP's dialogue sections, a handle drag writing
// live and committing once, black held at or below white, crossing output
// handles, the grey handle following black and white, Reset, the
// 0–255 fields applying and committing once on Enter or blur (typing changes
// only the draft), Auto Input Levels from the newest frame of the current
// signature, the pickers arming and reporting it, Clamp output, and
// Linear/Perceptual.

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { measureSignature } from "../src/capture";
import { inputBarGradient, outputBarGradient } from "../src/Bars";
import { autoInputLevels } from "../src/config";
import { gammaHandlePosition } from "../src/handles";
import { histogramsFromRgba } from "../src/histogram";
import { DEFAULT_CHANNEL, DEFAULT_PARAMS } from "../src/model";
import { LevelsPanel, fieldWidth } from "../src/Panel";
import { qualified, readParams } from "../src/params";
import { syncPickDrag } from "../src/picker";
import { initRuntime } from "../src/runtime";
import type { DevelopParams } from "../src/safelight";
import { initStore, store, type MeasureSignature } from "../src/store";
import { fakeApi, fakeBitmap, versionedParams, type Rig } from "./support/fake-api";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

let rig: Rig;

function mount(bag: Record<string, unknown> = {}, bitmap?: () => Promise<ImageBitmap>) {
  rig = fakeApi(bag, bitmap);
  initRuntime(rig.api);
  initStore();
  render(React.createElement(LevelsPanel));
}

const params = () => readParams(rig.develop.getState().paramBag);
const autoButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Auto" });

/** The signature a measure of the open photo carries now, with `over` changed. */
function signature(over: Partial<MeasureSignature> = {}): MeasureSignature {
  const current = measureSignature(rig.develop.getState());
  if (!current) throw new Error("no photo open");
  return { ...current, ...over };
}

/** Core's marker strip named `label` moving handle `index` to each value in
 *  turn, held to its track as core holds a drag, live. */
function slide(label: string, index: number, ...to: number[]) {
  for (const v of to)
    act(() => {
      const { values, min = 0, max = 100, onChange } = rig.markerStrip(label);
      const next = [...values];
      next[index] = Math.min(max, Math.max(min, v));
      onChange(next, index);
    });
}

/** The gesture's end, which core reports once. */
function release(label: string) {
  act(() => rig.markerStrip(label).onCommit?.());
}

/** The nearest ancestor of `a` that also holds `b`. */
function commonRow(a: HTMLElement, b: HTMLElement): HTMLElement {
  let el = a.parentElement;
  while (el && !el.contains(b)) el = el.parentElement;
  if (!el) throw new Error("no common ancestor");
  return el;
}

const FIELDS = ["Low input", "Gamma", "High input", "Low output", "High output"];

/** The default dock is 269 px wide; the panel insets 12 px each side. */
const DEFAULT_DOCK_CONTENT = 269 - 24;
/** The narrowest dock, where the core panels still keep every row on one line. */
const NARROW_DOCK_CONTENT = 189 - 24;
/** A mask card's content in the Masking panel at its default 229 px. */
const MASK_CARD_CONTENT = 180;
/** A mask card's content in the narrowest, 189 px, Masking panel. */
const NARROW_MASK_CARD_CONTENT = 140;
/** An eyedropper with no words: the small button's padding, the glyph, the
 *  gap and the bordered swatch. */
const PICK_BUTTON_PX = 16 + 12 + 4 + 11;
/** A "0" in the fields' 11 px type, as measured in the app, and in the 13 px
 *  Larger text gives them. */
const CH_PX = 6.87;
const LARGER_CH_PX = (CH_PX * 13) / 11;
/** Values a handle drag leaves, in "0"s of Afacad, as Chromium sets them. */
const DRAGGED_TEXT_CH: Record<string, number> = { "230.4": 4.5, "127.5": 4.5, "12.5": 3.5, "255": 3 };

/** A `calc(Nch + Mpx)` width, or a plain px one, in pixels. */
function cssPx(width: string, ch = CH_PX): number {
  const calc = /^calc\((\d+(?:\.\d+)?)ch \+ (\d+(?:\.\d+)?)px\)$/.exec(width);
  if (calc) return Number(calc[1]) * ch + Number(calc[2]);
  const px = /^(\d+(?:\.\d+)?)px$/.exec(width);
  if (px) return Number(px[1]);
  throw new Error(`unmeasurable width "${width}"`);
}

/** The widest of those, which a field shrunk to share its row still holds. */
const ORDINARY_TEXT_CH = Math.max(...Object.values(DRAGGED_TEXT_CH));

/** Never grows past its one width, and shrinks with its row, all the way if
 *  need be, so no value pushes the row past the panel. */
const shrinksOnly = (el: HTMLElement) => el.style.flexGrow === "0" && el.style.flexShrink === "1" && el.style.minWidth === "0px";

/** The width a field leaves its text: its box less its padding either side. */
function textRoom(field: HTMLInputElement, ch: number): number {
  return cssPx(field.style.width, ch) - 2 * parseFloat(field.style.padding);
}

/** The least width a row's items take on one line with every field shrunk
 *  as far as an ordinary value allows. A field that can't shrink, or could
 *  grow, fails the test, as does anything unmeasured. */
function leastWidth(row: HTMLElement, ch = CH_PX): number {
  const items = Array.from(row.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
  const widths = items.map((c) => {
    if (c instanceof HTMLInputElement) {
      if (!shrinksOnly(c)) throw new Error(`a field that cannot shrink, or could grow: ${c.outerHTML}`);
      return Math.min(cssPx(c.style.width, ch), ORDINARY_TEXT_CH * ch + 2 * parseFloat(c.style.padding));
    }
    if (c instanceof HTMLButtonElement && c.textContent === "") return PICK_BUTTON_PX;
    throw new Error(`unmeasured item in a row: ${c.outerHTML}`);
  });
  return widths.reduce((sum, w) => sum + w, 0) + parseFloat(row.style.gap || "0") * (items.length - 1);
}

const rowOf = (a: string, b: string) => commonRow(screen.getByLabelText(a), screen.getByLabelText(b));

/** The panel's outermost element: the one its sections sit in. */
const panelRoot = () => screen.getByText("Input Levels").closest("section")?.parentElement;

/** Sixteen pixels ramping up in each channel at its own rate. */
function gradient(): Uint8ClampedArray {
  const data = new Uint8ClampedArray(16 * 4);
  for (let i = 0; i < 16; i++) data.set([40 + i * 10, 20 + i * 12, 60 + i * 8, 255], i * 4);
  return data;
}

describe("LevelsPanel", () => {
  it("lays out GIMP's dialogue", () => {
    mount();
    expect(screen.getByLabelText("Channel")).toBeTruthy();
    for (const title of ["Input Levels", "Output Levels", "All Channels"]) expect(screen.getByText(title)).toBeTruthy();
    expect(autoButton()).toBeTruthy();
    expect(screen.getByLabelText("Pick black point for the selected channel")).toBeTruthy();
    expect(screen.getByLabelText("Pick grey point for all channels")).toBeTruthy();
  });

  it("offers Auto only with a photo open", () => {
    mount();
    expect(autoButton().title).toBe("Auto input levels for all channels");
    expect(autoButton().disabled).toBe(false);
    act(() => rig.develop.setState({ photoId: null }));
    expect(autoButton().disabled).toBe(true);
  });

  it("marks every eyedropper with the picker glyph", () => {
    mount();
    for (const label of ["Pick black point for the selected channel", "Pick white point for the selected channel", "Pick black point for all channels", "Pick grey point for all channels", "Pick white point for all channels"])
      expect(screen.getByLabelText(label).querySelector("[data-picker-icon]")).toBeTruthy();
  });

  it("draws the input and output levels as core's marker strips over their bars, the histogram the input's graph", () => {
    mount({ [qualified("valueGamma")]: 2 });
    const input = rig.markerStrip("Input levels");
    const output = rig.markerStrip("Output levels");
    expect(input.values).toEqual([0, gammaHandlePosition({ ...DEFAULT_CHANNEL, gamma: 2 }), 1]);
    expect(input.handleLabels).toEqual(["Low input handle", "Gamma handle", "High input handle"]);
    expect([input.min, input.max]).toEqual([0, 1]);
    expect(input.gradient).toBe(inputBarGradient(params(), "value"));
    expect(screen.getByLabelText("Input levels").contains(screen.getByLabelText("Histogram"))).toBe(true);
    expect(output.values).toEqual([0, 1]);
    expect(output.handleLabels).toEqual(["Low output handle", "High output handle"]);
    expect([output.min, output.max]).toEqual([0, 1]);
    expect(output.gradient).toBe(outputBarGradient("value"));
    expect(output.backdrop).toBeUndefined();
    for (const s of [input, output]) {
      expect(s.minGap).toBeUndefined();
      expect(s.span).toBeUndefined();
      expect(s.keyStep).toBe(1 / 255);
    }
    expect(output.formatValue?.(0.5)).toBe("127.5");
  });

  it("reads the gamma handle as the gamma the field shows, the black and white handles as 0-255 levels", () => {
    mount({ [qualified("valueGamma")]: 0.96, [qualified("valueLowInput")]: 0.2 });
    const input = rig.markerStrip("Input levels");
    const [low, grey, high] = input.values;
    expect(input.formatValue?.(grey)).toBe("0.96");
    expect(input.formatValue?.(low)).toBe("51");
    expect(input.formatValue?.(high)).toBe("255");
  });

  it("follows the channel: its bars and its histogram's colour", () => {
    mount();
    act(() => store().getState().setChannel("red"));
    expect(rig.markerStrip("Input levels").gradient).toBe(inputBarGradient(params(), "red"));
    expect(rig.markerStrip("Output levels").gradient).toBe(outputBarGradient("red"));
  });

  it("gives every field one width that holds the whole 0–255 range at a tenth and a caret, growing only past it", () => {
    expect(fieldWidth(["0"])).toBe("calc(5ch + 8px)");
    expect(fieldWidth(["255", "0.37", "127.5", "-12.5", "230.4"])).toBe("calc(5ch + 8px)");
    expect(fieldWidth(["-102.5"])).toBe("calc(5.7ch + 8px)");
    expect(fieldWidth(["0", "1234.5", "255"])).toBe("calc(6ch + 8px)");
    mount({ [qualified("valueGamma")]: 0.37 });
    for (const label of FIELDS) expect(screen.getByLabelText<HTMLInputElement>(label).style.width).toBe("calc(5ch + 8px)");
  });

  it("keeps the fields' width while a handle drag changes their values", () => {
    mount();
    slide("Input levels", 0, 0, 48 / 255);
    expect(screen.getByLabelText<HTMLInputElement>("Low input").value).toBe("48");
    for (const label of FIELDS) expect(screen.getByLabelText<HTMLInputElement>(label).style.width).toBe("calc(5ch + 8px)");
    release("Input levels");
  });

  it("takes text with no spinner, which would cover the value and take its room", () => {
    mount();
    for (const label of FIELDS) {
      const field = screen.getByLabelText<HTMLInputElement>(label);
      expect(field.type).toBe("text");
      expect(field.inputMode).toBe("decimal");
    }
  });

  it("shows a dragged value whole in every field at full width, in the default type and under Larger text", () => {
    mount();
    slide("Input levels", 2, 1, 230 / 255);
    expect(screen.getByLabelText<HTMLInputElement>("High input").value).toBe("230");
    release("Input levels");
    const widths = new Set(FIELDS.map((label) => screen.getByLabelText<HTMLInputElement>(label).style.width));
    expect(widths.size).toBe(1);
    for (const label of FIELDS) {
      const field = screen.getByLabelText<HTMLInputElement>(label);
      expect(shrinksOnly(field)).toBe(true);
      for (const ch of [CH_PX, LARGER_CH_PX])
        for (const text of Object.keys(DRAGGED_TEXT_CH)) expect(textRoom(field, ch)).toBeGreaterThanOrEqual(DRAGGED_TEXT_CH[text] * ch);
    }
  });

  it("steps a field with the arrow keys as a draft, applied on Enter", () => {
    mount({ [qualified("valueHighInput")]: 230.4 / 255, [qualified("valueGamma")]: 0.87 });
    const high = screen.getByLabelText<HTMLInputElement>("High input");
    fireEvent.keyDown(high, { key: "ArrowDown" });
    expect(high.value).toBe("230");
    fireEvent.keyDown(high, { key: "ArrowDown" });
    expect(high.value).toBe("229");
    expect(rig.commits).toEqual([]);
    fireEvent.keyDown(high, { key: "Enter" });
    expect(params().channels.value.highInput).toBeCloseTo(229 / 255, 12);
    const gamma = screen.getByLabelText<HTMLInputElement>("Gamma");
    fireEvent.keyDown(gamma, { key: "ArrowUp" });
    expect(gamma.value).toBe("0.88");
    fireEvent.blur(gamma);
    expect(params().channels.value.gamma).toBeCloseTo(0.88, 12);
    expect(rig.commits).toEqual(["Tone Levels high input", "Tone Levels gamma"]);
  });

  it("applies a decimal comma, and drops text that isn't a number without a step", () => {
    mount();
    const low = screen.getByLabelText<HTMLInputElement>("Low input");
    fireEvent.change(low, { target: { value: "12,5" } });
    fireEvent.keyDown(low, { key: "Enter" });
    expect(params().channels.value.lowInput).toBeCloseTo(12.5 / 255, 12);
    const bag = rig.develop.getState().paramBag;
    fireEvent.change(low, { target: { value: "-" } });
    expect(low.value).toBe("-");
    fireEvent.blur(low);
    expect(low.value).toBe("12.5");
    expect(rig.develop.getState().paramBag).toBe(bag);
    expect(rig.commits).toEqual(["Tone Levels low input"]);
  });

  it("drops what was typed on Escape, as core's value boxes do: the value goes back, the field lets go, nothing commits", () => {
    mount();
    const gamma = screen.getByLabelText<HTMLInputElement>("Gamma");
    expect(gamma.hasAttribute("data-own-escape")).toBe(true);
    act(() => gamma.focus());
    fireEvent.change(gamma, { target: { value: "2.5" } });
    fireEvent.keyDown(gamma, { key: "ArrowUp" });
    const bag = rig.develop.getState().paramBag;
    const outer = vi.fn();
    document.addEventListener("keydown", outer);
    fireEvent.keyDown(gamma, { key: "Escape" });
    document.removeEventListener("keydown", outer);
    expect(outer).not.toHaveBeenCalled();
    expect(gamma.value).toBe("1");
    expect(document.activeElement).not.toBe(gamma);
    fireEvent.blur(gamma);
    expect(rig.develop.getState().paramBag).toBe(bag);
    expect(rig.commits).toEqual([]);
    fireEvent.change(gamma, { target: { value: "0.5" } });
    fireEvent.keyDown(gamma, { key: "Enter" });
    expect(params().channels.value.gamma).toBeCloseTo(0.5, 12);
    expect(rig.commits).toEqual(["Tone Levels gamma"]);
  });

  it("keeps the field rows on one line in the narrowest dock under Larger text", () => {
    mount();
    for (const row of [rowOf("Low input", "High input"), rowOf("Low output", "High output")]) {
      expect(row.style.flexWrap).not.toBe("wrap");
      expect(leastWidth(row, LARGER_CH_PX)).toBeLessThanOrEqual(NARROW_DOCK_CONTENT);
    }
  });

  it("names Reset in one word, which cannot wrap, with the channel in its tooltip", () => {
    mount();
    const reset = screen.getByRole<HTMLButtonElement>("button", { name: "Reset" });
    expect(reset.title).toBe("Reset this channel's levels");
    expect(commonRow(screen.getByLabelText("Channel"), reset).style.flexWrap).not.toBe("wrap");
  });

  it("puts the histogram's scale switch in the Input Levels header, leaving Perceptual and Linear a row of their own", () => {
    mount();
    const inputLevels = screen.getByText("Input Levels").closest("section");
    expect(inputLevels?.contains(screen.getByTitle("Linear histogram"))).toBe(true);
    expect(inputLevels?.contains(screen.getByTitle("Logarithmic histogram"))).toBe(true);
    expect(commonRow(screen.getByTitle("Work on linear light"), screen.getByTitle("Linear histogram"))).toBe(panelRoot());
  });

  it("fits the input fields at full width on one line in the default 269 px dock", () => {
    mount();
    const row = rowOf("Low input", "High input");
    expect(row.querySelector("button")).toBeNull();
    const items = Array.from(row.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
    const gap = parseFloat(row.style.gap || "0");
    const needed = items.reduce((sum, c) => sum + cssPx(c.style.width), 0) + gap * (items.length - 1);
    expect(needed).toBeLessThanOrEqual(DEFAULT_DOCK_CONTENT);
  });

  it("keeps the field and eyedropper rows on one line in the narrowest dock", () => {
    mount();
    const rows = [
      rowOf("Low input", "High input"),
      rowOf("Low output", "High output"),
      rowOf("Pick black point for the selected channel", "Pick white point for the selected channel"),
      rowOf("Pick black point for all channels", "Pick white point for all channels"),
    ];
    for (const row of rows) {
      expect(row.style.flexWrap).not.toBe("wrap");
      expect(leastWidth(row)).toBeLessThanOrEqual(NARROW_DOCK_CONTENT);
    }
  });

  it("puts each channel eyedropper under its field and Clamp input on its own line, as Clamp output is", () => {
    mount();
    const pickers = rowOf("Pick black point for the selected channel", "Pick white point for the selected channel");
    expect(pickers.contains(screen.getByLabelText("Clamp input"))).toBe(false);
    expect(pickers.style.justifyContent).toBe("space-between");
    expect(rowOf("Pick black point for all channels", "Pick white point for all channels").style.justifyContent).toBe("space-between");
  });

  it("names the All Channels points in their tooltips", () => {
    mount();
    for (const point of ["black", "grey", "white"]) {
      const button = screen.getByLabelText(`Pick ${point} point for all channels`);
      expect(button.textContent).toBe("");
      expect(button.title).toBe(`Pick ${point} point for all channels (Esc cancels)`);
    }
  });

  it("insets its content as the core panels do", () => {
    mount();
    expect(panelRoot()?.style.padding).toBe("12px");
  });

  it("writes a handle drag live and commits it once on release", () => {
    mount();
    slide("Input levels", 0, 51 / 255);
    expect(params().channels.value.lowInput).toBeCloseTo(0.2, 12);
    slide("Input levels", 0, 77 / 255);
    expect(params().channels.value.lowInput).toBeCloseTo(77 / 255, 12);
    expect(rig.commits).toEqual([]);
    release("Input levels");
    expect(rig.commits).toEqual(["Tone Levels input levels"]);
  });

  it("says what a drag set, as the fields show it", () => {
    mount();
    slide("Input levels", 0, 51 / 255);
    release("Input levels");
    expect(rig.details).toEqual(["Tone Levels input levels: Value input 51–255 · gamma 1"]);
  });

  it("says what an output drag set", () => {
    mount();
    slide("Output levels", 1, 200 / 255);
    release("Output levels");
    expect(rig.details).toEqual(["Tone Levels output levels: Value output 0–200"]);
  });

  it("moves gamma with the grey handle, as GIMP's display units round it", () => {
    mount();
    slide("Input levels", 1, 0.25);
    release("Input levels");
    expect(params().channels.value.gamma).toBe(3.16);
    expect(rig.commits).toEqual(["Tone Levels input levels"]);
  });

  it("holds black at or below white", () => {
    mount({ [qualified("valueHighInput")]: 0.4 });
    slide("Input levels", 0, 5 / 255, 200 / 255);
    release("Input levels");
    expect(params().channels.value.lowInput).toBe(0.4);
  });

  it("lets the output handles cross, which inverts", () => {
    mount({ [qualified("valueLowOutput")]: 0.2 });
    slide("Output levels", 1, 250 / 255, 0);
    release("Output levels");
    expect(params().channels.value.highOutput).toBe(0);
    expect(params().channels.value.lowOutput).toBe(0.2);
    expect(rig.commits).toEqual(["Tone Levels output levels"]);
  });

  it("moves the grey handle with black and white", () => {
    mount({ [qualified("valueGamma")]: 2 });
    const low = screen.getByLabelText("Low input");
    fireEvent.change(low, { target: { value: "102" } });
    fireEvent.keyDown(low, { key: "Enter" });
    const grey = screen.getByLabelText("Input levels").querySelector('[data-handle="1"]');
    const expected = gammaHandlePosition({ ...DEFAULT_CHANNEL, lowInput: 0.4, gamma: 2 });
    expect(Number(grey?.getAttribute("data-pos"))).toBeCloseTo(expected, 12);
  });

  it("shows the fields on GIMP's 0–255 scale and applies a typed value once, on Enter", () => {
    mount();
    const low = screen.getByLabelText<HTMLInputElement>("Low input");
    expect(low.value).toBe("0");
    expect(screen.getByLabelText<HTMLInputElement>("High input").value).toBe("255");
    fireEvent.change(low, { target: { value: "51" } });
    expect(low.value).toBe("51");
    expect(params().channels.value.lowInput).toBe(0);
    expect(rig.commits).toEqual([]);
    fireEvent.keyDown(low, { key: "Enter" });
    expect(params().channels.value.lowInput).toBeCloseTo(0.2, 12);
    expect(rig.commits).toEqual(["Tone Levels low input"]);
  });

  it("applies a typed value on blur", () => {
    mount();
    const low = screen.getByLabelText<HTMLInputElement>("Low input");
    fireEvent.change(low, { target: { value: "51" } });
    expect(params().channels.value.lowInput).toBe(0);
    fireEvent.blur(low);
    expect(params().channels.value.lowInput).toBeCloseTo(0.2, 12);
    expect(rig.commits).toEqual(["Tone Levels low input"]);
  });

  it("commits nothing more when the field blurs after Enter", () => {
    mount();
    const low = screen.getByLabelText<HTMLInputElement>("Low input");
    fireEvent.change(low, { target: { value: "51" } });
    fireEvent.keyDown(low, { key: "Enter" });
    const bag = rig.develop.getState().paramBag;
    fireEvent.blur(low);
    expect(rig.commits).toEqual(["Tone Levels low input"]);
    expect(rig.develop.getState().paramBag).toBe(bag);
  });

  it("writes and commits nothing when Enter or blur follows no edit", () => {
    mount();
    const bag = rig.develop.getState().paramBag;
    const low = screen.getByLabelText<HTMLInputElement>("Low input");
    fireEvent.focus(low);
    fireEvent.keyDown(low, { key: "Enter" });
    fireEvent.blur(low);
    expect(rig.commits).toEqual([]);
    expect(rig.develop.getState().paramBag).toBe(bag);
  });

  it("leaves the bag alone while digits are typed and shows the draft", () => {
    mount({ [qualified("valueLowInput")]: 60 / 255 });
    const bag = rig.develop.getState().paramBag;
    const high = screen.getByLabelText<HTMLInputElement>("High input");
    for (const typed of ["2", "20", "200"]) {
      fireEvent.change(high, { target: { value: typed } });
      expect(high.value).toBe(typed);
      expect(rig.develop.getState().paramBag).toBe(bag);
    }
    expect(rig.commits).toEqual([]);
    fireEvent.blur(high);
    expect(params().channels.value.highInput).toBeCloseTo(200 / 255, 12);
    expect(high.value).toBe("200");
    expect(rig.commits).toEqual(["Tone Levels high input"]);
  });

  it("clamps High input typed below Low input to Low input when it applies", () => {
    mount({ [qualified("valueLowInput")]: 60 / 255 });
    const high = screen.getByLabelText<HTMLInputElement>("High input");
    fireEvent.change(high, { target: { value: "20" } });
    expect(high.value).toBe("20");
    expect(params().channels.value.highInput).toBe(1);
    fireEvent.keyDown(high, { key: "Enter" });
    expect(params().channels.value.highInput).toBeCloseTo(60 / 255, 12);
    expect(high.value).toBe("60");
    fireEvent.blur(high);
    expect(rig.commits).toEqual(["Tone Levels high input"]);
  });

  it("clamps Low input typed above High input to High input when it applies", () => {
    mount({ [qualified("valueHighInput")]: 100 / 255 });
    const low = screen.getByLabelText<HTMLInputElement>("Low input");
    fireEvent.change(low, { target: { value: "200" } });
    expect(params().channels.value.lowInput).toBe(0);
    fireEvent.keyDown(low, { key: "Enter" });
    expect(params().channels.value.lowInput).toBeCloseTo(100 / 255, 12);
    expect(low.value).toBe("100");
  });

  it("clamps the output fields to 0–255 when they apply", () => {
    mount();
    const out = screen.getByLabelText<HTMLInputElement>("High output");
    fireEvent.change(out, { target: { value: "300" } });
    expect(params().channels.value.highOutput).toBe(1);
    fireEvent.keyDown(out, { key: "Enter" });
    expect(params().channels.value.highOutput).toBe(1);
    expect(out.value).toBe("255");
    const low = screen.getByLabelText<HTMLInputElement>("Low output");
    fireEvent.change(low, { target: { value: "-5" } });
    fireEvent.blur(low);
    expect(params().channels.value.lowOutput).toBe(0);
    expect(low.value).toBe("0");
  });

  it("lets gamma be typed through a value below its range without applying it", () => {
    mount();
    const gamma = screen.getByLabelText<HTMLInputElement>("Gamma");
    fireEvent.change(gamma, { target: { value: "0" } });
    expect(gamma.value).toBe("0");
    expect(params().channels.value.gamma).toBe(1);
    fireEvent.change(gamma, { target: { value: "0.5" } });
    expect(gamma.value).toBe("0.5");
    expect(params().channels.value.gamma).toBe(1);
    fireEvent.blur(gamma);
    expect(params().channels.value.gamma).toBe(0.5);
    expect(gamma.value).toBe("0.5");
    expect(rig.commits).toEqual(["Tone Levels gamma"]);
  });

  it("applies gamma typed as 0 as the lowest gamma", () => {
    mount();
    const gamma = screen.getByLabelText<HTMLInputElement>("Gamma");
    fireEvent.change(gamma, { target: { value: "0" } });
    fireEvent.keyDown(gamma, { key: "Enter" });
    expect(params().channels.value.gamma).toBe(0.1);
    expect(gamma.value).toBe("0.1");
    expect(rig.commits).toEqual(["Tone Levels gamma"]);
  });

  it("resets only the selected channel", () => {
    mount({ [qualified("redGamma")]: 1.5, [qualified("valueLowInput")]: 0.1 });
    fireEvent.change(screen.getByLabelText("Channel"), { target: { value: "red" } });
    fireEvent.click(screen.getByText("Reset"));
    expect(params().channels.red).toEqual(DEFAULT_CHANNEL);
    expect(params().channels.value.lowInput).toBe(0.1);
    expect(rig.commits).toEqual(["Tone Levels reset channel"]);
  });

  it("runs Auto Input Levels on the stored frame when its signature is the current one", () => {
    mount();
    const data = gradient();
    act(() => store().getState().setFrame({ photoId: "p1", readback: { data, width: 16, height: 1 }, signature: signature() }));
    fireEvent.click(autoButton());
    expect(rig.measures).toEqual([]);
    expect(params()).toEqual(autoInputLevels(DEFAULT_PARAMS, histogramsFromRgba(data, 16, 1, false)));
    expect(rig.commits).toEqual(["Tone Levels auto input levels"]);
  });

  it("still uses the stored frame after an edit that only Levels' own keys made", () => {
    mount();
    const data = gradient();
    act(() => store().getState().setFrame({ photoId: "p1", readback: { data, width: 16, height: 1 }, signature: signature() }));
    act(() => rig.develop.setState({ paramBag: { [qualified("valueGamma")]: 2 } }));
    fireEvent.click(autoButton());
    expect(rig.measures).toEqual([]);
    expect(rig.commits).toEqual(["Tone Levels auto input levels"]);
  });

  it("draws the histogram only from a frame of the open photo", () => {
    mount();
    const readback = { data: gradient(), width: 16, height: 1 };
    const path = () => screen.getByLabelText("Histogram").querySelector("path");
    act(() => store().getState().setFrame({ photoId: "p0", readback, signature: signature({ photoId: "p0" }) }));
    expect(path()).toBeNull();
    act(() => store().getState().setFrame({ photoId: "p1", readback, signature: signature() }));
    expect(path()).not.toBeNull();
    act(() => rig.develop.setState({ photoId: "p2" }));
    expect(path()).toBeNull();
  });

  it("arms a picker and disarms it on a second click", () => {
    mount();
    const grey = screen.getByLabelText("Pick grey point for all channels");
    fireEvent.click(grey);
    expect(store().getState().picking).toEqual({ point: "grey", scope: "all" });
    fireEvent.click(grey);
    expect(store().getState().picking).toBeNull();
  });

  it("disarms the picker when the panel closes", () => {
    mount();
    fireEvent.click(screen.getByLabelText("Pick grey point for all channels"));
    cleanup();
    expect(store().getState().picking).toBeNull();
  });

  it("disarms the picker when core lets go of its tool on Escape or to another", () => {
    mount();
    const stop = syncPickDrag();
    fireEvent.click(screen.getByLabelText("Pick grey point for all channels"));
    expect(rig.held()).not.toBeNull();
    act(() => rig.dropPickDrag());
    expect(store().getState().picking).toBeNull();
    stop();
  });

  it("reports the armed picker to assistive tech", () => {
    mount();
    const grey = screen.getByLabelText("Pick grey point for all channels");
    const black = screen.getByLabelText("Pick black point for the selected channel");
    expect(grey.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(grey);
    expect(grey.getAttribute("aria-pressed")).toBe("true");
    expect(black.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(grey);
    expect(grey.getAttribute("aria-pressed")).toBe("false");
  });

  it("toggles Clamp output and commits", () => {
    mount();
    fireEvent.click(screen.getByLabelText("Clamp output"));
    expect(params().clampOutput).toBe(true);
    expect(rig.commits).toEqual(["Tone Levels clamp output"]);
  });

  it("switches to Linear and commits, and ignores a click on the active mode", () => {
    mount();
    fireEvent.click(screen.getByText("Linear"));
    expect(params().linear).toBe(true);
    expect(rig.commits).toEqual(["Tone Levels linear"]);
    fireEvent.click(screen.getByText("Linear"));
    expect(rig.commits.length).toBe(1);
  });
});

// On a version 2 photo the image runs past 0..1, so the input points may too;
// the input axis grows to show them. Version 1 photos keep 0..1.
describe("LevelsPanel on a version 2 photo", () => {
  function mountAt(version: number, bag: Record<string, unknown> = {}) {
    rig = fakeApi(bag);
    rig.develop.setState({ params: versionedParams(version) });
    initRuntime(rig.api);
    initStore();
    render(React.createElement(LevelsPanel));
  }
  const handle = (i: number) => screen.getByLabelText("Input levels").querySelector<SVGElement>(`[data-handle="${i}"]`);

  it("shows a white point above 1 past 255 at the end of a widened axis", () => {
    mountAt(2, { [qualified("valueHighInput")]: 1.6 });
    expect(screen.getByLabelText<HTMLInputElement>("High input").value).toBe("408");
    expect(Number(handle(2)?.getAttribute("data-pos"))).toBe(1.6);
    expect(handle(2)?.style.left).toBe("100%");
    expect(handle(0)?.style.left).toBe("0%");
    expect(screen.getByLabelText("Histogram").getAttribute("viewBox")).toBe(`0 0 ${256 * 1.6} 64`);
  });

  it("applies High input typed past 255, and Low input typed below 0", () => {
    mountAt(2);
    const high = screen.getByLabelText<HTMLInputElement>("High input");
    fireEvent.change(high, { target: { value: "408" } });
    fireEvent.keyDown(high, { key: "Enter" });
    const low = screen.getByLabelText<HTMLInputElement>("Low input");
    fireEvent.change(low, { target: { value: "-51" } });
    fireEvent.keyDown(low, { key: "Enter" });
    const p = readParams(rig.develop.getState().paramBag, 2);
    expect(p.channels.value.highInput).toBeCloseTo(1.6, 12);
    expect(p.channels.value.lowInput).toBeCloseTo(-0.2, 12);
    expect(high.value).toBe("408");
    expect(low.value).toBe("-51");
  });

  it("lets every field shrink with its row however long a value grows, so the row never runs past the panel", () => {
    mountAt(2, { [qualified("valueLowInput")]: -1002.5 / 255, [qualified("valueHighInput")]: 1255.5 / 255 });
    expect(screen.getByLabelText<HTMLInputElement>("Low input").value).toBe("-1002.5");
    for (const label of FIELDS) expect(shrinksOnly(screen.getByLabelText<HTMLInputElement>(label))).toBe(true);
    for (const row of [rowOf("Low input", "High input"), rowOf("Low output", "High output")])
      expect(row.style.justifyContent).toBe("space-between");
  });

  it("marks a value past the 0–255 range with an ellipsis when its field clips it, and never an ordinary value", () => {
    mountAt(2, { [qualified("valueLowInput")]: -1002.5 / 255, [qualified("valueHighInput")]: 230.4 / 255 });
    expect(screen.getByLabelText<HTMLInputElement>("Low input").style.textOverflow).toBe("ellipsis");
    for (const label of ["Gamma", "High input", "Low output", "High output"])
      expect(screen.getByLabelText<HTMLInputElement>(label).style.textOverflow).toBe("");
  });

  it("holds the axis still while a handle drags, and fits it again on release", () => {
    mountAt(2, { [qualified("valueHighInput")]: 1.6 });
    slide("Input levels", 2, 1.6, 0.8);
    expect(readParams(rig.develop.getState().paramBag, 2).channels.value.highInput).toBeCloseTo(0.8, 12);
    slide("Input levels", 2, 0.8);
    expect(readParams(rig.develop.getState().paramBag, 2).channels.value.highInput).toBeCloseTo(0.8, 12);
    expect(handle(2)?.style.left).toBe("50%");
    release("Input levels");
    expect(handle(2)?.style.left).toBe("80%");
    expect(rig.commits).toEqual(["Tone Levels input levels"]);
  });

  it("keeps High input within 255 on a version 1 photo", () => {
    mountAt(1);
    const high = screen.getByLabelText<HTMLInputElement>("High input");
    fireEvent.change(high, { target: { value: "408" } });
    fireEvent.keyDown(high, { key: "Enter" });
    expect(params().channels.value.highInput).toBe(1);
    expect(high.value).toBe("255");
    expect(screen.getByLabelText("Histogram").getAttribute("viewBox")).toBe("0 0 256 64");
  });
});

// The same panel edits a mask in the Masking panel's Adjust tab. What measures
// or picks from the whole photo drives the photo's own Levels, so it isn't there.
describe("LevelsPanel in a mask", () => {
  function mountInMask(maskBag: Record<string, unknown> = {}, photoBag: Record<string, unknown> = {}) {
    rig = fakeApi(photoBag);
    const mask = rig.inMask(maskBag);
    initRuntime(rig.api);
    initStore();
    render(React.createElement(LevelsPanel));
    return mask;
  }

  it("leaves the photo's armed picker alone when it closes", () => {
    mountInMask();
    store().getState().setPicking({ point: "white", scope: "all" });
    cleanup();
    expect(store().getState().picking).toEqual({ point: "white", scope: "all" });
  });

  it("leaves the photo's armed picker alone when it opens", () => {
    rig = fakeApi();
    rig.inMask();
    initRuntime(rig.api);
    initStore();
    store().getState().setPicking({ point: "white", scope: "all" });
    render(React.createElement(LevelsPanel));
    expect(store().getState().picking).toEqual({ point: "white", scope: "all" });
  });

  it("keeps the input fields on one line in a mask card, under Larger text too", () => {
    mountInMask();
    for (const row of [rowOf("Low input", "High input"), rowOf("Low output", "High output")]) {
      expect(row.style.flexWrap).not.toBe("wrap");
      for (const ch of [CH_PX, LARGER_CH_PX]) expect(leastWidth(row, ch)).toBeLessThanOrEqual(MASK_CARD_CONTENT);
    }
  });

  it("holds ordinary values whole in a mask card in the narrowest Masking panel under Larger text", () => {
    mountInMask();
    for (const row of [rowOf("Low input", "High input"), rowOf("Low output", "High output")])
      expect(leastWidth(row, LARGER_CH_PX)).toBeLessThanOrEqual(NARROW_MASK_CARD_CONTENT);
  });

  it("shows the mask's levels, not the photo's", () => {
    mountInMask({ [qualified("valueGamma")]: 2 }, { [qualified("valueGamma")]: 0.5 });
    expect((screen.getByLabelText("Gamma") as HTMLInputElement).value).toBe("2");
  });

  it("writes a handle drag to the mask, leaves the photo's levels alone, and commits once", () => {
    const mask = mountInMask();
    slide("Input levels", 0, 51 / 255, 77 / 255);
    release("Input levels");
    expect(readParams(mask.getState().bag).channels.value.lowInput).toBeCloseTo(77 / 255, 12);
    expect(rig.develop.getState().paramBag).toEqual({});
    expect(rig.commits).toEqual(["mask: Tone Levels input levels"]);
  });

  it("leaves out the histogram's scale switch along with the histogram", () => {
    mountInMask();
    expect(screen.queryByTitle("Linear histogram")).toBeNull();
    expect(screen.queryByTitle("Logarithmic histogram")).toBeNull();
    expect(screen.getByTitle("Work on linear light")).toBeTruthy();
  });

  it("adds no inset of its own inside the mask's card", () => {
    mountInMask();
    expect(panelRoot()?.style.padding).toBe("");
  });

  it("leaves out the histogram, the eyedroppers and Auto Input Levels", () => {
    mountInMask();
    expect(screen.queryByRole("button", { name: "Auto" })).toBeNull();
    expect(screen.queryByLabelText("Pick black point for the selected channel")).toBeNull();
    expect(screen.queryByLabelText("Pick grey point for all channels")).toBeNull();
    expect(screen.queryByLabelText("Histogram")).toBeNull();
    expect(rig.captures).toEqual([]);
  });
});

describe("Auto Input Levels before a sample has landed", () => {
  /** Every renderPhotoFrame stays pending until the test settles it. */
  function pendingFrames() {
    const settle: ((bitmap: ImageBitmap) => void)[] = [];
    const bitmap = () => new Promise<ImageBitmap>((resolve) => settle.push(resolve));
    return { settle, bitmap };
  }

  /** A 2×2 photo read back through OffscreenCanvas, which jsdom lacks. */
  const PIXELS = [40, 20, 60, 255, 90, 80, 100, 255, 160, 140, 150, 255, 220, 230, 200, 255];
  class FakeCanvas {
    getContext() {
      return {
        clearRect: () => undefined,
        drawImage: () => undefined,
        getImageData: () => ({ data: new Uint8ClampedArray(PIXELS) }),
      };
    }
  }
  function stubReadback() {
    vi.stubGlobal("OffscreenCanvas", FakeCanvas);
    return histogramsFromRgba(new Uint8ClampedArray(PIXELS), 2, 2, false);
  }

  /** Let the sampler's first capture go out, so the next one is Auto's. */
  const settleSampler = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 0))));

  it("measures the photo and applies the result", async () => {
    const { settle, bitmap } = pendingFrames();
    const bins = stubReadback();
    mount({}, bitmap);
    await settleSampler();
    expect(settle.length).toBe(1);

    fireEvent.click(autoButton());
    expect(settle.length).toBe(2);
    await act(async () => {
      settle[1](fakeBitmap(2, 2));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(params()).toEqual(autoInputLevels(DEFAULT_PARAMS, bins));
    expect(rig.commits).toEqual(["Tone Levels auto input levels"]);
  });

  it("ignores a stored frame of another photo and measures afresh", async () => {
    const { settle, bitmap } = pendingFrames();
    const bins = stubReadback();
    mount({}, bitmap);
    await settleSampler();

    const stale = gradient();
    act(() =>
      store().getState().setFrame({ photoId: "p0", readback: { data: stale, width: 16, height: 1 }, signature: signature({ photoId: "p0" }) }),
    );
    const staleResult = autoInputLevels(DEFAULT_PARAMS, histogramsFromRgba(stale, 16, 1, false));
    const freshResult = autoInputLevels(DEFAULT_PARAMS, bins);
    expect(staleResult).not.toEqual(freshResult);

    const before = rig.measures.length;
    fireEvent.click(autoButton());
    expect(rig.measures.length).toBe(before + 1);
    expect(params()).toEqual(DEFAULT_PARAMS);
    expect(rig.commits).toEqual([]);

    await act(async () => {
      settle[1](fakeBitmap(2, 2));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(params()).toEqual(freshResult);
    expect(rig.commits).toEqual(["Tone Levels auto input levels"]);
  });

  it.each([
    ["the params", () => signature({ params: { exposure: 1 } as unknown as DevelopParams })],
    ["another stage's key", () => signature({ bag: { "other.stage.amount": 0.1 } })],
  ])("measures afresh when the stored frame was measured under other %s", async (_name, stale) => {
    const { settle, bitmap } = pendingFrames();
    const bins = stubReadback();
    mount({}, bitmap);
    await settleSampler();

    const old = gradient();
    act(() => store().getState().setFrame({ photoId: "p1", readback: { data: old, width: 16, height: 1 }, signature: stale() }));
    const before = rig.measures.length;
    fireEvent.click(autoButton());
    expect(rig.measures.length).toBe(before + 1);
    expect(params()).toEqual(DEFAULT_PARAMS);

    await act(async () => {
      settle[1](fakeBitmap(2, 2));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(params()).toEqual(autoInputLevels(DEFAULT_PARAMS, bins));
    expect(rig.commits).toEqual(["Tone Levels auto input levels"]);
  });

  it("drops a measurement made under params that changed while it rendered", async () => {
    const { settle, bitmap } = pendingFrames();
    stubReadback();
    mount({}, bitmap);
    await settleSampler();

    fireEvent.click(autoButton());
    act(() => rig.develop.setState({ params: { exposure: 1 } as unknown as DevelopParams }));
    await act(async () => {
      settle[1](fakeBitmap(2, 2));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(params()).toEqual(DEFAULT_PARAMS);
    expect(rig.commits).toEqual([]);
  });

  it("drops a measurement of a photo that is no longer open", async () => {
    const { settle, bitmap } = pendingFrames();
    stubReadback();
    mount({}, bitmap);
    await settleSampler();

    fireEvent.click(autoButton());
    expect(rig.measures.map((m) => m.photoId)).toEqual(["p1", "p1"]);
    act(() => rig.develop.setState({ photoId: "p2" }));
    await act(async () => {
      settle[1](fakeBitmap(2, 2));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(params()).toEqual(DEFAULT_PARAMS);
    expect(rig.commits).toEqual([]);
  });
});
