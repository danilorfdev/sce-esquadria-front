import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { Cliente, ClientesApi } from '../core/clientes-api';
import { ToastService } from '../core/toast';
import { mascaraCnpj, mascaraCpf, mascaraTelefone } from '../shared/mascaras';
import { SrcButton } from '../shared/src-button';

type Visao = 'cards' | 'lista';

const CHAVE_VISAO = 'sce.clientes.visao';

/** Sem acento e em minusculas, para a busca achar "Vidracaria" em "Vidraçaria". */
const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

@Component({
  selector: 'app-clientes',
  imports: [RouterLink, SrcButton],
  template: `
    <div class="trilha">SCE › <strong>Clientes</strong></div>

    <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div>
        <h1 class="titulo">Clientes</h1>
        <div class="sub">
          @if (carregando()) {
            Carregando…
          } @else if (busca().trim()) {
            {{ filtrados().length }} de {{ clientes().length }} cadastros
          } @else {
            {{ clientes().length }} {{ clientes().length === 1 ? 'cadastro' : 'cadastros' }}
          }
        </div>
      </div>
      <src-button icone="bi-plus-lg" routerLink="/clientes/novo">Novo cliente</src-button>
    </div>

    <div class="barra">
      <div class="busca">
        <i class="bi bi-search" aria-hidden="true"></i>
        <input
          #campoBusca
          type="search"
          class="form-control"
          placeholder="Buscar por nome, CPF/CNPJ, cidade ou e-mail"
          aria-label="Buscar clientes"
          [value]="busca()"
          (input)="busca.set(campoBusca.value)"
        />
      </div>

      <div class="visoes" role="group" aria-label="Modo de exibição">
        <button
          type="button"
          class="visao"
          [class.ativa]="visao() === 'cards'"
          [attr.aria-pressed]="visao() === 'cards'"
          title="Ver em cards"
          (click)="trocarVisao('cards')"
        >
          <i class="bi bi-grid" aria-hidden="true"></i><span>Cards</span>
        </button>
        <button
          type="button"
          class="visao"
          [class.ativa]="visao() === 'lista'"
          [attr.aria-pressed]="visao() === 'lista'"
          title="Ver em lista"
          (click)="trocarVisao('lista')"
        >
          <i class="bi bi-list-ul" aria-hidden="true"></i><span>Lista</span>
        </button>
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
    } @else if (clientes().length === 0) {
      @if (!erro()) {
        <div class="vazio">
          <i class="bi bi-people" aria-hidden="true"></i>
          <p>Nenhum cliente cadastrado ainda.</p>
          <src-button icone="bi-plus-lg" routerLink="/clientes/novo">
            Cadastrar o primeiro
          </src-button>
        </div>
      }
    } @else if (filtrados().length === 0) {
      <div class="vazio">
        <i class="bi bi-search" aria-hidden="true"></i>
        <p>Nenhum cadastro encontrado para "{{ busca().trim() }}".</p>
        <src-button variante="secundaria" (click)="busca.set('')">Limpar busca</src-button>
      </div>
    } @else if (visao() === 'cards') {
      <div class="row row-cols-1 row-cols-md-2 row-cols-xxl-3 g-3">
        @for (c of filtrados(); track c.id) {
          <div class="col">
            <article class="cartao">
              <header class="cartao-topo">
                <span class="avatar" aria-hidden="true">{{ iniciais(c.nome) }}</span>
                <div class="cartao-nome">
                  <h2 [title]="c.nome">{{ c.nome }}</h2>
                  @if (c.razaoSocial && c.razaoSocial !== c.nome) {
                    <div class="apagado text-truncate" [title]="c.razaoSocial">
                      {{ c.razaoSocial }}
                    </div>
                  }
                </div>
              </header>

              <div class="etiquetas">
                @if (c.cliente) {
                  <span class="etiqueta azul">Cliente</span>
                }
                @if (c.fornecedor) {
                  <span class="etiqueta laranja">Fornecedor</span>
                }
                <span class="etiqueta">{{ c.pessoa === 'J' ? 'Jurídica' : 'Física' }}</span>
              </div>

              <ul class="dados">
                <li>
                  <i class="bi bi-card-text" aria-hidden="true"></i>
                  <span>{{ documento(c) || 'Sem documento' }}</span>
                </li>
                <li>
                  <i class="bi bi-geo-alt" aria-hidden="true"></i>
                  <span>{{ local(c) || 'Sem endereço' }}</span>
                </li>
                <li>
                  <i class="bi bi-telephone" aria-hidden="true"></i>
                  <span>{{ telefone(c) || 'Sem telefone' }}</span>
                </li>
                <li>
                  <i class="bi bi-envelope" aria-hidden="true"></i>
                  <span class="text-truncate" [title]="c.email ?? ''">
                    {{ c.email || 'Sem e-mail' }}
                  </span>
                </li>
              </ul>

              <footer class="cartao-acoes">
                <src-button
                  variante="secundaria"
                  tamanho="sm"
                  icone="bi-pencil"
                  [routerLink]="['/clientes', c.id, 'editar']"
                >
                  Editar
                </src-button>
                <src-button
                  variante="perigo"
                  tamanho="sm"
                  icone="bi-trash"
                  [carregando]="excluindo() === c.id"
                  (click)="excluir(c)"
                >
                  Excluir
                </src-button>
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
              <th scope="col">Nome</th>
              <th scope="col">CPF / CNPJ</th>
              <th scope="col" class="d-none d-lg-table-cell">Cidade</th>
              <th scope="col" class="d-none d-md-table-cell">Telefone</th>
              <th scope="col" class="d-none d-xl-table-cell">E-mail</th>
              <th scope="col">Tipo</th>
              <th scope="col" class="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (c of filtrados(); track c.id) {
              <tr>
                <td>
                  <div class="fw-semibold">{{ c.nome }}</div>
                  @if (c.razaoSocial && c.razaoSocial !== c.nome) {
                    <div class="apagado">{{ c.razaoSocial }}</div>
                  }
                </td>
                <td class="text-nowrap">{{ documento(c) || '—' }}</td>
                <td class="d-none d-lg-table-cell">{{ local(c) || '—' }}</td>
                <td class="d-none d-md-table-cell text-nowrap">{{ telefone(c) || '—' }}</td>
                <td class="d-none d-xl-table-cell">{{ c.email || '—' }}</td>
                <td>
                  <div class="etiquetas mb-0">
                    @if (c.cliente) {
                      <span class="etiqueta azul">Cliente</span>
                    }
                    @if (c.fornecedor) {
                      <span class="etiqueta laranja">Fornecedor</span>
                    }
                  </div>
                </td>
                <td class="text-end text-nowrap">
                  <src-button
                    class="me-1"
                    variante="contorno"
                    tamanho="sm"
                    icone="bi-pencil"
                    [rotulo]="'Editar ' + c.nome"
                    [routerLink]="['/clientes', c.id, 'editar']"
                  />
                  <src-button
                    variante="perigo"
                    tamanho="sm"
                    icone="bi-trash"
                    [rotulo]="'Excluir ' + c.nome"
                    [carregando]="excluindo() === c.id"
                    (click)="excluir(c)"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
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

    .cartao,
    .tabela,
    .vazio {
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 0.6rem;
    }

    .cartao {
      display: flex;
      flex-direction: column;
      height: 100%;
      padding: 1rem;
    }

    .cartao-topo {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }

    .avatar {
      display: grid;
      flex: 0 0 2.5rem;
      place-items: center;
      height: 2.5rem;
      font-size: 0.85rem;
      font-weight: 700;
      color: #93c5fd;
      background: #14244a;
      border-radius: 50%;
    }

    .cartao-nome {
      min-width: 0;

      h2 {
        margin: 0;
        overflow: hidden;
        font-size: 0.95rem;
        font-weight: 600;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    .etiquetas {
      display: flex;
      flex-wrap: wrap;
      gap: 0.3rem;
      margin-bottom: 0.75rem;
    }

    .etiqueta {
      padding: 0.1rem 0.5rem;
      font-size: 0.7rem;
      font-weight: 600;
      color: #cbd5e1;
      background: #1e293b;
      border-radius: 999px;

      &.azul {
        color: #93c5fd;
        background: #14244a;
      }

      &.laranja {
        color: #fdba74;
        background: #43240f;
      }
    }

    .dados {
      flex: 1;
      margin: 0 0 0.9rem;
      padding: 0;
      font-size: 0.82rem;
      color: #cbd5e1;
      list-style: none;

      li {
        display: flex;
        gap: 0.55rem;
        min-width: 0;
        padding: 0.15rem 0;
      }

      .bi {
        color: #64748b;
      }
    }

    .cartao-acoes {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
      padding-top: 0.75rem;
      border-top: 1px solid #1e293b;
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

    @media (max-width: 575px) {
      .visao span {
        display: none;
      }
    }
  `,
})
export class Clientes {
  private readonly api = inject(ClientesApi);
  private readonly toast = inject(ToastService);

