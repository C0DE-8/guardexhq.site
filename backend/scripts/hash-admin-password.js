const crypto = require('node:crypto')

function makeHash(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${hash}`
}

function readHiddenPassword() {
  if (!process.stdin.isTTY) {
    let input = ''
    process.stdin.setEncoding('utf8')
    process.stdin.on('data', (chunk) => { input += chunk })
    process.stdin.on('end', () => {
      const password = input.trimEnd()
      if (password.length < 12) {
        console.error('Use an admin password with at least 12 characters.')
        process.exitCode = 1
        return
      }
      process.stdout.write(`${makeHash(password)}\n`)
    })
    return
  }

  process.stdout.write('Admin password (hidden): ')
  const stdin = process.stdin
  stdin.setRawMode(true)
  stdin.resume()
  stdin.setEncoding('utf8')
  let password = ''
  stdin.on('data', (character) => {
    if (character === '\u0003') {
      process.stdout.write('\nCancelled.\n')
      process.exit(1)
    } else if (character === '\r' || character === '\n') {
      stdin.setRawMode(false)
      stdin.pause()
      process.stdout.write('\n')
      if (password.length < 12) {
        console.error('Use an admin password with at least 12 characters.')
        process.exitCode = 1
        return
      }
      process.stdout.write(`${makeHash(password)}\n`)
    } else if (character === '\u007f' || character === '\b') {
      password = password.slice(0, -1)
    } else {
      password += character
    }
  })
}

readHiddenPassword()
