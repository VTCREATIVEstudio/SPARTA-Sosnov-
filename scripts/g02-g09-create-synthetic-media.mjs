import { createHash } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";

const loadModule = createRequire(import.meta.url);
const sharp = loadModule("sharp");

async function main() {
  const width = 32;
  const height = 32;
  const pixels = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 3;
      const light = (Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0;
      pixels.set(light ? [32, 96, 160] : [224, 192, 64], offset);
    }
  }
  const image = await sharp(pixels, { raw: { width, height, channels: 3 } })
    .webp({ lossless: true, effort: 6 })
    .toBuffer();
  const output = new URL("../tests/fixtures/g02-g09-synthetic.webp", import.meta.url);
  if (fs.existsSync(output)) {
    if (!fs.readFileSync(output).equals(image)) throw new Error("Existing fixture differs");
  } else {
    fs.writeFileSync(output, image, { flag: "wx" });
  }
  const sha256 = createHash("sha256").update(image).digest("hex");
  console.log(JSON.stringify({ width, height, bytes: image.length, sha256 }));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
