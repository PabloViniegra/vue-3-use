import { expect, test, type Page } from '@playwright/test'
import { challenges } from '../src/features/guide/content/challenges.ts'

const all = Object.values(challenges)

async function open(page: Page, id: string) {
  const section = page.locator(`#${id}`)

  await section.getByRole('button', { name: 'Abrir el playground' }).click()
  await expect(section.getByRole('group', { name: /^Playground/ })).toBeFocused()

  return {
    section,
    editor: section.getByRole('textbox', { name: /^Código de/ }),
    mine: section.frameLocator('iframe[title="Tu resultado"]').locator('body'),
    expected: section.frameLocator('iframe[title="Resultado esperado"]').locator('body'),
  }
}

for (const challenge of all) {
  test(`${challenge.id}: la solución escrita en el editor iguala al resultado esperado`, async ({ page }) => {
    const errors: string[] = []
    const external: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    page.on('request', (request) => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith('http://localhost')) external.push(request.url())
    })

    await page.goto('/')
    const { section, editor, mine, expected } = await open(page, challenge.id)

    await expect(expected).not.toBeEmpty()
    const reference = await expected.innerText()

    // El archivo de entrada va el último: así ningún estado intermedio importa algo que aún no existe
    const [entry, ...rest] = Object.entries(challenge.solution)

    for (const [name, code] of [...rest, ...(entry ? [entry] : [])]) {
      await section.getByRole('button', { name, exact: true }).click()
      await editor.fill(code)
    }

    await expect(mine).toHaveText(reference, { useInnerText: true })
    await expect(section.getByRole('status').filter({ hasText: /\S/ })).toHaveCount(0)
    expect(errors).toEqual([])
    expect(external).toEqual([])
  })
}

test('el código del reto se guarda, sobrevive a una recarga y se puede reiniciar', async ({ page }) => {
  const { id, starter } = challenges.basico
  const original = Object.values(starter)[0] ?? ''

  await page.goto('/')
  let playground = await open(page, id)

  await expect(playground.editor).toHaveValue(original)
  await playground.editor.fill('<template><p>Hola desde el reto</p></template>')
  await expect(playground.mine).toHaveText('Hola desde el reto')

  await page.reload()
  playground = await open(page, id)
  await expect(playground.mine).toHaveText('Hola desde el reto')

  page.once('dialog', (dialog) => dialog.accept())
  const reset = playground.section.getByRole('button', { name: 'Reiniciar' })
  await reset.click()
  await expect(playground.editor).toHaveValue(original)
  await expect(reset).toBeDisabled()
  await expect(playground.editor).toBeFocused()
})

test('un error de compilación se avisa sin romper la página y la solución solo sale al pedirla', async ({ page }) => {
  await page.goto('/')
  const { section, editor } = await open(page, challenges.basico.id)

  await editor.fill('<template><div></template>')
  await expect(section.getByText(/^App\.vue: \(1:\d+\)/)).toBeVisible()
  await expect(section.getByRole('status').filter({ hasText: /\S/ })).toHaveText('«Tu resultado» no compila. El error está debajo de la vista.')

  await editor.fill('')
  await expect(section.getByText('App.vue: el archivo está vacío.')).toBeVisible()

  await editor.fill(challenges.basico.starter['App.vue'] ?? '')
  await expect(section.getByText(/^App\.vue: /)).toHaveCount(0)

  const toggle = section.getByRole('button', { name: 'Ver la solución' })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  // Cada archivo de la solución es un CodeBlock con su botón Copiar, se haya resaltado o no
  const solution = section.getByRole('button', { name: 'Copiar' })
  await expect(solution).toHaveCount(0)
  await toggle.click()
  await expect(solution).toHaveCount(Object.keys(challenges.basico.solution).length)
})

test('el editor sangra con Tab y se abandona con Esc y Tab', async ({ page }) => {
  await page.goto('/')
  const { editor } = await open(page, challenges.basico.id)

  await editor.focus()
  await page.keyboard.press('Control+Home')
  await page.keyboard.press('Tab')
  await expect(editor).toHaveValue(/^ {2}\S/)
  await expect(editor).toBeFocused()

  await page.keyboard.press('Escape')
  await page.keyboard.press('Tab')
  await expect(editor).not.toBeFocused()
})

