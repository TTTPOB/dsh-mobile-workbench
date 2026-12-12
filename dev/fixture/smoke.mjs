import assert from 'node:assert/strict'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { hostRequire } from './runtime.mjs'
import { fixtureSubagentConfig } from './subagent-depth.mjs'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
const require = hostRequire()
// Source mode checks scoped changes without writing dist, overlay, or the main plugin build.
let fixture
if (process.argv.includes('--source')) {
  let source = stripTypeScriptTypes(readFileSync(new URL('./src/index.ts', import.meta.url), 'utf8'), { mode: 'transform' })
  for (const name of ['@deepseek-ai/dsh-llm', '@deepseek-ai/schemastery']) {
    source = source.replaceAll("'" + name + "'", JSON.stringify(pathToFileURL(require.resolve(name)).href))
  }
  fixture = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))
} else {
  fixture = await import('./dist/index.js')
}
const { Context } = await import(pathToFileURL(require.resolve('@deepseek-ai/cordis')).href)
const { default: LlmRuntime } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-llm')).href)
const fixtureFile = fileURLToPath(new URL('./workspace/mobile-audit.md', import.meta.url))
const collect = async stream => { const chunks = []; for await (const chunk of stream) chunks.push(chunk); return chunks }
const config = fixture.Config({ fixtureFile })
assert.equal(config.paceMs, 35)
assert.throws(() => fixture.Config({ paceMs: 0 }))
assert.throws(() => fixture.apply({}, { fixtureFile, paceMs: -1 }))
assert.throws(() => fixture.apply({}, { fixtureFile: 'relative.md', paceMs: 0 }))
const depthConfig = await fixtureSubagentConfig(require)
const { default: SubagentRuntime } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-subagent')).href)
const { Config: SubagentToolConfig } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-tool-subagent')).href)
assert.equal(depthConfig.maxDepth, 2)
assert.equal(depthConfig.maxActiveSubagents, SubagentRuntime.Config({}).maxActiveSubagents.get())
const standardPreset = readFileSync(require.resolve('@deepseek-ai/dsh-web-app/presets/standard.patch.yml'), 'utf8')
assert.match(standardPreset, /id: preset-standard/)
assert.match(standardPreset, /id: delegation/)
const standardTool = standardPreset.split('              - id: tool-subagent\n')[1]?.split('              - id:')[0]
assert.ok(standardTool)
assert.match(standardTool, /provider: spawn/)
assert.match(standardTool, /toolName: subagent/)
assert.ok(!standardTool.includes('maxDepth:'), 'standard delegates depth policy to the Host subagent service')
const toolConfig = SubagentToolConfig({ provider: 'spawn', toolName: 'subagent', modelSelectionSettings: true, backgroundMode: 'continuable' })
assert.equal(toolConfig.maxDepth, undefined)
if (!process.argv.includes('--source')) {
  const overlay = readFileSync(new URL('./overlay.yml', import.meta.url), 'utf8')
  const emitted = overlay.match(/^- id: subagent\n  config: (.+)$/m)
  assert.ok(emitted)
  assert.deepEqual(JSON.parse(emitted[1]), depthConfig)
  assert.ok(!overlay.includes('preset-standard'), 'fixture preserves the entire standard preset composition')
}
const ctx = new Context()
await ctx.plugin(LlmRuntime)
// This unit probe only resolves depth; it does not execute workspace operations.
ctx.provide('workingDirectory', {})
ctx.provide('sessionProjections', { register: async () => ({}) })
await ctx.plugin(SubagentRuntime, depthConfig)
assert.equal(ctx.subagents.resolveMaxDepth(toolConfig.maxDepth), 2)
try {
  const fiber = await ctx.plugin(fixture, { fixtureFile, paceMs: 0 })
  assert.equal(ctx.llm.listProviders().find(item => item.id === 'mobile-audit').name, 'Mobile Audit (local fixture)')
  assert.equal((await ctx.llm.listModels('mobile-audit'))[0].name, 'Mobile Audit')
  const adapter = new fixture.MobileAuditAdapter({ fixtureFile, paceMs: 0 })
  const options = { provider: 'mobile-audit', model: 'mobile-audit', messages: [{ role: 'user', content: [{ type: 'text', text: '开始手机界面审计' }] }] }
  const first = await collect(adapter.stream(options))
  const call = first.find(chunk => chunk.type === 'block-end' && chunk.block.type === 'tool-call').block
  assert.equal(call.name, 'read')
  assert.equal(JSON.parse(call.arguments).file_path, fixtureFile)
  const secondOptions = { ...options, messages: [...options.messages, { role: 'tool', source: { kind: 'tool', callId: call.id }, content: [{ type: 'text', text: 'MOBILE_AUDIT_READ_OK' }] }] }
  const [a, b] = await Promise.all(['session-a', 'session-b'].map(sessionId => collect(adapter.stream({ ...secondOptions, sessionId }))))
  assert.deepEqual(a, b)
  assert.equal(a.filter(chunk => chunk.type === 'text-delta').map(chunk => chunk.text).join(''), fixture.REPLY)
  assert.ok(fixture.REPLY.includes('MOBILE_AUDIT_COMPLETE'))
  const repeat = await collect(adapter.stream({ ...secondOptions, messages: [...secondOptions.messages, options.messages[0]] }))
  assert.equal(repeat.at(-1).reason.kind, 'tool-calls')
  const controller = new AbortController()
  const slow = new fixture.MobileAuditAdapter({ fixtureFile, paceMs: 50 })
  const cancelled = collect(slow.stream({ ...secondOptions, signal: controller.signal }))
  controller.abort(new Error('fixture cancellation'))
  await assert.rejects(cancelled)
  const scenarioRequest = text => ({ ...options, messages: [{ role: 'user', content: [{ type: 'text', text }] }] })
  const toolCall = chunks => chunks.find(chunk => chunk.type === 'block-end' && chunk.block.type === 'tool-call').block
  const dailyRequest = scenarioRequest('整理移动端登录页的改进清单')
  const dailyCall = toolCall(await collect(adapter.stream(dailyRequest)))
  assert.equal(dailyCall.name, 'read')
  assert.equal(JSON.parse(dailyCall.arguments).file_path, fixtureFile)
  const dailyResponse = await collect(adapter.stream({ ...dailyRequest, messages: [...dailyRequest.messages,
    { role: 'tool', source: { kind: 'tool', callId: dailyCall.id }, isError: false,
      content: [{ type: 'text', text: 'MOBILE_AUDIT_READ_OK' }] }] }))
  const dailyText = dailyResponse.filter(chunk => chunk.type === 'text-delta').map(chunk => chunk.text).join('')
  assert.equal(dailyText, fixture.DAILY_REPLY)
  assert.equal(dailyResponse.at(-1).reason.kind, 'stop')
  assert.ok(dailyText.length < 500)
  assert.equal((dailyText.match(/^\d\. /gm) ?? []).length, 3)
  assert.ok(dailyText.includes('下一步'))
  assert.ok(dailyText.includes('未修改业务文件'))
  assert.ok(dailyText.includes('统计为合成测试内容'))
  assert.ok(!dailyText.includes('手机界面对比：确定性测试回复'))
  assert.ok(!dailyText.includes('阅读段落'))
  const longName = 'Mobile Audit — Extended Reasoning Preview'
  const extended = (await ctx.llm.listModels('mobile-audit')).find(item => item.id === 'mobile-audit-extended-preview')
  assert.equal(extended.name, longName)
  assert.equal((await adapter.resolveModel('mobile-audit', extended.id)).name, longName)
  assert.ok(extended.description.includes('synthetic'))
  const extendedReply = await collect(adapter.stream({ ...options, model: extended.id }))
  assert.equal(toolCall(extendedReply).name, 'read')
  const delegated = toolCall(await collect(adapter.stream(scenarioRequest('演示子智能体'))))
  assert.equal(delegated.name, 'subagent')
  const namedChild = toolCall(await collect(adapter.stream(scenarioRequest('演示子智能体：检查手机菜单滚动与长标题排版'))))
  assert.equal(JSON.parse(namedChild.arguments).description, '检查手机菜单滚动与长标题排版')
  const childRequest = scenarioRequest(JSON.parse(delegated.arguments).prompt)
  const childCall = toolCall(await collect(adapter.stream(childRequest)))
  assert.equal(childCall.name, 'read')
  const childReply = await collect(adapter.stream({ ...childRequest, messages: [...childRequest.messages,
    { role: 'tool', source: { kind: 'tool', callId: childCall.id }, content: [{ type: 'text', text: 'MOBILE_AUDIT_READ_OK' }] }] }))
  assert.equal(childReply.at(-1).reason.kind, 'stop')
  assert.ok(!childReply.some(chunk => chunk.type === 'tool-call-delta'))
    // The one-shot B delegates on its initial marker; D never delegates, even with trigger text.
  const nestedRequest = scenarioRequest('演示多层子智能体')
  const nestedB = toolCall(await collect(adapter.stream(nestedRequest)))
  const bArgs = JSON.parse(nestedB.arguments)
  assert.equal(nestedB.name, 'subagent')
  assert.equal(bArgs.description, fixture.NESTED_PARENT_DESCRIPTION)
  assert.equal(bArgs.prompt.split('\n')[0], fixture.NESTED_PARENT_MARKER)
  const bRequest = scenarioRequest(bArgs.prompt)
  bRequest.messages[0].source = { kind: 'agent-message', form: 'relay' }
  bRequest.messages[0].content.unshift({ type: 'text', text: 'Agent lead sent a message: ' })
  const nestedD = toolCall(await collect(adapter.stream(bRequest)))
  const dArgs = JSON.parse(nestedD.arguments)
  assert.equal(nestedD.name, 'subagent')
  assert.equal(dArgs.description, fixture.NESTED_LEAF_DESCRIPTION)
  assert.notEqual(dArgs.description, bArgs.description)
  assert.equal(dArgs.prompt.split('\n')[0], fixture.NESTED_LEAF_MARKER)
  const dRequest = scenarioRequest(dArgs.prompt)
  const dRead = toolCall(await collect(adapter.stream(dRequest)))
  assert.equal(dRead.name, 'read')
  assert.equal(JSON.parse(dRead.arguments).file_path, fixtureFile)
  assert.equal(toolCall(await collect(adapter.stream(scenarioRequest(dArgs.prompt + '\n演示多层子智能体')))).name, 'read')
  const finishTask = async (request, call, text, isError = false) => {
    const chunks = await collect(adapter.stream({ ...request, messages: [...request.messages,
      { role: 'tool', source: { kind: 'tool', callId: call.id }, isError, content: [{ type: 'text', text }] }] }))
    assert.equal(chunks.at(-1).reason.kind, 'stop')
    assert.ok(!chunks.some(chunk => chunk.type === 'tool-call-delta'))
    return chunks.filter(chunk => chunk.type === 'text-delta').map(chunk => chunk.text).join('')
  }
  const dDone = await finishTask(dRequest, dRead, 'MOBILE_AUDIT_READ_OK')
  assert.ok(dDone.includes('MOBILE_AUDIT_NESTED_D_COMPLETE'))
  const activation = JSON.stringify({ kind: 'activation', name: 'agent-1' })
  const awaiting = await finishTask(bRequest, nestedD, activation)
  assert.ok(!awaiting.includes('MOBILE_AUDIT_NESTED_B_NOT_COMPLETE'))
  const settled = async (request, call, text) => {
    const chunks = await collect(adapter.stream({ ...request, messages: [...request.messages,
      { role: 'tool', source: { kind: 'tool', callId: call.id }, content: [{ type: 'text', text: activation }] },
      { role: 'user', source: { kind: 'subagent-settled', stopReason: 'stop' }, content: [{ type: 'text', text }] }] }))
    return chunks.filter(chunk => chunk.type === 'text-delta').map(chunk => chunk.text).join('')
  }
  const bDone = await settled(bRequest, nestedD, dDone)
  assert.ok(bDone.includes('MOBILE_AUDIT_NESTED_B_COMPLETE'))
  const aDone = await settled(nestedRequest, nestedB, bDone)
  assert.ok(aDone.includes('MOBILE_AUDIT_NESTED_ROOT_COMPLETE'))
  assert.ok((await finishTask(dRequest, dRead, 'read failed', true)).includes('MOBILE_AUDIT_NESTED_D_NOT_COMPLETE'))
  assert.ok((await finishTask(bRequest, nestedD, 'subagent failed', true)).includes('MOBILE_AUDIT_NESTED_B_NOT_COMPLETE'))
  assert.ok((await finishTask(nestedRequest, nestedB, 'MOBILE_AUDIT_NESTED_B_COMPLETE', true)).includes('MOBILE_AUDIT_NESTED_ROOT_NOT_COMPLETE'))
  const questionRequest = scenarioRequest('演示提问')
  const questionCall = toolCall(await collect(adapter.stream(questionRequest)))
  assert.equal(questionCall.name, 'ask_user_question')
  const questionArgs = JSON.parse(questionCall.arguments)
  assert.equal(questionArgs.questions[0].options.length, 2)
  // Only this local smoke uses a deterministic answerer; the shipped overlay retains the real UI.
  for (const name of ['@deepseek-ai/dsh-agent', '@deepseek-ai/dsh-system-prompt', '@deepseek-ai/dsh-tools', '@deepseek-ai/dsh-user-questions']) {
    const module = await import(pathToFileURL(require.resolve(name)).href)
    await ctx.plugin(module.default)
  }
  const askPlugin = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-tool-ask-user')).href)
  await ctx.plugin(askPlugin)
  const removeAnswerer = ctx.on('user-questions/request', async request => ({
    answers: [{ id: request.questions[0].id, selected: ['检查子智能体'] }],
  }))
  const executor = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-tool-registry-native')).href)
  await ctx.plugin(executor)
  const batch = await ctx.tools.execute({ calls: [questionCall], signal: new AbortController().signal })
  assert.equal(batch.results.length, 1)
  assert.equal(batch.results[0].callId, questionCall.id)
  const questionResult = batch.results[0].result
  assert.equal(questionResult.isError, false)
  const confirmation = await collect(adapter.stream({ ...questionRequest, messages: [...questionRequest.messages,
    { role: 'tool', source: { kind: 'tool', callId: questionCall.id }, content: questionResult.content }] }))
  const confirmationText = confirmation.filter(chunk => chunk.type === 'text-delta').map(chunk => chunk.text).join('')
  assert.ok(confirmationText.includes('检查子智能体'))
  assert.ok(confirmationText.includes('MOBILE_AUDIT_QUESTION_COMPLETE'))
  removeAnswerer()
  // Inspect generated calls and supplied result branches only; do not launch a process.
  const backgroundRequest = scenarioRequest('演示后台任务')
  const backgroundCall = toolCall(await collect(adapter.stream(backgroundRequest)))
  assert.equal(backgroundCall.name, 'bash')
  assert.deepEqual(JSON.parse(backgroundCall.arguments), {
    command: 'node -e "setTimeout(() => console.log(\'MOBILE_AUDIT_BACKGROUND_DONE\'), 20000)"',
    description: '演示本地后台任务固定标记',
    workdir: fileURLToPath(new URL('./workspace', import.meta.url)),
    run_in_background: true,
  })
  for (const [text, isError, expected] of [
    ['started background job fixture-job-1', false, '本地后台测试已提交，尚未完成'],
    ['background jobs unavailable', true, '后台测试未确认提交'],
  ]) {
    const response = await collect(adapter.stream({ ...backgroundRequest, messages: [...backgroundRequest.messages,
      { role: 'tool', source: { kind: 'tool', callId: backgroundCall.id }, isError, content: [{ type: 'text', text }] }] }))
    const reply = response.filter(chunk => chunk.type === 'text-delta').map(chunk => chunk.text).join('')
    assert.ok(reply.includes(expected))
    assert.ok(!reply.includes('已完成'))
    assert.ok(!response.some(chunk => chunk.type === 'tool-call-delta'))
    assert.equal(response.at(-1).reason.kind, 'stop')
  }
  const approvalRequest = scenarioRequest('演示审批')
  const approvalCall = toolCall(await collect(adapter.stream(approvalRequest)))
  assert.equal(approvalCall.name, 'bash')
  const approvalArgs = JSON.parse(approvalCall.arguments)
  assert.equal(approvalArgs.command, "printf 'MOBILE_AUDIT_APPROVAL_OK\\n'")
  assert.equal(approvalArgs.workdir, fileURLToPath(new URL('./workspace', import.meta.url)))
  assert.equal(approvalArgs.sandbox_permissions, 'workspace-write')
  assert.equal(approvalArgs.justification, '验证移动端审批交互')
  const { validateEscalationArgs } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-sandbox')).href)
  validateEscalationArgs(approvalArgs.sandbox_permissions, approvalArgs.justification)
  // Exercise only adapter result branches; never execute or answer an actual approval here.
  for (const [text, isError, marker] of [
    ['MOBILE_AUDIT_APPROVAL_OK\n', false, 'MOBILE_AUDIT_APPROVAL_COMPLETE'],
    ['approval denied', true, 'MOBILE_AUDIT_APPROVAL_NOT_RUN'],
    ['MOBILE_AUDIT_APPROVAL_OK\n[exit code: 1]', false, 'MOBILE_AUDIT_APPROVAL_NOT_RUN'],
    ['MOBILE_AUDIT_APPROVAL_OK\n[timed out after 100ms]', false, 'MOBILE_AUDIT_APPROVAL_NOT_RUN'],
    ['MOBILE_AUDIT_APPROVAL_OK\n[killed by signal: SIGTERM]', false, 'MOBILE_AUDIT_APPROVAL_NOT_RUN'],
    ['MOBILE_AUDIT_APPROVAL_OK\n', true, 'MOBILE_AUDIT_APPROVAL_NOT_RUN'],
  ]) {
    const response = await collect(adapter.stream({ ...approvalRequest, messages: [...approvalRequest.messages,
      { role: 'tool', source: { kind: 'tool', callId: approvalCall.id }, isError, content: [{ type: 'text', text }] }] }))
    assert.equal(response.at(-1).reason.kind, 'stop')
    assert.ok(response.filter(chunk => chunk.type === 'text-delta').map(chunk => chunk.text).join('').includes(marker))
    assert.ok(!response.some(chunk => chunk.type === 'tool-call-delta'))
  }
  await fiber.dispose()
  assert.deepEqual(ctx.llm.listProviders(), [])
  console.log(JSON.stringify({ registered: true, dispose: true, twoSessionIsolation: true, cancellation: true, replyCharacters: fixture.REPLY.length, tool: call.name, childRecursionGuard: true, finiteNestedDelegation: true, fixtureMaxDepth: 2, shippedCapacityPreserved: true, standardPresetPreserved: true, nestedCompletionChain: true, nestedFailureStops: true, officialQuestionTool: true, questionConfirmation: true, approvalArguments: true, approvalResultBranches: true, dailyReading: true, extendedModelName: true, syntheticStatistics: true, backgroundArguments: true, backgroundReplyBranches: true }))
} finally {
  await ctx.fiber.dispose()
}
