# Padrões de tela

Regras que valem para toda tela do SCE Esquadrias. Quem cria ou altera uma tela confere esta lista antes de entregar.

1. **Toda lista tem as duas visões: cards e lista.**
2. **Todo botão tem tooltip.**
3. **Toda tela declara a sua trilha**, que aparece na barra do topo.
4. **Toda tela que edita um registro avisa antes de sair sem salvar.**

A tela de referência é [`src/app/pages/obras.ts`](../src/app/pages/obras.ts): na dúvida, copie dela.

## 1. Lista sempre com opção de cards

Vale para qualquer tela que mostra vários registros do mesmo tipo (clientes, obras, esquadrias, materiais, cores e as
próximas). Não vale para tabelas dentro de um formulário, como as linhas de uma esquadria ou os itens de uma obra,
nem para os quadros de resumo do Início e do Dashboard.

### O que a tela precisa ter

| Item | Regra |
|---|---|
| Alternador | Dois botões, **Cards** e **Lista**, na barra de cima, depois da busca e dos filtros |
| Visão inicial | Cards |
| Memória | A escolha fica no `localStorage`, na chave `sce.<tela>.visao` (ex.: `sce.clientes.visao`) |
| Mesmos dados | As duas visões mostram os mesmos registros, na mesma ordem e com a mesma busca aplicada |
| Mesmas ações | O que dá para fazer em uma visão (alterar, excluir etc.) dá para fazer na outra |
| Estados | "Carregando", "nenhum registro" e "busca sem resultado" aparecem no lugar das duas visões |

### Como montar

Três peças prontas fazem quase tudo:

| Peça | Onde está | Para quê |
|---|---|---|
| `<src-visao>` | [`src/app/shared/src-visao.ts`](../src/app/shared/src-visao.ts) | O alternador Cards/Lista, que já guarda a escolha |
| `lerVisao('tela')` | mesmo arquivo | Lê a escolha guardada ao abrir a tela |
| `tela.scss` | [`src/app/shared/tela.scss`](../src/app/shared/tela.scss) | Visual do card (`.ficha`), da tabela (`.tabela`), das etiquetas e do estado vazio |

No componente:

```ts
import { SrcVisao, Visao, lerVisao } from '../shared/src-visao';

@Component({
  imports: [SrcButton, SrcVisao],
  styleUrl: '../shared/tela.scss',
  // ...
})
export class Obras {
  protected readonly visao = signal<Visao>(lerVisao('obras'));
}
```

No template, o alternador vai na barra:

```html
<src-visao tela="obras" [(visao)]="visao" />
```

E as duas visões, sobre a mesma lista já filtrada:

```html
@if (visao() === 'cards') {
  <div class="row row-cols-1 row-cols-md-2 row-cols-xxl-3 g-3">
    @for (o of filtradas(); track o.id) {
      <div class="col">
        <article class="ficha">
          <header class="ficha-topo">
            <strong class="ficha-codigo">{{ o.numero }}</strong>
            <h2 [title]="o.nome">{{ o.nome }}</h2>
          </header>
          <div class="ficha-etiquetas"><!-- <span class="etiqueta"> --></div>
          <ul class="ficha-dados">
            <li><i class="bi bi-person" aria-hidden="true"></i><span>{{ o.cliente }}</span></li>
          </ul>
          <footer class="ficha-acoes"><!-- botões com ícone e texto --></footer>
        </article>
      </div>
    }
  </div>
} @else {
  <div class="tabela table-responsive">
    <table class="table table-hover align-middle mb-0"><!-- linhas --></table>
  </div>
}
```

### O card

- Em cima, o código e o nome do registro; embaixo, as etiquetas (`.etiqueta`) e os dados principais.
- No rodapé, à direita, os botões de ação **com ícone e texto** ("Alterar", "Excluir"), tamanho `sm`.
- Texto que pode ser longo é cortado com reticências e leva o texto inteiro no `title`.

### A lista

- Na coluna "Ações", os botões são **só ícone**, tamanho `sm`.
- Colunas menos importantes somem em telas pequenas (`d-none d-md-table-cell`).

## 2. Tooltip em todos os botões