  protected readonly clientes = signal<Cliente[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly busca = signal('');
  /** Id do cadastro sendo excluido, para o botao mostrar a espera. */
  protected readonly excluindo = signal<number | null>(null);
  /** A escolha entre cards e lista fica guardada no navegador. */
  protected readonly visao = signal<Visao>(
    localStorage.getItem(CHAVE_VISAO) === 'lista' ? 'lista' : 'cards',
  );

  protected readonly filtrados = computed(() => {
    const termo = normalizar(this.busca().trim());
    if (!termo) return this.clientes();
    const digitos = termo.replace(/[^0-9a-z]/g, '');
    return this.clientes().filter(
      (c) =>
        normalizar([c.nome, c.razaoSocial, c.cidade, c.email].join(' ')).includes(termo) ||
        (!!digitos &&
          [c.documento, c.fone, c.celular].some((v) => v?.toLowerCase().includes(digitos))),
    );
  });

  constructor() {
    this.carregar();
  }

  protected trocarVisao(visao: Visao): void {
    this.visao.set(visao);
    localStorage.setItem(CHAVE_VISAO, visao);
  }

  protected iniciais(nome: string): string {
    const palavras = nome.split(/\s+/).filter((p) => /^[\p{L}]/u.test(p));
    const letras = (palavras[0]?.[0] ?? '?') + (palavras.length > 1 ? palavras.at(-1)![0] : '');
    return letras.toUpperCase();
  }

  protected documento(c: Cliente): string {
    if (!c.documento) return '';
    return c.pessoa === 'J' ? mascaraCnpj(c.documento) : mascaraCpf(c.documento);
  }

  protected local(c: Cliente): string {
    return [c.cidade, c.uf].filter(Boolean).join(' / ');
  }

  protected telefone(c: Cliente): string {
    return mascaraTelefone(c.celular ?? c.fone ?? '');
  }

  protected excluir(c: Cliente): void {
    if (!confirm(`Excluir o cadastro de ${c.nome}?`)) return;
    this.excluindo.set(c.id);
    this.erro.set(null);
    this.api.remover(c.id).subscribe({
      next: () => {
        this.excluindo.set(null);
        this.clientes.update((lista) => lista.filter((item) => item.id !== c.id));
        this.toast.mostrar('Cadastro excluído.');
      },
      error: (e: unknown) => {
        this.excluindo.set(null);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  private carregar(): void {
    this.api.listar().subscribe({
      next: (clientes) => {
        this.clientes.set(clientes);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
