<script setup lang="ts">
import { Sandbox } from '@vue/repl'
import { computed, onMounted, onUnmounted, onWatcherCleanup, shallowRef, useTemplateRef, watch } from 'vue'
import { useTheme } from '../../../composables/useTheme'
import tokensCss from '../../../styles/tokens.css?raw'
import { usePreviewStore } from './usePreviewStore'

const { files, label } = defineProps<{ files: Record<string, string>; label: string }>()

const { isDark } = useTheme()
const runtimeMessage = shallowRef('')

const { store, compileError, isReady } = usePreviewStore(
  () => files,
  () => (runtimeMessage.value = ''),
)

const statusText = computed(() => {
  if (compileError.value) return `«${label}» no compila. El error está debajo de la vista.`

  return runtimeMessage.value ? `«${label}» tiene un error o un aviso al ejecutarse. Está debajo de la vista.` : ''
})

// El iframe recibe los tokens tal cual y los resuelve con su propio color-scheme, que sigue al tema de la guía
const headHTML = `<style>
  ${tokensCss}
  html:root { color-scheme: light; }
  html.dark:root { color-scheme: dark; }
  body { margin: 0; padding: var(--space-md); color: var(--c-text-1); background: var(--c-bg); line-height: var(--line-height-body); }
  h1 { margin-top: 0; font-size: var(--font-size-title); }
  h2 { font-size: var(--font-size-body); }
  button, input { font: inherit; }
</style>`

const previewOptions = {
  headHTML,
  // Los avisos del sandbox no se pueden traducir ni adaptar: se pintan aquí a partir de sus mensajes
  showRuntimeError: false,
  showRuntimeWarning: false,
  customCode: {
    importCode: `import { createPinia } from 'pinia'`,
    useCode: 'app.use(createPinia())',
  },
}

// El sandbox crea el iframe sin título y lo recrea al recargar
const sandbox = useTemplateRef('sandbox')
const frame = () => sandbox.value?.container?.querySelector('iframe')

type SandboxValue = string | Error

type SandboxMessage =
  | { action: 'error' | 'unhandledrejection'; value: SandboxValue }
  | { action: 'console'; level: string; args?: SandboxValue[] | string }

const textOf = (value: SandboxValue) => (value instanceof Error ? value.message : String(value))

function onMessage({ source, data }: MessageEvent<SandboxMessage>) {
  if (!source || source !== frame()?.contentWindow) return

  if (data.action === 'error' || data.action === 'unhandledrejection') runtimeMessage.value = textOf(data.value)
  else if (data.action === 'console' && Array.isArray(data.args) && data.args.length) {
    const text = data.args.map(textOf).join(' ')

    if (data.level === 'error') runtimeMessage.value = text
    else if (data.level === 'warn' && text.includes('[Vue warn]')) runtimeMessage.value ||= text
  }
}

watch(
  () => sandbox.value?.container,
  (container) => {
    if (!container) return

    const setTitle = () => frame()?.setAttribute('title', label)

    setTitle()
    const observer = new MutationObserver(setTitle)
    observer.observe(container, { childList: true })
    onWatcherCleanup(() => observer.disconnect())
  },
)

onMounted(() => window.addEventListener('message', onMessage))

onUnmounted(() => window.removeEventListener('message', onMessage))
</script>

<template>
  <div :class="$style.root">
    <p :class="$style.label">{{ label }}</p>
    <div :class="$style.frame">
      <Sandbox
        v-if="isReady"
        ref="sandbox"
        :store="store"
        :auto-store-init="false"
        :theme="isDark ? 'dark' : 'light'"
        :clear-console="false"
        :preview-options="previewOptions"
      />
    </div>
    <pre v-if="compileError || runtimeMessage" :class="$style.error">{{ compileError || runtimeMessage }}</pre>
    <!-- Siempre montado y con un texto que solo cambia al aparecer o desaparecer el error, no a cada tecla -->
    <p class="visually-hidden" role="status">{{ statusText }}</p>
  </div>
</template>

<style module>
.root {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.label {
  margin: 0;
  padding: var(--space-xs) var(--bleed);
  font-family: var(--font-mono);
  font-size-adjust: var(--font-adjust-mono);
  font-size: var(--font-size-caption);
  font-weight: var(--font-weight-medium);
  color: var(--c-brand-text);
  background: var(--c-brand-soft);
  border-bottom: 1px solid var(--c-divider);
}

/* El iframe lo genera @vue/repl, que ya lo ajusta al 100 % de este marco */
.frame {
  height: var(--preview-height);
}

.frame :global(iframe) {
  display: block;
}

.error {
  margin: 0;
  padding: var(--space-xs) var(--bleed);
  border-top: 1px solid var(--c-divider);
  font-family: var(--font-mono);
  font-size-adjust: var(--font-adjust-mono);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-code);
  color: var(--c-warning-text);
  background: var(--c-warning-soft);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
