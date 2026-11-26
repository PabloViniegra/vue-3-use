<script setup lang="ts">
import EcosystemData from './EcosystemData.vue'
import EcosystemQueryCache from './EcosystemQueryCache.vue'
import EcosystemRouting from './EcosystemRouting.vue'
import EcosystemTesting from './EcosystemTesting.vue'
</script>

<!-- Partido en varios archivos para que ningún archivo pase de 250 líneas -->
<template>
  <EcosystemRouting />
  <EcosystemData />
  <EcosystemQueryCache />
  <EcosystemTesting />
</template>
