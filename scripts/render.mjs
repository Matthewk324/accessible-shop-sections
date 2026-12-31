// Renders the real section files with sample content. Covers only the Shopify features these sections use.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Liquid } from 'liquidjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 10) / 10;
};

const engine = new Liquid();
engine.registerFilter('color_contrast', contrast);
engine.registerFilter('asset_url', (name) => name);
engine.registerFilter('stylesheet_tag', () => '');
engine.registerFilter('image_url', (image) => image);
engine.registerFilter('image_tag', (src) => `<img src="${src}" alt="">`);
engine.registerFilter('money', (pence) => `£${(pence / 100).toFixed(2)}`);

export const schemaOf = (source) => JSON.parse(source.match(/{% schema %}([\s\S]*?){% endschema %}/)[1]);

const picture = (colour) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="${colour}"/><circle cx="200" cy="230" r="110" fill="#fff"/></svg>`)}`;
const sizes = [['Size S', 80, 95, 'S'], ['Size M', 95, 110, 'M'], ['Size L', 110, 125, 'L']];
const samples = {
  'acs-size-slider': {
    settings: {
      product: {
        url: '/products/sample-coat',
        variants: [
          { id: 1, options: ['Blue', 'S'], available: true, price: 1999 },
          { id: 2, options: ['Blue', 'M'], available: false, price: 1999 },
          { id: 3, options: ['Red', 'M'], available: true, price: 1999 },
          { id: 4, options: ['Blue', 'L'], available: false, price: 1999 },
        ],
      },
    },
    blocks: sizes.map(([name, from, to, variant]) => ({ name, from, to, variant, text: `${from} to ${to} cm tall` })),
  },
  'acs-photo-strip': {
    settings: {},
    blocks: ['Blue', 'Green', 'Orange', 'Pink', 'Purple', 'Red'].map((name, i) => ({
      name: `${name} sample`, link: `/products/${name.toLowerCase()}`, image: picture(['#2b6cb0', '#2f855a', '#c05621', '#b83280', '#6b46c1', '#c53030'][i]),
    })),
  },
  'acs-questions': {
    settings: {},
    blocks: [
      { question: 'How long does delivery take?', answer: '<p>Sample answer about delivery.</p>' },
      { question: 'Can I return it?', answer: '<p>Sample answer about returns.</p>' },
    ],
  },
};
export const names = Object.keys(samples);

export async function section(name, overrides = {}) {
  const source = await read(`sections/${name}.liquid`);
  const defaults = Object.fromEntries(schemaOf(source).settings.map((s) => [s.id, s.default]));
  const { settings, blocks } = samples[name];
  return engine.parseAndRender(source.replace(/{% schema %}[\s\S]*{% endschema %}/, ''), {
    section: { id: name, settings: { ...defaults, ...settings, ...overrides }, blocks: blocks.map((s) => ({ settings: s })) },
    routes: { all_products_collection_url: '/collections/all' },
  });
}

export async function page(overrides = {}) {
  const parts = await Promise.all(names.map((name) => section(name, overrides[name])));
  const body = parts.join('\n').replace(/<script src=.*?<\/script>/g, '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accessible shop sections: sample page</title>
<style>body { margin: 0; font-family: system-ui, sans-serif; } main > h1 { margin: 0; padding: 32px 16px; }
${await read('assets/accessible-sections.css')}</style>
</head>
<body>
<main>
<h1>Sample page</h1>
${body}
</main>
<script type="module">${await read('assets/accessible-sections.js')}</script>
</body>
</html>`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mkdir(new URL('demo/', root), { recursive: true });
  await writeFile(new URL('demo/index.html', root), await page());
  console.log('Wrote demo/index.html');
}
