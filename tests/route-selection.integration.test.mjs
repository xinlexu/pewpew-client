import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'

import { resolvePewPewProxyGroup } from '../src/utils/pewpew-client.ts'
import { applyRouteSelection } from '../src/utils/route-selection.ts'

const core = process.env.PEWPEW_TEST_CORE

test('nested selection reaches the intended leaf in the bundled connection core', {
  skip: !core,
  timeout: 20000,
}, async () => {
  const server = createServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  await new Promise((resolve) => server.close(resolve))
  const temp = await mkdtemp(path.join(tmpdir(), 'pewpew-route-test-'))
  const config = path.join(temp, 'config.yaml')
  await writeFile(
    config,
    `mixed-port: 0
external-controller: 127.0.0.1:${port}
secret: local-regression-test
mode: rule
log-level: warning
proxies:
  - {name: Paris, type: socks5, server: 127.0.0.1, port: 9}
  - {name: Tokyo, type: socks5, server: 127.0.0.1, port: 9}
proxy-groups:
  - {name: Proxy, type: select, proxies: [Paris, Region]}
  - {name: Region, type: select, proxies: [Paris, Tokyo]}
rules:
  - MATCH,Proxy
`,
  )
  const child = spawn(core, ['-d', temp, '-f', config], {
    windowsHide: true,
    stdio: 'ignore',
  })
  const exited = once(child, 'exit')
  const request = async (url, options = {}) => {
    const response = await fetch(`http://127.0.0.1:${port}${url}`, {
      ...options,
      headers: {
        Authorization: 'Bearer local-regression-test',
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(1000),
    })
    assert.equal(
      response.ok,
      true,
      `${options.method || 'GET'} ${url}: ${response.status}`,
    )
    return response
  }
  try {
    let data
    for (let attempt = 0; attempt < 50; attempt++) {
      try {
        data = await (await request('/proxies')).json()
        break
      } catch {
        if (child.exitCode !== null) break
        await delay(100)
      }
    }
    assert.ok(data, 'the isolated core must start')
    const result = resolvePewPewProxyGroup({ records: data.proxies })
    const tokyo = result.options.find((item) => item.name === 'Tokyo')
    assert.ok(tokyo?.selectionPath)
    await applyRouteSelection(tokyo.selectionPath, (group, proxy) =>
      request(`/proxies/${encodeURIComponent(group)}`, {
        method: 'PUT',
        body: JSON.stringify({ name: proxy }),
      }),
    )
    const after = await (await request('/proxies')).json()
    assert.equal(after.proxies.Proxy.now, 'Region')
    assert.equal(after.proxies.Region.now, 'Tokyo')
    assert.equal(
      resolvePewPewProxyGroup({ records: after.proxies }).currentName,
      'Tokyo',
    )
  } finally {
    child.kill()
    await exited
    assert.equal(path.dirname(path.resolve(temp)), path.resolve(tmpdir()))
    await rm(temp, { recursive: true, force: true })
  }
})

// Exercise the same forced configuration reload used by CoreManager, with an
// isolated home/controller and fake loopback-only routes. It never changes the
// host's proxy, TUN, subscription or running core.
test('configuration reload preserves manual choices in the bundled core', {
  skip: !core,
  timeout: 30000,
}, async (t) => {
  const server = createServer()
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  await new Promise((resolve) => server.close(resolve))
  const temp = await mkdtemp(path.join(tmpdir(), 'pewpew-reload-test-'))
  const config = path.join(temp, 'config.yaml')
  const writeConfig = (names = ['Paris', 'Tokyo'], mode = 'rule') =>
    writeFile(
      config,
      JSON.stringify({
        'mixed-port': 0,
        'external-controller': `127.0.0.1:${port}`,
        secret: 'local-regression-test',
        mode,
        'log-level': 'warning',
        profile: { 'store-selected': true },
        proxies: names.map((name) => ({
          name,
          type: 'socks5',
          server: '127.0.0.1',
          port: 9,
        })),
        'proxy-groups': [
          {
            name: 'Proxy',
            type: 'select',
            proxies: [...names, 'Region', 'Auto', 'Fallback'],
          },
          { name: 'Region', type: 'select', proxies: names },
          ...[
            ['Auto', 'url-test'],
            ['Fallback', 'fallback'],
          ].map(([name, type]) => ({
            name,
            type,
            proxies: names,
            url: 'http://127.0.0.1:9/generate_204',
            interval: 3600,
            lazy: true,
          })),
        ],
        rules: ['MATCH,Proxy'],
      }),
    )
  await writeConfig()
  const child = spawn(core, ['-d', temp, '-f', config], {
    windowsHide: true,
    stdio: 'ignore',
  })
  const exited = once(child, 'exit')
  const request = async (url, options = {}) => {
    const response = await fetch(`http://127.0.0.1:${port}${url}`, {
      ...options,
      headers: {
        Authorization: 'Bearer local-regression-test',
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(3000),
    })
    assert.equal(
      response.ok,
      true,
      `${options.method || 'GET'} ${url}: ${response.status}`,
    )
    return response
  }
  const read = async () => (await (await request('/proxies')).json()).proxies
  const select = (group, name) =>
    request(`/proxies/${encodeURIComponent(group)}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    })
  const reload = async (names, mode) => {
    await writeConfig(names, mode)
    await request('/configs?force=true', {
      method: 'PUT',
      body: JSON.stringify({ path: config }),
    })
    return read()
  }
  try {
    let ready = false
    for (let attempt = 0; attempt < 50; attempt++) {
      try {
        await read()
        ready = true
        break
      } catch {
        if (child.exitCode !== null) break
        await delay(100)
      }
    }
    assert.ok(ready, 'the isolated core must start')

    await t.test(
      'a non-first manual route survives additions and reordering',
      async () => {
        await select('Proxy', 'Tokyo')
        const after = await reload(['Singapore', 'Paris', 'Tokyo'])
        assert.equal(after.Proxy.now, 'Tokyo')
        assert.equal(
          resolvePewPewProxyGroup({ records: after }).currentName,
          'Tokyo',
        )
      },
    )
    await t.test(
      'a nested manual route survives reloading both selectors',
      async () => {
        await select('Region', 'Tokyo')
        await select('Proxy', 'Region')
        const after = await reload(['Paris', 'Tokyo', 'Singapore'])
        assert.equal(after.Proxy.now, 'Region')
        assert.equal(after.Region.now, 'Tokyo')
        assert.equal(
          resolvePewPewProxyGroup({ records: after }).currentName,
          'Tokyo',
        )
      },
    )
    for (const automatic of ['Auto', 'Fallback']) {
      await t.test(
        `fixing a route bypasses ${automatic} after an update`,
        async () => {
          await select('Proxy', automatic)
          const delegated = await reload(['Paris', 'Tokyo', 'Singapore'])
          assert.equal(delegated.Proxy.now, automatic)
          await select('Proxy', 'Tokyo')
          const fixed = await reload(['Singapore', 'Tokyo', 'Paris'])
          assert.equal(fixed.Proxy.now, 'Tokyo')
          assert.equal(
            resolvePewPewProxyGroup({ records: fixed }).currentName,
            'Tokyo',
          )
        },
      )
    }
    await t.test(
      'global mode also retains a manually selected real route',
      async () => {
        await reload(['Paris', 'Tokyo'], 'global')
        await select('GLOBAL', 'Tokyo')
        const after = await reload(['Singapore', 'Paris', 'Tokyo'], 'global')
        assert.equal(after.GLOBAL.now, 'Tokyo')
        assert.equal(
          resolvePewPewProxyGroup({ records: after }, 'global').currentName,
          'Tokyo',
        )
      },
    )
    await t.test(
      'removing the selected route falls back to the first selector entry',
      async () => {
        await reload(['Paris', 'Tokyo'])
        await select('Proxy', 'Tokyo')
        const after = await reload(['Paris', 'Singapore'])
        assert.equal(after.Tokyo, undefined)
        assert.equal(after.Proxy.now, 'Paris')
      },
    )
    await t.test(
      'renaming the selected route also requires a fallback',
      async () => {
        await reload(['Paris', 'Tokyo'])
        await select('Proxy', 'Tokyo')
        const after = await reload(['Paris', 'Tokyo renamed'])
        assert.equal(after.Tokyo, undefined)
        assert.ok(after['Tokyo renamed'])
        assert.equal(after.Proxy.now, 'Paris')
      },
    )
  } finally {
    child.kill()
    await exited
    assert.equal(path.dirname(path.resolve(temp)), path.resolve(tmpdir()))
    await rm(temp, { recursive: true, force: true })
  }
})
