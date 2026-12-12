// The Develop panel: GIMP's Levels dialogue in the right rail. Handle drags
// write the bag live and commit on release; a field writes nothing while it is
// typed in and applies its clamped value on Enter or blur, once, with one
// commit, or drops it on Escape; buttons, toggles and the mode switch commit
// at once. A field shows what is typed until it applies, because the bag only
// ever holds the clamped value and a controlled number input rewrites its text
// to the prop.
//
// It edits whatever useParamScope hands it: the photo's bag in the dock, a
// mask's in the Masking panel's Adjust tab. The histogram (with its scale
// switch), the eyedroppers and Auto Input Levels measure the photo before any
// Levels, its masks' included, so they show only in the dock.

import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { HistogramView, inputBarGradient, outputBarGradient } from "./Bars";
import { capturePreLevelsFrame, measureSignature, sameSignature, startLiveSampler } from "./capture";
import { autoInputLevels, resetChannel, type PickPoint, type PickScope } from "./config";
import {
  DISPLAY_SCALE,
  shown,
  INPUT_HANDLES,
  dragInput,
  dragOutput,
  inputAxis,
  inputHandlePositions,
  outputHandlePositions,
} from "./handles";
import { histogramsFromRgba } from "./histogram";
import { CHANNELS, GAMMA_MAX, GAMMA_MIN, clamp, withChannel, type Channel, type ChannelLevels, type LevelsParams } from "./model";
import { gammaHandlePosition } from "./handles";
import { bagPatch, inputRange, processVersion, readParams, type Range } from "./params";
import { api, h } from "./runtime";
import { store } from "./store";

const CHANNEL_LABEL: Record<Channel, string> = { value: "Value", red: "Red", green: "Green", blue: "Blue" };
const POINT_FILL: Record<PickPoint, string> = { black: "#000000", grey: "#808080", white: "#ffffff" };
const PICK_TITLE: Record<PickScope, Record<PickPoint, string>> = {
  channel: {
    black: "Pick black point for the selected channel",
    grey: "Pick grey point for the selected channel",
    white: "Pick white point for the selected channel",
  },
  all: {
    black: "Pick black point for all channels",
    grey: "Pick grey point for all channels",
    white: "Pick white point for all channels",
  },
};

/** Text typed into a field and not yet applied. The ref outlives a render,
 *  so an Enter and the blur that follows it cannot apply it twice. */
interface TypedEdit {
  readonly label: string;
  readonly text: string;
  readonly set: (c: ChannelLevels, v: number) => ChannelLevels;
}

const asChannel = (v: string): Channel => CHANNELS.find((c) => c === v) ?? "value";
/** A handle as a screen reader reads it: on the fields' 0–255 scale. */
const readOut = (v: number) => String(shown(v));
/** The grey handle stands for gamma, so it reads as the gamma the field shows;
 *  a black or white handle stacked on it reads as its own level. */
const inputReadOut = (ch: ChannelLevels) => (v: number) =>
  v !== ch.lowInput && v !== ch.highInput && v === gammaHandlePosition(ch) ? String(Math.round(ch.gamma * 100) / 100) : readOut(v);
const INPUT_HANDLE_LABELS = ["Low input handle", "Gamma handle", "High input handle"];
const OUTPUT_HANDLE_LABELS = ["Low output handle", "High output handle"];

/** A typed number, with a decimal comma taken as a point; null for text that
 *  isn't one, such as a lone minus sign mid-typing. */
function parseTyped(text: string): number | null {
  const trimmed = text.trim();
  const n = Number(trimmed.replace(",", "."));
  return trimmed !== "" && Number.isFinite(n) ? n : null;
}

/** A step up or down to the next multiple of `step`, as a number field's
 *  arrow keys take it; toFixed keeps 0.87 / 0.01 from landing a hair under 87. */
function stepped(from: number, step: number, up: boolean): number {
  const steps = Number((from / step).toFixed(6));
  const next = up ? Math.floor(steps) + 1 : Math.ceil(steps) - 1;
  return Number((next * step).toFixed(2));
}

/** Text in Afacad's widths of a "0", which every digit takes; the point and
 *  the minus sign are narrower. */
const textChars = (text: string) => [...text].reduce((n, c) => n + (c === "." ? 0.5 : c === "-" ? 0.7 : 1), 0);

/** The widest value of the 0–255 range at a tenth, "255.5". */
const RANGE_CHARS = textChars("255.5");
/** Room after the text for the caret. */
const CARET_CHARS = 0.5;
/** Core's value boxes' inset either side, rather than the kit field's 8 px:
 *  three fields then fit the narrowest dock under Larger text. */
