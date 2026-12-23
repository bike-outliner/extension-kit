import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'

// Runs the real CLI in a scratch project, as an extension author would, without Bike.
// Scratch projects are left in the system temp folder.

const kitRoot = path.resolve(import.meta.dirname, '..')
const bin = path.join(kitRoot, 'bin/bike-ext.mjs')
const kitVersion = JSON.parse(fs.readFileSync(path.join(kitRoot, 'package.json'), 'utf8')).version

function scratchProject() {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'bike-ext-cli-'))
  const link = path.join(project, 'node_modules/@bike-outliner/extension-kit')
  fs.mkdirSync(path.dirname(link), { recursive: true })
  fs.symlinkSync(kitRoot, link)
  return project
}

function bikeExt(project, ...args) {
  const result = spawnSync(process.execPath, [bin, ...args], { cwd: project, encoding: 'utf8', stdin: 'ignore' })
  return { status: result.status, output: result.stdout + result.stderr }
}

function newDemo() {
  const project = scratchProject()
  const result = bikeExt(project, 'new', 'demo')
  assert.equal(result.status, 0, result.output)
  return project
}

test('new, build and package an extension', () => {
  const project = newDemo()
  const src = path.join(project, 'src/demo.bkext')
  const manifest = JSON.parse(fs.readFileSync(path.join(src, 'manifest.json'), 'utf8'))
  assert.equal(manifest.api_version, kitVersion)
  assert.ok(fs.existsSync(path.join(project, 'configs/tsconfig.app.json')))

  const build = bikeExt(project, 'build')
  assert.equal(build.status, 0, build.output)
  assert.doesNotMatch(build.output, /Cannot find base config/)

  const out = path.join(project, 'out/extensions/demo.bkext')
  for (const file of [
    'manifest.json',
    'app/main.js',
    'style/main.js',
    'dom/hello-sheet.js',
    'tests/extension.test.js',
    'theme/default.bktheme',
    'locales/en.json',
  ]) {
    assert.ok(fs.existsSync(path.join(out, file)), `missing ${file}`)
  }
  const english = JSON.parse(fs.readFileSync(path.join(out, 'locales/en.json'), 'utf8'))
  assert.ok('Demo: Hello' in english)

  const pack = bikeExt(project, 'package', 'demo')
  assert.equal(pack.status, 0, pack.output)
  const zip = path.join(project, 'out/packages/demo.bkext.zip')
  const entries = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).split('\n')
  assert.ok(entries.includes('demo.bkext/manifest.json'))
  assert.ok(entries.includes('demo.bkext/app/main.js'))
  // Registry reviews run the tests shipped in the zip.
  assert.ok(entries.includes('demo.bkext/tests/extension.test.js'))
  assert.deepEqual(entries.filter(entry => path.basename(entry).startsWith('._')), [])
})

test('build fails on an invalid manifest', () => {
  const project = newDemo()
  const manifestPath = path.join(project, 'src/demo.bkext/manifest.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  delete manifest.permissions
  fs.writeFileSync(manifestPath, JSON.stringify(manifest))

  const build = bikeExt(project, 'build')
  assert.notEqual(build.status, 0)
  assert.match(build.output, /Manifest validation failed/)
})

test('build fails on a type error', () => {
  const project = newDemo()
  fs.appendFileSync(path.join(project, 'src/demo.bkext/app/main.ts'), "\nconst wrong: number = 'text'\n")

  const build = bikeExt(project, 'build')
  assert.notEqual(build.status, 0)
  assert.match(build.output, /not assignable to type 'number'/)
})

test('build fails on an unknown extension id', () => {
  const project = newDemo()
  const build = bikeExt(project, 'build', 'nope')
  assert.notEqual(build.status, 0)
  assert.match(build.output, /No extension found at src\/nope\.bkext/)
})