test('abre la pestaña del primer paso, filtra archivos intactos en la solución y captura fallos de módulos', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  const avanzado = await open(page, challenges.avanzado.id)

  await expect(avanzado.section.getByRole('button', { name: 'CampoEtiquetas.vue', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await avanzado.section.getByRole('button', { name: 'Ver la solución' }).click()
  await expect(avanzado.section.getByRole('button', { name: /Copiar/ })).toHaveCount(1)

  const ecosistema = await open(page, challenges.ecosistema.id)

  await expect(ecosistema.section.getByRole('button', { name: 'favoritos.ts', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await ecosistema.editor.fill('const roto: number = ;')
  await expect(ecosistema.section.getByText(/^favoritos\.ts: \(1:\d+\)/)).toBeVisible()

  await ecosistema.editor.fill(challenges.ecosistema.starter['favoritos.ts'] ?? '')
  await ecosistema.section.getByRole('button', { name: 'App.vue', exact: true }).click()
  await ecosistema.editor.fill(
    '<script setup lang="ts">\nimport { useFavoritos } from "./no-existe.ts"\nuseFavoritos()\n</script>\n<template><p>ok</p></template>',
  )
  await expect(ecosistema.section.getByText('App.vue: no existe el archivo «./no-existe.ts».')).toBeVisible()
  expect(errors).toEqual([])
})

test('avisa y protege cambios pendientes si localStorage está bloqueado', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('Almacenamiento bloqueado')
    }
  })
  await page.goto('/')
  const { section, editor } = await open(page, challenges.basico.id)

  await editor.fill('<template><p>Sin almacenamiento</p></template>')
  await expect(section.getByRole('status').filter({ hasText: 'Copia tu código antes de salir' })).toBeVisible()

  const dialog = page.waitForEvent('dialog')

  await page.close({ runBeforeUnload: true })
  const warning = await dialog

  expect(warning.type()).toBe('beforeunload')
  await warning.dismiss()
})

test('se recupera sin errores al abrir un reto multiarchivo con borrador roto guardado y mantiene lotes atómicos', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  await page.evaluate((id) => {
    localStorage.setItem(`vue3-guia-${id}:App.vue`, '<template><div></template>')
  }, challenges.ecosistema.id)
  await page.reload()

  const ecosistema = await open(page, challenges.ecosistema.id)

  await expect(ecosistema.section.getByText(/^App\.vue: \(1:\d+\)/)).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await ecosistema.section.getByRole('button', { name: 'Reiniciar' }).click()
  await expect(ecosistema.mine).toContainText('Tortilla de patatas')
  await expect(ecosistema.mine).toContainText('Favoritas: ?')

  const intermedio = await open(page, challenges.intermedio.id)

  await expect(intermedio.mine).toContainText('Tu nota: 3 de 5')
  await intermedio.editor.fill('<template><div></template>')
  await expect(intermedio.section.getByText(/^Estrellas\.vue: \(1:\d+\)/)).toBeVisible()

  await intermedio.section.getByRole('button', { name: 'App.vue', exact: true }).click()
  await intermedio.editor.fill(
    (challenges.intermedio.starter['App.vue'] ?? '').replace('Tu nota: {{ nota }} de 5', 'Cambio parcial'),
  )
  await page.waitForTimeout(550)
  await expect(intermedio.section.getByText(/^Estrellas\.vue: \(1:\d+\)/)).toBeVisible()
  await expect(intermedio.mine).toContainText('Tu nota: 3 de 5')
  await expect(intermedio.mine).not.toContainText('Cambio parcial')

  await intermedio.section.getByRole('button', { name: 'Estrellas.vue', exact: true }).click()
  await intermedio.editor.fill(challenges.intermedio.starter['Estrellas.vue'] ?? '')
  await expect(intermedio.mine).toContainText('Cambio parcial')
  expect(errors).toEqual([])
})

test('recupera un borrador de favoritos.js y actualiza sus imports', async ({ page }) => {
  const { id } = challenges.ecosistema
  await page.goto('/')
  await page.evaluate((id) => {
    localStorage.setItem(`vue3-guia-${id}:favoritos.js`, 'export const mensaje = "Borrador recuperado"')
    localStorage.setItem(
      `vue3-guia-${id}:App.vue`,
      '<script setup>import { mensaje } from "./favoritos.js"</script><template><p>{{ mensaje }}</p></template>',
    )
  }, id)
  await page.reload()

  const { section, editor, mine } = await open(page, id)
  await expect(editor).toHaveValue('export const mensaje = "Borrador recuperado"')
  await expect(mine).toHaveText('Borrador recuperado')
  await section.getByRole('button', { name: 'App.vue', exact: true }).click()
  await expect(editor).toHaveValue(/from "\.\/favoritos\.ts"/)

  await page.reload()
  const restored = await open(page, id)
  await expect(restored.mine).toHaveText('Borrador recuperado')
  page.once('dialog', (dialog) => dialog.accept())
  await restored.section.getByRole('button', { name: 'Reiniciar' }).click()
  await page.reload()
  await expect((await open(page, id)).mine).toContainText('Tortilla de patatas')
})

test('recompila los componentes cuando cambia un tipo importado', async ({ page }) => {
  await page.goto('/')
  const { section, editor, mine } = await open(page, challenges.ecosistema.id)

  await editor.fill('export interface Props { texto?: string }')
  await section.getByRole('button', { name: 'App.vue', exact: true }).click()
  await editor.fill(
    '<script setup lang="ts">import type { Props } from "./favoritos"; defineProps<Props>()</script>' +
      '<template><p>{{ Object.keys($props).join(",") }}</p></template>',
  )
  await expect(mine).toHaveText('texto')

  await section.getByRole('button', { name: 'favoritos.ts', exact: true }).click()
  await editor.fill('export interface Props { cantidad?: number }')
  await expect(mine).toHaveText('cantidad')
})
