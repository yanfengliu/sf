// public/world/life/about.json: which days and sheets there are, for the page to ask before anything else.
//   about(dir, change)      change(o) works on what is there already
import fs from 'node:fs'; import path from 'node:path';
export function about(dir, change) { const f = path.join(dir, 'about.json'), o = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { days: {} }; change(o); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, JSON.stringify(o)); }
