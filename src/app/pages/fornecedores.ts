import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import {
  CATEGORIAS_FORNECEDOR,
  CategoriaFornecedor,
  Fornecedor,
  FornecedoresApi,
} from '../core/fornecedores-api';
import { ToastService } from '../core/toast';
import { mascaraTelefone } from '../shared/mascaras';
import { SrcButton } from '../shared/src-button';
import { SrcVisao, Visao, lerVisao } from '../shared/src-visao';
import { normalizar } from '../shared/texto';

@Component({
  selector: 'app-fornecedores',
  imports: [RouterLink, SrcButton, SrcVisao],
  styleUrl: '../shared/tela.scss',
  styles: `
    .filtros {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;

      button {
        padding: 0.45rem 0.85rem;
        font-size: 0.8rem;
        font-weight: 600;
        color: #cbd5e1;
        background: #0f172a;
        border: 1px solid #334155;
        border-radius: 0.5rem;

        &:hover {
          color: #fff;
          border-color: #475569;
        }

        &.ativa {
          color: #fff;
          background: #1e3a8a;
          border-color: #3b82f6;
        }
      }
    }

    .barra {
      align-items: center;
    }
  `,
  template: `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
      <h1 class="titulo">Fornecedores</h1>
      <src-button
        icone="bi-plus-lg"
        routerLink="/fornecedores/novo"
        title="Cadastrar um novo fornecedor"
        >Novo fornecedor</src-button
      >
    </div>

    <div class="barra">
      <div class="busca">
        <i class="bi bi-search" aria-hidden="true"></i>
        <input
          #campoBusca
          type="search"
          class="form-control"
          placeholder="Buscar por nome, contato ou cidade"
          aria-label="Buscar fornecedores"
          [value]="busca()"
          (input)="busca.set(campoBusca.value)"
        />
      </div>
      <div class="filtros" role="group" aria-label="O que fornece">
        <button
          type="button"
          [class.ativa]="categoria() === null"
          [attr.aria-pressed]="categoria() === null"
          title="Ver todos os fornecedores"
          (click)="categoria.set(null)"
        >
          Todos
        </button>
        @for (c of categorias; track c.valor) {
          <button
            type="button"
            [class.ativa]="categoria() === c.valor"
            [attr.aria-pressed]="categoria() === c.valor"
            [title]="'Ver só quem fornece ' + c.nome"
            (click)="categoria.set(c.valor)"
          >
            {{ c.nome }}
          </button>
        }
      </div>
      <src-visao tela="fornecedores" [(visao)]="visao" />
      @if (!carregando()) {
        <span class="sub ms-auto" data-teste="total">
          {{ filtrados().length }} {{ filtrados().length === 1 ? 'fornecedor' : 'fornecedores' }}
        </span>
      }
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
    } @else if (fornecedores().length === 0) {
      @if (!erro()) {
        <div class="vazio">
          <i class="bi bi-truck" aria-hidden="true"></i>
          <p>Nenhum fornecedor cadastrado ainda.</p>
          <src-button
            icone="bi-plus-lg"
            routerLink="/fornecedores/novo"
            title="Cadastrar o primeiro fornecedor"
            >Cadastrar o primeiro</src-button
          >
        </div>
      }
    } @else if (filtrados().length === 0) {
      <div class="vazio">
        <i class="bi bi-search" aria-hidden="true"></i>
        <p>Nenhum fornecedor encontrado com essa busca.</p>
        <src-button
          variante="secundaria"
          title="Limpar a busca e ver todos os fornecedores"
          (click)="limpar()"
          >Limpar busca</src-button
        >
      </div>
    } @else if (visao() === 'cards') {
      <div class="row row-cols-1 row-cols-md-2 row-cols-xxl-3 g-3">
        @for (f of filtrados(); track f.id) {
          <div class="col">
            <article class="ficha">
              <header class="ficha-topo">
                <h2 class="mt-0" [title]="f.nome">{{ f.nome }}</h2>
                <div class="apagado">{{ local(f) || 'Sem endereço' }}</div>
              </header>
              <div class="ficha-etiquetas">
                @for (nome of nomesCategorias(f); track nome) {
                  <span class="etiqueta g01">{{ nome }}</span>
                }
                @if (f.cliente) {
                  <span class="etiqueta">Também cliente</span>
                }
              </div>
              <ul class="ficha-dados">
                <li>
                  <i class="bi bi-person" aria-hidden="true"></i>
                  <span [title]="f.contato ?? ''">{{ f.contato || 'Sem contato' }}</span>
                </li>
                <li>
                  <i class="bi bi-telephone" aria-hidden="true"></i>
                  <span>{{ telefone(f) || 'Sem telefone' }}</span>
                </li>
                <li>
                  <i class="bi bi-wallet2" aria-hidden="true"></i>
                  <span [title]="f.pagamento ?? ''">{{
                    f.pagamento ? 'Pagamento: ' + f.pagamento : 'Sem condição de pagamento'
                  }}</span>
                </li>
                <li>
                  <i class="bi bi-calendar-check" aria-hidden="true"></i>
                  <span>{{ prazo(f) ? 'Entrega: ' + prazo(f) : 'Sem prazo de entrega' }}</span>
                </li>
              </ul>
              <footer class="ficha-acoes">
                <src-button
                  variante="secundaria"
                  tamanho="sm"
                  icone="bi-pencil"
                  [title]="'Alterar o cadastro de ' + f.nome"
                  [routerLink]="['/fornecedores', f.id, 'editar']"
                  >Alterar</src-button
                >
                <src-button
                  variante="perigo"
                  tamanho="sm"
                  icone="bi-trash"
                  [title]="'Excluir o fornecedor ' + f.nome"
                  [carregando]="excluindo() === f.id"
                  (click)="excluir(f)"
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
              <th scope="col">Fornecedor</th>
              <th scope="col" class="d-none d-md-table-cell">O que fornece</th>
              <th scope="col">Contato</th>
              <th scope="col" class="d-none d-lg-table-cell">Pagamento</th>
              <th scope="col" class="d-none d-lg-table-cell text-end">Prazo de entrega</th>
              <th scope="col" class="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (f of filtrados(); track f.id) {
              <tr>
                <td>
                  <div class="fw-semibold">{{ f.nome }}</div>
                  <div class="apagado">{{ local(f) }}</div>
                </td>
                <td class="d-none d-md-table-cell">{{ nomesCategorias(f).join(', ') || '—' }}</td>
                <td>
                  <div>{{ f.contato || '—' }}</div>
                  <div class="apagado text-nowrap">{{ telefone(f) }}</div>
                </td>
                <td class="d-none d-lg-table-cell">{{ f.pagamento || '—' }}</td>
                <td class="d-none d-lg-table-cell text-end">{{ prazo(f) || '—' }}</td>
                <td class="text-end text-nowrap">
                  <src-button
                    class="me-1"
                    variante="contorno"
                    tamanho="sm"
                    icone="bi-pencil"
                    [rotulo]="'Alterar o cadastro de ' + f.nome"
                    [routerLink]="['/fornecedores', f.id, 'editar']"
                  />
                  <src-button
                    variante="perigo"
                    tamanho="sm"
                    icone="bi-trash"
                    [rotulo]="'Excluir o fornecedor ' + f.nome"
                    [carregando]="excluindo() === f.id"
                    (click)="excluir(f)"
                  />
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class Fornecedores {
  private readonly api = inject(FornecedoresApi);
  private readonly toast = inject(ToastService);

  protected readonly categorias = CATEGORIAS_FORNECEDOR;
  protected readonly fornecedores = signal<Fornecedor[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal<string | null>(null);
  protected readonly busca = signal('');
  /** null = todos. */
  protected readonly categoria = signal<CategoriaFornecedor | null>(null);
  protected readonly excluindo = signal<number | null>(null);
  protected readonly visao = signal<Visao>(lerVisao('fornecedores'));

  protected readonly filtrados = computed(() => {
    const termo = normalizar(this.busca().trim());
    const categoria = this.categoria();
    return this.fornecedores().filter(
      (f) =>
        (!categoria || f.fornece?.includes(categoria)) &&
        normalizar([f.nome, f.razaoSocial, f.contato, f.cidade].join(' ')).includes(termo),
    );
  });

  constructor() {
    this.api.listar().subscribe({
      next: (lista) => {
        this.fornecedores.set(lista);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  protected limpar(): void {
    this.busca.set('');
    this.categoria.set(null);
  }

  protected nomesCategorias(f: Fornecedor): string[] {
    return CATEGORIAS_FORNECEDOR.filter((c) => f.fornece?.includes(c.valor)).map((c) => c.nome);
  }

  protected local(f: Fornecedor): string {
    return [f.cidade, f.uf].filter(Boolean).join(', ');
  }

  protected telefone(f: Fornecedor): string {
    return mascaraTelefone(f.celular ?? f.fone ?? '');
  }

  protected prazo(f: Fornecedor): string {
    const dias = f.prazoEntregaDias;
    return dias === null ? '' : `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  }

  protected excluir(f: Fornecedor): void {
    if (!confirm(`Excluir o fornecedor ${f.nome}?`)) return;
    this.excluindo.set(f.id);
    this.erro.set(null);
    this.api.remover(f.id).subscribe({
      next: () => {
        this.excluindo.set(null);
        this.fornecedores.update((lista) => lista.filter((item) => item.id !== f.id));
        this.toast.mostrar('Fornecedor excluído.');
      },
      error: (e: unknown) => {
        this.excluindo.set(null);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
