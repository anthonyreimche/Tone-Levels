// A stand-in Safelight API over real React and zustand: the develop store
// holds a param bag and records commits, registrations and captures are
// recorded, the pick-drag tool is held as core holds it, and the ui kit is
// plain DOM so Testing Library can find controls by their labels.

import * as React from "react";
import { create } from "zustand";
import type {
  AutoButtonProps,
  ButtonProps,
  Components,
  DevelopParams,
  DevelopStoreState,
  FloatCaptureOptions,
  FloatFrame,
  PanelContribution,
  ParamScope,
  PickDragTool,
  ProcessingStageContribution,
  MarkerStripProps,
  RowProps,
  SafelightAPI,
  SectionProps,
  SegmentedControlProps,
  SelectProps,
  StackProps,
  StateCreator,
  StoreApi,
  TextInputProps,
  ToggleProps,
  UiKit,
} from "../../src/safelight";

const e = React.createElement;

const ui: UiKit = {
  Button: ({ children, onClick, disabled, title, "aria-label": ariaLabel, "aria-pressed": ariaPressed }: ButtonProps) =>
    e("button", { type: "button", onClick, disabled, title, "aria-label": ariaLabel, "aria-pressed": ariaPressed }, children),
  Select: ({ value, onChange, options, ariaLabel }: SelectProps) =>
    e(
      "select",
      { value, "aria-label": ariaLabel, onChange: (ev: React.ChangeEvent<HTMLSelectElement>) => onChange(ev.target.value) },
      ...(options ?? []).map((o) => e("option", { key: o.value, value: o.value }, o.label)),
    ),
  SegmentedControl: ({ value, onChange, options }: SegmentedControlProps) =>
    e(
      "div",
      { role: "group" },
      ...options.map((o) =>
        e("button", { key: o.value, type: "button", title: o.title, "aria-pressed": o.value === value, onClick: () => onChange(o.value) }, o.label),
      ),
    ),
  Toggle: ({ checked, onChange, label, ariaLabel }: ToggleProps) =>
    e(
      "label",
      null,
      e("input", {
        type: "checkbox",
        checked,
        "aria-label": ariaLabel ?? (typeof label === "string" ? label : undefined),
        onChange: (ev: React.ChangeEvent<HTMLInputElement>) => onChange(ev.target.checked),
      }),
      label,
    ),
  TextInput: ({ value, onChange, onBlur, onKeyDown, inputMode, title, style, "aria-label": ariaLabel, "data-own-escape": ownEscape }: TextInputProps) =>
    e("input", {
      value,
      style,
      inputMode,
      title,
      "aria-label": ariaLabel,
      "data-own-escape": ownEscape,
      onBlur,
      onKeyDown,
      onChange: (ev: React.ChangeEvent<HTMLInputElement>) => onChange(ev.target.value),
    }),
  Section: ({ title, right, children }: SectionProps) => e("section", null, e("h3", null, title), right, children),
  // Laid out as the kit's are, so tests can read the flex rules a row asks for.
  Row: ({ children, gap, align = "center", justify, wrap, style }: RowProps) =>
    e("div", { style: { display: "flex", gap, alignItems: align, justifyContent: justify, flexWrap: wrap ? "wrap" : undefined, ...style } }, children),
  Stack: ({ children, style }: StackProps) => e("div", { style: { display: "flex", flexDirection: "column", ...style } }, children),
  tokens: {
    surface0: "#525252",
    surface2: "#666666",
    border: "#3b3b3b",
    textPrimary: "#f0f0f0",
    textSecondary: "#c4c4c4",
    textMuted: "#9c9c9c",
    accent: "#4a90d9",
  },
};

/** The props each MarkerStrip last rendered with, by label. */
const markerStrips = new Map<string, MarkerStripProps>();

const components: Components = {
  AutoButton: ({ onClick, disabled, title }: AutoButtonProps) => e("button", { type: "button", onClick, disabled, title }, "Auto"),
  PickerIcon: () => e("svg", { "data-picker-icon": "" }),
  // Core's handles, drawn only as far as tests read them: each handle's value
  // and its place along the strip.
  MarkerStrip: (props: MarkerStripProps) => {
    markerStrips.set(props.label, props);
    const { min = 0, max = 100 } = props;
    return e(
      "div",
      { role: "group", "aria-label": props.label },
      props.backdrop,
      ...props.values.map((v, i) =>
        e("span", { key: i, "data-handle": i, "data-pos": v, "aria-label": props.handleLabels?.[i], style: { left: `${((v - min) / (max - min)) * 100}%` } }),
      ),
    );
  },
};

// The core's develop params are opaque to the extension; any object stands in.
const PARAMS = {} as DevelopParams;

/** Develop params carrying only a process version. */
export const versionedParams = (processVersion: number): DevelopParams =>
  ({ processVersion }) as Record<string, unknown> as DevelopParams;

export function fakeBitmap(width = 2, height = 2): ImageBitmap {
  return { width, height, close: () => undefined };
}

