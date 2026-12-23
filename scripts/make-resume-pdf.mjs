// Renders the built /resume/ page to public/Linwei_Yuan_Resume.pdf with headless Chrome.
// Run `npm run build` first. Set CHROME_PATH if Chrome is not in a standard location.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const chrome = candidates.find((p) => existsSync(p));
if (!chrome) throw new Error('Chrome not found; set CHROME_PATH');

const page = resolve('dist/resume/index.html');
if (!existsSync(page)) throw new Error('dist/resume/index.html is missing; run npm run build first');
const out = resolve('public/Linwei_Yuan_Resume.pdf');
execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(page).href], { stdio: 'inherit' });
console.log(`wrote ${out}`);
