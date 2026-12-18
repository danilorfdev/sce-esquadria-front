import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiUrl } from '../core/api';
import { ToastService } from '../core/toast';
import { SrcButton } from '../shared/src-button';

type EstadoApi = 'verificando' | 'ok' | 'fora';

interface Indicador {
  rotulo: string;
  icone: string;
  cor: string;
  /** null enquanto a API nao tem o numero: a tela mostra um traco. */
  valor: number | null;
}

interface Atalho {
  rotulo: string;
  icone: string;
  /** Sem rota a tela ainda nao existe: o clique so avisa "pagina em criacao". */
  rota?: string;
  destaque?: boolean;
}

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, SrcButton],
  template: `
    <div class="trilha">SCE › <strong>Início</strong></div>

    <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-4">
      <div>
        <h1 class="titulo">Início</h1>
        <div class="sub">
          @switch (estado()) {
            @case ('ok') {
              API conectada ({{ banco() }})
            }
            @case ('fora') {
              <span class="text-danger">API fora do ar</span>
            }
            @default {
              Verificando API…
            }
          }
        </div>
      </div>
      <div class="d-flex gap-2">
        <src-button variante="secundaria" icone="bi-arrow-repeat" (click)="verificarApi()">
          Atualizar
        </src-button>
        <src-button routerLink="/obras">Ver obras</src-button>
      </div>
    </div>

    <h2 class="secao">Indicadores</h2>
    <div class="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mb-4">
      @for (ind of indicadores; track ind.rotulo) {
        <div class="col">
          <div class="indicador" [style.--cor]="ind.cor">
            <span class="indicador-icone"
              ><i class="bi {{ ind.icone }}" aria-hidden="true"></i
            ></span>
            <div>
              <div class="indicador-valor">{{ ind.valor ?? '—' }}</div>
              <div class="indicador-rotulo">{{ ind.rotulo }}</div>
            </div>
          </div>
        </div>
      }
    </div>

    <h2 class="secao">Atalhos</h2>
    <div class="row row-cols-2 row-cols-xl-4 g-3 mb-4">
      @for (atalho of atalhos; track atalho.rotulo) {
        <div class="col">
          <button
            type="button"
            class="atalho"
            [class.destaque]="atalho.destaque"
            (click)="abrir(atalho)"
          >
            <i class="bi {{ atalho.icone }}" aria-hidden="true"></i>
            {{ atalho.rotulo }}
          </button>
        </div>
      }
    </div>

    <h2 class="secao">Últimas obras</h2>
    <div class="vazio">As obras aparecem aqui quando o módulo de obras estiver pronto.</div>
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

    .sub {
      font-size: 0.85rem;
      color: #94a3b8;
    }

    .secao {
      margin-bottom: 0.6rem;
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #94a3b8;
    }

    .indicador,
    .atalho,
    .vazio {
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 0.6rem;
    }

    .indicador {
      display: flex;
      align-items: center;
      gap: 0.9rem;
      padding: 1.1rem;
      border-top: 2px solid var(--cor);
    }

    .indicador-icone {
      display: grid;
      place-items: center;
      width: 2.5rem;
      height: 2.5rem;
      font-size: 1.1rem;
      color: var(--cor);
      background: color-mix(in srgb, var(--cor) 16%, transparent);
      border-radius: 0.5rem;
    }

    .indicador-valor {
      font-size: 1.3rem;
      font-weight: 700;
      line-height: 1.1;
    }

    .indicador-rotulo {
      font-size: 0.8rem;
      color: #94a3b8;
    }

    .atalho {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.7rem;
      width: 100%;
      min-height: 110px;
      font-size: 0.85rem;
      font-weight: 600;
      color: #e2e8f0;

      .bi {
        font-size: 1.4rem;
        color: #3b82f6;
      }

      &:hover {
        border-color: #2563eb;
      }

      &.destaque {
        color: #fff;
        background: #2563eb;
        border-color: #2563eb;

        .bi {
          color: #fff;
        }

        &:hover {
          background: #1d4ed8;
        }
      }
    }

    .vazio {
      padding: 1.25rem;
      font-size: 0.85rem;
      color: #94a3b8;
    }
  `,
})
export class Inicio {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  protected readonly toast = inject(ToastService);

  protected readonly estado = signal<EstadoApi>('verificando');
  protected readonly banco = signal('');

  // A API ainda nao tem obras, clientes, esquadrias nem materiais: os valores ficam sem numero.
  protected readonly indicadores: Indicador[] = [
    { rotulo: 'Obras', icone: 'bi-briefcase', cor: '#3b82f6', valor: null },
    { rotulo: 'Itens de obra', icone: 'bi-text-left', cor: '#8b5cf6', valor: null },
    { rotulo: 'Clientes', icone: 'bi-people', cor: '#22c55e', valor: null },
    { rotulo: 'Esquadrias', icone: 'bi-grid', cor: '#f97316', valor: null },
    { rotulo: 'Materiais', icone: 'bi-box', cor: '#f43f5e', valor: null },
  ];

  protected readonly atalhos: Atalho[] = [
    { rotulo: 'Nova obra', icone: 'bi-plus-lg', destaque: true, rota: '/obras/nova' },
    { rotulo: 'Ver obras', icone: 'bi-briefcase', rota: '/obras' },
    { rotulo: 'Buscar orçamento', icone: 'bi-search', rota: '/obras' },
    { rotulo: 'Cadastrar cliente', icone: 'bi-person-plus', rota: '/clientes/novo' },
    { rotulo: 'Esquadrias', icone: 'bi-grid', rota: '/cadastros/esquadrias' },
    { rotulo: 'Materiais', icone: 'bi-text-left', rota: '/cadastros/materiais' },
    { rotulo: 'Consultar estoque', icone: 'bi-box' },
    { rotulo: 'Parâmetros', icone: 'bi-gear', rota: '/sistema/parametros' },
  ];

  constructor() {
    this.verificarApi();
  }

  protected abrir(atalho: Atalho): void {
    if (atalho.rota) void this.router.navigateByUrl(atalho.rota);
    else this.toast.emCriacao(atalho.rotulo);
  }

  protected verificarApi(): void {
    this.estado.set('verificando');
    this.http.get<{ status: string; banco: string }>(apiUrl('saude')).subscribe({
      next: (r) => {
        this.banco.set(r.banco);
        this.estado.set('ok');
      },
      error: () => this.estado.set('fora'),
    });
  }
}
