import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import {
  GRUPOS,
  GrupoMaterial,
  Material,
  MateriaisApi,
  NOME_GRUPO,
  TIPOS_SECAO,
} from '../core/materiais-api';
import { SrcButton } from '../shared/src-button';

/** Sem acento e em minusculas, para a busca achar "Vidracaria" em "Vidraçaria". */
const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const LIMITE_TABELA = 200;

const numero = (valor: number, casas = 0): string =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

@Component({
  selector: 'app-materiais',
  imports: [RouterLink, SrcButton],
  template: `
    <div class="trilha">SCE › Cadastros › <strong>Materiais</strong></div>

    <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div>
        <h1 class="titulo">Materiais</h1>
        <div class="sub">
          @if (carregando()) {
            Carregando…
          } @else if (filtrados().length !== materiais().length) {
            {{ filtrados().length }} de {{ materiais().length }} materiais
          } @else {
            {{ materiais().length }} {{ materiais().length === 1 ? 'material' : 'materiais' }}
          }
        </div>
      </div>
      <src-button icone="bi-plus-lg" [routerLink]="rotaNovo()">Novo material</src-button>
    </div>

    <div class="barra">
      <div class="busca">
        <i class="bi bi-search" aria-hidden="true"></i>
        <input
          #campoBusca
          type="search"
          class="form-control"
          placeholder="Buscar por código ou descrição"
          aria-label="Buscar materiais"
          [value]="busca()"
          (input)="busca.set(campoBusca.value)"
        />
      </div>

      <div class="visoes" role="group" aria-label="Filtrar por grupo">
        <button
          type="button"
          class="visao"
          [class.ativa]="grupo() === ''"
          [attr.aria-pressed]="grupo() === ''"
          (click)="grupo.set('')"
        >
          Todos
        </button>
        @for (g of grupos; track g.valor) {
          <button
            type="button"
            class="visao"
            [class.ativa]="grupo() === g.valor"
            [attr.aria-pressed]="grupo() === g.valor"
            [title]="'Grupo ' + g.valor"
            (click)="grupo.set(g.valor)"
          >
            <i class="bi {{ g.icone }}" aria-hidden="true"></i><span>{{ g.nome }}</span>
          </button>
        }
      </div>

      <div class="form-check form-switch align-self-center mb-0">
        <input
          id="so-ativos"
          class="form-check-input"
          type="checkbox"
          [checked]="soAtivos()"
          (change)="soAtivos.set(!soAtivos())"
        />
        <label class="form-check-label small" for="so-ativos">Só ativos</label>
      </div>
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
    } @else if (materiais().length === 0) {
      @if (!erro()) {
        <div class="vazio">
          <i class="bi bi-box-seam" aria-hidden="true"></i>
          <p>Nenhum material cadastrado ainda.</p>
          <src-button icone="bi-plus-lg" routerLink="/cadastros/materiais/novo">
            Cadastrar o primeiro
          </src-button>
        </div>
      }
    } @else if (filtrados().length === 0) {
      <div class="vazio">
        <i class="bi bi-search" aria-hidden="true"></i>
        <p>Nenhum material encontrado com esses filtros.</p>
        <src-button variante="secundaria" (click)="limparFiltros()">Limpar filtros</src-button>
      </div>
    } @else {
      <div class="tabela table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Descrição</th>
              <th scope="col" class="d-none d-md-table-cell">Grupo</th>
              <th scope="col" class="d-none d-lg-table-cell">Dados</th>
              <th scope="col" class="d-none d-sm-table-cell">Situação</th>
              <th scope="col" class="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (m of visiveis(); track m.id) {
              <tr>
                <td class="text-nowrap">
                  <span class="apagado">{{ m.grupo }}</span> <strong>{{ m.codigo }}</strong>
                </td>
                <td>
                  {{ m.descricao }}
                  @if (m.unidade) {
                    <span class="apagado">· {{ m.unidade }}</span>
                  }
                </td>
                <td class="d-none d-md-table-cell">
                  <span class="etiqueta" [class]="'g' + m.grupo">{{ nomeGrupo[m.grupo] }}</span>
                </td>
                <td class="d-none d-lg-table-cell apagado">{{ resumo(m) }}</td>
                <td class="d-none d-sm-table-cell">
                  <span class="etiqueta" [class.verde]="m.ativo">{{
                    m.ativo ? 'Ativo' : 'Inativo'
                  }}</span>
                </td>
                <td class="text-end text-nowrap">
                  <src-button
                    class="me-1"
                    variante="contorno"
                    tamanho="sm"
                    icone="bi-pencil"
                    [rotulo]="'Alterar ' + m.descricao"
                    [routerLink]="['/cadastros/materiais', m.id, 'editar']"
                  />
                  <src-button
                    variante="perigo"
                    tamanho="sm"
                    icone="bi-trash"
                    [rotulo]="'Excluir ' + m.descricao"
                    (click)="excluir(m)"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (filtrados().length > visiveis().length) {
        <p class="sub text-center mt-2">
          Mostrando {{ visiveis().length }} de {{ filtrados().length }}. Use a busca ou o filtro de
          grupo para achar o material.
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
export class Materiais {
  private readonly api = inject(MateriaisApi);

  protected readonly grupos = GRUPOS;
  protected readonly nomeGrupo = NOME_GRUPO;

  protected readonly materiais = signal<Material[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly busca = signal('');
  protected readonly grupo = signal<GrupoMaterial | ''>('');
  protected readonly soAtivos = signal(false);

  protected readonly filtrados = computed(() => {
    const termo = normalizar(this.busca().trim());
    const grupo = this.grupo();
    const soAtivos = this.soAtivos();
    return this.materiais().filter(
      (m) =>
        (!grupo || m.grupo === grupo) &&
        (!soAtivos || m.ativo) &&
        (!termo || normalizar(`${m.codigo} ${m.descricao}`).includes(termo)),
    );
  });

  /** A importacao do SCE antigo traz quase 3 mil materiais: a tabela desenha so o comeco. */
  protected readonly visiveis = computed(() => this.filtrados().slice(0, LIMITE_TABELA));

  /** O novo cadastro ja abre no grupo filtrado. */
  protected readonly rotaNovo = computed(() =>
    this.grupo() ? `/cadastros/materiais/novo/${this.grupo()}` : '/cadastros/materiais/novo',
  );

  constructor() {
    this.carregar();
  }

  /** Os dados que importam de cada grupo, numa linha. */
  protected resumo(m: Material): string {
    if (m.perfil) {
      const secao = TIPOS_SECAO.find((t) => t.valor === m.perfil?.tipoSecao)?.nome ?? '';
      return `Barra ${numero(m.perfil.comprimentoBarraMm)} mm · ${numero(m.perfil.pesoMetroKg, 3)} kg/m · ${secao}`;
    }
    if (m.acessorio) {
      const emb = m.acessorio.embalagem ?? 'Unidade';
      return m.acessorio.qtdEmbalagem > 1 ? `${emb} c/ ${numero(m.acessorio.qtdEmbalagem)}` : emb;
    }
    if (m.chapa) {
      return `${numero(m.chapa.larguraMm)} × ${numero(m.chapa.alturaMm)} mm · ${numero(m.chapa.espessuraMm, 1)} mm · R$ ${numero(m.chapa.valorM2, 2)}/m²`;
    }
    return '';
  }

  protected limparFiltros(): void {
    this.busca.set('');
    this.grupo.set('');
    this.soAtivos.set(false);
  }

  protected excluir(m: Material): void {
    if (!confirm(`Excluir ${NOME_GRUPO[m.grupo].toLowerCase()} ${m.codigo} - ${m.descricao}?`)) {
      return;
    }
    this.erro.set(null);
    this.api.remover(m.id).subscribe({
      next: () => this.carregar(),
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  private carregar(): void {
    this.api.listar().subscribe({
      next: (materiais) => {
        this.materiais.set(materiais);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
