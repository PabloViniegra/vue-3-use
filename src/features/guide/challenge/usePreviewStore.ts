import { compileFile, File as ReplFile, useStore, type ReplStore } from '@vue/repl'
import { computed, onWatcherCleanup, readonly, ref, shallowRef, useId, watch } from 'vue'
import vueUrl from 'vue/dist/vue.runtime.esm-browser.js?url'
// Como texto y no como URL: el servidor de desarrollo reescribiría su import de "vue" y cargaría un segundo Vue.
// Por ruta porque el campo exports de Pinia no expone dist/
import piniaSource from '../../../../node_modules/pinia/dist/pinia.esm-browser.prod.js?raw'

type Files = Record<string, string>

const piniaUrl = URL.createObjectURL(new Blob([piniaSource], { type: 'text/javascript' }))

const toPath = (name: string) => `src/${name}`

function describeError(error: string | Error): string {
  if (!(error instanceof Error)) return error

  // SAFETY: los errores del compilador de Vue, Babel y Sucrase incluyen `loc` opcional con línea y columna.
  const loc = (error as Error & { loc?: { start?: { line: number; column: number }; line?: number; column?: number } }).loc
  const point = loc?.start ?? (loc?.line !== undefined && loc.column !== undefined ? { line: loc.line, column: loc.column } : undefined)

  if (!point) return error.message

  const pos = `(${point.line}:${point.column})`

  return `${pos} ${error.message.replace(` ${pos}`, '')}`
}

function resolveLocalImport(raw: string, validPaths: ReadonlySet<string>) {
  if (!raw.startsWith('./')) return false

  const base = raw.replace(/^\.\/+/, 'src/')

  return validPaths.has(base) || validPaths.has(`${base}.ts`) || validPaths.has(`${base}.js`)
}

// compileFile no parsea .js ni comprueba rutas relativas: sin esto, Sandbox falla en la ventana padre sin aviso
function validateModule(store: ReplStore, draft: ReplFile, validPaths: ReadonlySet<string>) {
  if (!draft.compiled.js.trim()) return ''

  const ast = store.compiler.babelParse(draft.compiled.js, {
    sourceFilename: draft.filename,
    sourceType: 'module',
  })

  for (const node of ast.program.body) {
    if (
      node.type !== 'ImportDeclaration' &&
      node.type !== 'ExportNamedDeclaration' &&
      node.type !== 'ExportAllDeclaration'
    )
      continue

    const source = node.source?.value

    if (!source || (!source.startsWith('./') && !source.startsWith('../'))) continue

    if (!resolveLocalImport(source, validPaths)) return `no existe el archivo «${source}».`
  }

  return ''
}

export function usePreviewStore(filesGetter: () => Files, onCommit: () => void) {
  const initial = filesGetter()
  let candidateBatch: Files = initial
  // El compilador comparte la caché de tipos entre vistas y usa la ruta como clave.
  const compilerRoot = `/${useId()}/src/`
  const compilerPath = (name: string) => compilerRoot + name

  function readCandidate(path: string) {
    if (!path.startsWith(compilerRoot)) return

    const name = path.slice(compilerRoot.length)

    return Object.hasOwn(candidateBatch, name) ? candidateBatch[name] : undefined
  }

  const store = useStore({
    files: ref(
      Object.fromEntries(
        Object.entries(initial).map(([name, code]) => [toPath(name), new ReplFile(toPath(name), code)]),
      ),
    ),
    mainFile: ref(toPath(Object.keys(initial)[0] ?? 'App.vue')),
    // Vue y Pinia salen del propio sitio: el reto no depende de ningún CDN
    builtinImportMap: ref({
      imports: {
        vue: new URL(vueUrl, document.baseURI).href,
        pinia: piniaUrl,
      },
    }),
    sfcOptions: ref({
      script: {
        fs: {
          fileExists(file: string) {
            return readCandidate(file) !== undefined
          },
          readFile: readCandidate,
        },
      },
    }),
    // El sandbox carga siempre un polyfill de import maps desde un CDN; los navegadores actuales no lo necesitan
    resourceLinks: ref({ esModuleShims: 'data:text/javascript,' }),
  })

  const errors = shallowRef<Files>({})
  const isReady = shallowRef(false)

  const compileError = computed(() => {
    const failed = Object.entries(errors.value).find(([, message]) => message)

    return failed ? `${failed[0]}: ${failed[1]}` : ''
  })

  watch(
    filesGetter,
    async (current) => {
      let stale = false
      onWatcherCleanup(() => (stale = true))

      const ready: [ReplFile, ReplFile][] = []
      const found: Files = {}
      const validPaths = new Set(Object.keys(current).map(toPath))
      candidateBatch = current

      for (const name of Object.keys(current)) store.compiler.invalidateTypeCache(compilerPath(name))

      for (const [name, code] of Object.entries(current)) {
        const file = store.files[toPath(name)]

        if (!file) continue

        if (!code.trim()) {
          found[name] = 'el archivo está vacío.'
          continue
        }

        const draft = new ReplFile(compilerPath(name), code)

        try {
          const [error] = await compileFile(store, draft)

          if (stale) return

          const issue = error ? describeError(error) : validateModule(store, draft, validPaths)
          found[name] = issue

          if (!issue) ready.push([file, draft])
        } catch (error) {
          found[name] = error instanceof Error ? describeError(error) : String(error)
        }
      }

      if (stale) return

      errors.value = { ...errors.value, ...found }

      // Se compila en copias y se aplica todo a la vez: si algún archivo falla, la vista conserva la última versión íntegra
      if (Object.values(found).some(Boolean) || !ready.length) return

      onCommit()

      for (const [file, draft] of ready) {
        file.code = draft.code
        file.compiled = draft.compiled
      }

      isReady.value = true
    },
    { immediate: true },
  )

  return { store, compileError, isReady: readonly(isReady) }
}
