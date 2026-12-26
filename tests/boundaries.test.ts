import { readdirSync, readFileSync } from 'node:fs'
import { isBuiltin } from 'node:module'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { preProcessFile } from 'typescript'
import { expect, it } from 'vitest'

const source = resolve('src')
const allowed = {
  domain: ['domain'],
  shared: ['shared', 'domain'],
  main: ['main', 'shared', 'domain'],
  preload: ['preload', 'shared'],
  renderer: ['renderer', 'shared', 'domain']
}
type Layer = keyof typeof allowed

// Type-only imports and lazy imports count too. A shared interface must never
// pull the renderer into the main process again, even through a type alias.
it.each(Object.keys(allowed) as Layer[])('%s 依赖方向符合桌面分层约定', layer => {
  const directory = join(source, layer)
  const files = readdirSync(directory, { recursive: true, encoding: 'utf8' })
    .filter(name => /\.tsx?$/.test(name))
  expect(files.length).toBeGreaterThan(0)
  const violations = []
  for (const name of files) {
    const path = join(directory, name)
    const { importedFiles } = preProcessFile(readFileSync(path, 'utf8'), true, true)
    for (const { fileName } of importedFiles) {
      if (fileName.startsWith('.')) {
        const owner = relative(source, resolve(dirname(path), fileName)).split(sep)[0]
        if (allowed[layer].includes(owner)) continue
      } else if (layer === 'main' || layer === 'preload') {
        if (fileName === 'electron' || isBuiltin(fileName)) continue
      } else if (layer === 'renderer') {
        if (fileName !== 'electron' && !isBuiltin(fileName)) continue
      } else if (layer === 'domain' && fileName === 'lunar-typescript') continue
      violations.push(name + ' → ' + fileName)
    }
  }
  expect(violations).toEqual([])
})
