// The slice of Safelight's extension API this extension touches, mirrored from
// the app's src/extensions/types.ts, src/extensions/ui-kit.tsx and
// src/state/develop-store.ts. Extensions are standalone bundles, so the host's
// source is not on the type path; React types come from @types/react (dev only).

import type { ComponentType, CSSProperties, FocusEvent, HTMLAttributes, JSX, KeyboardEvent, MouseEvent, ReactNode, WheelEvent } from "react";

export interface StoreApi<T> {
  (): T;
  <U>(selector: (state: T) => U): U;
  getState(): T;
  setState(partial: Partial<T> | ((s: T) => Partial<T>)): void;
  subscribe(listener: (state: T, prev: T) => void): () => void;
}

export type StateCreator<T> = (
  set: (partial: Partial<T> | ((s: T) => Partial<T>)) => void,
  get: () => T,
) => T;

/** Core develop params: opaque here, only ever handed back to core. */
export type DevelopParams = Record<string, unknown> & { readonly __develop: unique symbol };

export interface DevelopStoreState {
  photoId: string | null;
  params: DevelopParams;
  previewParams: DevelopParams | null;
  /** Extension stage params by qualified key. Values are whatever the owning
   *  stage wrote and come back from sidecar JSON: a runtime boundary. */
  paramBag: Record<string, unknown>;
  /** Recomputed by core after every settled render; its identity changing is
   *  the "frame changed" signal. */
  histogram: object | null;
  setDynParams(patch: Record<string, unknown>): void;
  commitEdit(label: string, options?: { detail?: string }): Promise<void>;
}

/** A point on the canvas, in its pixels, from its top-left corner. */
export interface CanvasPoint {
  x: number;
  y: number;
}

/** The canvas's pick-drag tool (Safelight 3.2.0). Every handler is optional. */
export interface PickDragTool {
  /** A press on the image, as it happens. */
  onPress?(point: CanvasPoint): void;
  /** The press with the colour the view shows there, sRGB 0-1. */
  onDown?(rgb: readonly [number, number, number], point: CanvasPoint): void;
  onMove?(point: CanvasPoint): void;
  onUp?(): void;
}

export type GlslType = "float" | "int" | "bool" | "vec2" | "vec3" | "vec4" | "sampler2D";

export interface UniformDeclaration {
  key: string;
  glslType: GlslType;
  default: number | number[] | boolean;
  range?: { min: number; max: number; step?: number };
  label?: string;
  display?: ParamDisplay;
}

export type ProcessingPhase =
  | "geometry"
  | "decode"
  | "noise-reduction"
  | "scene-linear"
  | "tone-map"
  | "display-adjust"
  | "effects"
  | "output-encode";

export interface StageSpace {
  encoding: "linear" | "perceptual";
  primaries?: "rec709" | "rec2020";
}

export interface ProcessingStageContribution {
  id: string;
  name: string;
  phase: ProcessingPhase;
  priority?: number;
  glsl: string;
  helpers?: string;
  uniforms: UniformDeclaration[];
  presetScope?: "global" | "per-image";
  space?: StageSpace;
  /** Runs the stage again inside each mask whose bag holds its keys, with that
   *  mask's values, blended by its coverage (Safelight 3.1.0, process version 2
   *  photos). */
  mask?: { maskable: true };
  /** Leaves the stage out of a photo's build while every listed uniform holds
   *  its value; the stage must render exactly as without it then (Safelight
   *  3.2.1; older builds ignore it). */
  dormantWhen?: Readonly<Record<string, number | number[] | boolean>>;
}

export interface PanelContribution {
  id: string;
  title: string;
  component: ComponentType;
  defaultDock?: {
    module: "library" | "develop";
    direction: "left" | "right" | "bottom";
    order?: number;
    width?: number;
    height?: number;
  };
  /** The modules the panel may be docked in; omitted, every module (Safelight 3.2.8). */
  modules?: readonly string[];
  onReset?: () => void;
  /** Offers the panel in a mask's Adjust tab: each mask that adds it renders
   *  `component`, which edits that mask's values through useParamScope. `owns`
   *  lists every qualified key it writes, seeded on add and cleared on remove. */
  mask?: { component: ComponentType; order?: number; owns: readonly string[] };
}

