import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdirSync, appendFileSync, readFileSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const dir = process.env.MERCURY_DATA_DIR || join(homedir(), '.mercury-holidays')
const file = join(dir, 'enquiries.jsonl')

export function saveEnquiry(fields) {
  if (!fields || fields['form-name'] !== 'trip-enquiry' || fields.website) return false
  const data = { received: new Date().toISOString() }
  for (const [key, max] of Object.entries({
    name: 100,
    email: 254,
    phone: 30,
    destination: 80,
    dates: 80,
    travellers: 3,
    notes: 1500,
  })) {
    const value = fields[key] ?? ''
    if (typeof value !== 'string' || value.length > max) return false
    data[key] = value.trim()
  }
  if (
    !data.name ||
    !data.destination ||
    !/^[^\s@]+@[^\s@]+$/.test(data.email) ||
    !/^(?:[1-9]\d?|100)$/.test(data.travellers)
  )
    return false
  mkdirSync(dir, { mode: 0o700, recursive: true })
  appendFileSync(file, JSON.stringify(data) + '\n', { mode: 0o600 })
  return true
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').trim().split('\n')) console.log(JSON.parse(line))
  } else console.log('No enquiries yet.')
}
