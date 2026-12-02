"use strict";
const byId = id => document.getElementById(id);
let timer, trip, config, proposed, chosen = routes[0];
function element(tag, parent, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}
function page(title, map = false) {
  clearInterval(timer);
  byId("title").textContent = title;
  byId("details").replaceChildren();
  byId("actions").replaceChildren();
  byId("notice").textContent = "";
  byId("map").hidden = !map;
  byId("title").focus();
}
function detail(text, style) { return element("p",byId("details"),text,style); }
function action(text, callback) {
  const actions = byId("actions");
  const button = element("button",actions,text,actions.childElementCount ? "" : "primary");
  button.addEventListener("click",callback);
  return button;
}
function field(label, choices, value, type = "text") {
  const wrapper = element("label",byId("details"));
  element("span",wrapper,label);
  const input = element(choices ? "select" : "input",wrapper);
  if (choices) for (const item of choices) element("option",input,item);
  else input.type = type;
  input.value = value;
  return input;
}
function duration(seconds) {
  return Math.floor(seconds / 60) + " min " + seconds % 60 + " s";
}
function home() {
  page("Plan a route");
  const origin = field("Starting point", null, "");
  const destination = field("Destination", null, "");
  function directions() {
    if (!origin.value.trim() || !destination.value.trim()) {
      byId("notice").textContent = "Enter a starting point and a destination.";
      return;
    }
    const query = new URLSearchParams({
      api: "1", origin: origin.value.trim(), destination: destination.value.trim(), travelmode: "driving"
    });
    window.open("https://www.google.com/maps/dir/?" + query, "_blank", "noopener");
  }
  action("Open route in Google Maps", directions);
  action("Show signal example", plan);
  destination.addEventListener("keydown", event => {
    if (event.key === "Enter") directions();
  });
}
function plan() {
  trip = null;
  page("Signal example",true);
  const destinations = [...new Set(routes.map(route => route.destination))];
  const destination = field("Destination", ["Choose a destination", ...destinations], "Choose a destination");
  detail("Current location · Canal Road","muted");
  function search() {
    chosen = findRoute(destination.value);
    if (!chosen) { byId("notice").textContent = "Choose a destination from the list."; return; }
    preview();
  }
  action("Find route",search);
  action("Back to route planner",home);
  destination.addEventListener("keydown",e => { if (e.key === "Enter") search(); });
  action("Administrator sign-in",adminActive() ? dashboard : login);
}
function preview() {
  config = readSettings();
  page("Route preview",true);
  detail(chosen.name + " to " + chosen.destination,"muted");
  detail(chosen.signals.length + " signals","metric");
  detail(chosen.metres / 1000 + " km · Estimated time " + duration(travelEstimate(chosen,0,0,32,config).seconds));
  detail(chosen.signals.map(s => s[0]).join(" → "));
  action("Start trip",() => {
    trip = {route:chosen, metres:0, time:0, speed:32, status:"Available", rejected:false};
    guidance();
  });
  action("Change destination",plan);
}
function guidance() {
  page("Trip guidance",true);
  detail("Recommended speed","muted");
  const metric = detail("","metric"), next = detail(""), progress = detail(""), notice = detail("");
  const speed = field("Simulated driving speed (km/h)",["0","16","24","32","40"],String(trip.speed));
  const status = field("Sample data status",["Available","Estimated timing","Delayed timing","Timing unavailable","Location unavailable"],trip.status);
  const reroute = action("Review alternative",reviewRoute);
  action("End trip",finishTrip);
  action("Change destination",plan);
  function update() {
    const guide = advice(trip,config), saving = alternative(trip,config);
    progress.textContent = "Speed " + trip.speed + " km/h · Distance travelled " + Math.floor(trip.metres) + " m · " + trip.status;
    reroute.hidden = saving === null;
    notice.textContent = "";
    if (trip.status !== "Available") {
      metric.textContent = "Guidance paused"; next.textContent = trip.status + ". Restore available data to resume."; return;
    }
    if (!guide) { metric.textContent = "Final stretch"; next.textContent = "All signals passed."; return; }
    metric.textContent = guide.low <= guide.high ? guide.low + "–" + guide.high + " km/h" : "Wait for the next green";
    next.textContent = "Next signal · " + guide.name + " · ETA " + (Number.isFinite(guide.eta) ? Math.ceil(guide.eta) + " s" : "unavailable while stopped") + " · Speed cap " + guide.limit + " km/h";
    if (guide.missed) notice.textContent = saving === null ? "Progress is outside the predicted green window. Follow updated guidance." : "Deviation detected. Alternative saves " + saving + " s.";
  }
  speed.onchange = () => { trip.speed = Number(speed.value); trip.rejected = false; update(); };
  status.onchange = () => { trip.status = status.value; update(); };
  update();
  timer = setInterval(() => {
    advanceTrip(trip,config);
    if (trip.metres >= trip.route.metres) finishTrip(); else update();
  },1000);
}
function reviewRoute() {
  const saving = alternative(trip,config);
  if (saving === null) { guidance(); return; }
  page("Route update",true);
  detail("Alternative via College Road","muted"); detail(saving + " s saving","metric");
  detail("This route has less predicted signal waiting and meets the configured speed cap.");
  action("Accept alternative",() => { trip.route = routes[1]; guidance(); });
  action("Keep current route",() => { trip.rejected = true; guidance(); });
}
function finishTrip() {
  const route = trip.route;
  const estimate = travelEstimate(route,trip.metres,trip.time,Math.max(trip.speed,1),config);
  const summary = {route:route.name, destination:route.destination, seconds:trip.status === "Available" && (trip.speed || trip.metres >= route.metres) ? trip.time + estimate.seconds : null,
    metres:route.metres, signals:route.signals.map(s => s[0])};
  saveSummary(summary); trip = null;
  page("Trip summary",true);
  detail(summary.route + " to " + summary.destination,"muted");
  detail(summary.seconds === null ? "Estimate unavailable" : duration(summary.seconds),"metric");
  detail("Estimated total travel time · " + summary.metres / 1000 + " km");
  detail(summary.signals.length + " signals · " + summary.signals.join(" → "));
  action("Plan another trip",plan);
}
function login() {
  page("Administrator sign-in");
  const name = field("Administrator account",null,"admin");
  const password = field("Password",null,"","password");
  detail("Course demo account: admin / GreenWave1","muted");
  function submit() {
    if (signIn(name.value,password.value)) dashboard();
    else byId("notice").textContent = "Access denied. Check your credentials.";
  }
  action("Sign in",submit); action("Back to driver",plan);
  password.addEventListener("keydown",e => { if(e.key === "Enter") submit(); });
}
function dashboard() {
  if (!adminActive()) return login();
  config = readSettings(); page("Source dashboard");
  detail("System status","muted"); detail("2 sources online","metric");
  detail("Map source · Canal Road sample map");
  detail("Signal source · " + config.feed + " · Speed cap " + config.cap + " km/h");
  action("Configure signal feed",configure); action("View audit log",audit);
  action("Sign out",() => { sessionStorage.removeItem("greenwave.role"); plan(); });
}
function configure() {
  if (!adminActive()) return login();
  page("Source configuration");
  const feed = field("Signal feed",["Campus A","Campus B"],config.feed);
  const cap = field("Safety speed cap (10–40 km/h)",null,config.cap,"number");
  cap.min = 10; cap.max = 40;
  action("Review change",() => {
    if (!cap.value || !cap.checkValidity()) { byId("notice").textContent = "Enter a whole number from 10 to 40."; return; }
    proposed = {feed:feed.value,cap:Number(cap.value)};
    page("Review source change");
    detail("Signal feed · " + config.feed + " → " + proposed.feed);
    detail("Safety cap · " + config.cap + " → " + proposed.cap + " km/h");
    action("Save change",() => { changeSettings(proposed.feed,proposed.cap); dashboard(); });
    action("Cancel",dashboard);
  });
  action("Cancel",dashboard);
}
function audit() {
  if (!adminActive()) return login();
  page("Audit log");
  const entries = readSettings().audit;
  if (!entries.length) detail("No changes yet.");
  for (const e of entries.slice().reverse()) detail(new Date(e.time).toLocaleString() + " · " + e.user + " · " + (e.item === "cap" ? "Safety cap" : "Signal feed") + " · " + e.previous + " → " + e.value,"entry");
  action("Back to dashboard",dashboard);
}
home();
