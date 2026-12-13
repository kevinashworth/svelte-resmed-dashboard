import { range } from "d3-array";
import type { TicksConfig } from "layerchart";

/**
 * Axis ticks every `step` units, from 0 up to the top of the current y-domain.
 * As a function of the scale, it adapts to whatever date range is selected.
 *
 * If that would produce more than `maxTicks` ticks (e.g. an outlier night), the
 * step doubles until it fits, so a rule of thumb never floods the axis.
 */
export function ticksEvery(step: number, maxTicks = 10): TicksConfig {
  return (scale) => {
    const top = Number(scale.domain().at(-1));
    let s = step;
    while (top / s + 1 > maxTicks) s *= 2;
    // A small epsilon so a domain that ends exactly on a step still gets that tick.
    return range(0, top + s / 1e6, s);
  };
}