/** The params a panel edits: the photo's bag, or one mask's (maskId set).
 *  Reads see the store as it is now, not as the render was handed it. */
export interface ParamScope {
  maskId: string | null;
  getParam(key: string): unknown;
  /** The stored values by qualified key, without defaults. */
  getParams(): Readonly<Record<string, unknown>>;
  setParams(patch: Record<string, unknown>): void;
  commit(label: string, options?: { detail?: string }): void;
}

export interface CaptureOptions {
  asShown?: boolean;
  /** Merged over the photo's extension-stage params for this capture only. */
  paramBag?: Record<string, unknown>;
}

/** RGBA floats, rows top-down, in `space`. Alpha is 1. */
export interface FloatFrame {
  data: Float32Array;
  width: number;
  height: number;
  space: StageSpace;
  point: "pre-output" | "output" | "scene";
}

export interface FloatCaptureOptions {
  /** Default linear Rec.709. */
  space?: StageSpace;
  /** "pre-output" (the default) is signed, past 1 on the current processing. */
  point?: FloatFrame["point"];
  paramBag?: Record<string, unknown>;
  /** The frame's long edge in pixels; 1280 by default. */
  maxEdge?: number;
}

export interface ButtonProps {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  active?: boolean;
  full?: boolean;
  disabled?: boolean;
  title?: string;
  "aria-label"?: string;
  "aria-pressed"?: boolean;
  onClick?(): void;
  children?: ReactNode;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onChange(value: string): void;
  options?: SelectOption[];
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
}

export interface SegmentedOption {
  value: string;
  label: ReactNode;
  title?: string;
}

export interface SegmentedControlProps {
  value: string;
  onChange(value: string): void;
  options: SegmentedOption[];
  size?: "sm" | "md";
}

export interface ToggleProps {
  checked: boolean;
  onChange(checked: boolean): void;
  label?: ReactNode;
  ariaLabel?: string;
}

export interface TextInputProps {
  value: string;
  onChange(value: string): void;
  style?: CSSProperties;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  disabled?: boolean;
  title?: string;
  "aria-label"?: string;
  /** Keeps core's global Escape handler off the field, so its own Escape can
   *  drop what was typed; core's value boxes carry it. Read since 3.2.0. */
  "data-own-escape"?: string;
  onBlur?(e: FocusEvent<HTMLInputElement>): void;
  onKeyDown?(e: KeyboardEvent<HTMLInputElement>): void;
}

export interface SectionProps {
  title: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
}

export interface RowProps {
  children?: ReactNode;
  gap?: number;
  align?: CSSProperties["alignItems"];
  justify?: CSSProperties["justifyContent"];
  wrap?: boolean;
  style?: CSSProperties;
}

export interface StackProps {
  children?: ReactNode;
  gap?: number;
  style?: CSSProperties;
}

export interface UiKit {
  Button: ComponentType<ButtonProps>;
  Select: ComponentType<SelectProps>;
  SegmentedControl: ComponentType<SegmentedControlProps>;
  Toggle: ComponentType<ToggleProps>;
  TextInput: ComponentType<TextInputProps>;
  Section: ComponentType<SectionProps>;
  Row: ComponentType<RowProps>;
  Stack: ComponentType<StackProps>;
  tokens: Readonly<Record<string, string>>;
}

export interface AutoButtonProps {
  onClick: () => void;
  disabled?: boolean;
  title?: string;
}

export interface PickerIconProps {
  size?: number;
}

/** Core's shared panel components (Safelight 3.2.0). */
/** A stored value as its slider shows it: shown = stored × scale + offset.
 *  A stored 0.25 with `{ scale: 100, offset: 100 }` shows as 125. Plain data,
 *  so it survives a descriptor's trip to `slu`. Needs Safelight 3.2.10. */
