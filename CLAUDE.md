# SCE Esquadrias · frontend

Antes de criar ou alterar qualquer tela, leia `docs/padroes-de-tela.md` e siga o que está lá. Em resumo:

- Toda lista de registros tem as duas visões, **cards e lista**, com o alternador `<src-visao>`
  (`src/app/shared/src-visao.ts`), abrindo em cards.
- Todo botão tem **tooltip**: `title` nos botões com texto e `rotulo` nos botões só com ícone.
- Botões usam sempre `<src-button>` (`src/app/shared/src-button.ts`) e campos de e-mail usam `<src-input-email>`.
- O visual comum das telas vem de `src/app/shared/tela.scss`; o card de lista é a classe `.ficha`, e a tela de referência é `src/app/pages/obras.ts`.
