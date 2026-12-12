let context:AudioContext|undefined
let enabled = true
export function mute(off:boolean) {
  enabled = !off
  if(off) { void context?.close(); context=undefined }
}

export function play(effect:'shuffle'|'draw'|'turn'|'coin'|'complete') {
  if(!enabled || !window.AudioContext) return
  const ctx = context ??= new AudioContext()
  if(ctx.state==='suspended') void ctx.resume()
  const start = ctx.currentTime
  if(effect==='shuffle') {
    const noise = ctx.createBuffer(1,Math.floor(ctx.sampleRate*.14),ctx.sampleRate)
    const samples = noise.getChannelData(0)
    const rand = crypto.getRandomValues(new Uint8Array(samples.length))
    samples.forEach((_,i)=>{samples[i]=(rand[i]-128)/128})
    for(let i=0;i<6;i++) {
      const n = ctx.createBufferSource(), gain=ctx.createGain(), f=ctx.createBiquadFilter()
      n.buffer=noise; f.type='bandpass'; f.frequency.value=1500+170*i
      const t=start+i*.095
      gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(.065,t+.03).exponentialRampToValueAtTime(.0001,t+.135)
      n.connect(f).connect(gain).connect(ctx.destination)
      n.start(t)
    }
    return
  }
  const frequencies = {draw:[660,988],turn:[880,1320],coin:[1350,2164,2580,1710],complete:[523.25,659.25,784,1046.5]}[effect]
  frequencies.forEach((hz,i)=>{
    const osc=ctx.createOscillator(), gain=ctx.createGain()
    const t = start + i*(effect==='complete'?.14:.035)
    const duration = effect==='complete' ? 1.18 : effect==='coin' ? .36 : .24
    osc.frequency.value=hz
    gain.gain.setValueAtTime(0,t).linearRampToValueAtTime(.044/(1+i*.3),t+.009).exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t); osc.stop(t+duration)
  })
}