export interface ParamDisplay {
    /** Shown units per stored unit. Default 1; never 0. */
    scale?: number;
    /** The shown value of a stored 0. Default 0. */
    offset?: number;
    /** After the number: "%" and "°" join it ("50%"), any other unit follows a
     *  space ("12 px"). Default none, as core's Slider shows no unit. */
    unit?: string;
    /** The most decimals shown; trailing zeros are dropped. Default: those of
     *  the range's step as shown, else 2. */
    decimals?: number;
    /** Names for a value that picks one of a few choices: `options[n]` names a
     *  stored n, counting from 0, so `["Off", "Colour", "B&W"]` shows a stored 1
     *  as "Colour". For stored values that don't run 0, 1, 2…, such as a -1 for
     *  none or versions 5 to 9, give each its own: `[{ value: -1, label: "None" },
     *  { value: 5, label: "V5" }]` (3.2.10). A value no option names shows as a
     *  number, and so does a change (`ParamFormatOptions.change`): show the value
     *  after it instead. */
    options?: string[] | ParamOption[];
}

/** A whole stored value and the name it shows as (ParamDisplay.options). Each
 *  value once. Needs Safelight 3.2.10. */
export interface ParamOption {
    value: number;
    label: string;
}

/** Markers on a graph strip, as a levels histogram's black, grey and white
 *  points: in the curve editors' look and the theme's curve colours, not a
 *  slider's, so input styles leave it alone. Each handle is a marker line
 *  across the strip with a grip under it. A press moves the nearest handle to
 *  the pointer and the drag follows it; of stacked handles, a press right of
 *  them takes the later one. Each handle takes focus, and the arrow keys step
 *  it (ten times as far with Shift or Page Up and Down; Home and End go to its
 *  bounds). `onChange` is live through a gesture and `onCommit` comes once
 *  when it ends, or when a key is let go. Needs Safelight 3.2.10. */
export interface MarkerStripProps {
    /** Names the control for screen readers; it isn't shown. */
    label: string;
    /** The handles' values, left to right as drawn. */
    values: readonly number[];
    /** Default 0. */
    min?: number;
    /** Default 100. */
    max?: number;
    /** Values land on multiples of it from `min`. Default 0, which leaves them
     *  where the pointer puts them. */
    step?: number;
    /** How far an arrow key moves a handle. Default `step`, or a hundredth of
     *  the track without one. */
    keyStep?: number;
    /** Keeps the handles in order, at least this far apart. Without it each
     *  handle moves over the whole track, and your `onChange` applies any rule
     *  between them. */
    minGap?: number;
    /** Each handle's accessible name. Default `label` and the handle's number. */
    handleLabels?: readonly string[];
    /** A handle's value as a screen reader reads it, such as "128" for 0.5. */
    formatValue?: (value: number) => string;
    /** CSS background for a band along the strip's foot, such as a ramp of
     *  what the handles set; drawn only while Colour in controls is on,
     *  and plain at the same height while it is off. */
    gradient?: string;
    /** The graph the markers stand on, such as a histogram of what the strip
     *  spans: it fills the strip's width, at its own height. */
    backdrop?: ReactNode;
    /** Two handles, by index, whose span is tinted and draggable: a press
     *  between them moves both and keeps the gap. It takes focus too, and the
     *  arrow keys move it. */
    span?: readonly [number, number];
    /** With `span`, a press outside the span centres the span there, rather
     *  than moving the nearest handle to it. */
    spanJumps?: boolean;
    /** The span's accessible name. Default `label`. */
    spanLabel?: string;
    /** Called with all the values and the handle that moved, or "span" when the
     *  span moved both of its handles. */
    onChange: (values: number[], moved: number | "span") => void;
    onCommit?: () => void;
    /** Tooltip for the control. Default a drag hint. */
    title?: string;
    /** Dimmed, out of reach of the pointer and keyboard. */
    disabled?: boolean;
    /** Which handle a press at `value` takes, by index, or null for none (a
     *  press then does nothing). Default the nearest handle. */
    pick?: (value: number) => number | null;
    /** False takes a pressed handle where it is, so a click alone moves
     *  nothing and only the drag moves it. Default true: the handle goes to
     *  the pointer at once. */
    pressMoves?: boolean;
    /** Called when a press takes a handle, before it moves, as to place a
     *  marker on a border that had none. */
    onGrab?: (index: number) => void;
    /** Whether a handle is drawn, as only the borders that carry a marker. A
     *  hidden handle can still be taken by a press. Default every handle. */
    handleShown?: (index: number) => boolean;
    /** With `handleShown`, a hidden handle shows while the pointer is where a
     *  press would take it. */
    revealOnHover?: boolean;
    /** A focused handle's keys, before the strip's own: call
     *  `preventDefault` to keep a key from stepping it, as Delete removing a
     *  marker. */
    onHandleKeyDown?: (index: number, e: KeyboardEvent<HTMLElement>) => void;
    /** More keys, space-separated, that the app's shortcuts leave to a focused
     *  handle, such as "Delete Backspace". */
    ownKeys?: string;
    /** A right-click on the control, with the value under the pointer. Call
     *  `preventDefault` to keep the browser's menu shut. */
    onContextMenu?: (value: number, e: MouseEvent<HTMLElement>) => void;
    /** The wheel over the control, as to change how many handles there are.
     *  Called from a listener that isn't passive, so `preventDefault` keeps
     *  the panel from scrolling. */
    onWheel?: (e: WheelEvent) => void;
}

