const fs = require("fs");
const js = fs.readFileSync("script.js", "utf8");
console.log("len", js.length);
console.log("speed 1.6:", js.includes("const speed = 1.6"));
console.log("pointermove:", js.match(/addEventListener\("pointermove"[\s\S]{0,120}/)?.[0]);
console.log("pointerup:", js.match(/addEventListener\("pointerup"[\s\S]{0,160}/)?.[0]);
console.log("scroll listener:", js.match(/addEventListener\("scroll"[\s\S]{0,120}/)?.[0]);