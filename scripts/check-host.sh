#!/usr/bin/env bash
set -euo pipefail
base="${CK_ARCHIVES:-$PWD/site/public/downloads}"
index="$PWD/site/public/r/registry.json"
version=$(node -p "require('./packages/core/package.json').version")
(cd "$base" && shasum -a 256 -c SHA256SUMS)
tmp="${TMPDIR:-/tmp}/companion-kit-install-check"
mkdir "$tmp"
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
printf '{"private":true,"type":"module"}' > package.json
install=(npm install --ignore-scripts --no-audit --no-fund --prefer-offline --fetch-retries=1)
"${install[@]}" "$base"/companion-kit-{core,react}-"$version".tgz react@19 react-dom@19 \
    @types/react@19 @types/react-dom@19 @types/node@22 typescript@5.9.3 vite@7.3.8
CK_HOST_INDEX="$index" node --input-type=module <<'NODE'
import * as ui from '@companion-kit/react'
import {createSession,createMockRuntime} from '@companion-kit/core'
import {createElement} from 'react'
import {renderToString} from 'react-dom/server'
import assert from 'node:assert/strict'
import fs from 'node:fs'
if (fs.existsSync(process.env.CK_HOST_INDEX)) {
  const catalog=JSON.parse(fs.readFileSync(process.env.CK_HOST_INDEX,'utf8')).items
  for (const item of catalog) assert.ok(ui[item.meta.export],item.meta.export)
  console.log('Exportações resolvidas para', catalog.length, 'entradas do catálogo.')
}
const mock=createMockRuntime({},{manual:true})
const session=createSession(mock.adapter,{sessionId:'clean'})
await session.connect()
await session.dispatch({type:'sendMessage',text:'Olá'})
assert.equal(session.getSnapshot().snapshot.runs.length,1)
session.disconnect()
assert.ok(fs.statSync('node_modules/@companion-kit/react/styles.css').size>1000)
for(const name of ['BotCreator','BotWorkspaceNav','BotProfile','BotHandoff','BotChannels','BotConversation','ContextMeter','DependencyMap','MessageRevision','ResponseComparison','UndoAction','GoalCard','MissionMap','ClarificationCard','RecoveryCard','CompanionHUD','ApprovalCard','ToolPicker','ModelSelector','AgentWorkspace','FloatingCompanion','ArtifactLibrary','MissionControl','ConversationNavigator','AgentComposer','AgentSwarm','LiveCompanion']){
 const html=renderToString(createElement(ui[name], {demo:true}))
 assert.ok(html.length>50,name)
}
const mascot = createElement(ui.MascotPlayground)
const translated=renderToString(createElement(ui.CompanionLocale,{language:"en",messages:ui.english},mascot))
assert.match(translated,/Pause motion|Pause movement|Pause animation|Pause the movement/i)
assert.match(renderToString(mascot),/Pausar movimento/)
console.log('Instalação limpa, envio único, CSS e SSR de oito blocos OK.')
NODE

# Compile the English locale and both language versions of the launcher from the archives.
node --input-type=module <<'NODE'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = name => fs.readFileSync('node_modules/@companion-kit/' + name, 'utf8')
const react = JSON.parse(read('react/package.json'))
const core = JSON.parse(read('core/package.json'))
assert.equal(react.dependencies[core.name],core.version)
for (const pkg of [react,core]) {
  assert.equal(pkg.private,true)
  assert.equal(pkg.license,'0BSD')
  const dir=pkg.name.split('/')[1]
  assert.ok(read(dir+'/LICENSE').trim() && read(dir+'/THIRD_PARTY_NOTICES.txt').trim())
  assert.equal(pkg.type,'module')
  assert.ok(pkg.description && pkg.repository.url && pkg.exports['.'].types)
}
const examples = [...read('react/README.md').matchAll(/```tsx\r?\n([\s\S]*?)\r?\n```/g)]
const match = examples.find(([,source])=>source.includes("function Assistente("))
assert.ok(examples.length>=3)
examples.forEach(([,source],i)=>fs.writeFileSync("example"+i+".tsx",source))
assert.ok(match, 'Exemplo de React ausente do pacote')
fs.writeFileSync('assistente.tsx', match[1])
NODE

cat > index.html <<'HTML'
<div id="root"></div><script type="module" src="/main.tsx"></script>
HTML
cat > main.tsx <<'TS'
import { createRoot } from 'react-dom/client'
import { Assistente } from './assistente.js'
createRoot(document.getElementById('root')!).render(<Assistente />)
TS
cat > vite.config.mjs <<'JS'
export default {
  esbuild: { jsx: 'automatic' },
  build: { rollupOptions: {
    onwarn(warning,warn) {
      if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning)
    },
    plugins: [{
      name: 'check-tree-shaking',
      generateBundle(opts, bundle) {
        const modules = Object.values(bundle).filter(f=>f.type==='chunk')
          .flatMap(chunk=>Object.entries(chunk.modules))
          .filter(([id,m])=>m.renderedLength && id.includes('/@companion-kit/react/src/'))
          .map(([id])=>id.split('/').pop())
        if (!modules.includes('characters.js') || modules.includes('bot-dialog.js'))
          throw Error('Falha ao isolar o launcher: '+modules.join(', '))
        console.log('Módulos React do kit na aplicação:',modules)
      },
    }],
  }},
}
JS
./node_modules/.bin/tsc --strict --noEmit --target ES2022 --module NodeNext --jsx react-jsx --noUncheckedSideEffectImports main.tsx example*.tsx
./node_modules/.bin/vite build
# The isolated mascot entry should avoid the full stylesheet.
cp assistente.tsx full-example.txt
node --input-type=module <<'NODE'
import fs from 'node:fs'
const body = fs.readFileSync('full-example.txt','utf8')
  .replace(/(['"])@companion-kit\/react\1/g,"'@companion-kit/react/characters'")
  .replace('@companion-kit/react/styles.css','@companion-kit/react/characters.css')
fs.writeFileSync('assistente.tsx',body)
NODE
./node_modules/.bin/tsc --strict --noEmit --target ES2022 --module NodeNext --jsx react-jsx --noUncheckedSideEffectImports main.tsx example*.tsx
./node_modules/.bin/vite build
[[ "$(wc -c < dist/assets/*.css)" -lt 40000 ]]
mv full-example.txt assistente.tsx
if [[ "${1:-}" == "--next" ]]; then
  rm -rf dist
  "${install[@]}" next@16.5.3
  mkdir app
  cat > app/layout.tsx <<'TS'
import type { ReactNode } from 'react'
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>
}
TS
  cat > app/page.tsx <<'TS'
import { Assistente } from '../assistente'
import { ContextMeter } from '@companion-kit/react'
export default function Page() {
  return <main><Assistente /><ContextMeter used={42} limit={120} label="Minha janela" /></main>
}
TS
  # The Next app owns its entry point and TypeScript configuration.
  rm main.tsx
  printf 'export default { experimental: { cpus: 1 } }\n' > next.config.mjs
  NEXT_TELEMETRY_DISABLED=1 ./node_modules/.bin/next build --webpack
  grep -q 'Minha janela' .next/server/app/index.html
  grep -q 'ck-editor' .next/server/app/index.html
fi
