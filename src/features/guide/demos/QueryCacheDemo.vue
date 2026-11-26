<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import BaseButton from '../../../components/ui/BaseButton.vue'

// Tiempos recortados para poder verlo; los valores por defecto son 0 y 5 minutos
const STALE_MS = 3000
const GC_MS = 8000
const RED_MS = 700

const ahora = ref(Date.now())
const montado = ref(false)
const pedidoEn = ref<number>()
const invalidada = ref(false)
const inactivaDesde = ref<number>()
const fetching = ref(false)
const peticiones = ref(0)
let peticion: number | undefined

const reloj = window.setInterval(() => {
  ahora.value = Date.now()

  if (inactivaDesde.value !== undefined && ahora.value - inactivaDesde.value >= GC_MS) {
    pedidoEn.value = undefined
    inactivaDesde.value = undefined
  }
}, 250)

const hayDato = computed(() => pedidoEn.value !== undefined)

const fresca = computed(
  () => hayDato.value && !invalidada.value && ahora.value - pedidoEn.value! < STALE_MS,
)

const estado = computed(() => {
  if (!hayDato.value) return fetching.value ? 'Cargando por primera vez' : 'No hay nada en caché'

  if (fetching.value) return 'Caducada, pidiendo otra vez por detrás'

  if (!montado.value) return fresca.value ? 'Inactiva y fresca' : 'Inactiva y caducada'

  return fresca.value ? 'Fresca' : 'Caducada'
})

const segundos = (ms: number) => Math.max(0, Math.ceil(ms / 1000))

const detalle = computed(() => {
  const partes: string[] = []

  if (fresca.value) partes.push(`Caduca en ${segundos(STALE_MS - (ahora.value - pedidoEn.value!))} s.`)

  if (inactivaDesde.value !== undefined)
    partes.push(`Se borra en ${segundos(GC_MS - (ahora.value - inactivaDesde.value))} s.`)

  return partes.join(' ')
})

function pedir() {
  if (fetching.value) return
  fetching.value = true
  peticiones.value++
  peticion = window.setTimeout(() => {
    fetching.value = false
    pedidoEn.value = Date.now()
    invalidada.value = false
  }, RED_MS)
}

function alternar() {
  montado.value = !montado.value

  if (!montado.value) {
    inactivaDesde.value = Date.now()

    return
  }

  inactivaDesde.value = undefined

  if (!fresca.value) pedir()
}

function volverALaPestana() {
  if (montado.value && !fresca.value) pedir()
}

function invalidar() {
  invalidada.value = true

  if (!montado.value) return

  // Como invalidateQueries: una petición en curso se cancela y se lanza otra
  clearTimeout(peticion)
  fetching.value = false
  pedir()
}

onUnmounted(() => {
  clearInterval(reloj)
  clearTimeout(peticion)
})
</script>

<template>
  <div :class="$style.row">
    <BaseButton size="sm" :variant="montado ? 'brand' : 'alt'" @click="alternar">
      {{ montado ? 'Desmontar el componente' : 'Montar el componente' }}
    </BaseButton>
    <BaseButton size="sm" variant="alt" :disabled="!montado" @click="volverALaPestana">
      Volver a la pestaña
    </BaseButton>
    <BaseButton size="sm" variant="alt" :disabled="!hayDato" @click="invalidar">
      Invalidar
    </BaseButton>
  </div>

  <dl :class="$style.out">
    <div>
      <dt>Estado de <code>['usuario', 1]</code></dt>
      <dd :class="$style.state" aria-live="polite">{{ estado }}</dd>
    </div>
    <div>
      <dt>Componentes que la usan</dt>
      <dd>{{ montado ? 1 : 0 }}</dd>
    </div>
    <div>
      <dt>Peticiones al servidor</dt>
      <dd>{{ peticiones }}</dd>
    </div>
  </dl>
  <p :class="$style.timer">{{ detalle || '\u00a0' }}</p>
</template>

<style module>
.row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.out {
  display: grid;
  gap: var(--space-xs);
  margin: var(--space-md) 0 0;
  font-size: var(--font-size-label);
  color: var(--c-text-2);
}

.out div {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.out dt::after {
  content: ':';
}

.out dd {
  margin: 0;
  color: var(--c-text-1);
  font-variant-numeric: tabular-nums;
}

.out .state {
  font-weight: var(--font-weight-semibold);
}

.timer {
  margin: var(--space-xs) 0 0;
  font-size: var(--font-size-caption);
  color: var(--c-text-2);
  font-variant-numeric: tabular-nums;
}
</style>
