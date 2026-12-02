import { Texture } from 'pixi.js'

const cache = new Map<string, Texture>()

function painted(key: string, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): Texture {
  const existing = cache.get(key)
  if (existing) return existing
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  const texture = Texture.from(canvas)
  cache.set(key, texture)
  return texture
}

/** White radial falloff, for light, glow and sparks. Tint it. */
export function glowTexture(): Texture {
  return painted('glow', 256, 256, (ctx) => {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    gradient.addColorStop(0, 'rgba(255,255,255,1)')
    gradient.addColorStop(0.25, 'rgba(255,255,255,0.55)')
    gradient.addColorStop(0.6, 'rgba(255,255,255,0.12)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 256, 256)
  })
}

/** A blurred rounded rectangle for nine-slice halos behind buttons and cards. */
export function softRectTexture(): Texture {
  return painted('soft-rect', 192, 192, (ctx) => {
    ctx.filter = 'blur(22px)'
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.roundRect(56, 56, 80, 80, 24)
    ctx.fill()
  })
}

export const SOFT_RECT_BORDER = 80

/** Dark edges around the frame so the eye stays on the middle of the nave. */
export function vignetteTexture(): Texture {
  return painted('vignette', 960, 540, (ctx) => {
    const gradient = ctx.createRadialGradient(480, 250, 160, 480, 270, 620)
    gradient.addColorStop(0, 'rgba(4,4,10,0)')
    gradient.addColorStop(0.65, 'rgba(4,4,10,0.25)')
    gradient.addColorStop(1, 'rgba(4,4,10,0.85)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 960, 540)
  })
}

/** Soft drifting cloud, tiled behind the roster and over the nave floor. */
export function fogTexture(): Texture {
  return painted('fog', 512, 256, (ctx) => {
    let seed = 7
    const random = (): number => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let index = 0; index < 70; index += 1) {
      const x = random() * 512
      const y = 60 + random() * 150
      const radius = 40 + random() * 90
      const alpha = 0.05 + random() * 0.05
      for (const dx of [-512, 0, 512]) {
        const gradient = ctx.createRadialGradient(x + dx, y, 0, x + dx, y, radius)
        gradient.addColorStop(0, `rgba(190,200,255,${alpha})`)
        gradient.addColorStop(1, 'rgba(190,200,255,0)')
        ctx.fillStyle = gradient
        ctx.fillRect(x + dx - radius, y - radius, radius * 2, radius * 2)
      }
    }
  })
}

/** A vertical gradient strip from transparent to black, stretched for fades and bars. */
export function fadeTexture(): Texture {
  return painted('fade', 4, 256, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256)
    gradient.addColorStop(0, 'rgba(0,0,0,0)')
    gradient.addColorStop(1, 'rgba(0,0,0,1)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 4, 256)
  })
}
