import { computed, onMounted, onScopeDispose, onUnmounted, readonly, shallowRef } from 'vue'

type Files = Record<string, string>

export function useChallengeFiles(id: string, starter: Files) {
  const names = Object.keys(starter)
  const keyOf = (name: string) => `vue3-guia-${id}:${name}`
  const legacyStore = id === 'reto-ecosistema' ? keyOf('favoritos.js') : undefined
  const storageBlocked = shallowRef(false)
  const dirty = new Set<string>()
  let timer: ReturnType<typeof setTimeout> | undefined

  function readSaved(name: string) {
    try {
      const saved = localStorage.getItem(keyOf(name))

      if (!legacyStore) return saved

      const renamedStore = name === 'favoritos.ts'
      const previous = renamedStore ? saved ?? localStorage.getItem(legacyStore) : saved
      const migrated = previous?.replace(/(\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])\.\/favoritos\.js\2/g, '$1$2./favoritos.ts$2')

      if (migrated !== undefined && migrated !== saved) dirty.add(name)

      return migrated ?? null
    } catch {
      storageBlocked.value = true

      return null
    }
  }

  const files = shallowRef<Files>(
    Object.fromEntries(names.map((name) => [name, readSaved(name) ?? starter[name] ?? ''])),
  )

  // Lo que se compila: va por detrás de lo escrito para no remontar la vista previa en cada tecla
  const settled = shallowRef<Files>(files.value)
  const isPristine = computed(() => names.every((name) => files.value[name] === starter[name]))

  function persist() {
    if (!dirty.size) return

    try {
      for (const name of dirty) {
        if (files.value[name] === starter[name]) localStorage.removeItem(keyOf(name))
        else localStorage.setItem(keyOf(name), files.value[name] ?? '')

        if (legacyStore && name === 'favoritos.ts') localStorage.removeItem(legacyStore)
      }

      dirty.clear()
      storageBlocked.value = false
    } catch {
      storageBlocked.value = true
    }
  }

  function updateFile(name: string, code: string) {
    if (!Object.hasOwn(starter, name) || files.value[name] === code) return

    files.value = { ...files.value, [name]: code }
    dirty.add(name)
    clearTimeout(timer)
    timer = setTimeout(() => {
      persist()
      settled.value = files.value
    }, 400)
  }

  function reset() {
    clearTimeout(timer)

    for (const name of names) dirty.add(name)

    files.value = { ...starter }
    settled.value = files.value
    persist()
  }

  function beforeUnload(event: BeforeUnloadEvent) {
    persist()

    if (dirty.size && !isPristine.value) {
      event.preventDefault()
      event.returnValue = ''
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'hidden') persist()
  }

  onScopeDispose(() => clearTimeout(timer))

  onMounted(() => {
    persist()
    window.addEventListener('beforeunload', beforeUnload)
    window.addEventListener('pagehide', persist)
    document.addEventListener('visibilitychange', onVisibilityChange)
  })

  onUnmounted(() => {
    persist()
    window.removeEventListener('beforeunload', beforeUnload)
    window.removeEventListener('pagehide', persist)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })

  return {
    files: readonly(files),
    settled: readonly(settled),
    isPristine,
    storageBlocked: readonly(storageBlocked),
    updateFile,
    reset,
  }
}
