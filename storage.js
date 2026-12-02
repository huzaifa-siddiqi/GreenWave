"use strict";
const settingsKey = "greenwave.settings.v1";
function readSettings() {
  const saved = localStorage.getItem(settingsKey);
  return saved ? JSON.parse(saved) : {feed:"Campus A", cap:40, audit:[]};
}
function adminActive() { return sessionStorage.getItem("greenwave.role") === "admin"; }
function signIn(user, password) {
  if (user.trim() !== "admin" || password !== "GreenWave1") return false;
  sessionStorage.setItem("greenwave.role","admin");
  return true;
}
function changeSettings(feed, cap) {
  if (!adminActive()) throw Error("Sign in to change settings.");
  if (!["Campus A","Campus B"].includes(feed) || !Number.isInteger(cap) || cap < 10 || cap > 40)
    throw Error("Choose a supported feed and a speed cap from 10 to 40 km/h.");
  const state = readSettings();
  for (const [item, value] of Object.entries({feed,cap})) {
    if (state[item] === value) continue;
    state.audit.push({time:new Date().toISOString(), user:"admin", item, previous:state[item], value});
    state[item] = value;
  }
  localStorage.setItem(settingsKey,JSON.stringify(state));
}
function saveSummary(summary) {
  // The driver's tab owns its latest summary. Raw position stays in memory.
  sessionStorage.setItem("greenwave.summary",JSON.stringify(summary));
}
