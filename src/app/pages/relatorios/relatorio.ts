import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, of, throwError } from 'rxjs';
import { mensagemErro } from '../../core/api';
import { CoresApi } from '../../core/cores-api';
import { ObrasApi } from '../../core/obras-api';
import { TrilhaService } from '../../core/trilha';
import { UltimasObras } from '../../core/ultimas-obras';
import { ParametrosApi } from '../../core/parametros-api';
import { SrcButton } from '../../shared/src-button';
import {
  DadosRelatorio,
  OPCOES_PADRAO,
  OpcoesRelatorio,
  RELATORIOS,
  TipoRelatorio,
} from './catalogo';
import { RelCustos } from './rel-custos';
import { RelOrcamento } from './rel-orcamento';
import { RelProducao } from './rel-producao';

const ORCAMENTO: TipoRelatorio[] = [
  'planilha-orcamento',
  'espelho',
  'espelho-resumido',
  'planilha-medicao',
];
const CUSTOS: TipoRelatorio[] = ['analise-custo', 'analise-custo-resumo', 'acessorios'];

/** Um relatorio da obra, pronto para imprimir ou salvar em PDF pelo navegador. */
@Component({
  selector: 'app-relatorio',
  imports: [RouterLink, SrcButton, RelOrcamento, RelCustos, RelProducao],
  styleUrl: '../../shared/tela.scss',
  styles: `
    .barra-rel {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 1rem;
      margin-bottom: 1rem;
      padding: 0.6rem 0.8rem;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 0.6rem;

      .form-check-label,
      label {
        font-size: 0.8rem;
      }

      select {
        width: auto;
        font-size: 0.8rem;
      }
    }
  `,
  template: `
    <div class="nao-imprimir">
      <h1 class="titulo">{{ info()?.nome }}</h1>

      <div class="barra-rel">
        <src-button
          variante="secundaria"
          tamanho="sm"
          icone="bi-arrow-left"
          [routerLink]="['/obras', id, 'relatorios']"
          >Relatórios</src-button
        >
        <src-button tamanho="sm" icone="bi-printer" [desabilitado]="!dados()" (click)="imprimir()"
          >Imprimir / PDF</src-button
        >

        @if (temItens()) {
          <label class="d-flex align-items-center gap-1">
            Item
            <select
              #selItem
              class="form-select form-select-sm"
              (change)="mudar({ item: +selItem.value })"
            >
              <option value="0">Todos</option>
              @for (it of dados()?.obra?.itens ?? []; track it.id) {
                <option [value]="it.numero">{{ it.numero }} · {{ it.esquadria.codigo }}</option>
              }
            </select>
          </label>
        }
        @switch (tipo) {
          @case ('planilha-orcamento') {
            <div class="form-check form-switch mb-0">
              <input
                id="comPesos"
                class="form-check-input"
                type="checkbox"
                [checked]="opcoes().comPesos"
                (change)="mudar({ comPesos: !opcoes().comPesos })"
              />
              <label class="form-check-label" for="comPesos">Com pesos (especificação)</label>
            </div>
          }
          @case ('folha-corte') {
            <div class="form-check form-switch mb-0">
              <input
                id="comRubricas"
                class="form-check-input"
                type="checkbox"
                [checked]="opcoes().comRubricas"
                (change)="mudar({ comRubricas: !opcoes().comRubricas })"
              />
              <label class="form-check-label" for="comRubricas"
                >Com rubricas (sem = folha para conferência)</label
              >
            </div>
            @for (p of partes; track p.chave) {
              <div class="form-check mb-0">
                <input
                  [id]="'parte-' + p.chave"
                  class="form-check-input"
                  type="checkbox"
                  [checked]="opcoes().partes[p.chave]"
                  (change)="mudarParte(p.chave)"
                />
                <label class="form-check-label" [for]="'parte-' + p.chave">{{ p.nome }}</label>
              </div>
            }
          }
          @case ('acessorios') {
            <label class="d-flex align-items-center gap-1">
              Modo
              <select
                #selAcess
                class="form-select form-select-sm"
                (change)="mudar({ modoAcessorios: $any(selAcess.value) })"
              >
                <option value="sintetico">Sintético</option>
                <option value="embalagem">Arredondado por embalagem</option>
                <option value="item">Analítico por item</option>
              </select>
            </label>
          }
          @case ('etiquetas') {
            <label class="d-flex align-items-center gap-1">
              Etiquetas de
              <select
                #selEtq
                class="form-select form-select-sm"
                (change)="mudar({ modoEtiquetas: $any(selEtq.value) })"
              >
                <option value="esquadria">Esquadria</option>
                <option value="vidro">Vidro</option>
              </select>
            </label>
          }
        }
      </div>

      @if (erro(); as msg) {
        <div class="alert alert-danger py-2" role="alert">{{ msg }}</div>
      }
      @if (info()?.usaPreco && dados() && !dados()!.preco) {
        <div class="alert alert-warning py-2 small" role="alert">
          Esta obra ainda não tem preço formado: os valores de venda ficam em branco. Forme o preço
          na aba "Preço de venda" do
          <a [routerLink]="['/obras', id, 'calculo']">cálculo da obra</a>.
        </div>
      }
    </div>

    @if (carregando()) {
      <div class="text-center py-5 nao-imprimir">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Calculando…</span>
        </div>
      </div>
    } @else if (dados(); as d) {
      @if (ehOrcamento()) {
        <app-rel-orcamento [tipo]="tipo" [dados]="d" [opcoes]="opcoes()" [titulo]="info()!.nome" />
      } @else if (ehCustos()) {
        <app-rel-custos [tipo]="tipo" [dados]="d" [opcoes]="opcoes()" [titulo]="info()!.nome" />
      } @else {
        <app-rel-producao [tipo]="tipo" [dados]="d" [opcoes]="opcoes()" [titulo]="info()!.nome" />
      }
    }
  `,
})
export class Relatorio {
  private readonly rota = inject(ActivatedRoute);
  private readonly obras = inject(ObrasApi);
  private readonly trilha = inject(TrilhaService);
  private readonly ultimas = inject(UltimasObras);
  private readonly parametrosApi = inject(ParametrosApi);
  private readonly coresApi = inject(CoresApi);