Todo botão mostra, ao passar o mouse, uma frase curta dizendo o que ele faz. Isso inclui botões com texto, botões só
com ícone, abas, chips e os botões dentro de campos (como "Buscar CNPJ").

### Como colocar

| Tipo de botão | Como ganha o tooltip |
|---|---|
| `<src-button>` com texto | Atributo `title` |
| `<src-button>` só com ícone | O `rotulo`, que já é obrigatório para o leitor de tela, vira o tooltip sozinho |
| `<button>` comum (aba, chip, botão dentro de campo) | Atributo `title` |

```html
<src-button icone="bi-plus-lg" routerLink="/clientes/novo" title="Cadastrar um novo cliente">
  Novo cliente
</src-button>

<src-button
  variante="perigo"
  tamanho="sm"
  icone="bi-trash"
  [rotulo]="'Excluir o cadastro de ' + c.nome"
  (click)="excluir(c)"
/>
```

### Como escrever o texto

| Regra | Em vez de | Escreva |
|---|---|---|
| Diga o que acontece, não repita o rótulo | `title="Salvar"` | `title="Salvar as alterações do cliente"` |
| Em ação de uma linha ou card, cite o registro | `title="Excluir"` | `[title]="'Excluir a obra ' + o.numero"` |
| Comece pelo verbo, sem ponto final | `title="Este botão atualiza."` | `title="Refazer o cálculo da obra"` |
| Se o botão está bloqueado, diga o motivo | botão desabilitado sem explicação | `title="Preencha o CNPJ para buscar"` |

Um `<src-button>` desabilitado ou carregando não mostra o tooltip. Para explicar um botão bloqueado, ponha o `title`
em um elemento em volta dele:

```html
<span [title]="form.invalid ? 'Preencha os campos obrigatórios' : 'Salvar o cadastro'">
  <src-button tipo="submit" [desabilitado]="form.invalid">Salvar</src-button>
</span>
```

## 3. Trilha na barra do topo

A trilha (migalha de pão) é desenhada uma vez só, pelo `<src-trilha>` na barra do topo. A tela não desenha a sua: ela
declara os níveis na rota, em [`src/app/app.routes.ts`](../src/app/app.routes.ts).

```ts
{
  path: 'obras/:id/calculo',
  data: {
    trilha: [
      { rotulo: 'Obras', rota: '/obras' },
      { rotulo: 'Obra', rota: '/obras/:id', nome: 'obra' },
      { rotulo: 'Cálculo' },
    ],
  },
}
```

- Nível com `rota` vira link, menos o último, que é a tela aberta.
- Nível com `nome` troca o rótulo pelo nome do registro quando a tela o carrega:
  `inject(TrilhaService).nomear('obra', o.numero)`.

## 4. Aviso de alterações não salvas

Ao mudar de página com algo sem salvar, o sistema abre um modal com **Sair sem salvar** e **Continuar editando**. Vale
para menu, trilha, botão Cancelar, voltar do navegador e Sair. Ao fechar ou recarregar a aba, quem pergunta é o próprio
navegador, com o texto dele.

1. Na rota: `canDeactivate: [alteracoesGuard]`.
2. Na tela:

```ts
export class ClienteForm implements TelaComAlteracoes {
  private readonly rascunho = new Rascunho(() => this.form.getRawValue());

  temAlteracoes(): boolean {
    return this.rascunho.mudou();
  }
}
```

3. Chame `this.rascunho.marcarSalvo()` depois de carregar o registro e depois de salvar, **antes** de navegar.

Para outras perguntas, use `ConfirmacaoService.perguntar()`; para um modal com conteúdo próprio, `<src-modal>`
([`src/app/shared/src-modal.ts`](../src/app/shared/src-modal.ts)).

## Conferência antes de entregar uma tela

- [ ] A lista tem o alternador Cards/Lista e abre em cards.
- [ ] A visão escolhida continua a mesma depois de recarregar a página.
- [ ] Busca, ordem e ações funcionam igual nas duas visões.
- [ ] Todos os botões com texto têm `title`, inclusive abas, chips e os de dentro de campos.
- [ ] Botões só com ícone têm `rotulo`.
- [ ] A rota tem `data.trilha`.
- [ ] Tela de edição: alterar um campo e clicar no menu abre o aviso; salvar e sair não abre.
