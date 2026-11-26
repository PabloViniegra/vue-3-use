<script setup lang="ts">
import CallOut from '../../../components/ui/CallOut.vue'
import CodeBlock from '../../../components/ui/CodeBlock.vue'
import DemoBox from '../../../components/ui/DemoBox.vue'
import DocTopic from '../../../components/ui/DocTopic.vue'
import * as s from '../content/snippets'
import QueryCacheDemo from '../demos/QueryCacheDemo.vue'

const docs = 'https://tanstack.com/query/latest/docs/framework/vue/guides'
</script>

<template>
  <DocTopic id="tanstack-query-cache" title="La caché de TanStack Query">
    <p>
      Si vienes de una caché HTTP o de Redis, buscarás un TTL: un tiempo tras el que el dato se
      borra. TanStack Query reparte ese trabajo entre dos relojes que miden cosas distintas.
    </p>
    <ul>
      <li>
        <code>staleTime</code> es el tiempo que un dato se considera fresco. Mientras lo es,
        cualquier componente que lo pida lo recibe de la caché y no sale ninguna petición.
        Cuando pasa, el dato caduca (<em>stale</em>), pero sigue ahí: se enseña igual y se
        vuelve a pedir en segundo plano en cuanto haya ocasión.
      </li>
      <li>
        <code>gcTime</code> es el tiempo que se guarda un dato que ningún componente está
        usando. Empieza a contar cuando se desmonta el último componente con esa clave, y si
        vuelve alguno antes, se para. Al acabar, el recolector de basura (de ahí lo de
        <em>gc</em>) borra la entrada. En la v4 se llamaba <code>cacheTime</code>, y la
        <a :href="`${docs}/migrating-to-v5`" target="_blank" rel="noopener">guía de migración a la v5</a> admite que
        casi todo el mundo lo entendía mal.
      </li>
    </ul>
    <p>
      Como son independientes, un dato puede estar fresco y sin nadie que lo use, o caducado y
      en pantalla. Fresca, caducada, inactiva y borrada: son los estados que verás en la demo.
    </p>
    <p>
      Por defecto, <code>staleTime</code> vale 0 y <code>gcTime</code> 5 minutos. Con 0, un
      dato caduca nada más llegar, así que TanStack Query lo vuelve a pedir por detrás cada vez
      que se monta otro componente con esa clave, cuando vuelves a la ventana y cuando se
      recupera la conexión. Además, si una petición falla, la reintenta 3 veces, esperando
      cada vez un poco más, antes de darte el error.
    </p>
    <p>
      Si la pestaña Network se te llena de peticiones repetidas, la
      <a :href="`${docs}/important-defaults`" target="_blank" rel="noopener">documentación</a> recomienda
      subir el <code>staleTime</code> antes que apagar esos disparadores
      (<code>refetchOnMount</code>, <code>refetchOnWindowFocus</code> y
      <code>refetchOnReconnect</code>). Puedes dar valores para toda la app al registrar el
      plugin y cambiarlos en cada consulta:
    </p>
    <CodeBlock :code="s.queryCacheConfig" lang="js" />
    <p>
      Con <code>staleTime: Infinity</code> el dato no caduca nunca por sí solo y solo se vuelve
      a pedir si lo invalidas. Para elegir un valor, piensa cuánto tiempo te da igual enseñar
      un dato algo viejo: el perfil de un usuario aguanta minutos y el stock de una tienda en
      rebajas, poco o nada. Al <code>gcTime</code> rara vez hace falta tocarlo.
    </p>
    <p>
      Con los valores por defecto, la vida de una clave como <code>['usuario', 1]</code> es así
      (lo cuenta con más detalle la <a :href="`${docs}/caching`" target="_blank" rel="noopener">guía de caché</a>):
    </p>
    <ol>
      <li>
        El primer componente que la usa no encuentra nada: se activa <code>isLoading</code>,
        se ejecuta la <code>queryFn</code> y la respuesta se guarda con esa clave.
      </li>
      <li>
        Si se monta otro componente con la misma clave, recibe el dato al instante. Como ya
        está caducado, sale otra petición por detrás, y cuando llega se actualizan los dos.
      </li>
      <li>Cuando se desmontan ambos, la entrada queda inactiva y arranca el <code>gcTime</code>.</li>
      <li>
        Si se vuelve a montar antes de 5 minutos, enseña lo guardado mientras lo pide de nuevo.
      </li>
      <li>Si pasan los 5 minutos sin que nadie la use, se borra y se vuelve al paso 1.</li>
    </ol>
    <DemoBox label="El ciclo de vida de una clave">
      <QueryCacheDemo />
    </DemoBox>
    <p>
      En la demo, el <code>staleTime</code> dura 3 segundos y el <code>gcTime</code>, 8.
      Monta el componente y deja que caduque: no se pide nada hasta que pulsas «Volver a la
      pestaña». Desmóntalo y vuelve a montarlo antes de que se borre, y luego déjalo
      desmontado hasta el final: al montarlo otra vez, carga desde cero.
    </p>
    <p>
      Después de una mutación puedes tocar la caché tú.
      <a :href="`${docs}/query-invalidation`" target="_blank" rel="noopener"><code>invalidateQueries</code></a> marca
      como caducadas las consultas cuya clave empieza por la que le pasas: con
      <code>['usuario']</code> caen <code>['usuario', 1]</code>, <code>['usuario', 2]</code>
      y el resto, salvo que añadas <code>exact: true</code>. Esa marca pasa por encima del
      <code>staleTime</code>, también de <code>Infinity</code>. Las consultas que están en pantalla se piden en el
      momento; las inactivas esperan a que alguien vuelva a usarlas.
    </p>
    <p>
      Si el servidor ya te devuelve el dato actualizado, te ahorras esa petición escribiéndolo
      con <code>setQueryData</code>
      (<a :href="`${docs}/updates-from-mutation-responses`" target="_blank" rel="noopener">actualizar con la respuesta de
      una mutación</a>). Pásale un objeto nuevo (o una función que recibe el
      anterior y devuelve otro): la documentación pide no modificar en el sitio lo que ya está
      en caché.
    </p>
    <CodeBlock :code="s.querySetData" lang="js" />
    <template #note>
      <CallOut>
        <p>
          Es la libreta de precios de un bar de pueblo. El dueño apunta lo que le cobra el
          proveedor y durante una semana lo da por bueno: si preguntas, contesta sin llamar
          (<code>staleTime</code>). Pasada la semana te dice el precio apuntado, pero coge el
          teléfono para confirmarlo. Y si un producto deja de pedirse, al cabo de un tiempo
          tacha la línea para que no se le llene la libreta (<code>gcTime</code>).
        </p>
      </CallOut>
    </template>
  </DocTopic>
</template>
