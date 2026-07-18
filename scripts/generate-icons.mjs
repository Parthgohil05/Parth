// One-off icon generator. Renders the app logo (a "P" mark) to the PNG sizes the
// PWA manifest + iOS need. Requires sharp:  npm i -D sharp  then  node scripts/generate-icons.mjs
import sharp from 'sharp'

const svg = (rx) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2a94ff"/>
      <stop offset="1" stop-color="#0060df"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${rx}" fill="url(#g)"/>
  <g transform="translate(-38,0)" fill="#ffffff" fill-rule="evenodd">
    <path d="M168 112 L300 112 C372 112 420 156 420 224 C420 292 372 336 300 336 L236 336 L236 400 L168 400 Z M236 176 L236 272 L300 272 C336 272 352 252 352 224 C352 196 336 176 300 176 Z"/>
  </g>
</svg>`

const targets = [
  { file: 'public/apple-touch-icon.png', size: 180, rx: 112 },
  { file: 'public/pwa-192x192.png', size: 192, rx: 112 },
  { file: 'public/pwa-512x512.png', size: 512, rx: 112 },
  { file: 'public/pwa-maskable-512x512.png', size: 512, rx: 0 },
]

for (const t of targets) {
  await sharp(Buffer.from(svg(t.rx))).resize(t.size, t.size).png().toFile(t.file)
  console.log('wrote', t.file)
}
