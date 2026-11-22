import { levels, type LevelId } from './toc'

// El CTA lleva al primer tema del nivel
const firstTopic = (id: LevelId) => `#${levels.find((level) => level.id === id)?.topics[0]?.id ?? id}`

// Un valor del ref del hero por nivel; el orden marca cuánto se abre el fondo
export const heroCopy = {
  cero: {
    label: 'nunca lo has tocado',
    phrase: 'de cero',
    target: firstTopic('basico'),
    tagline:
      'Aprende Vue 3 en una sola página. Empieza por tu primer componente y practica con demos, ejemplos y retos.',
    cta: 'Empezar desde cero',
  },
  algo: {
    label: 'sabes lo básico',
    phrase: 'con base',
    target: firstTopic('intermedio'),
    tagline:
      'Si ya manejas las plantillas y los ref, aprende a comunicar componentes, reutilizar lógica y cargar datos de una API.',
    cta: 'Seguir por lo intermedio',
  },
  bastante: {
    label: 'ya lo usas',
    phrase: 'a fondo',
    target: firstTopic('avanzado'),
    tagline:
      'Mira cómo actualiza Vue el DOM, crea componentes con v-model propio y repasa rendimiento, TypeScript y accesibilidad.',
    cta: 'Llévame a lo avanzado',
  },
} satisfies Record<string, { label: string; phrase: string; target: string; tagline: string; cta: string }>
