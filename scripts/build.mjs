// Copies only the public files into dist/ so schema.sql and README.md are not published.
import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const f of ['index.html', 'app.js', 'styles.css']) cpSync(f, `dist/${f}`);
cpSync('assets', 'dist/assets', { recursive: true });
console.log('Built dist/');
