// The Levels dialogue's drawn parts: the histogram the input markers stand
// on, and the input and output bars' colours, which core's marker strips draw
// as bands under their markers. The histogram is SVG so theme colours apply
// through CSS variables (in `style`: presentation attributes don't resolve
// them). The geometry and the handle rules live in histogram.ts and handles.ts.

import { fromBar } from "./handles";
import { BINS, histogramPath, spikeHeights, type HistogramScale } from "./histogram";
import { clamp, mapInput, type Channel, type LevelsParams } from "./model";
import { UNIT, type Range } from "./params";
import { api, h } from "./runtime";

/** GIMP's channel colours (gimp_color_bar_set_channel). */
export const CHANNEL_COLOR: Record<Channel, string> = {
  value: "#ffffff",
  red: "#ff0000",
  green: "#00ff00",
  blue: "#0000ff",
};

const byte = (v: number) => Math.floor(clamp(v, 0, 1) * 255.999);

/** levels_update_input_bar: map_input across the bar, grey for Value and all
 *  three channels' maps for a colour channel. */
export function inputBarGradient(p: LevelsParams, channel: Channel, axis: Range = UNIT, stops = 33): string {
  const parts: string[] = [];
  for (let i = 0; i < stops; i++) {
    const t = i / (stops - 1);
    const x = fromBar(axis, t);
    const [r, g, b] =
      channel === "value"
        ? [0, 0, 0].map(() => mapInput(p.channels.value, x))
        : [mapInput(p.channels.red, x), mapInput(p.channels.green, x), mapInput(p.channels.blue, x)];
    parts.push(`rgb(${byte(r)}, ${byte(g)}, ${byte(b)}) ${(t * 100).toFixed(2)}%`);
  }
  return `linear-gradient(to right, ${parts.join(", ")})`;
}

export function outputBarGradient(channel: Channel): string {
  return `linear-gradient(to right, #000000, ${CHANNEL_COLOR[channel]})`;
}

const PLOT_HEIGHT = 64;

interface HistogramViewProps {
  bins: ArrayLike<number> | null;
  scale: HistogramScale;
  channel: Channel;
  /** The input bar's axis: the bins fill its 0..1 stretch. */
  axis?: Range;
}

export function HistogramView({ bins, scale, channel, axis = UNIT }: HistogramViewProps) {
  const { useMemo } = api().react;
  const { tokens } = api().ui;
  const t = api().i18n.useT();
  const fill = channel === "value" ? tokens.textSecondary : CHANNEL_COLOR[channel];
  const path = useMemo(() => (bins ? histogramPath(spikeHeights(bins, scale), BINS, PLOT_HEIGHT) : null), [bins, scale]);
  return h(
    "svg",
    {
      role: "img",
      "aria-label": t("Histogram"),
      viewBox: `${axis.min * BINS} 0 ${(axis.max - axis.min) * BINS} ${PLOT_HEIGHT}`,
      preserveAspectRatio: "none",
      style: { display: "block", width: "100%", height: PLOT_HEIGHT },
    },
    path === null ? null : h("path", { d: path, style: { fill } }),
  );
}
