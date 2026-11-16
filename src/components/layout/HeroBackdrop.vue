<script setup lang="ts">
// Cada nivel de la guía abre más el fondo: 0 = cero, 1 = algo, 2 = bastante
defineProps<{ step: number }>()
</script>

<template>
  <div :class="$style.root" :style="{ '--step': step }" aria-hidden="true">
    <div :class="$style.glow" />
  </div>
</template>

<style module>
.root {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/* El halo nace detrás del panel de código, que es lo que hace cambiar la página */
.glow {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 45% 55% at 72% 50%, var(--c-brand-soft), transparent);
  scale: calc(1 + var(--step) * 0.2);
  transition: scale var(--duration-base) var(--ease-out);
}

@media (max-width: 960px) {
  .glow {
    background: radial-gradient(ellipse 80% 40% at 50% 70%, var(--c-brand-soft), transparent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .glow {
    transition: none;
  }
}
</style>