export interface Components {
  /** A strip of draggable markers. */
  MarkerStrip: (props: MarkerStripProps) => JSX.Element;
  /** The panels' "Auto" control. */
  AutoButton: ComponentType<AutoButtonProps>;
  /** The eyedropper glyph pickers carry. */
  PickerIcon: ComponentType<PickerIconProps>;
}

export interface SafelightAPI {
  version: 1;
  extensionId: string;
  react: typeof import("react");
  /** This extension's translations: locales/<code>.json, keyed by the English
   *  text, read before activate. A key no file has shows as English, its
   *  placeholders filled. Registered text (titles, settings) is translated by
   *  Safelight under the same English keys. Needs Safelight 3.2.11. */
  i18n: {
    t(key: string, values?: Readonly<Record<string, string | number>>): string;
    useT(): (key: string, values?: Readonly<Record<string, string | number>>) => string;
    language(): string;
    useLanguage(): string;
    onChange(listener: (language: string) => void): () => void;
  };
  registerProcessingStage(c: ProcessingStageContribution): void;
  unregisterProcessingStage(id: string): void;
  registerPanel(c: PanelContribution): void;
  ui: UiKit;
  components: Components;
  stores: {
    create<T>(init: StateCreator<T>): StoreApi<T>;
    useDevelopStore: StoreApi<DevelopStoreState>;
  };
  develop: {
    /** Aligned 1:1 with the canvas: its size is the canvas's in pixels. */
    captureFrame(params: DevelopParams, options?: CaptureOptions): Promise<ImageBitmap>;
    /** captureFrame's view as floats (Safelight 3.1.0); null without float
     *  render targets. */
    captureFloatFrame?(params: DevelopParams, options?: FloatCaptureOptions): Promise<FloatFrame | null>;
    /** The whole photo, off-screen, small; for measuring. `paramBag` replaces the photo's bag. */
    renderPhotoFrame(photoId: string, params: DevelopParams, paramBag?: Record<string, unknown>): Promise<ImageBitmap | null>;
    /** The mask's scope inside a mask's Adjust tab, the photo's anywhere else. */
    useParamScope(): ParamScope;
    /** Hold the canvas's pick-drag tool, or with null let go of this
     *  extension's. Core lets go on Escape or when another extension takes it. */
    setPickDrag(tool: PickDragTool | null): void;
    /** React hook: whether this extension holds the pick-drag tool. */
    usePickDragHeld(): boolean;
  };
}

export interface ExtensionModule {
  activate(api: SafelightAPI): void;
  deactivate?(): void;
}
