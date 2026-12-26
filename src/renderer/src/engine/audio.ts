type Effect = 'shuffle' | 'draw' | 'turn' | 'coin' | 'complete'

let context: AudioContext | undefined
let enabled = true

function release() {
  const current = context
  context = undefined
  try {
    if (current && current.state !== 'closed') void current.close().catch(() => {})
  } catch {
    // A failed device must never interrupt saving a preference or a result.
  }
}

export function mute(off: boolean) {
  enabled = !off
  if (off) release()
}

function shuffleSound(ctx: AudioContext) {
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .14), ctx.sampleRate)
  const samples = noise.getChannelData(0)
  const random = crypto.getRandomValues(new Uint8Array(samples.length))
  samples.forEach((_, index) => { samples[index] = (random[index] - 128) / 128 })
  for (let i = 0; i < 6; i++) {
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const filter = ctx.createBiquadFilter()
    source.buffer = noise
    filter.type = 'bandpass'
    filter.frequency.value = 1500 + 170 * i
    const time = ctx.currentTime + i * .095
    gain.gain.setValueAtTime(0, time).linearRampToValueAtTime(.065, time + .03)
      .exponentialRampToValueAtTime(.0001, time + .135)
    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start(time)
  }
}

const frequencies = {
  draw: [660, 988], turn: [880, 1320], coin: [1350, 2164, 2580, 1710], complete: [523.25, 659.25, 784, 1046.5]
}

function sound(ctx: AudioContext, effect: Effect) {
  if (effect === 'shuffle') return shuffleSound(ctx)
  const start = ctx.currentTime
  const duration = effect === 'complete' ? 1.18 : effect === 'coin' ? .36 : .24
  frequencies[effect].forEach((hz, index) => {
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    const time = start + index * (effect === 'complete' ? .14 : .035)
    oscillator.frequency.value = hz
    gain.gain.setValueAtTime(0, time).linearRampToValueAtTime(.044 / (1 + index * .3), time + .009)
      .exponentialRampToValueAtTime(.0001, time + duration)
    oscillator.connect(gain).connect(ctx.destination)
    oscillator.start(time)
    oscillator.stop(time + duration)
  })
}

export function play(effect: Effect) {
  if (!enabled || !window.AudioContext) return
  try {
    const ctx = context ??= new window.AudioContext()
    if (ctx.state === 'suspended') void ctx.resume().catch(() => { if (context === ctx) release() })
    sound(ctx, effect)
  } catch {
    // Some desktops have no usable audio device. Keep the reading fully usable.
    release()
  }
}
