"use strict";
// Both campus routes start on the same short section of Canal Road.
const routes = [
  { name: "Canal Road", destination: "FAST campus", metres: 4200, limit: 40,
    signals: [["Canal Junction", 400], ["College Road", 1900], ["Campus Gate", 3900]] },
  { name: "College Road", destination: "FAST campus", metres: 3800, limit: 40,
    signals: [["College Road", 320], ["Campus Gate", 3500]] },
  { name: "Park Road", destination: "City Park", metres: 2400, limit: 40,
    signals: [["Canal Junction", 400], ["College Road", 1600]] }
];
function findRoute(destination) {
  return routes.find(route => route.destination.toLowerCase() === destination.trim().toLowerCase());
}