const FIELD_PAD = 4;
/** The three-field row's gap: the narrowest mask card under Larger text
 *  leaves its fields 140 px, where a 4 px gap would leave each short of "255.5". */
const INPUT_ROW_GAP = 2;

/** One width for every field, as core's value boxes keep, so a drag never
 *  resizes them: the whole 0–255 range at a tenth, widened only for a value
 *  past it. In character widths, which follow the field's own type, Larger
 *  text included, plus its padding. The fields shrink to share a row too
 *  narrow for it, so no value pushes the row past the panel; an ordinary
 *  value still fits the narrowest. */
export function fieldWidth(texts: readonly string[]): string {
  const chars = Math.max(RANGE_CHARS, ...texts.map(textChars)) + CARET_CHARS;
  return `calc(${Math.round(chars * 10) / 10}ch + ${2 * FIELD_PAD}px)`;
}

const FIELD_LABELS = ["Low input", "Gamma", "High input", "Low output", "High output"] as const;
type FieldLabel = (typeof FIELD_LABELS)[number];

export function LevelsPanel() {
  const { useEffect, useMemo, useRef, useState } = api().react;
  const { Button, Row, Section, SegmentedControl, Select, Stack, TextInput, Toggle, tokens } = api().ui;
  const { AutoButton, PickerIcon, MarkerStrip } = api().components;
  const dev = api().stores.useDevelopStore;
  const t = api().i18n.useT();
  const scope = api().develop.useParamScope();
  const inMask = scope.maskId !== null;
  const photoId = dev((s) => s.photoId);
  const version = dev((s) => processVersion(s.params));
  const range = inputRange(version);
  const measured = store()((s) => s.frame);
  const channel = store()((s) => s.channel);
  const scale = store()((s) => s.scale);
  const picking = store()((s) => s.picking);
  const holdsPickDrag = api().develop.usePickDragHeld();
  const typed = useRef<TypedEdit | null>(null);
  const [draft, setDraft] = useState<{ label: string; text: string } | null>(null);
  const [heldAxis, setHeldAxis] = useState<Range | null>(null);

  useEffect(() => (inMask ? undefined : startLiveSampler()), [inMask]);
  useEffect(() => (inMask ? undefined : () => store().getState().setPicking(null)), [inMask]);
  // Core lets go of the tool on Escape or when another extension takes it.
  useEffect(() => {
    if (!inMask && !holdsPickDrag) store().getState().setPicking(null);
  }, [inMask, holdsPickDrag]);

  const p = readParams(scope.getParams(), version);
  const ch = p.channels[channel];
  // A drag holds the axis it started on: refitting it under the pointer would
  // move the handle away from it.
  const axis = heldAxis ?? inputAxis(ch);
  const frame = measured && measured.photoId === photoId ? measured.readback : null;
  const hist = useMemo(
    () => (frame ? histogramsFromRgba(frame.data, frame.width, frame.height, p.linear) : null),
    [frame, p.linear],
  );

  // Drags outrun React's renders, so each change starts from the bag the
  // scope holds now rather than this render's snapshot.
  const live = (): LevelsParams => readParams(scope.getParams(), version);
  const apply = (next: LevelsParams) => scope.setParams(bagPatch(next));
  const commit = (what: string, detail?: string) => scope.commit(`Tone Levels ${what}`, detail ? { detail } : undefined);
  const channelName = CHANNEL_LABEL[channel];
  const editChannel = (update: (c: ChannelLevels) => ChannelLevels) => {
    const current = live();
    apply(withChannel(current, channel, update(current.channels[channel])));
  };

  const settleField = (label: string) => {
    const edit = typed.current;
    if (edit?.label !== label) return;
    typed.current = null;
    setDraft(null);
    const value = parseTyped(edit.text);
    if (value === null) return;
    editChannel((c) => edit.set(c, value));
    commit(label.toLowerCase());
  };

  const fieldValues: Record<FieldLabel, number> = {
    "Low input": shown(ch.lowInput),
    Gamma: Math.round(ch.gamma * 100) / 100,
    "High input": shown(ch.highInput),
    "Low output": shown(ch.lowOutput),
    "High output": shown(ch.highOutput),
  };
  const fieldText = (label: FieldLabel) => (draft?.label === label ? draft.text : String(fieldValues[label]));
  const width = fieldWidth(FIELD_LABELS.map(fieldText));

  // A text field, as core's value boxes are: a number field's spinner keeps
  // its room even while hidden and covers the value while focused.
  const field = (label: FieldLabel, step: number, set: TypedEdit["set"]) => {
    const type = (text: string) => {
      typed.current = { label, text, set };
      setDraft({ label, text });
    };
    return h(TextInput, {
      "aria-label": t(label),
      title: t(label),
      inputMode: "decimal",
      value: fieldText(label),
      "data-own-escape": "",
      style: {
        width,
        flex: "0 1 auto",
        minWidth: 0,
        padding: FIELD_PAD,
        // Only a value past the range can be clipped; an ordinary one a hair
        // over its room would lose a digit to the mark.
        textOverflow: textChars(fieldText(label)) > RANGE_CHARS ? "ellipsis" : undefined,
      },
      onChange: type,
      onBlur: () => settleField(label),
      onKeyDown: (e: ReactKeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") settleField(label);
        else if (e.key === "Escape") {
          // Ancestors' handlers stay off it, as data-own-escape keeps core's.
          e.stopPropagation();
          typed.current = null;
          setDraft(null);
          e.currentTarget.blur();
        } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          // From the ref: a held key repeats faster than the draft renders.
          const text = typed.current?.label === label ? typed.current.text : fieldText(label);
          const from = parseTyped(text) ?? fieldValues[label];
          type(String(stepped(from, step, e.key === "ArrowUp")));
        }
      },
    });
  };

  const swatch = (point: PickPoint) =>
    h("span", {
      style: {
        display: "inline-block",
        width: 9,
        height: 9,
        background: POINT_FILL[point],
        border: `1px solid ${tokens.border}`,
      },
    });

  const pickButton = (point: PickPoint, scope: PickScope) => {
    const armed = picking?.point === point && picking.scope === scope;
    return h(
      Button,
      {
        size: "sm",
        active: armed,
        "aria-pressed": armed,
        title: t("{action} (Esc cancels)", { action: t(PICK_TITLE[scope][point]) }),
        "aria-label": t(PICK_TITLE[scope][point]),
        onClick: () => store().getState().setPicking(armed ? null : { point, scope }),
      },
      h(Row, { gap: 4, align: "center" }, h(PickerIcon, { size: 12 }), swatch(point)),
    );
  };

  const autoLevels = async () => {
    const wanted = measureSignature(dev.getState());
    if (!wanted) return;
    const stored = store().getState().frame;
    let f = stored && sameSignature(stored.signature, wanted) ? stored.readback : null;
    if (!f) {
      const fresh = await capturePreLevelsFrame();
      const now = measureSignature(dev.getState());
      if (!fresh || !now || !sameSignature(fresh.signature, now)) return;
      f = fresh.readback;
    }
    const current = live();
    apply(autoInputLevels(current, histogramsFromRgba(f.data, f.width, f.height, current.linear)));
    commit("auto input levels", "All channels");
  };

  // Room for the end knobs, which overhang the track by half their width.
  const gutter = (bar: ReturnType<typeof h>) => h("div", { style: { padding: "0 5px" } }, bar);

  // Inset as the core panels are in the dock; a mask's card insets its own.
  return h(
    Stack,
    { gap: 6, style: inMask ? undefined : { padding: 12 } },
    inMask ? null : h(AutoButton, { title: t("Auto input levels for all channels"), disabled: !photoId, onClick: () => void autoLevels() }),
    h(
      Row,
      { gap: 6 },
      h(
        "div",
        { style: { flex: "1 1 auto", minWidth: 0 } },
        h(Select, {
          value: channel,
          ariaLabel: t("Channel"),
          options: CHANNELS.map((c) => ({ value: c, label: t(CHANNEL_LABEL[c]) })),
          onChange: (v: string) => store().getState().setChannel(asChannel(v)),
        }),
      ),
      h(
        Button,
        {
          size: "sm",
          title: t("Reset this channel's levels"),
          onClick: () => {
            apply(resetChannel(live(), channel));
            commit("reset channel", channelName);
          },
        },
        // One word: "Reset Channel" squeezed the Channel select to its first
        // letter in a narrow dock under Larger text, and wrapped.
        t("Reset"),
      ),
    ),
    h(SegmentedControl, {
      size: "sm",
      value: p.linear ? "linear" : "perceptual",
      options: [
        { value: "perceptual", label: t("Perceptual"), title: t("Work on display-encoded values") },
        { value: "linear", label: t("Linear"), title: t("Work on linear light") },
      ],
      onChange: (v: string) => {
        const linear = v === "linear";
        if (linear === live().linear) return;
        apply({ ...live(), linear });
        commit(linear ? "linear" : "perceptual");
      },
    }),
    h(
      Section,
      {
        title: t("Input Levels"),
        // The histogram's own scale, over it; beside Perceptual and Linear it
        // took a row of its own in a narrow dock.
        right: inMask
          ? undefined
          : h(SegmentedControl, {
              size: "sm",
              value: scale,
              options: [
                { value: "linear", label: t("Lin"), title: t("Linear histogram") },
                { value: "log", label: t("Log"), title: t("Logarithmic histogram") },
              ],
              onChange: (v: string) => store().getState().setScale(v === "log" ? "log" : "linear"),
            }),
      },
      gutter(
        h(MarkerStrip, {
          label: t("Input levels"),
          handleLabels: INPUT_HANDLE_LABELS.map((l) => t(l)),
          values: inputHandlePositions(ch),
          min: axis.min,
          max: axis.max,
          keyStep: 1 / DISPLAY_SCALE,
          formatValue: inputReadOut(ch),
          gradient: inputBarGradient(p, channel, axis),
          backdrop: inMask ? undefined : h(HistogramView, { bins: hist ? hist[channel] : null, scale, channel, axis }),
          onChange: (values: number[], moved: number | "span") => {
            if (moved === "span") return;
            setHeldAxis((held) => held ?? axis);
            editChannel((c) => dragInput(c, INPUT_HANDLES[moved], values[moved], range));
          },
          onCommit: () => {
            setHeldAxis(null);
            const now = live().channels[channel];
            commit("input levels", `${channelName} input ${shown(now.lowInput)}–${shown(now.highInput)} · gamma ${Math.round(now.gamma * 100) / 100}`);
          },
        }),
      ),
      h(
        Row,
        { gap: INPUT_ROW_GAP, justify: "space-between" },
        field("Low input", 1, (c, v) => ({ ...c, lowInput: clamp(v / DISPLAY_SCALE, range.min, c.highInput) })),
        field("Gamma", 0.01, (c, v) => ({ ...c, gamma: clamp(v, GAMMA_MIN, GAMMA_MAX) })),
        field("High input", 1, (c, v) => ({ ...c, highInput: clamp(v / DISPLAY_SCALE, c.lowInput, range.max) })),
      ),
      // Beside the fields or Clamp input the eyedroppers would wrap a narrow dock.
      inMask ? null : h(Row, { gap: 4, justify: "space-between" }, pickButton("black", "channel"), pickButton("white", "channel")),
      h(Toggle, {
        checked: p.clampInput,
        label: t("Clamp input"),
        onChange: (checked: boolean) => {
          apply({ ...live(), clampInput: checked });
          commit("clamp input");
        },
      }),
    ),
    h(
      Section,
      { title: t("Output Levels") },
      gutter(
        h(MarkerStrip, {
          label: t("Output levels"),
          handleLabels: OUTPUT_HANDLE_LABELS.map((l) => t(l)),
          values: outputHandlePositions(ch),
          min: 0,
          max: 1,
          keyStep: 1 / DISPLAY_SCALE,
          formatValue: readOut,
          gradient: outputBarGradient(channel),
          onChange: (values: number[], moved: number | "span") => {
            if (moved === "span") return;
            editChannel((c) => dragOutput(c, moved === 0 ? "low" : "high", values[moved]));
          },
          onCommit: () => {
            const now = live().channels[channel];
            commit("output levels", `${channelName} output ${shown(now.lowOutput)}–${shown(now.highOutput)}`);
          },
        }),
      ),
      h(
        Row,
        { gap: 4, justify: "space-between" },
        field("Low output", 1, (c, v) => ({ ...c, lowOutput: clamp(v / DISPLAY_SCALE, 0, 1) })),
        field("High output", 1, (c, v) => ({ ...c, highOutput: clamp(v / DISPLAY_SCALE, 0, 1) })),
      ),
      h(Toggle, {
        checked: p.clampOutput,
        label: t("Clamp output"),
        onChange: (checked: boolean) => {
          apply({ ...live(), clampOutput: checked });
          commit("clamp output");
        },
      }),
    ),
    inMask ? null : h(
      Section,
      { title: t("All Channels") },
      // Named in their tooltips: three words would wrap a narrow dock.
      h(Row, { gap: 4, justify: "space-between" }, pickButton("black", "all"), pickButton("grey", "all"), pickButton("white", "all")),
    ),
  );
}
