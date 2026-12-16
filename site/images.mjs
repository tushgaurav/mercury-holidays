import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import trips from '../src/trips.json' with { type: 'json' }

await mkdir('public/optimized', { recursive: true })
for (const id of [...trips.map((t) => t.id), 'fuji']) {
  const widths = id === 'fuji' ? [800, 1200, 2000] : [480, 800, 1200]
  await Promise.all(
    widths.map((width) =>
      sharp('public/images/' + id + '.jpg')
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 83 })
        .toFile('public/optimized/' + id + '-' + width + '.webp'),
    ),
  )
}

// Portrait screens only see the centre of a full-width cover. Omit the hidden edges.
for (const { id } of trips) {
  await sharp('public/images/' + id + '.jpg')
    .resize({ width: 720, height: 900, fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toFile('public/optimized/' + id + '-portrait.webp')
  await sharp('public/films/' + id + '.jpg')
    .resize({ width: 900, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile('public/optimized/' + id + '-scene.webp')
}
