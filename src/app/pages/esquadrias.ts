import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { EsquadriasApi, ResumoEsquadria } from '../core/esquadrias-api';
import { ToastService } from '../core/toast';
import { SrcButton } from '../shared/src-button';

/** Sem acento e em minusculas, para a busca achar "Janela" em "JANELA". */
const normalizar = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** A importacao do SCE antigo traz quase mil modelos: a tabela desenha so o comeco. */
const LIMITE_TABELA = 200;

const faixa = (min: number | null, max: number | null): string =>
  min === null && max === null ? '' : `${min ?? '…'} a ${max ?? '…'}`;

@Component({
  selector: 'app-esquadrias',
  imports: [RouterLink, SrcButton],
  template: `
    <div class="trilha">SCE › Cadastros › <strong>Esquadrias</strong></div>

    <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div>
        <h1 class="titulo">Esquadrias</h1>
        <div class="sub">
          @if (carregando()) {
            Carregando…
          } @else if (filtradas().length !== esquadrias().length) {
            {{ filtradas().length }} de {{ esquadrias().length }} modelos
          } @else {
            {{ esquadrias().length }} {{ esquadrias().length === 1 ? 'modelo' : 'modelos' }}
          }
        </div>
      </div>
      <src-button icone="bi-plus-lg" routerLink="/cadastros/esquadrias/novo"
        >Nova esquadria</src-button
      >
    </div>

    <div class="barra">
      <div class="busca">
        <i class="bi bi-search" aria-hidden="true"></i>
        <input
          #campoBusca
          type="search"
          class="form-control"
          placeholder="Buscar por código ou descrição"
          aria-label="Buscar esquadrias"
          [value]="busca()"
          (input)="busca.set(campoBusca.value)"
        />
      </div>
      <select
        #campoSerie
        class="form-select serie"
        aria-label="Filtrar por série"
        (change)="serie.set(campoSerie.value)"
      >
        <option value="">Todas as séries</option>
        @for (s of series(); track s) {
          <option [value]="s" [selected]="s === serie()">{{ s }}</option>
        }
      </select>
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
    } @else if (esquadrias().length === 0) {
      @if (!erro()) {
        <div class="vazio">
          <i class="bi bi-window-stack" aria-hidden="true"></i>
          <p>Nenhuma esquadria cadastrada ainda.</p>
          <src-button icone="bi-plus-lg" routerLink="/cadastros/esquadrias/novo">
            Cadastrar a primeira
          </src-button>
        </div>
      }
    } @else if (filtradas().length === 0) {
      <div class="vazio">
        <i class="bi bi-search" aria-hidden="true"></i>
        <p>Nenhuma esquadria encontrada com esses filtros.</p>
        <src-button variante="secundaria" (click)="limparFiltros()">Limpar filtros</src-button>
      </div>
    } @else {
      <div class="tabela table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Descrição</th>
              <th scope="col" class="d-none d-md-table-cell">Série</th>
              <th scope="col" class="d-none d-lg-table-cell">Elevação</th>
              <th scope="col" class="d-none d-lg-table-cell">Tolerância L / H (mm)</th>
              <th scope="col" class="d-none d-sm-table-cell text-end">Linhas</th>
              <th scope="col" class="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (e of visiveis(); track e.id) {
              <tr>
                <td class="text-nowrap">
                  <strong>{{ e.codigo }}</strong>
                </td>
                <td>
                  {{ e.descricao }}
                  @if (!e.ativo) {
                    <span class="etiqueta">Inativo</span>
                  }
                </td>
                <td class="d-none d-md-table-cell">
                  <span class="etiqueta g01">{{ e.serie }}</span>
                </td>
                <td class="d-none d-lg-table-cell apagado">{{ e.elevacao }}</td>
                <td class="d-none d-lg-table-cell apagado">
                  {{ faixa(e.larguraMin, e.larguraMax) }}
                  @if (e.alturaMin !== null || e.alturaMax !== null) {
                    / {{ faixa(e.alturaMin, e.alturaMax) }}
                  }
                </td>
                <td class="d-none d-sm-table-cell text-end apagado">{{ e.totalComponentes }}</td>
                <td class="text-end text-nowrap">
                  <src-button
                    class="me-1"
                    variante="contorno"
                    tamanho="sm"
                    icone="bi-pencil"
                    [rotulo]="'Alterar ' + e.codigo"
                    [routerLink]="['/cadastros/esquadrias', e.id, 'editar']"
                  />
                  <src-button
                    class="me-1"
                    variante="secundaria"
                    tamanho="sm"
                    icone="bi-copy"
                    [rotulo]="'Duplicar ' + e.codigo"
                    (click)="duplicar(e)"
                  />
                  <src-button
                    variante="perigo"
                    tamanho="sm"
                    icone="bi-trash"
                    [rotulo]="'Excluir ' + e.codigo"
                    (click)="excluir(e)"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (filtradas().length > visiveis().length) {
        <p class="sub text-center mt-2">
          Mostrando {{ visiveis().length }} de {{ filtradas().length }}. Use a busca ou a série para
          achar o modelo.
        </p>
      }
    }
  `,
  styles: `
    .trilha {
      font-size: 0.72rem;
      color: #94a3b8;

      strong {
        color: #e2e8f0;
      }
    }

    .titulo {
      margin: 0.6rem 0 0.25rem;
      font-size: 1.4rem;
      font-weight: 600;
    }

    .sub,
    .apagado {
      font-size: 0.8rem;
      color: #94a3b8;
    }

    .barra {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }

    .busca {
      position: relative;
      flex: 1 1 260px;

      .bi {
        position: absolute;
        top: 50%;
        left: 0.8rem;
        font-size: 0.85rem;
        color: #64748b;
        transform: translateY(-50%);
      }

      .form-control {
        padding: 0.5rem 0.75rem 0.5rem 2.2rem;
        font-size: 0.85rem;
        background: #0f172a;
        border-color: #1e293b;
      }
    }

    .serie {
      flex: 0 1 220px;
      font-size: 0.85rem;
      background-color: #0f172a;
      border-color: #1e293b;
    }

    .visoes {
      display: flex;
      padding: 0.2rem;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 0.5rem;
    }

    .visao {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.3rem 0.7rem;
      font-size: 0.8rem;
      font-weight: 600;
      color: #94a3b8;
      background: none;
      border: 0;
      border-radius: 0.35rem;

      &:hover {
        color: #e2e8f0;
      }

      &.ativa {
        color: #fff;
        background: #2563eb;
      }
    }

    .tabela,
    .vazio {
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 0.6rem;
    }

    .tabela {
      .table {
        --bs-table-bg: transparent;
        --bs-table-hover-bg: rgba(148, 163, 184, 0.06);
        font-size: 0.85rem;
      }

      th {
        padding: 0.7rem 0.9rem;
        font-size: 0.7rem;
        font-weight: 600;
        letter-spacing: 0.04em;
        color: #94a3b8;
        text-transform: uppercase;
      }

      td {
        padding: 0.65rem 0.9rem;
      }

      tbody tr:last-child td {
        border-bottom: 0;
      }
    }

    .etiqueta {
      padding: 0.1rem 0.5rem;
      font-size: 0.7rem;
      font-weight: 600;
      color: #cbd5e1;
      white-space: nowrap;
      background: #1e293b;
      border-radius: 999px;

      &.g01 {
        color: #93c5fd;
        background: #14244a;
      }

      &.g02 {
        color: #fdba74;
        background: #43240f;
      }

      &.g03 {
        color: #5eead4;
        background: #0f3330;
      }

      &.verde {
        color: #86efac;
        background: #11331f;
      }
    }

    .vazio {
      padding: 2.5rem 1rem;
      color: #94a3b8;
      text-align: center;

      .bi {
        font-size: 2rem;
        color: #475569;
      }

      p {
        margin: 0.5rem 0 1rem;
        font-size: 0.9rem;
      }
    }

    @media (max-width: 767px) {
      .visao span {
        display: none;
      }
    }
  `,
})
export class Esquadrias {
  private readonly api = inject(EsquadriasApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly faixa = faixa;
  protected readonly esquadrias = signal<ResumoEsquadria[]>([]);
  protected readonly series = computed(() =>
    [...new Set(this.esquadrias().map((e) => e.serie))].sort(),
  );
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly busca = signal('');
  protected readonly serie = signal('');

  protected readonly filtradas = computed(() => {
    const termo = normalizar(this.busca().trim());
    const serie = this.serie();
    return this.esquadrias().filter(
      (e) =>
        (!serie || e.serie === serie) &&
        (!termo || normalizar(`${e.codigo} ${e.descricao}`).includes(termo)),
    );
  });
  protected readonly visiveis = computed(() => this.filtradas().slice(0, LIMITE_TABELA));

  constructor() {
    this.carregar();
  }

  protected limparFiltros(): void {
    this.busca.set('');
    this.serie.set('');
  }

  /** "Duplicação de Esquadrias" do SCE antigo: copia o modelo inteiro com outro código. */
  protected duplicar(e: ResumoEsquadria): void {
    const codigo = prompt(`Código da nova esquadria (cópia de ${e.codigo}):`)?.trim();
    if (!codigo) return;
    this.erro.set(null);
    this.api.duplicar(e.id, codigo).subscribe({
      next: (nova) => {
        this.toast.mostrar(`Esquadria ${nova.codigo} criada a partir de ${e.codigo}.`);
        void this.router.navigate(['/cadastros/esquadrias', nova.id, 'editar']);
      },
      error: (err: unknown) => this.erro.set(mensagemErro(err)),
    });
  }

  protected excluir(e: ResumoEsquadria): void {
    if (!confirm(`Excluir a esquadria ${e.codigo} - ${e.descricao}?`)) return;
    this.erro.set(null);
    this.api.remover(e.id).subscribe({
      next: () => this.carregar(),
      error: (err: unknown) => this.erro.set(mensagemErro(err)),
    });
  }

  private carregar(): void {
    this.api.listar().subscribe({
      next: (lista) => {
        this.esquadrias.set(lista);
        this.carregando.set(false);
      },
      error: (err: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(err));
      },
    });
  }
}
