import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const worker = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8')

async function listAssets(folder = '') {
  const paths = []
  for (const entry of await readdir(join(dist, folder), { withFileTypes: true })) {
    const path = folder ? folder + '/' + entry.name : entry.name
    if (entry.isDirectory()) paths.push(...await listAssets(path))
    else if (entry.isFile() && path !== 'sw.js') paths.push(path)
  }
  return paths
}

const assets = []
for (const path of (await listAssets()).sort()) {
  const bytes = await readFile(join(dist, path))
  assets.push({ path, integrity: 'sha256-' + createHash('sha256').update(bytes).digest('base64') })
}
const manifest = JSON.stringify(assets)
const revision = createHash('sha256').update(manifest).update(worker).digest('hex')
await writeFile(join(dist, 'sw.js'), 'const revision = ' + JSON.stringify(revision) +
  '\nconst manifest = ' + manifest + '\n' + worker)
console.log('PWA precache:', assets.length, 'files, revision', revision.slice(0, 12))
