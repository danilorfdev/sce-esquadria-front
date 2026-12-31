# SCE Esquadrias · frontend

Interface do SCE Esquadrias em Angular 21, com Bootstrap 5 e PWA. A API fica em `../sce-esquadrias-backend`.

## Comandos

```bash
npm install
npm start          # http://localhost:4200, usando a API em http://localhost:3000/api
npm run build      # build de producao em dist/sce-esquadrias-frontend/browser
npm test
```

Suba o backend antes (`npm run start:dev` na pasta dele).

## Endereço da API

| Arquivo | Quando vale | `apiUrl` |
|---|---|---|
| `src/environments/environment.development.ts` | `npm start` | `http://localhost:3000/api` |
| `src/environments/environment.ts` | `npm run build` | `/api` (mesmo endereço do site) |

Se em produção a API ficar em outro domínio, coloque a URL completa em `environment.ts` e libere a origem do site em
`CORS_ORIGIN` no backend.

## Login

O login chama `POST /api/auth/login` e guarda o token no `localStorage`. Tudo fica em `src/app/core/auth.ts`:

- `AuthService`: `entrar()`, `sair()` e os sinais `usuario`, `token` e `logado`.
- `authInterceptor`: envia o token em toda chamada da API e, se ela responder 401, encerra a sessão.
- `authGuard`: manda para `/login` quem não tem sessão.

Em `src/app/app.routes.ts`, as telas novas entram dentro de `children` da rota protegida.

## Bootstrap

O CSS do Bootstrap, os ícones (`bootstrap-icons`) e o JavaScript (`bootstrap.bundle`, usado no menu e nos dropdowns)
entram pelo `angular.json`, em `styles` e `scripts`. Use as classes direto nos templates; ícones são `<i class="bi bi-nome">`.

## Padrões de tela

Toda lista tem as visões de cards e de lista, e todo botão tem tooltip. As regras e os exemplos estão em
[`docs/padroes-de-tela.md`](docs/padroes-de-tela.md).

## PWA

O service worker só existe no build de produção; no `npm start` ele fica desligado. Para testar a instalação e o uso
offline, rode `npm run build` e sirva `dist/sce-esquadrias-frontend/browser` por HTTPS ou em `localhost`, com a API
respondendo em `/api` no mesmo endereço.

| Arquivo | Conteúdo |
|---|---|
| `public/manifest.webmanifest` | Nome, cores e ícones do app instalado |
| `public/icons/` | Ícones (ainda os padrões do Angular; troque pelos da marca) |
| `ngsw-config.json` | O que fica em cache: arquivos do app e respostas de `/api/**` (rede primeiro, cache se cair) |

Quando há versão nova publicada, o app mostra um aviso com o botão **Atualizar** (`src/app/app.ts`).

## Versão do app

O número que aparece no menu, acima do botão **Sair**, vem do campo `version` do `package.json`. Antes de publicar uma
atualização, rode um destes comandos e depois faça o build:

| Comando | Quando usar | Exemplo |
|---|---|---|
| `npm version patch --no-git-tag-version` | Correção | 1.0.0 → 1.0.1 |
| `npm version minor --no-git-tag-version` | Função nova | 1.0.0 → 1.1.0 |
| `npm version major --no-git-tag-version` | Mudança grande | 1.0.0 → 2.0.0 |

O comando altera `package.json` e `package-lock.json`; inclua os dois no commit. Sem o `--no-git-tag-version`, o npm
também cria o commit e a tag no git.

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `src/app/app.ts`, `app.html` | Moldura: menu lateral (recolhível), barra do topo e área das telas |
| `src/app/app.routes.ts` | Rotas, com telas carregadas sob demanda |
| `src/app/core/api.ts` | URL da API e mensagem de erro para a tela |
| `src/app/core/auth.ts` | Sessão, interceptor do token e guard das rotas |
| `src/app/core/trilha.ts` | Trilha da barra do topo, declarada em cada rota |
| `src/app/core/alteracoes.ts` | Aviso ao sair de uma tela sem salvar |
| `src/app/core/confirmacao.ts` | Pergunta em modal (`<src-modal>`) |
| `src/app/pages/pessoa-form.ts` | Cadastro de cliente e de fornecedor: o mesmo formulário, conforme `data.papel` da rota |
| `src/app/pages/fornecedores.ts` | Lista de fornecedores |
| `src/app/pages/conta/` | Minha conta: perfil e dados do cabeçalho dos relatórios |
| `src/app/pages/login.ts` | Tela de login |
| `src/app/core/cores-api.ts` | Chamadas HTTP do cadastro de cores |
| `src/app/pages/inicio.ts` | Tela inicial, com atalhos e as últimas obras abertas neste navegador |
| `src/app/pages/dashboard.ts` | Dashboard: orçado e aprovado por mês, esquadrias mais orçadas e orçamentos sem resposta |
| `src/app/shared/src-situacao.ts` | Situação do orçamento da obra (enviado, aprovado, recusado), que alimenta o dashboard |
| `src/app/pages/cores.ts` | Cadastro de cores: tela de exemplo para os próximos cadastros |
