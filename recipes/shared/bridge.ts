import {
  allowed,
  capabilities,
  commandSchema,
  empty,
  receiptSchema,
  scopeKey,
  scopeSchema,
  snapshotSchema,
  type Capability,
  type CompanionCommand,
  type CommandReceipt,
  type RuntimeAdapter,
  type Scope,
  type Snapshot,
} from '../../packages/core/src/index'

type Action<K extends CompanionCommand['type']> = (
  command: Extract<CompanionCommand, { type: K }>,
  signal?: AbortSignal,
) => Promise<CommandReceipt>
/** Host extensions require authoritative command receipts and observable state. */
export type ExecutionHooks = {
  read?: () => Partial<Pick<Snapshot, 'runs' | 'agents' | 'tasks' | 'tools' | 'approvals' | 'artifacts'>>
  subscribe?: (changed: () => void) => () => void
  cancel?: Action<'cancelRun'>
  decide?: Action<'respondApproval'>
  resume?: Action<'resumeRun'>
}
type Source = {
  id: string
  read: () => Partial<Snapshot>
  subscribe: (changed: () => void, failed: () => void) => () => void
  check: () => boolean
  busy: () => boolean
  send: (text: string, key: string) => Promise<void>
}
type Listener = {
  publish: Parameters<RuntimeAdapter['subscribe']>[2]
  fail: Parameters<RuntimeAdapter['subscribe']>[3]
}

/** A projection only. The upstream SDK owns messages, tools and transport. */
export function bridge(scope: Scope, source: Source, host: ExecutionHooks = {}): RuntimeAdapter {
  const target = scopeSchema.parse(scope)
  const listeners = new Set<Listener>()
  const receipts = new Map<string, { body: string; receipt: Promise<CommandReceipt> }>()
  const streamId = crypto.randomUUID()
  let seq = 0,
    closed = false,
    active = false
  let detach: (() => void) | undefined
  const matches = (s: Scope) => !closed && source.check() && scopeKey(s) === scopeKey(target)
  function read() {
    if (!matches(target)) throw Error('Escopo do cliente mudou.')
    const supported: Capability[] = ['chat', 'streaming']
    const data = { ...empty(target), ...source.read(), ...host.read?.() }
    if (host.cancel) supported.push('cancel')
    if (host.decide) supported.push('approvals')
    if (host.resume) supported.push('resume')
    if (data.agents.length) supported.push('multiAgent')
    return snapshotSchema.parse({
      ...data,
      scope: target,
      cursor: String(seq),
      capabilities: capabilities(source.id, supported),
    })
  }
  function fail() {
    for (const sub of [...listeners]) sub.fail(Error('A conexão do provedor foi interrompida.'))
  }
  function changed() {
    if (!listeners.size) return
    try {
      seq++
      const snapshot = read()
      const event = {
        schemaVersion: 1 as const,
        scope: target,
        eventId: streamId + '-' + seq,
        streamId,
        sequence: seq,
        cursor: String(seq),
        timestamp: new Date().toISOString(),
        type: 'snapshot' as const,
        data: snapshot,
      }
      for (const sub of [...listeners]) sub.publish(event)
    } catch {
      fail()
    }
  }
  function release() {
    const prior = detach
    detach = undefined
    prior?.()
  }
  const deny = (
    commandId: string,
    code: Extract<CommandReceipt, { accepted: false }>['code'],
    message: string,
  ): CommandReceipt => ({ commandId, accepted: false, code, message })
  async function execute(c: CompanionCommand, signal?: AbortSignal): Promise<CommandReceipt> {
    const id = c.commandId
    if (!matches(c.scope) || signal?.aborted) return deny(id, 'offline', 'Sessão inativa.')
    try {
      const current = read()
      if (!allowed(current, c)) return deny(id, 'unsupported', 'Operação não habilitada.')
      if (c.type === 'sendMessage') {
        if (c.modelId || c.skillId || c.toolIds?.length || c.agentId || c.contextRefs?.length)
          return deny(id, 'unsupported', 'Destinatários e anexos exigem contrato próprio.')
        if (active || source.busy() || current.approvals.some((a) => a.status === 'pending'))
          return deny(id, 'conflict', 'Aguarde a resposta em curso.')
        active = true
        try {
          // Receipt means the SDK took the request. Completion comes from the stream.
          void source.send(c.text, id).then(
            () => {
              active = false
              changed()
            },
            () => {
              active = false
              fail()
            },
          )
        } catch (error) {
          active = false
          throw error
        }
        return { commandId: id, accepted: true }
      }
      let receipt: CommandReceipt
      if (
        c.type === 'cancelRun' &&
        host.cancel &&
        current.runs.some((r) => r.id === c.runId && ['queued', 'running', 'waiting'].includes(r.status))
      )
        receipt = await host.cancel(c, signal)
      else if (
        c.type === 'respondApproval' &&
        host.decide &&
        current.approvals.some((a) => a.id === c.approvalId && a.status === 'pending')
      )
        receipt = await host.decide(c, signal)
      else if (
        c.type === 'resumeRun' &&
        host.resume &&
        current.runs.some((r) => r.id === c.runId && r.status === 'waiting')
      )
        receipt = await host.resume(c, signal)
      else return deny(id, 'unsupported', 'O alvo não admite esta ação.')
      receipt = receiptSchema.parse(receipt)
      if (receipt.commandId !== id) throw Error('Recibo trocado.')
      changed()
      return receipt
    } catch {
      return deny(id, 'failed', 'O provedor não confirmou o pedido.')
    }
  }
  return {
    id: source.id,
    async getSnapshot(s, signal) {
      if (!matches(s) || signal?.aborted) throw Error('Escopo inválido.')
      return read()
    },
    subscribe(s, { signal }, publish, onError) {
      if (!matches(s)) throw Error('Escopo inválido.')
      if (signal.aborted) return () => {}
      const sub = { publish, fail: onError }
      const off = () => {
        signal.removeEventListener('abort', off)
        listeners.delete(sub)
        if (!listeners.size) release()
      }
      signal.addEventListener('abort', off, { once: true })
      listeners.add(sub)
      if (!detach) {
        try {
          const sdk = source.subscribe(changed, fail)
          detach = sdk
          const extra = host.subscribe?.(changed)
          detach = () => {
            sdk()
            extra?.()
          }
        } catch (error) {
          off()
          throw error
        }
      }
      // Read again after subscribing to close the snapshot/subscribe gap.
      changed()
      return off
    },
    async dispatch(raw, signal) {
      const parsed = commandSchema.safeParse(raw)
      if (!parsed.success) return deny(raw.commandId, 'invalid', 'Comando inválido.')
      const c = parsed.data
      if (!matches(c.scope)) return deny(c.commandId, 'forbidden', 'Escopo inválido.')
      if (signal?.aborted) return deny(c.commandId, 'offline', 'Assinatura encerrada.')
      const body = JSON.stringify(c)
      const previous = receipts.get(c.commandId)
      if (previous)
        return previous.body === body
          ? previous.receipt
          : deny(c.commandId, 'conflict', 'Identificador reutilizado com conteúdo diferente.')
      const receipt = Promise.resolve().then(() => execute(c, signal))
      receipts.set(c.commandId, { body, receipt })
      if (receipts.size > 1024) receipts.delete(receipts.keys().next().value!)
      return receipt
    },
    dispose() {
      closed = true
      release()
      listeners.clear()
      receipts.clear()
    },
  }
}
