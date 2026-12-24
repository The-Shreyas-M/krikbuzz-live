// Writes the migration with the two public test accounts (README lists their passwords).
import { pbkdf2Sync, randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'

const row = (id, email, name, password, role) => {
  const salt = randomBytes(16)
  const hash = pbkdf2Sync(password, salt, 100_000, 32, 'sha256').toString('hex')
  return `INSERT OR IGNORE INTO users VALUES ('${id}', '${email}', '${name}', '${salt.toString('hex')}:${hash}', '${role}');`
}
writeFileSync(
  'migrations/0002_test_users.sql',
  [row('test-fan', 'fan@krikbuzz.test', 'Test Fan', 'fanpass123', 'fan'), row('test-admin', 'admin@krikbuzz.test', 'Test Admin', 'adminpass123', 'admin')].join('\n') + '\n',
)
