// One-off: renders the PNG app icons from the SVG sources (run manually).
import sharp from "sharp";
const out = "public/icons";
await sharp(`${out}/icon.svg`).resize(192, 192).png().toFile(`${out}/icon-192.png`);
await sharp(`${out}/icon.svg`).resize(512, 512).png().toFile(`${out}/icon-512.png`);
await sharp(`${out}/maskable.svg`).resize(512, 512).png().toFile(`${out}/maskable-512.png`);
await sharp(`${out}/maskable.svg`).resize(180, 180).png().toFile(`${out}/apple-touch-icon.png`);
console.log("icons written");
