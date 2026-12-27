// Saves the public content of a running platform to src/content/snapshot.json, for hosts without an API, such as Vercel.
// The platform must run with demonstration data: this file is public, and it must not carry anything management has not
// confirmed without the site saying so.
// Usage: npm run content [API address]
import { writeFile } from 'node:fs/promises';

const api = process.argv[2] ?? process.env.API_INTERNAL_URL ?? 'http://localhost:8080';
const paths = ['site-settings', 'activities', 'memberships', 'coaches', 'gallery', 'testimonials', 'faqs', 'schedule'];
const content = {};
for (const path of paths) {
  const response = await fetch(`${api}/api/public/${path}`);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  content[path] = await response.json();
}
if (!content['site-settings'].demo) throw new Error('This platform is not in demonstration mode');
const file = new URL('../src/content/snapshot.json', import.meta.url);
await writeFile(file, `${JSON.stringify(content, null, 2)}\n`);
console.log(`Content saved from ${api}`);
