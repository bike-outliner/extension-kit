import { readdirSync, mkdirSync, existsSync } from 'fs'
import { join, resolve } from 'path'
import { execSync } from 'child_process'

const projectRoot = process.cwd()

export function packageExtensions(id) {
  const extensionsDir = join(projectRoot, 'out', 'extensions')
  const packagesDir = join(projectRoot, 'out', 'packages')

  if (!existsSync(extensionsDir)) {
    console.error('No built extensions found. Run `bike-ext build` first.')
    process.exit(1)
  }

  mkdirSync(packagesDir, { recursive: true })

  const entries = readdirSync(extensionsDir, { withFileTypes: true })
  let count = 0

  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    if (!entry.name.endsWith('.bkext')) continue
    if (id && entry.name !== `${id}.bkext`) continue

    const extPath = join(extensionsDir, entry.name)
    const zipName = entry.name.replace(/\.bkext$/, '.bkext.zip')
    const zipPath = join(packagesDir, zipName)

    console.log(`Packaging ${entry.name} -> ${zipName}`)
    // Without these, ditto stores extended attributes as `._*` files in the zip.
    execSync(`ditto -c -k --norsrc --noextattr --noacl --keepParent "${extPath}" "${zipPath}"`)
    count++
  }

  if (count === 0) {
    console.log('No extensions to package.')
  } else {
    console.log(`\nPackaged ${count} extension(s) into out/packages/`)
  }
}
