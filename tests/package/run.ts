/// <reference types="node" />
/**
 * Pack the package, install it in an empty folder and use it as a user would:
 * by import, by require, from the CDN file and in TypeScript.
 *
 * Run after a build, via: bun run test:package
 */
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'

const root = path.resolve(import.meta.dirname, '../..')
const user = mkdtempSync(path.join(tmpdir(), 'nanosplash-user-'))

/** Run a command in the user's folder. Returns what it prints, or its error. */
const run = (command: string, ...args: string[]) => {
  try {
    return execFileSync(command, args, {
      cwd: user,
      encoding: 'utf8',
      stdio: 'pipe',
    }).trim()
  } catch (error) {
    const { stdout, stderr } = error as { stdout?: string; stderr?: string }
    // Node quotes the whole bundle, which is one line, when it cannot run it
    const lines = `${stdout ?? ''}${stderr ?? ''}`.split('\n')
    const short = lines.filter((line) => line.length < 1000 && line.trim())
    return short.join('\n') || String(error)
  }
}

function check(name: string, actual: unknown, expected: unknown) {
  const ok = isDeepStrictEqual(actual, expected)
  if (!ok) process.exitCode = 1
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`)
  if (!ok) console.log(actual)
}

try {
  const { version } = JSON.parse(
    readFileSync(path.join(root, 'package.json'), 'utf8'),
  )
  cpSync(path.join(import.meta.dirname, 'user'), user, { recursive: true })
  execFileSync('npm', ['pack', '--silent', '--pack-destination', user], {
    cwd: root,
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  const flags = ['--offline', '--no-audit', '--no-fund', '--silent']
  execFileSync('npm', ['install', ...flags, `./nanosplash-${version}.tgz`], {
    cwd: user,
    stdio: 'inherit',
  })

  // Each file prints the version and the label it shows on a jsdom page
  const page = path.join(import.meta.dirname, 'page.cjs')
  for (const file of ['import.mjs', 'require.cjs', 'path.cjs', 'cdn.cjs']) {
    const output = run('node', '--require', page, file)
    check(file, output, `${version} Loading`)
  }

  // TypeScript checks the package's own declarations too: no skipLibCheck
  const tsc = path.join(root, 'node_modules/typescript/bin/tsc')
  for (const [module, resolution, file] of [
    ['esnext', 'bundler', 'user.mts'],
    ['node16', 'node16', 'user.mts'],
    ['node16', 'node16', 'user.cts'],
    ['nodenext', 'nodenext', 'user.mts'],
    ['nodenext', 'nodenext', 'user.cts'],
  ]) {
    cpSync(path.join(user, 'user.ts'), path.join(user, file))
    const kind = ['--module', module, '--moduleResolution', resolution]
    const strict = ['--noEmit', '--strict', '--target', 'es2022']
    const output = run('node', tsc, ...strict, ...kind, file)
    check(`types, ${resolution}, ${file}`, output, '')
  }
} finally {
  rmSync(user, { recursive: true, force: true })
}