export interface Rig {
  api: SafelightAPI;
  develop: StoreApi<DevelopStoreState>;
  commits: string[];
  /** The detail of each commit that gave one, as "label: detail". */
  details: string[];
  /** The paramBag option of each captureFrame call. */
  captures: Record<string, unknown>[];
  /** The options of each captureFloatFrame call. */
  floatCaptures: FloatCaptureOptions[];
  /** The photo id and paramBag argument of each renderPhotoFrame call. */
  measures: { photoId: string; paramBag: Record<string, unknown> }[];
  /** The develop params each captureFrame, captureFloatFrame and
   *  renderPhotoFrame call rendered, in call order. */
  renderedParams: DevelopParams[];
  stages: ProcessingStageContribution[];
  panels: PanelContribution[];
  unregisteredStages: string[];
  /** The pick-drag tool this extension holds. */
  held(): PickDragTool | null;
  /** Core letting go of the tool: Escape, or another extension taking it. */
  dropPickDrag(): void;
  /** Puts what renders from here on inside a mask holding `bag`, as the core's
   *  Masking panel does; returns the mask's store. */
  inMask(bag?: Record<string, unknown>): StoreApi<{ bag: Record<string, unknown> }>;
  /** The props the marker strip named `label` last rendered with. */
  markerStrip(label: string): MarkerStripProps;
  /** Every key the extension asked api.i18n for, in any language. */
  asked: Set<string>;
}

/** Fills `{name}` placeholders the way core does; plural forms aren't needed here. */
const fill = (text: string, values?: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));

/** `bitmap` answers captureFrame and renderPhotoFrame; without it they never
 *  settle. `float` answers captureFloatFrame; without it the host has none, as
 *  a build before 3.1.0. */
export function fakeApi(
  bag: Record<string, unknown> = {},
  bitmap?: () => Promise<ImageBitmap>,
  float?: () => Promise<FloatFrame | null>,
  { language = "en", messages = {} as Record<string, string> } = {},
): Rig {
  markerStrips.clear();
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return fill(messages[key] ?? key, values);
  };
  const commits: string[] = [];
  const details: string[] = [];
  const captures: Record<string, unknown>[] = [];
  const floatCaptures: FloatCaptureOptions[] = [];
  const measures: { photoId: string; paramBag: Record<string, unknown> }[] = [];
  const renderedParams: DevelopParams[] = [];
  const stages: ProcessingStageContribution[] = [];
  const panels: PanelContribution[] = [];
  const unregisteredStages: string[] = [];
  const pick = create<{ tool: PickDragTool | null }>()(() => ({ tool: null }));
  let mask: StoreApi<{ bag: Record<string, unknown> }> | null = null;
  const develop: StoreApi<DevelopStoreState> = create<DevelopStoreState>()((set) => ({
    photoId: "p1",
    params: PARAMS,
    previewParams: null,
    paramBag: bag,
    histogram: null,
    setDynParams: (patch) => set((s) => ({ paramBag: { ...s.paramBag, ...patch } })),
    commitEdit: async (label) => {
      commits.push(label);
    },
  }));
  const photoScope: ParamScope = {
    maskId: null,
    getParam: (key) => develop.getState().paramBag[key],
    getParams: () => develop.getState().paramBag,
    setParams: (patch) => develop.getState().setDynParams(patch),
    commit: (label, options) => {
      if (options?.detail) details.push(`${label}: ${options.detail}`);
      void develop.getState().commitEdit(label);
    },
  };
  const maskScope = (store: StoreApi<{ bag: Record<string, unknown> }>): ParamScope => ({
    maskId: "mask-1",
    getParam: (key) => store.getState().bag[key],
    getParams: () => store.getState().bag,
    setParams: (patch) => store.setState((s) => ({ bag: { ...s.bag, ...patch } })),
    commit: (label, options) => {
      if (options?.detail) details.push(`mask: ${label}: ${options.detail}`);
      commits.push(`mask: ${label}`);
    },
  });
  const api: SafelightAPI = {
    version: 1,
    extensionId: "tone-levels",
    react: React,
    i18n: {
      t,
      useT: () => t,
      language: () => language,
      useLanguage: () => language,
      onChange: () => () => {},
    },
    registerProcessingStage: (c) => void stages.push(c),
    unregisterProcessingStage: (id) => void unregisteredStages.push(id),
    registerPanel: (c) => void panels.push(c),
    ui,
    components,
    stores: {
      create: <T,>(init: StateCreator<T>) => create<T>()(init),
      useDevelopStore: develop,
    },
    develop: {
      captureFrame: (params, options) => {
        renderedParams.push(params);
        captures.push(options?.paramBag ?? {});
        return bitmap ? bitmap() : new Promise<ImageBitmap>(() => undefined);
      },
      ...(float
        ? {
            captureFloatFrame: (params: DevelopParams, options?: FloatCaptureOptions) => {
              renderedParams.push(params);
              floatCaptures.push(options ?? {});
              return float();
            },
          }
        : {}),
      renderPhotoFrame: (photoId, params, paramBag) => {
        renderedParams.push(params);
        measures.push({ photoId, paramBag: paramBag ?? {} });
        return bitmap ? bitmap() : new Promise<ImageBitmap | null>(() => undefined);
      },
      // Subscribed, as the core's scopes are, so a write re-renders. A rig is
      // inside a mask or not for every render it makes, so the hook called is too.
      useParamScope: () => {
        if (mask) {
          mask((s) => s.bag);
          return maskScope(mask);
        }
        develop((s) => s.paramBag);
        return photoScope;
      },
      setPickDrag: (tool) => pick.setState({ tool }),
      usePickDragHeld: () => pick((s) => s.tool !== null),
    },
  };
  const inMask = (bag: Record<string, unknown> = {}) => {
    mask = create<{ bag: Record<string, unknown> }>()(() => ({ bag }));
    return mask;
  };
  return {
    api,
    develop,
    commits,
    details,
    captures,
    floatCaptures,
    measures,
    renderedParams,
    stages,
    panels,
    unregisteredStages,
    held: () => pick.getState().tool,
    dropPickDrag: () => pick.setState({ tool: null }),
    inMask,
    markerStrip: (label) => {
      const props = markerStrips.get(label);
      if (!props) throw new Error(`no marker strip "${label}"`);
      return props;
    },
    asked,
  };
}
