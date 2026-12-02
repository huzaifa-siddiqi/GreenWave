"use strict";
// Each mock feed returns the start of green and its duration in a 90-second cycle.
const signalClocks = {
  "Canal Junction": [40, 12], "College Road": [52, 27], "Campus Gate": [10, 23]
};
function signalWindow(name, feed, seconds) {
  const [start, duration] = signalClocks[name];
  const offset = feed === "Campus B" ? 3 : 0;
  const cycleStart = start + offset + 90 * Math.floor((seconds - start - offset) / 90);
  if (seconds < cycleStart + duration) return [cycleStart, cycleStart + duration];
  return [cycleStart + 90, cycleStart + 90 + duration];
}
