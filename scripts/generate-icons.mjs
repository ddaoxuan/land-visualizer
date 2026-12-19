// Generates app/icon.svg: the plot as a 7x7 dot matrix, in the same family as the
// daoxuan.dev "D" and the places-visited globe. Perimeter dots are the plot boundary,
// the faint interior is the ground grid, and the 2x2 accent block is a placed house.
// PNG/ICO variants: rsvg-convert + ImageMagick (see package.json "generate:icons").
import { writeFileSync } from "node:fs";

const BG = "#1f3a2e"; // pine, the app's panel colour
const INK = "#f3ecdc"; // cream
const ACCENT = "#d9ad5f"; // the app's accent

const start = 13.35;
const pitch = 6.2167;
const house = new Set(["3,2", "4,2", "3,3", "4,3"]);
let dots = "";
for (let j = 0; j < 7; j++) {
  for (let i = 0; i < 7; i++) {
    const x = +(start + i * pitch).toFixed(2);
    const y = +(start + j * pitch).toFixed(2);
    const edge = i === 0 || j === 0 || i === 6 || j === 6;
    if (house.has(`${i},${j}`)) dots += `<circle cx="${x}" cy="${y}" r="2.92" fill="${ACCENT}"/>`;
    else if (edge) dots += `<circle cx="${x}" cy="${y}" r="2.36" fill="${INK}"/>`;
    else dots += `<circle cx="${x}" cy="${y}" r="1.05" fill="${INK}" fill-opacity="0.32"/>`;
  }
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${BG}"/>${dots}</svg>\n`;
writeFileSync(new URL("../app/icon.svg", import.meta.url), svg);
console.log("wrote app/icon.svg");
