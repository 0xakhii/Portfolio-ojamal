/** Returns a human-readable reason if this browser cannot run a demo that needs `requires`, else null. */
export function detectUnsupportedReason(requires: readonly string[], env: Record<string, any> = globalThis as any): string | null {
  const has = (r: string) => requires.includes(r)
  if (has('WebAssembly') || requires.length === 0) {
    try {
      if (typeof env.WebAssembly !== 'object') return 'This browser cannot run WebAssembly.'
    } catch {
      return 'This browser cannot run WebAssembly.'
    }
  }
  if (has('WebGL') || has('WebGL2')) {
    try {
      const c = env.document?.createElement?.('canvas')
      const ok = has('WebGL2') ? !!c?.getContext?.('webgl2') : !!(c?.getContext?.('webgl2') || c?.getContext?.('webgl'))
      if (!ok) return `This demo needs ${has('WebGL2') ? 'WebGL 2' : 'WebGL'}, which is unavailable here.`
    } catch {
      return 'This demo needs WebGL, which is unavailable here.'
    }
  }
  if (has('WebAudio') && !(env.AudioContext || env.webkitAudioContext)) return 'This demo needs Web Audio, which is unavailable here.'
  if (has('Gamepad') && typeof env.navigator?.getGamepads !== 'function') return 'This demo needs the Gamepad API, which is unavailable here.'
  return null
}
