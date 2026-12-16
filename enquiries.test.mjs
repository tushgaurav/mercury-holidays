import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('enquiries store only validated fields and keep files private', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'mercury-'))
  const previous = process.env.MERCURY_DATA_DIR
  process.env.MERCURY_DATA_DIR = temp
  t.after(() => {
    if (previous === undefined) delete process.env.MERCURY_DATA_DIR
    else process.env.MERCURY_DATA_DIR = previous
    rmSync(temp, { recursive: true })
  })
  const { saveEnquiry } = await import('./enquiries.mjs')
  const fields = {
    'form-name': 'trip-enquiry',
    name: ' Traveller ',
    email: 'trip@example.org',
    destination: 'Andaman & Nicobar',
    travellers: '2',
    notes: 'Note\nsecond line',
    unexpected: 'ignore',
  }
  for (const invalid of [
    { name: '  ' },
    { email: 'invalid' },
    { website: 'spam' },
    { notes: 'a'.repeat(1501) },
    { travellers: '0' },
    { travellers: '1.4' },
    { travellers: '101' },
    { destination: ['Japan'] },
  ]) {
    assert.equal(saveEnquiry({ ...fields, ...invalid }), false)
  }
  assert.equal(saveEnquiry(fields), true)
  const file = join(temp, 'enquiries.jsonl')
  const record = JSON.parse(readFileSync(file, 'utf8'))
  assert.equal(record.name, 'Traveller')
  assert.equal(record.destination, fields.destination)
  assert.equal(record.notes, fields.notes)
  assert.equal(record.unexpected, undefined)
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o077, 0)
})
