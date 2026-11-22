# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **El autor**, que la usa para aprender Vue 3 y como chuleta propia.
- **Compañeros de trabajo** del autor, que la consultan para entender un concepto o
  repasarlo rápido. Nivel variable: desde quien no ha tocado Vue hasta quien ya lo usa.

## Product Purpose

Una guía de Vue 3 en castellano, de nivel básico a avanzado, que también sirve de chuleta. El lector debe poder encontrar un tema enseguida, repasarlo y explicarlo con sus palabras.

## Positioning

La guía reúne los temas en una página y los cuenta en castellano informal. Cada tema empieza con una explicación y código, incluye una demo cuando aporta algo y cierra con una analogía en «En la vida real». El autor y su equipo pueden usarla junto con la documentación oficial.

## Operating Context

- Lectura de principio a fin para aprender y consulta puntual saltando desde la sidebar.
- Se comparte con compañeros mediante un enlace público.

## Capabilities and Constraints

- SPA de una sola página, sin rutas ni backend. Debe seguir así.
- En este repo está configurado un workflow de publicación a GitHub Pages
  (`.github/workflows/pages.yml`). El dominio y el hosting efectivos no se verifican aquí.
- Solo castellano de España; no habrá traducciones.
- Cuatro niveles (Básico, Intermedio, Avanzado y Ecosistema) definidos en `src/features/guide/content/toc.ts`, que alimenta
  sidebar, hero y sección activa.
- Demos interactivas reales en `src/features/guide/demos/`.
- Un reto por nivel con playground real (editor, compilación y ejecución en el navegador) en
  `src/features/guide/challenge/`. Autoevaluación contra un resultado esperado, sin corrector.
- Stack fijado: Vue 3.5, Vite, TypeScript, pnpm. No se añaden dependencias sin preguntar.

## Brand Commitments

- **Proyecto no oficial de Vue.** Usa la identidad visual de vuejs.org, pero no debe
  parecer ni presentarse como documentación oficial.
- Voz: castellano de España, tuteando, informal y algo desenfadado pero técnicamente exacto.

## Evidence on Hand

- Contenido de los temas, snippets (`src/features/guide/content/snippets.ts`) y demos propias.
- No hay testimonios, métricas de uso ni avales. No se inventan.

## Product Principles

1. Si un chiste oscurece una explicación, prima la exactitud técnica.
2. Usa demos y analogías para que el lector pueda explicar el concepto con sus palabras.
3. Mantén una estructura fija y un enlace directo a cada tema.
4. Mantén toda la guía en una página y en un idioma. Añade solo las dependencias que hagan falta.

## Accessibility & Inclusion

WCAG AA medido (4.5:1 texto, 3:1 controles), teclado completo, foco visible y respeto a
`prefers-reduced-motion`.
