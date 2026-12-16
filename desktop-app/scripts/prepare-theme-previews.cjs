// Optional asset maintenance. Rebuild after replacing bundled artwork with
// node scripts/prepare-theme-previews.cjs [sharp module path].
const path = require('node:path');
const fs = require('node:fs');
const sharp = require(process.argv[2] || 'sharp');

async function prepare() {
  const root = path.resolve(__dirname, '../src/themes');
  const out = path.join(root, 'previews');
  fs.mkdirSync(out, { recursive: true });
  for (const id of fs.readdirSync(path.join(root, 'stock'))) {
    const folder = path.join(root, 'stock', id);
    const theme = JSON.parse(fs.readFileSync(path.join(folder, 'theme.json'), 'utf8'));
    const source = path.join(folder, theme.layers.atmosphere.asset);
    // Store one modest preview per theme. Never decode all the full-size
    // landscapes just to open a gallery.
    const info = await sharp(source).resize(480, 192, { fit: 'cover' })
      .webp({ quality: 84 }).toFile(path.join(out, id + '.webp'));
    console.log(id, info.size);
  }
}
prepare().catch(error => { console.error(error); process.exitCode = 1; });
