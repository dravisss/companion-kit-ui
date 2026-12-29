# Usar o Companion Kit com React 19

Selecione um caminho para o seu aplicativo. Instale os pacotes para atualizar por versão ou copie o código pelo registry para adaptá-lo. O código original usa a licença 0BSD.

## Instalar pelo npm

Em um projeto com React 19 e React DOM 19, instale os dois pacotes na mesma versão.

```sh
npm install @companion-kit/core@0.1.0-beta.2 @companion-kit/react@0.1.0-beta.2
```

## Idioma por área

O idioma padrão é o português brasileiro. Envolva os componentes em `<CompanionLocale language="en" messages={english}>` para usar inglês. Importe `CompanionLocale` e `english` de `@companion-kit/react`. Mantenha o provedor montado para preservar o estado e alterne para `language="pt-BR"` com `messages={{}}`. O catálogo usa `examples` para traduzir também seus exemplos. [Guia em inglês](../en/recipes/react.md).

## Pacotes locais

Use React 19, React DOM 19 e um bundler com suporte a módulos ESM e CSS. Esta opção usa os arquivos da versão 0.1.0-beta.2. Os dois pacotes precisam estar na mesma instalação para o npm resolver a dependência do núcleo.

Abra o terminal no projeto que receberá o kit. Defina CK_ORIGIN com a origem do catálogo, com protocolo, porta quando necessária e caminho do projeto, sem barra final. O comando usa curl e shasum.

```sh
: "${CK_ORIGIN:=https://dravisss.github.io/companion-kit-ui}"
mkdir -p vendor/companion-kit
(
  cd vendor/companion-kit || exit 1
  for item in companion-kit-core-0.1.0-beta.2.tgz companion-kit-react-0.1.0-beta.2.tgz SHA256SUMS
  do
    curl -fsSLO "$CK_ORIGIN/downloads/$item" || exit 1
  done
  shasum -a 256 -c SHA256SUMS
) && npm install ./vendor/companion-kit/companion-kit-core-0.1.0-beta.2.tgz ./vendor/companion-kit/companion-kit-react-0.1.0-beta.2.tgz
```

Também é possível executar `pnpm package` no repositório e copiar os arquivos de `site/public/downloads` para `vendor/companion-kit` no aplicativo. Mantenha os arquivos junto ao projeto para reinstalações com o lockfile.

## Primeiro componente

Importe o CSS uma vez no ponto de entrada, antes dos estilos do aplicativo. O exemplo a seguir usa dois estados controlados para mostrar que minimizar e reabrir preserva o rascunho.

```tsx
'use client'
import { useState } from 'react'
import { MascotLauncher } from '@companion-kit/react'
import '@companion-kit/react/styles.css'

export function Assistente() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  return (
    <section aria-label="Assistente">
      <MascotLauncher character="sprout" state="idle"
        open={open} onOpenChange={setOpen} controls="ck-editor" />
      <div hidden={!open} id="ck-editor">
        <label>Instrução
          <textarea value={draft} onChange={e => setDraft(e.target.value)} />
        </label>
      </div>
    </section>
  )
}
```

Se usar apenas o personagem, troque os dois imports do kit por `@companion-kit/react/characters` para o componente e `@companion-kit/react/characters.css` para o estilo. Evite carregar as duas folhas de estilo na mesma página.

Dentro de `CompanionProvider`, use `<Companion initialSurface="mascot" />`. O clique abre o chat compacto. Escape recolhe a conversa e preserva o rascunho. O HUD fica no menu de visualização. A barra abaixo do mascote só aparece se você passar `mascotActions` ou precisar desligar áudio ativo. Se controlar `surface`, aceite `popover` no seu `onSurfaceChange`.

Sem provedor, `Companion` fica desconectado. Para experimentar dados fictícios, use `<FloatingCompanion demo />`. Se o próprio aplicativo fornece a sessão, habilite a voz de demonstração com `simulateVoice` no provedor apenas em testes.

## Separar os exemplos dos dados do aplicativo

Na versão em desenvolvimento, passe os dados do aplicativo diretamente e omita `demo`. Use `<TaskList tasks={[]} />` para uma fila vazia e `<TaskList demo />` para explorar a amostra. Alguns componentes, como `SpeechBubble`, não aparecem sem conteúdo. `WorkspaceSidebarDemo`, `BotDecisionDemo` e `ArtifactDiffDemo` são exemplos interativos. Para integrar, use os componentes sem o sufixo `Demo`.

Forneça ao aplicativo as ações permitidas por meio de callbacks. Quando trocar de usuário ou organização, use uma `key` diferente para descartar rascunhos locais. O serviço do aplicativo continua responsável por validar cada operação.

## Copiar código com shadcn

Requer um host TypeScript com shadcn configurado, React 19 e suporte a importações de CSS. Confira a lista de arquivos no JSON antes de aceitar cópias. O destino @components corresponde ao alias configurado em components.json. Use a CLI do projeto que aceite esse destino.

```sh
: "${CK_ORIGIN:=https://dravisss.github.io/companion-kit-ui}"
pnpm dlx shadcn add "$CK_ORIGIN/r/mascot-playground.json"
```

Com o alias convencional, importe `{ MascotPlayground }` de `@/components/companion-kit/mascot-playground`. As fontes copiadas incluem o CSS necessário. Para uma janela completa use `/companion-kit-ui/r/bloco-floating-companion.json`. Arquivos compartilhados podem já existir no host. Compare versões antes de substituir customizações.

## Aparência e acessibilidade

Ajuste os tokens dentro do contêiner que recebe o Companion. Verifique os elementos em portal, que podem estar fora da árvore visual desse contêiner.

```css
.meu-assistente {
  --ck-ink: #263d34;
  --ck-panel: #fffefa;
  --ck-line: #cbd6cb;
  --ck-soft: #edf2e6;
  --ck-accent: #375e43;
}
```

Teste o lançamento e retorno com teclado. Verifique o estado textual de aprovação, o foco e o rascunho após minimizar. A 320 px, o texto e os controles precisam permanecer legíveis. Ative movimento reduzido no sistema para conferir a versão estática.

## Leitura, contexto e decisões

Passe a `ArtifactLibrary` apenas arquivos autorizados pelo serviço. Uma versão é identificada por workspace, conversa, arquivo e versão. Com `groupVersions`, envie as versões da mais recente para a mais antiga. A biblioteca exibe uma entrada por documento e a primeira versão correspondente à busca. Use `onSelect` e `onClearSelection` juntos quando controlar a seleção. Para edição, `onContentChange(arquivo, texto)` recebe cada alteração. Atualize o conteúdo controlado e aplique a persistência no host. `onDiscuss(arquivo)` identifica a versão que deve entrar na conversa. A demonstração Deriva guarda rascunhos e mensagens no navegador.

`HTMLPreview` recompõe uma versão estática com tipografia própria. A aba Fonte exibe o original como texto. A prévia não executa scripts, carrega imagens externas ou reproduz o CSS do documento. Para arquivos expirados, renove a autorização na origem.

Use `selectedRunId` com `value` para distinguir agentes de mesmo ID. Em `ScheduledTasks`, implemente `onPauseChange(id, paused)` e devolva o estado confirmado em `scheduled`. Em `AgentMemory`, `onUsageChange(item, enabled)` solicita uma mudança. O serviço aplica a exclusão do contexto e retorna `disabled`. Desativar uma memória preserva o conteúdo. Informe o objeto e o efeito da decisão em `ApprovalCard`. A ausência de informação bloqueia a aprovação. A autorização continua sob responsabilidade do servidor.
