"use strict";
function nextSignal(route, metres) {
  return route.signals.find(signal => signal[1] > metres);
}
function travelEstimate(route, metres, time, speed, config) {
  const pace = Math.min(speed, route.limit, config.cap) / 3.6;
  if (pace <= 0) return null;
  let clock = time, point = metres, waiting = 0;
  for (const [name, position] of route.signals) {
    if (position <= point) continue;
    clock += (position - point) / pace;
    const wait = Math.max(0, signalWindow(name, config.feed, clock)[0] - clock);
    clock += wait;
    waiting += wait;
    point = position;
  }
  return { seconds: Math.ceil(clock - time + (route.metres - point) / pace), waiting };
}
function advice(trip, config) {
  const signal = nextSignal(trip.route, trip.metres);
  if (!signal || trip.status !== "Available") return null;
  const distance = signal[1] - trip.metres;
  const limit = Math.min(trip.route.limit, config.cap);
  const earliest = trip.time + distance * 3.6 / limit;
  let [green, end] = signalWindow(signal[0], config.feed, earliest);
  // Exclude the instant at which green ends. Use whole km/h for display.
  let low = Math.floor(distance * 3.6 / (end - trip.time)) + 1;
  let high = Math.min(limit, green > trip.time ? Math.floor(distance * 3.6 / (green - trip.time)) : limit);
  const eta = trip.speed > 0 ? distance * 3.6 / trip.speed : Infinity;
  return { name: signal[0], low, high, eta, limit, missed: trip.time + eta < green || trip.time + eta >= end };
}
function alternative(trip, config) {
  const guide = advice(trip, config);
  if (!guide || !guide.missed || trip.rejected || trip.route !== routes[0] || trip.metres >= 250 || !trip.speed) return null;
  const original = travelEstimate(trip.route, trip.metres, trip.time, trip.speed, config);
  const other = travelEstimate(routes[1], trip.metres, trip.time, trip.speed, config);
  const saving = original.seconds - other.seconds;
  if (saving >= 30 && other.waiting < original.waiting && advice({...trip, route:routes[1]},config).low <= Math.min(routes[1].limit,config.cap)) return saving;
  return null;
}
function advanceTrip(trip, config) {
  trip.time++;
  if (trip.status !== "Available") return;
  let position = Math.min(trip.route.metres, trip.metres + trip.speed / 3.6);
  const signal = nextSignal(trip.route, trip.metres);
  if (signal && position >= signal[1] && signalWindow(signal[0], config.feed, trip.time)[0] > trip.time)
    position = signal[1] - 0.01;
  trip.metres = position;
}
