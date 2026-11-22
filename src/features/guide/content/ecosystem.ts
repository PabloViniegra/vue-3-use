export interface EcosystemItem {
  name: string
  href: string
  text: string
}

export const ecosystem: EcosystemItem[] = [
  {
    name: 'Vue Router',
    href: 'https://router.vuejs.org',
    text: 'Rutas, navegación y carga perezosa de páginas.',
  },
  {
    name: 'Pinia',
    href: 'https://pinia.vuejs.org',
    text: 'Estado global. El sucesor oficial de Vuex.',
  },
  {
    name: 'TanStack Query',
    href: 'https://tanstack.com/query/latest/docs/framework/vue/overview',
    text: 'Pedir datos al servidor con caché, reintentos y estados de carga.',
  },
  {
    name: 'Vite',
    href: 'https://vite.dev',
    text: 'Servidor de desarrollo y herramienta de build de esta guía.',
  },
  {
    name: 'Vitest',
    href: 'https://vitest.dev',
    text: 'Ejecutor de tests que puede compartir la configuración de Vite.',
  },
  {
    name: 'Vue Test Utils',
    href: 'https://test-utils.vuejs.org',
    text: 'Montar componentes y comprobar su DOM y sus eventos.',
  },
  {
    name: 'Nuxt',
    href: 'https://nuxt.com',
    text: 'Framework sobre Vue con renderizado en servidor y rutas por archivos.',
  },
  {
    name: 'Vue DevTools',
    href: 'https://devtools.vuejs.org',
    text: 'Inspecciona componentes, estado y eventos desde el navegador.',
  },
]
