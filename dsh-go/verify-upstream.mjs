import assert from 'node:assert/strict'
import { on, once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const upstream = resolve(process.argv[2] ?? resolve(root, '.scratch/dsh-go-upstream'))
const bridge = resolve(upstream, 'runtime/bridge/dsh-go-bridge')
const dir = resolve(process.argv[3] ?? resolve(root, 'dist/dsh-go-intelligent-ui'))
const load = (...path) => import(pathToFileURL(resolve(...path)))
const manifest = path => JSON.parse(readFileSync(resolve(path, 'package.json'), 'utf8'))
const { checkPlugin, checkView, exitCode, formatReport } = await load(upstream, 'sdk/plugin-kit/lib/check.js')
const { NativeCore } = await load(bridge, 'lib/native/core.js')
const { LIMITS } = await load(bridge, 'lib/native/limits.js')
const { createNativeRoutes, STREAM_PATH } = await load(bridge, 'lib/native/routes.js')
const app = '2.3.3'
const report = await checkPlugin(dir, { load: true, app, lang: 'en' })
assert.equal(exitCode(report), 0, formatReport(report, 'en'))
const { name: pkg, main } = manifest(dir)
assert.equal(pkg, 'dsh-intelligent-ui')
const plugin = await load(dir, main)

// Supply the Cordis loader and lifecycle only. Registration and all protocol checks run upstream.
const entry = { options: { name: resolve(dir, main) }, fiber: { uid: 1 } }
const core = new NativeCore({ get: key => key === 'loader' ? { entries: () => [entry] } : undefined, logger: console }, LIMITS, manifest(bridge).version)
const routes = createNativeRoutes(core)
const cleanup = []
const ctx = {
  fiber: { entry },
  effect(start) { cleanup.push(start()) },
  inject(keys, apply) { if (keys.every(key => key in ctx)) return apply(ctx) }
}
ctx.dshGo = Object.assign(Object.create(core.service), { ctx })
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  routes.handle(req, res, url.pathname, url).then(handled => {
    if (!handled) res.writeHead(404).end()
  })
})
server.on('upgrade', routes.upgrade)
let socket
try {
  await plugin.apply(ctx)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const addr = '127.0.0.1:' + server.address().port
  const request = async (path, body, expected = 200) => {
    const res = await fetch('http://' + addr + '/dsh-go/v1/' + path, body === undefined ? {} : {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
    })
    const bytes = Buffer.from(await res.arrayBuffer())
    assert.equal(res.status, expected, path + ' ' + bytes.toString().slice(0, 400))
    return res.headers.get('content-type').includes('application/json') ? JSON.parse(bytes) : bytes
  }
  const { plugins } = await request('contributions?app=' + app + '&surfaces=message.fences,canvases&features=canvas,open-params')
  const row = plugins.find(p => p.pkg === pkg)
  assert.equal(row?.state, 'ok', JSON.stringify(plugins))
  const fence = row.contributes['message.fences'].find(f => f.id === 'figure')
  assert.ok(fence.ready && fence.languages.includes('intelligent-ui'))
  const canvas = row.contributes.canvases.find(c => c.id === 'preview')
  assert.ok(canvas.ready && canvas.live)
  assert.deepEqual(fence.backends, ['*'])
  assert.deepEqual(canvas.backends, ['*'])
  const base = 'canvas/' + pkg + '/preview/'
  const assets = await request(base + '_manifest')
  assert.equal(assets.entry, canvas.entry)
  for (const file of assets.files) {
    const bytes = await request(base + file.path)
    assert.equal(bytes.length, file.bytes, file.path)
  }

  socket = new WebSocket('ws://' + addr + STREAM_PATH)
  await once(socket, 'open')
  socket.send(JSON.stringify({ t: 'hello', v: [1], features: ['canvas', 'open-params'] }))
  const [hello] = await once(socket, 'message', { signal: AbortSignal.timeout(3000) })
  const welcome = JSON.parse(hello.data)
  assert.equal(welcome.t, 'welcome')
  assert.ok(welcome.features.includes('canvas'))
  const common = { v: 1, pkg, id: 'figure', scope: { sessionId: 'test' }, locale: 'zh' }
  const render = async (content, status = 200, scope = common.scope) => {
    const body = await request('fence/render', { ...common, scope, content, language: 'intelligent-ui' }, status)
    if (status === 200) {
      assert.deepEqual(body.issues, [])
      const checked = checkView(body.view, { budget: 'panel', lang: 'en', data: body.data })
      assert.equal(checked.ok, true)
      assert.deepEqual(checked.issues.filter(i => !/accent|palette/.test(i.path)), [])
    }
    return body.view
  }
  const interval = JSON.stringify({ use: 'interval-relation', params: { width: 4, step: 2, unit: '块' } })
  const complex = readFileSync(resolve(root, 'examples/relations.jsx'), 'utf8').trim()
  const inline = await render(interval)
  assert.match(JSON.stringify(inline), /"slider"/)
  const fallback = await render(complex)
  assert.doesNotMatch(JSON.stringify(fallback), /"slider"/)
  async function preview(view) {
    const { action } = view.children.find(c => c.type === 'actions').items[0]
    const { effects, issues } = await request('invoke', {
      ...common, surface: 'message.fences', stream: welcome.conn, userGesture: true,
      action: action.id, value: action.args
    })
    assert.deepEqual(issues, [])
    assert.equal(effects[0]?.page, 'canvas:preview')
    return effects[0].params
  }
  assert.equal((await preview(inline)).source, interval)
  const { token } = await preview(fallback)
  assert.ok(token)
  // A change notification and the first data frame can arrive in the same turn.
  const frames = on(socket, 'message', { signal: AbortSignal.timeout(3000) })
  socket.send(JSON.stringify({ t: 'sub', sub: 'test', pkg, id: 'preview', scope: common.scope }))
  let msg
  for await (const [frame] of frames) {
    msg = JSON.parse(frame.data)
    if (msg.t !== 'changed') break
  }
  assert.equal(msg.data?.token, token, JSON.stringify(msg))
  assert.equal(msg.data.source, complex)
  assert.match(JSON.stringify(await render(interval,200,{...common.scope,backend:'codex'})), /"slider"/)
  const {templates,demos} = JSON.parse(readFileSync(resolve(dir,'catalog.json'),'utf8'))
  for (const [group, items] of Object.entries({templates,demos})) {
    const inline = []
    for (const use of Object.keys(items)) {
      const view = await render(JSON.stringify({use}))
      assert.equal(view.children.at(-1).type,'actions',use)
      if (view.children.length>2) inline.push(use)
    }
    console.log(group, Object.keys(items).length, 'native previews', inline.length, inline.join(', '))
  }
  for (const bad of ['{', '{"use":"missing-template"}']) {
    const error = await render(bad)
    assert.match(JSON.stringify(error), /"text"/)
    assert.doesNotMatch(JSON.stringify(error), /"actions"/)
  }
  await render('块'.repeat(5500), 413)
  console.log('DSH Go SDK and bridge OK', { app, bridge: core.version, assets: assets.files.length })
} finally {
  socket?.close()
  server.close()
  routes.dispose()
  for (const stop of cleanup.reverse()) stop()
  core.dispose()
}
