import type { VoiceAdapter, VoiceState } from '@companion-kit/core'

type LevelListener = (level: number) => void
export type MeteredVoiceAdapter = VoiceAdapter & {
  readonly inputName?: string
  subscribeLevel: (listener: LevelListener) => () => void
}

function stop(input?: MediaStream) {
  input?.getTracks().forEach((track) => track.stop())
}

// Map the useful range of a speech signal to the display. A short release
// softens syllable gaps without letting silence or a muted track look active.
function speechLevel(samples: Float32Array, previous: number) {
  let power = 0
  for (const sample of samples) power += sample * sample
  const db = 10 * Math.log10(power / samples.length)
  const target = Number.isFinite(db) ? Math.min(1, Math.max(0, (db + 60) / 52)) : 0
  const envelope = target > previous ? target : 0.55 * previous + 0.45 * target
  return envelope < 0.01 ? 0 : envelope
}

/** Local microphone meter. Call connect from a consent gesture and use one
 * instance per session. The optional consumer borrows the track until null.
 * The adapter itself never stores, plays or transmits the input. */
export function createLocalVoiceAdapter(options?: {
  onStream?: (stream: MediaStream | null) => void
}): MeteredVoiceAdapter {
  const states = new Set<(state: VoiceState) => void>()
  const meters = new Set<LevelListener>()
  let state: VoiceState = { status: 'off' }
  let level = 0
  let active: AbortController | undefined
  let stream: MediaStream | undefined
  let frame: number | undefined
  let read: FrameRequestCallback | undefined

  function emit(status: VoiceState['status']) {
    state = { status }
    states.forEach((listener) => listener(state))
  }
  function measure(next: number) {
    level = next
    meters.forEach((listener) => listener(next))
  }
  function schedule() {
    if (state.status === 'listening' && read && meters.size) {
      if (frame === undefined) frame = requestAnimationFrame(read)
    } else {
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      level = 0
    }
  }
  function close(status: 'off' | 'error') {
    const current = active
    active = undefined
    read = undefined
    stream = undefined
    schedule()
    current?.abort()
    measure(0)
    if (state.status !== status) emit(status)
  }
  function supported() {
    return (
      typeof navigator !== 'undefined' &&
      !!navigator.mediaDevices?.getUserMedia &&
      typeof AudioContext !== 'undefined'
    )
  }
  return {
    id: 'companion-local-microphone',
    get inputName() {
      return stream?.getAudioTracks()[0]?.label
    },
    async capabilities() {
      return {
        voice: {
          support: supported() ? 'supported' : 'unsupported',
          source: 'Web Audio',
          reason: 'Medição local do microfone. Sem envio, transcrição ou síntese de voz.',
        },
      }
    },
    subscribe(listener) {
      states.add(listener)
      listener(state)
      return () => {
        states.delete(listener)
      }
    },
    subscribeLevel(listener) {
      meters.add(listener)
      listener(level)
      schedule()
      return () => {
        meters.delete(listener)
        schedule()
      }
    },
    async connect(scope, signal) {
      if (!scope.sessionId || !supported()) throw new Error('Captura local indisponível.')
      if (signal?.aborted) throw new DOMException('Operação cancelada', 'AbortError')
      if (active) throw new Error('Este microfone já está em uso.')
      const session = (active = new AbortController())
      const lifetime = session.signal
      const end = () => close('off')
      const fail = () => close('error')
      let ctx: AudioContext | undefined
      let input: MediaStream | undefined
      let source: MediaStreamAudioSourceNode | undefined
      let shared = false
      // Browsers need not settle getUserMedia if a permission prompt is ignored.
      // End the calling UI's wait immediately and dispose any later grant.
      const cancelled = new Promise<void>((resolve) => {
        lifetime.addEventListener(
          'abort',
          () => {
            signal?.removeEventListener('abort', end)
            try {
              if (shared) options?.onStream?.(null)
            } finally {
              stop(input)
              source?.disconnect()
              if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
              resolve()
            }
          },
          { once: true },
        )
      })
      signal?.addEventListener('abort', end, { once: true })
      emit('connecting')
      if (lifetime.aborted) return
      try {
        ctx = new AudioContext()
        const running = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve()
        const capture = navigator.mediaDevices.getUserMedia({ audio: true, video: false }).then((next) => {
          if (lifetime.aborted) {
            stop(next)
            return
          }
          input = next
          const track = next.getAudioTracks()[0]
          if (!track || track.readyState === 'ended') throw new Error('Microfone desconectado.')
          track.addEventListener('ended', fail, { signal: lifetime })
          track.addEventListener('mute', () => measure(0), { signal: lifetime })
          return next
        })
        const result = await Promise.race([Promise.all([running, capture]), cancelled])
        if (lifetime.aborted || !result?.[1]) return
        const media = result[1]
        if (ctx.state !== 'running') throw new Error('Entrada de áudio suspensa.')
        const device = ctx
        ctx.addEventListener(
          'statechange',
          () => {
            if (device.state !== 'running') fail()
          },
          { signal: lifetime },
        )
        const probe = ctx.createAnalyser()
        probe.fftSize = 2048
        source = ctx.createMediaStreamSource(media)
        source.connect(probe)
        const samples = new Float32Array(probe.fftSize)
        const track = media.getAudioTracks()[0]
        let last = -Infinity
        read = (now) => {
          if (lifetime.aborted) return
          frame = undefined
          if (now - last >= 40 && state.status === 'listening' && meters.size) {
            probe.getFloatTimeDomainData(samples)
            measure(track.muted ? 0 : speechLevel(samples, level))
            last = now
          }
          schedule()
        }
        stream = media
        shared = true
        options?.onStream?.(media)
        if (lifetime.aborted) return
        emit('listening')
        schedule()
      } catch (error) {
        if (lifetime.aborted) return
        fail()
        throw error
      }
    },
    async setMuted(muted) {
      if (!stream || !['listening', 'muted'].includes(state.status)) throw new Error('Microfone inativo.')
      stream.getAudioTracks().forEach((track) => {
        track.enabled = !muted
      })
      if (muted) measure(0)
      emit(muted ? 'muted' : 'listening')
      schedule()
    },
    async interrupt() {
      throw new Error('A captura local não reproduz fala.')
    },
    async disconnect() {
      close('off')
    },
  }
}