  protected readonly id = Number(this.rota.snapshot.paramMap.get('id'));
  protected readonly tipo = this.rota.snapshot.paramMap.get('tipo') as TipoRelatorio;
  protected readonly info = computed(() => RELATORIOS.find((r) => r.tipo === this.tipo));
  protected readonly ehOrcamento = computed(() => ORCAMENTO.includes(this.tipo));
  protected readonly ehCustos = computed(() => CUSTOS.includes(this.tipo));
  protected readonly temItens = computed(() =>
    ['folha-corte', 'composicao', 'etiquetas', 'planilha-medicao', 'espelho'].includes(this.tipo),
  );
  protected readonly partes = [
    { chave: 'perfis', nome: 'Perfis' },
    { chave: 'acessorios', nome: 'Acessórios' },
    { chave: 'vidros', nome: 'Vidros' },
  ] as const;

  protected readonly dados = signal<DadosRelatorio | null>(null);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly opcoes = signal<OpcoesRelatorio>(OPCOES_PADRAO);

  constructor() {
    if (!this.info()) {
      this.carregando.set(false);
      this.erro.set('Relatório não encontrado.');
      return;
    }
    this.trilha.nomear('relatorio', this.info()!.nome);
    // Sem preco formado a API responde 400: os relatorios mostram os valores de venda em branco.
    const preco = this.obras
      .preco(this.id)
      .pipe(
        catchError((e: unknown) =>
          e instanceof HttpErrorResponse && e.status === 400 ? of(null) : throwError(() => e),
        ),
      );
    forkJoin({
      obra: this.obras.buscar(this.id),
      calculo: this.obras.calculo(this.id),
      parametros: this.parametrosApi.obter(),
      // Sem a logo o relatorio ainda serve.
      logo: this.parametrosApi.logo().pipe(catchError(() => of(null))),
      cores: this.coresApi.listar(),
      preco,
      composicao: this.tipo === 'composicao' ? this.obras.composicaoObra(this.id) : of(null),
    }).subscribe({
      next: (d) => {
        this.dados.set(d);
        this.trilha.nomear('obra', d.obra.numero);
        this.ultimas.registrar({
          id: d.obra.id,
          nome: d.obra.nome,
          cliente: d.obra.cliente?.nome ?? d.obra.nomeCliente,
        });
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  protected mudar(parte: Partial<OpcoesRelatorio>): void {
    this.opcoes.update((o) => ({ ...o, ...parte }));
  }

  protected mudarParte(chave: keyof OpcoesRelatorio['partes']): void {
    this.opcoes.update((o) => ({ ...o, partes: { ...o.partes, [chave]: !o.partes[chave] } }));
  }

  protected imprimir(): void {
    window.print();
  }
}
