<script setup lang="ts">
import CallOut from '../../../components/ui/CallOut.vue'
import CodeBlock from '../../../components/ui/CodeBlock.vue'
import DemoBox from '../../../components/ui/DemoBox.vue'
import DocTopic from '../../../components/ui/DocTopic.vue'
import * as s from '../content/snippets'
import QueryDemo from '../demos/QueryDemo.vue'
import StoreDemo from '../demos/StoreDemo.vue'
</script>

<template>
  <DocTopic id="pinia" title="Pinia">
    <p>
      La cabecera y el catálogo necesitan consultar el mismo carrito. Si lo guardas en un
      <strong>store</strong> de Pinia, ambos pueden acceder a él sin pasar props por todos
      los componentes que hay entre medias. Lo mismo vale para el usuario que ha iniciado sesión.
    </p>
    <p>
      Un store se escribe igual que un composable: <code>ref</code> para el estado,
      <code>computed</code> para los valores derivados (getters) y funciones para las
      acciones.
    </p>
    <CodeBlock :code="s.pinia" lang="js" />
    <p>
      La diferencia con un composable normal es que <code>useCarrito()</code> devuelve
      siempre <em>la misma</em> instancia, la llames desde donde la llames. Y aparece en Vue
      DevTools, donde puedes ver y editar su estado en vivo.
    </p>
    <CodeBlock :code="s.piniaUsage" />
    <DemoBox label="Dos componentes, un mismo carrito">
      <StoreDemo />
    </DemoBox>
    <p>
      En la demo, los dos componentes comparten un <code>ref</code> declarado fuera de ellos.
      Con un store de Pinia también puedes usar DevTools, SSR y plugins.
    </p>
    <CallOut type="info">
      <p>
        No todo va al store. Si un dato solo lo usa un componente (un formulario a medio
        rellenar, si un desplegable está abierto), déjalo en un <code>ref</code> local. Y lo
        que viene de una API lo lleva mejor TanStack Query, que es el siguiente tema.
      </p>
    </CallOut>
    <template #note>
      <CallOut>
        <p>
          Pinia es la nevera de un piso compartido. Cualquiera puede abrirla, ver lo que hay y
          meter o sacar cosas, y todos ven el mismo contenido. Lo que solo es tuyo, mejor en tu
          habitación (el estado local del componente).
        </p>
      </CallOut>
    </template>
  </DocTopic>

  <DocTopic id="tanstack-query" title="TanStack Query">
    <p>
      TanStack Query (antes Vue Query) guarda las respuestas de la API en caché y vuelve a
      pedir los datos cuando se quedan antiguos. También registra los errores y el estado de
      carga, y puede reintentar las peticiones que fallen.
    </p>
    <p>
      Le das dos cosas: una <strong>clave</strong> que identifica el dato y una
      <strong>función</strong> que lo pide. A cambio te devuelve el dato y su estado, todo
      reactivo.
    </p>
    <CodeBlock :code="s.queryBasic" />
    <p>TanStack Query usa esa clave para identificar cada petición.</p>
    <ul>
      <li>
        <strong>Guarda en caché</strong> cada respuesta. Si vuelves al usuario 1, lo ves al
        instante.
      </li>
      <li>
        <strong>Comparte</strong> la petición: si diez componentes piden
        <code>['usuario', 1]</code> a la vez, sale una sola.
      </li>
      <li>
        <strong>Refresca en segundo plano</strong> los datos caducados cuando se vuelven a
        usar (un componente nuevo los pide, vuelves a la pestaña…) mientras te sigue
        enseñando los antiguos. Por defecto <code>staleTime</code> vale 0: un dato caduca nada
        más llegar.
      </li>
    </ul>
    <p>
      No confundas <code>isPending</code> (todavía no hay un resultado correcto) con
      <code>isFetching</code> (hay una petición en marcha, aunque ya tengas algo que
      enseñar). Para el indicador de carga inicial usa <code>isLoading</code>: combina ambos
      estados y solo se activa mientras llega el primer resultado. Si falla un refresco, puede
      haber un error y seguir disponible el último dato correcto; enseña ambos.
    </p>
    <p>
      Para escribir (crear, editar, borrar) se usa <code>useMutation</code>. Después de
      guardar, invalidas las claves afectadas y se vuelven a pedir solas:
    </p>
    <CodeBlock :code="s.queryMutation" />
    <DemoBox label="Una caché de peticiones">
      <QueryDemo />
    </DemoBox>
    <p>
      La demo simula la red y la caché a mano para que veas cuándo se pide y cuándo no. Pide
      el usuario 1, luego el 2 y vuelve al 1. Después espera más de 5 segundos y vuelve otra
      vez al 1. Puedes forzar un fallo y reintentar; si ya había datos, se quedan visibles.
    </p>
    <CallOut type="info">
      <p>
        Guarda el carrito, las preferencias y los filtros de tu app en Pinia. TanStack Query
        guarda una copia de los datos del servidor, que pueden cambiar entre peticiones.
      </p>
    </CallOut>
    <template #note>
      <CallOut>
        <p>
          TanStack Query es ese compañero que apunta las respuestas. Si preguntas lo mismo dos
          veces, te contesta de memoria; si su apunte es de hace rato, te dice lo que sabía y,
          mientras, llama para confirmar. Y si alguien avisa de que algo ha cambiado (una
          mutación), tacha el apunte y vuelve a preguntar.
        </p>
      </CallOut>
    </template>
  </DocTopic>

  <DocTopic id="testing" title="Testing">
    <p>
      Probar un componente es montarlo, interactuar con él como lo haría una persona y
      comprobar lo que ves. <a href="https://vitest.dev" target="_blank" rel="noopener">Vitest</a>
      ejecuta los tests (comparte configuración con Vite) y
      <a href="https://test-utils.vuejs.org" target="_blank" rel="noopener">Vue Test Utils</a>
      monta los componentes. El asistente de <code>npm create vue</code> te lo deja montado si
      se lo pides.
    </p>
    <CodeBlock :code="s.testingInstall" lang="bash" />
    <CodeBlock :code="s.testingConfig" lang="js" />
    <p>
      En el test, pasa las props que necesita el componente y comprueba el DOM y los eventos
      que emite. Así puedes cambiar sus variables internas sin tener que reescribir el test.
    </p>
    <CodeBlock :code="s.testingSnippet" lang="js" />
    <ul>
      <li>
        <code>mount</code> monta el componente de verdad, con sus hijos, y te da un
        <code>wrapper</code>: por ahí buscas elementos, disparas eventos y miras qué ha pasado.
      </li>
      <li>
        <code>trigger()</code> y <code>setValue()</code> devuelven una promesa: hay que
        esperarla, porque el DOM se actualiza en el siguiente tick (lo viste en
        <a href="#next-tick">nextTick y el DOM</a>).
      </li>
      <li>
        <code>emitted()</code> te dice qué eventos ha emitido el componente y con qué
        argumentos.
      </li>
      <li>
        Si el componente pide datos a una API, simula la respuesta y usa
        <code>flushPromises()</code> para esperar a que se resuelva antes de comprobar nada.
      </li>
    </ul>
    <template #note>
      <CallOut>
        <p>
          La prueba de calidad de una fábrica: antes de que el producto salga, alguien lo
          enciende, aprieta los botones y mira si hace lo que dice la caja. No desmonta la
          máquina para ver si las piezas están bien colocadas; le da igual cómo esté hecha por
          dentro.
        </p>
      </CallOut>
    </template>
    <CallOut type="info">
      <p>
        Esta guía no ejecuta tests en el navegador, así que aquí no hay demo. Lo más rápido para
        verlo en acción es el ejemplo de <code>BotonLike</code> del tema de Props y eventos:
        copia el componente a un proyecto y pega el test.
      </p>
    </CallOut>
  </DocTopic>
</template>
