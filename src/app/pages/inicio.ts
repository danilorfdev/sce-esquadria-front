import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UltimasObras } from '../core/ultimas-obras';
import { quando } from '../shared/formato';

interface Atalho {
  rotulo: string;
  icone: string;
  rota: string;
  /** Tooltip. */
  dica: string;
  parametros?: Record<string, string>;
}

const ULTIMAS = 5;

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  styleUrls: ['../shared/tela.scss', './inicio.scss'],
  template: `
    <h1 class="titulo mb-3">Início</h1>

    <nav class="atalhos" aria-label="Atalhos">
      @for (a of atalhos; track a.rotulo; let primeiro = $first) {
        <a
          class="atalho"
          [class.destaque]="primeiro"
          [routerLink]="a.rota"
          [queryParams]="a.parametros"
          [title]="a.dica"
        >
          <i class="bi {{ a.icone }}" aria-hidden="true"></i>
          {{ a.rotulo }}
        </a>
      }
      <a
        class="atalho largo"
        routerLink="/dashboard"
        title="Ver quanto foi orçado e aprovado e quem ainda não respondeu"
      >
        <i class="bi bi-bar-chart" aria-hidden="true"></i>
        Dashboard
      </a>
    </nav>

    <div class="cabeca">
      <h2>Últimas obras</h2>
      <span class="sub">Abertas neste computador</span>
    </div>
    @if (ultimas().length) {
      <div class="tabela table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Obra</th>
              <th scope="col">Cliente</th>
              <th scope="col">Aberta em</th>
            </tr>
          </thead>
          <tbody>
            @for (o of ultimas(); track o.id) {
              <tr class="linha">
                <td>
                  <a [routerLink]="['/obras', o.id]" [title]="'Abrir a obra ' + o.nome">{{
                    o.nome
                  }}</a>
                </td>
                <td>{{ o.cliente || '—' }}</td>
                <td class="text-nowrap">{{ quando(o.em) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <div class="vazio">As obras que você abrir aparecem aqui.</div>
    }
  `,
})
export class Inicio {
  private readonly abertas = inject(UltimasObras).lista;

  protected readonly quando = quando;
  protected readonly ultimas = computed(() => this.abertas().slice(0, ULTIMAS));

  // Estoque fora do escopo por enquanto: quando voltar, o atalho entra aqui e no menu (app.ts).
  protected readonly atalhos: Atalho[] = [
    {
      rotulo: 'Nova obra',
      icone: 'bi-plus-lg',
      rota: '/obras/nova',
      dica: 'Cadastrar uma nova obra',
    },
    { rotulo: 'Ver obras', icone: 'bi-briefcase', rota: '/obras', dica: 'Abrir a lista de obras' },
    {
      rotulo: 'Buscar orçamento',
      icone: 'bi-search',
      rota: '/obras',
      parametros: { buscar: '1' },
      dica: 'Procurar uma obra por número, nome ou cliente',
    },
    {
      rotulo: 'Cadastrar cliente',
      icone: 'bi-person-plus',
      rota: '/clientes/novo',
      dica: 'Cadastrar um novo cliente',
    },
    {
      rotulo: 'Fornecedores',
      icone: 'bi-truck',
      rota: '/fornecedores',
      dica: 'Abrir a lista de fornecedores',
    },
    {
      rotulo: 'Esquadrias',
      icone: 'bi-layout-split',
      rota: '/cadastros/esquadrias',
      dica: 'Abrir os modelos de esquadria',
    },
    {
      rotulo: 'Materiais',
      icone: 'bi-box',
      rota: '/cadastros/materiais',
      dica: 'Abrir a lista de materiais',
    },
    {
      rotulo: 'Parâmetros',
      icone: 'bi-sliders',
      rota: '/sistema/parametros',
      dica: 'Alterar os parâmetros do cálculo',
    },
  ];
}
