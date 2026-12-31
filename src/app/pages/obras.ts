import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { ObrasApi, ResumoObra, SITUACOES } from '../core/obras-api';
import { ToastService } from '../core/toast';
import { UltimasObras } from '../core/ultimas-obras';
import { data } from '../shared/formato';
import { SrcButton } from '../shared/src-button';
import { SrcVisao, Visao, lerVisao } from '../shared/src-visao';

const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const LIMITE_TABELA = 200;

@Component({
  selector: 'app-obras',
  imports: [RouterLink, SrcButton, SrcVisao],
  styleUrl: '../shared/tela.scss',
  template: `
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div>
        <h1 class="titulo">Obras</h1>
        <div class="sub">
          @if (carregando()) {
            Carregando…
          } @else if (filtradas().length !== obras().length) {
            {{ filtradas().length }} de {{ obras().length }} obras
          } @else {
            {{ obras().length }} {{ obras().length === 1 ? 'obra' : 'obras' }}
          }
        </div>
      </div>
      <src-button icone="bi-plus-lg" routerLink="/obras/nova" title="Cadastrar uma nova obra"
        >Nova obra</src-button
      >
    </div>

    <div class="barra">
      <div class="busca">
        <i class="bi bi-search" aria-hidden="true"></i>
        <input
          #campoBusca
          type="search"
          class="form-control"
          placeholder="Buscar por número, obra ou cliente"
          aria-label="Buscar obras"
          [value]="busca()"
          (input)="busca.set(campoBusca.value)"
        />
      </div>
      <src-visao tela="obras" [(visao)]="visao" />
    </div>

    @if (erro(); as msg) {
      <div class="alert alert-danger py-2" role="alert">{{ msg }}</div>
    }

    @if (carregando()) {
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Carregando…</span>
        </div>
      </div>
    } @else if (obras().length === 0) {
      @if (!erro()) {
        <div class="vazio">
          <i class="bi bi-briefcase" aria-hidden="true"></i>
          <p>Nenhuma obra cadastrada ainda.</p>
          <src-button icone="bi-plus-lg" routerLink="/obras/nova" title="Cadastrar a primeira obra"
            >Cadastrar a primeira</src-button
          >
        </div>
      }
    } @else if (filtradas().length === 0) {
      <div class="vazio">
        <i class="bi bi-search" aria-hidden="true"></i>
        <p>Nenhuma obra encontrada.</p>
        <src-button
          variante="secundaria"
          title="Apagar a busca e mostrar todas as obras"
          (click)="busca.set('')"
          >Limpar busca</src-button
        >
      </div>
    } @else if (visao() === 'cards') {
      <div class="row row-cols-1 row-cols-md-2 row-cols-xxl-3 g-3">
        @for (o of visiveis(); track o.id) {
          <div class="col">
            <article class="ficha">
              <header class="ficha-topo">
                <a
                  class="ficha-codigo"
                  [routerLink]="['/obras', o.id]"
                  [title]="'Abrir a obra ' + o.numero"
                  >{{ o.numero }}</a
                >
                <h2 [title]="o.nome">{{ o.nome }}</h2>
              </header>
              <div class="ficha-etiquetas">
                <span class="etiqueta {{ situacoes[o.situacao].classe }}">{{
                  situacoes[o.situacao].nome
                }}</span>
                <span class="etiqueta">
                  {{ o.totalItens }} {{ o.totalItens === 1 ? 'item' : 'itens' }}
                </span>
              </div>
              <ul class="ficha-dados">
                <li>
                  <i class="bi bi-person" aria-hidden="true"></i>
                  <span [title]="cliente(o)">{{ cliente(o) || 'Sem cliente' }}</span>
                </li>
                <li>
                  <i class="bi bi-calendar3" aria-hidden="true"></i>
                  <span>{{ data(o.data) || 'Sem data' }}</span>
                </li>
              </ul>
              <footer class="ficha-acoes">
                <src-button
                  variante="contorno"
                  tamanho="sm"
                  icone="bi-printer"
                  [title]="'Abrir os relatórios da obra ' + o.numero"
                  [routerLink]="['/obras', o.id, 'relatorios']"
                  >Relatórios</src-button
                >
                <src-button
                  variante="contorno"
                  tamanho="sm"
                  icone="bi-calculator"
                  [title]="'Calcular a obra ' + o.numero"
                  [routerLink]="['/obras', o.id, 'calculo']"
                  >Cálculo</src-button
                >
                <src-button
                  variante="contorno"
                  tamanho="sm"
                  icone="bi-pencil"
                  [title]="'Alterar a obra ' + o.numero"
                  [routerLink]="['/obras', o.id]"
                  >Alterar</src-button
                >
                <src-button
                  variante="secundaria"
                  tamanho="sm"
                  icone="bi-copy"
                  [title]="'Criar uma cópia da obra ' + o.numero"
                  (click)="duplicar(o)"
                  >Duplicar</src-button
                >
                <src-button
                  variante="perigo"
                  tamanho="sm"
                  icone="bi-trash"
                  [title]="'Excluir a obra ' + o.numero"
                  (click)="excluir(o)"
                  >Excluir</src-button
                >
              </footer>
            </article>
          </div>
        }
      </div>
    } @else {
      <div class="tabela table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Número</th>
              <th scope="col">Obra</th>
              <th scope="col" class="d-none d-md-table-cell">Cliente</th>
              <th scope="col" class="d-none d-lg-table-cell">Data</th>
              <th scope="col" class="d-none d-sm-table-cell">Orçamento</th>
              <th scope="col" class="d-none d-sm-table-cell text-end">Itens</th>
              <th scope="col" class="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (o of visiveis(); track o.id) {
              <tr>
                <td class="text-nowrap">
                  <a
                    class="fw-semibold"
                    [routerLink]="['/obras', o.id]"
                    [title]="'Abrir a obra ' + o.numero"
                    >{{ o.numero }}</a
                  >
                </td>
                <td>{{ o.nome }}</td>
                <td class="d-none d-md-table-cell">{{ cliente(o) }}</td>
                <td class="d-none d-lg-table-cell apagado">{{ data(o.data) }}</td>
                <td class="d-none d-sm-table-cell">
                  <span class="etiqueta {{ situacoes[o.situacao].classe }}">{{
                    situacoes[o.situacao].nome
                  }}</span>
                </td>
                <td class="d-none d-sm-table-cell text-end apagado">{{ o.totalItens }}</td>
                <td class="text-end text-nowrap">
                  <src-button
                    class="me-1"
                    variante="contorno"
                    tamanho="sm"
                    icone="bi-printer"
                    [rotulo]="'Abrir os relatórios da obra ' + o.numero"
                    [routerLink]="['/obras', o.id, 'relatorios']"
                  />
                  <src-button
                    class="me-1"
                    variante="contorno"
                    tamanho="sm"
                    icone="bi-calculator"
                    [rotulo]="'Calcular a obra ' + o.numero"
                    [routerLink]="['/obras', o.id, 'calculo']"
                  />
                  <src-button
                    class="me-1"
                    variante="contorno"
                    tamanho="sm"
                    icone="bi-pencil"
                    [rotulo]="'Alterar a obra ' + o.numero"
                    [routerLink]="['/obras', o.id]"
                  />
                  <src-button
                    class="me-1"
                    variante="secundaria"
                    tamanho="sm"
                    icone="bi-copy"
                    [rotulo]="'Criar uma cópia da obra ' + o.numero"
                    (click)="duplicar(o)"
                  />
                  <src-button
                    variante="perigo"
                    tamanho="sm"
                    icone="bi-trash"
                    [rotulo]="'Excluir a obra ' + o.numero"
                    (click)="excluir(o)"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (filtradas().length > visiveis().length) {
        <p class="sub text-center mt-2">
          Mostrando {{ visiveis().length }} de {{ filtradas().length }}. Use a busca para achar a
          obra.
        </p>
      }
    }
  `,
})
export class Obras {
  private readonly api = inject(ObrasApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  private readonly ultimas = inject(UltimasObras);
  private readonly campoBusca = viewChild.required<ElementRef<HTMLInputElement>>('campoBusca');

  protected readonly data = data;
  protected readonly situacoes = SITUACOES;
  protected readonly obras = signal<ResumoObra[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly busca = signal('');
  /** Cards ou lista: a escolha fica guardada no navegador (docs/padroes-de-tela.md). */
  protected readonly visao = signal<Visao>(lerVisao('obras'));

  protected readonly filtradas = computed(() => {
    const termo = normalizar(this.busca().trim());
    return this.obras().filter(
      (o) =>
        !termo ||
        normalizar(
          `${o.numero} ${o.nome} ${o.nomeCliente ?? ''} ${o.cliente?.nome ?? ''}`,
        ).includes(termo),
    );
  });
  protected readonly visiveis = computed(() => this.filtradas().slice(0, LIMITE_TABELA));

  constructor() {
    this.carregar();
    // "Buscar orçamento" do Início (/obras?buscar=1) já abre com o cursor na busca.
    if (inject(ActivatedRoute).snapshot.queryParamMap.has('buscar')) {
      afterNextRender(() => this.campoBusca().nativeElement.focus());
    }
  }

  /** Cliente cadastrado ou, sem ele, o nome digitado na obra. */
  protected cliente(o: ResumoObra): string {
    return o.cliente?.nome ?? o.nomeCliente ?? '';
  }

  /** "Duplicação de Obras" do SCE antigo: copia itens, composição e cores. */
  protected duplicar(o: ResumoObra): void {
    const numero = prompt(
      `Número da nova obra (cópia de ${o.numero}). Deixe vazio para usar o próximo:`,
    );
    if (numero === null) return;
    this.erro.set(null);
    this.api.duplicar(o.id, numero.trim() || undefined).subscribe({
      next: (nova) => {
        this.toast.mostrar(`Obra ${nova.numero} criada a partir de ${o.numero}.`);
        void this.router.navigate(['/obras', nova.id]);
      },
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  protected excluir(o: ResumoObra): void {
    if (!confirm(`Excluir a obra ${o.numero} - ${o.nome} com todos os itens?`)) return;
    this.erro.set(null);
    this.api.remover(o.id).subscribe({
      next: () => {
        this.ultimas.esquecer(o.id);
        this.carregar();
      },
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  private carregar(): void {
    this.api.listar().subscribe({
      next: (lista) => {
        this.obras.set(lista);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
