import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'crypto'
import fs from 'fs'
import { registryEntry, withSha256 } from '../lib/release.mjs'
import { registryErrors } from '../lib/submit.mjs'

// The registry repo's own schema, from its sibling checkout.
const schemaURL = new URL('../../extensions-registry/extensions.schema.json', import.meta.url)
assert.ok(fs.existsSync(schemaURL), `Clone bike-outliner/extensions-registry next to extension-kit (expected ${schemaURL.pathname})`)
const schema = JSON.parse(fs.readFileSync(schemaURL, 'utf8'))

const manifest = {
  version: '1.2.0',
  api_version: '0.81.0',
  description: 'Vim keys.',
  author: 'Someone',
  url: 'https://github.com/someone/vim',
  permissions: [],
}

test('registryEntry points at the release asset', () => {
  const entry = registryEntry('vim', manifest, 'https://github.com/someone/bike-vim')
  assert.deepEqual(entry, {
    id: 'vim',
    version: '1.2.0',
    download_url: 'https://github.com/someone/bike-vim/releases/download/vim-v1.2.0/vim.bkext.zip',
    min_api_version: '0.81.0',
    description: 'Vim keys.',
    author: 'Someone',
    url: 'https://github.com/someone/vim',
  })
})

test('withSha256 pins the zip bytes, after download_url', () => {
  const zip = Buffer.from('zip bytes')
  const entry = withSha256(registryEntry('vim', manifest, 'https://github.com/someone/bike-vim'), zip)
  assert.equal(entry.sha256, createHash('sha256').update(zip).digest('hex'))
  assert.deepEqual(Object.keys(entry).slice(0, 4), ['id', 'version', 'download_url', 'sha256'])
})

test('a submitted entry passes the registry schema', () => {
  const entry = withSha256(registryEntry('vim', manifest, 'https://github.com/someone/bike-vim'), Buffer.from('x'))
  assert.deepEqual(registryErrors([entry], schema), [])
})

test('the registry schema rejects an unpinned or unknown-url entry', () => {
  const unpinned = registryEntry('vim', manifest, 'https://github.com/someone/bike-vim')
  assert.notDeepEqual(registryErrors([unpinned], schema), [])
  const noRepo = withSha256(registryEntry('vim', manifest, null), Buffer.from('x'))
  assert.notDeepEqual(registryErrors([noRepo], schema), [])
})
