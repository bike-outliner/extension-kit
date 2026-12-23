import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bikeTestArgs } from '../lib/test.mjs'

// Bike takes the tests folder from the argument right after -runExtensionTests
// (AppDelegate.applicationDidFinishLaunching), so nothing may come between them.

test('tests folder follows -runExtensionTests', () => {
  const args = bikeTestArgs('/ext/demo.bkext/tests', 'counts')
  assert.equal(args[0], '-runExtensionTests')
  assert.equal(args[1], '/ext/demo.bkext/tests')
  assert.ok(args.includes('-testFilter=counts'))
})

test('all extensions: no path, and no bare value after -runExtensionTests', () => {
  const args = bikeTestArgs(undefined, undefined)
  assert.equal(args[0], '-runExtensionTests')
  assert.ok(args[1].startsWith('-'))
})

test('window restoration stays off', () => {
  const args = bikeTestArgs('/ext/demo.bkext/tests')
  const i = args.indexOf('-ApplePersistenceIgnoreState')
  assert.ok(i > 1)
  assert.equal(args[i + 1], 'YES')
})
