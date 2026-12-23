import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { commandTitle, syncLocales } from '../lib/localize.mjs'

// Must match Commands.Command.displayName(forId:) in Bike's OutlineEditor.
test('commandTitle matches Bike palette titles', () => {
  const cases = {
    'demo:hello': 'Demo: Hello',
    'vim:move-to-top': 'Vim: Move to Top',
    'outline:save-as': 'Outline: Save As',
    'outline:export-as-html': 'Outline: Export as HTML',
    'tasks:show-todo': 'Tasks: Show To-Do',
    'json:copy-url-and-opml': 'JSON: Copy URL and OPML',
    'in-out': 'In Out',
    'SHOUT:LOUD-words': 'Shout: Loud Words',
  }
  for (const [id, title] of Object.entries(cases)) {
    assert.equal(commandTitle(id), title, id)
  }
})

test('syncLocales collects the English a translator needs', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bike-ext-localize-'))
  const ext = path.join(root, 'src/my-ext.bkext')
  const out = path.join(root, 'out/my-ext.bkext')
  fs.mkdirSync(path.join(ext, 'app'), { recursive: true })
  fs.mkdirSync(path.join(ext, 'theme'), { recursive: true })
  fs.mkdirSync(out, { recursive: true })
  fs.writeFileSync(path.join(ext, 'manifest.json'), JSON.stringify({ description: 'Does things.' }))
  fs.writeFileSync(path.join(ext, 'theme/night-sky.bktheme'), '{}')
  fs.writeFileSync(
    path.join(ext, 'app/main.ts'),
    `
    bike.localize('Saved')
    bike.commands.addCommands({
      commands: {
        'my-ext:save-as': () => true,
        'my-ext:.hidden': () => true,
      },
    })
    `
  )

  syncLocales(ext, out)

  // Hidden (`:.`) commands have no palette title, so nothing to translate.
  const english = ['Does things.', 'My Ext', 'My Ext: Save As', 'Night Sky', 'Saved']

  const written = JSON.parse(fs.readFileSync(path.join(ext, 'locales/en.json'), 'utf8'))
  assert.deepEqual(written, Object.fromEntries(english.sort().map(text => [text, text])))
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'locales/en.json'), 'utf8')), written)
})
