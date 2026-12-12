const { execFileSync } = require('node:child_process')
const { mkdtempSync, readdirSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')

// 在非同步目录签名，避免桌面同步服务给应用包补写 FinderInfo。
const stage = mkdtempSync(join(tmpdir(), 'arcana-build-'))
const dirOnly = process.argv.includes('--dir')
const run = (cmd, args) => execFileSync(cmd, args, {stdio:'inherit'})
for (const arch of dirOnly ? [process.arch] : ['arm64','x64']) {
  run('electron-builder', ['--mac', dirOnly ? 'dir' : 'dmg', '--'+arch,
    '--publish', 'never', '--config.directories.output='+stage])
  const folder = arch==='arm64' ? 'mac-arm64' : 'mac'
  run('codesign', ['--verify','--deep','--strict','--verbose',join(stage,folder,'星宿秘境.app')])
}
for (const item of readdirSync(stage)) {
  if (item.endsWith('.dmg')) run('hdiutil', ['verify',join(stage,item)])
}
run('ditto', [stage, 'dist'])
