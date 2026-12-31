// Builds PewPew's background service (crates/pewpew-service) and copies it to
// src-tauri/resources, where the Windows installer and the macOS app pick it
// up. `tauri build` runs this before every build (see beforeBuildCommand);
// Linux skips it and keeps the upstream service that `pnpm prebuild` downloads.
//
//   node scripts/build-pewpew-service.mjs            build and copy
//   node scripts/build-pewpew-service.mjs --verify   only check the copies
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const crate = path.join(root, 'crates/pewpew-service/Cargo.toml')
const resources = path.join(root, 'src-tauri/resources')
const targetDir = path.join(root, 'target/pewpew-service')
const binaries = [
  'clash-verge-service',
  'clash-verge-service-install',
  'clash-verge-service-uninstall',
]
// Every PewPew build of these programs names the PewPew service; the upstream
// downloads name Clash Verge's instead.
const markers = [
  Buffer.from('pewpew_service'),
  Buffer.from('pewpew_service', 'utf16le'),
  Buffer.from('/tmp/pewpew/pewpew-service.sock'),
  Buffer.from('com.pewpewcloud.client.service'),
]
const upstreamMarker = Buffer.from('io.github.clash-verge-rev')
export const isPewPewServiceBuild = (bytes) =>
  markers.some((marker) => bytes.includes(marker)) &&
  !bytes.includes(upstreamMarker)

const archNames = {
  x86_64: 'x86_64',
  x64: 'x86_64',
  aarch64: 'aarch64',
  arm64: 'aarch64',
  i686: 'i686',
  ia32: 'i686',
}
const platformSuffix = {
  windows: 'pc-windows-msvc',
  win32: 'pc-windows-msvc',
  darwin: 'apple-darwin',
  macos: 'apple-darwin',
}
const supported =
  /^(x86_64|aarch64|i686)-pc-windows-msvc$|^(x86_64|aarch64)-apple-darwin$/

// The target to build for, or null where the upstream service is used.
export function serviceTarget(
  env = process.env,
  argv = process.argv,
  host = process,
) {
  const flag = argv.indexOf('--target')
  const named =
    (flag >= 0 && argv[flag + 1]) || env.TAURI_ENV_TARGET_TRIPLE || null
  if (named && !/windows|darwin/.test(named)) return null
  const platform = env.TAURI_ENV_PLATFORM || host.platform
  const arch = env.TAURI_ENV_PLATFORM ? env.TAURI_ENV_ARCH : host.arch
  if (!named && !platformSuffix[platform]) return null
  const target = named ?? `${archNames[arch]}-${platformSuffix[platform]}`
  if (!supported.test(target))
    throw new Error(`Unsupported service target: ${named ?? arch}`)
  return target
}

const extension = (target) => (target.includes('-windows-') ? '.exe' : '')

async function verify(target) {
  for (const name of binaries) {
    const file = path.join(resources, `${name}${extension(target)}`)
    const bytes = await readFile(file).catch(() => null)
    if (!bytes)
      throw new Error(
        `Missing ${file}. Run: node scripts/build-pewpew-service.mjs`,
      )
    if (!isPewPewServiceBuild(bytes)) {
      throw new Error(`${file} is not PewPew's build of the service.`)
    }
  }
  console.log("[pewpew-service] resources contain PewPew's service build")
}

async function main() {
  const target = serviceTarget()
  if (!target) {
    console.log('[pewpew-service] not a Windows or macOS build; skipped')
    return
  }
  if (process.argv.includes('--verify')) return verify(target)

  console.log(`[pewpew-service] building for ${target}`)
  execFileSync(
    'cargo',
    [
      'build',
      '--release',
      '--locked',
      '--manifest-path',
      crate,
      '--features',
      'standalone',
      '--target',
      target,
      '--target-dir',
      targetDir,
      ...binaries.flatMap((name) => ['--bin', name]),
    ],
    { stdio: 'inherit' },
  )

  await mkdir(resources, { recursive: true })
  for (const name of binaries) {
    const file = `${name}${extension(target)}`
    await copyFile(
      path.join(targetDir, target, 'release', file),
      path.join(resources, file),
    )
  }
  await verify(target)
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main()
}
