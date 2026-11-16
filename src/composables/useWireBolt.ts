import { computed, onWatcherCleanup, ref, watch } from 'vue'

type Point = [x: number, y: number]

const STEP = 4
const AMPLITUDE = 3
const FLICKER_MS = 70

function jag(points: Point[]) {
  const out: Point[] = [points[0]!]

  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]!
    const [x1, y1] = points[i]!
    const length = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(1, Math.round(length / STEP))

    for (let s = 1; s < steps; s++) {
      const t = s / steps
      const offset = (Math.random() * 2 - 1) * AMPLITUDE

      out.push([x0 + (x1 - x0) * t - ((y1 - y0) / length) * offset, y0 + (y1 - y0) * t + ((x1 - x0) / length) * offset])
    }

    out.push([x1, y1])
  }

  return out.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
}

// En táctil el tap dispara un hover falso que se queda pegado
const isHover = (event: PointerEvent) => event.pointerType !== 'touch'

export function useWireBolt(button: () => HTMLElement | null, routes: () => Point[][]) {
  const overButton = ref(false)
  const overWire = ref(false)
  const focused = ref(false)
  const shorted = computed(() => overButton.value || overWire.value || focused.value)
  const bolts = ref<string[]>([])

  watch(button, (element) => {
    if (!element) return

    const enter = (event: PointerEvent) => (overButton.value = isHover(event))
    const leave = () => (overButton.value = false)
    const focus = () => (focused.value = element.matches(':focus-visible'))
    const blur = () => (focused.value = false)

    const controller = new AbortController()
    const { signal } = controller

    element.addEventListener('pointerenter', enter, { signal })
    element.addEventListener('pointerleave', leave, { signal })
    element.addEventListener('focus', focus, { signal })
    element.addEventListener('blur', blur, { signal })
    onWatcherCleanup(() => {
      controller.abort()
      overButton.value = false
      focused.value = false
    })
  }, { immediate: true })

  watch(shorted, (on) => {
    if (!on) return

    const draw = () => (bolts.value = routes().map(jag))

    draw()

    // Con movimiento reducido el rayo se queda quieto: sin parpadeo
    const timer = matchMedia('(prefers-reduced-motion: reduce)').matches ? undefined : setInterval(draw, FLICKER_MS)

    onWatcherCleanup(() => {
      clearInterval(timer)
      bolts.value = []
    })
  })

  return {
    bolts,
    wireEnter: (event: PointerEvent) => (overWire.value = isHover(event)),
    wireLeave: () => (overWire.value = false),
  }
}
