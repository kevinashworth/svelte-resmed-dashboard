// How each chart shows one value in its tooltip. The same as nextjs-resmed-dashboard's src/lib/format.ts.

// Rounds to one decimal place, for averages.
export const round1 = (value: number) => Math.round(value * 10) / 10;

export const formatValue = {
  // Usage is in minutes.
  hours: (minutes: number) => {
    const total = Math.round(minutes);
    return `${Math.floor(total / 60)}hrs ${total % 60}mins`;
  },
  leak: (value: number) => `${value} L/min`,
  events: (value: number) => `${value} events/hour`,
  mask: (value: number) => `${value} times`,
  score: (value: number) => `${value}/100`,
};
