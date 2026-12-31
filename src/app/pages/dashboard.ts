import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { mensagemErro } from '../core/api';
import { DadosDashboard, DashboardApi, Periodo } from '../core/dashboard-api';
import { CelulaCsv, baixarCsv } from '../shared/csv';
import { data, diaLocal, diaMes, moeda, moedaCurta, nomeMes, quando } from '../shared/formato';
import { SrcButton } from '../shared/src-button';

/** Topo do eixo e as linhas de grade: passo redondo, com no maximo 4 linhas. */
export function escala(maior: number): { topo: number; linhas: number[] } {
  if (maior <= 0) return { topo: 1, linhas: [] };
  const base = 10 ** Math.floor(Math.log10(maior / 4));
  const passo = [1, 2, 5, 10].map((m) => m * base).find((p) => maior / p <= 4)!;
  const linhas = Array.from({ length: Math.floor(maior / passo) }, (_, i) => (i + 1) * passo);
  return { topo: maior * 1.05, linhas };
}

/** Os quadros do dashboard em um arquivo so, um embaixo do outro. */
export function linhasCsv(d: DadosDashboard): CelulaCsv[][] {
  const t = d.totais;
  return [
    ['Resumo'],
    ['Período', `${d.meses} meses`],
    ['Dados de', new Date(d.geradoEm).toLocaleString('pt-BR').replace(',', '')],
    ['Aprovado (R$)', t.aprovado],
    ['Orçado (R$)', t.orcado],
    ['Aprovado do valor orçado (%)', t.percentualAprovado],
    ['Valor médio por obra aprovada (R$)', t.valorMedioAprovado],
    [],
    ['Orçado e aprovado por mês'],
    ['Mês', 'Orçado (R$)', 'Aprovado (R$)'],
    ...d.porMes.map((m) => [`${m.mes.slice(5)}/${m.mes.slice(0, 4)}`, m.orcado, m.aprovado]),
    [],
    ['Esquadrias orçadas'],
    ['Esquadria', 'Unidades'],
    ...d.esquadrias.map((e) => [e.descricao, e.unidades]),
    [],
    ['Orçamentos esperando resposta'],
    ['Número', 'Obra', 'Cliente', 'Valor (R$)', 'Enviado em', 'Dias esperando'],
    ...d.esperando.map((o) => [o.numero, o.nome, o.cliente, o.valor, data(o.enviadoEm), o.dias]),
  ];
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, SrcButton],
  styleUrls: ['../shared/tela.scss', './dashboard.scss'],
  template: `
    <div class="topo">
      <div>
        <h1 class="titulo">Dashboard</h1>
        <div class="sub" aria-live="polite">{{ atualizadoEm() }}</div>
      </div>
      <div class="periodos" role="group" aria-label="Período">
        @for (p of periodos; track p) {
          <button
            type="button"
            [class.ativa]="meses() === p"
            [attr.aria-pressed]="meses() === p"
            [title]="'Ver os últimos ' + p + ' meses, contando o atual'"
            (click)="trocar(p)"
          >
            {{ p }} meses
          </button>
        }
        <src-button
          class="ms-sm-2"
          variante="secundaria"
          title="Buscar os números de novo"
          [carregando]="carregando() && !!dados()"
          (click)="carregar()"
          >Atualizar dados</src-button
        >
        <src-button
          variante="secundaria"
          icone="bi-download"
          title="Baixar os dados do período em planilha CSV"
          [carregando]="baixando()"
          [desabilitado]="!dados()"
          (click)="baixar()"
          >Baixar CSV</src-button
        >
      </div>
    </div>

    @if (erro(); as msg) {
      <div class="alert alert-danger py-2" role="alert">{{ msg }}</div>
    }

    @if (dados(); as d) {
      <dl class="numeros">
        <div class="principal">
          <dd [title]="moeda(d.totais.aprovado)" data-teste="aprovado">
            {{ moedaCurta(d.totais.aprovado) }}
          </dd>
          <dt>Aprovado no período</dt>
        </div>
        <div>
          <dd [title]="moeda(d.totais.orcado)">{{ moedaCurta(d.totais.orcado) }}</dd>
          <dt>Orçado no período</dt>
        </div>
        <div>
          <dd>
            {{ d.totais.percentualAprovado === null ? '—' : d.totais.percentualAprovado + '%' }}
          </dd>
          <dt>Do valor orçado foi aprovado</dt>
        </div>
        <div>
          <dd
            [title]="d.totais.valorMedioAprovado === null ? '' : moeda(d.totais.valorMedioAprovado)"
          >
            {{
              d.totais.valorMedioAprovado === null ? '—' : moedaCurta(d.totais.valorMedioAprovado)
            }}
          </dd>
          <dt>Valor médio por obra aprovada</dt>
        </div>
      </dl>

      <div class="graficos">
        <section class="quadro">
          <div class="quadro-topo">
            <h2>Orçado e aprovado por mês</h2>
            @if (d.totais.orcado > 0) {
              <button
                type="button"
                class="link"
                [title]="emTabela() ? 'Mostrar os meses em barras' : 'Mostrar os valores exatos'"
                (click)="emTabela.set(!emTabela())"
              >
                {{ emTabela() ? 'Ver em gráfico' : 'Ver em tabela' }}
              </button>
            }
          </div>
          @if (d.totais.orcado === 0) {
            <p class="sub mt-3 mb-0">
              Nenhum orçamento enviado no período. Abra uma obra com preço formado e clique em
              "Marcar como enviado" para ela contar aqui.
            </p>
          } @else if (emTabela()) {
            <div class="table-responsive">
              <table class="table align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Mês</th>
                    <th scope="col" class="num">Orçado</th>
                    <th scope="col" class="num">Aprovado</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of d.porMes; track m.mes) {
                    <tr>
                      <td>{{ mesAno(m.mes) }}</td>
                      <td class="num">{{ moeda(m.orcado) }}</td>
                      <td class="num">{{ moeda(m.aprovado) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <div class="legenda">
              <span><i class="cor orcado"></i>Orçado, barra inteira</span>
              <span><i class="cor aprovado"></i>Aprovado, parte clara</span>
              <span class="dica">Passe o mouse para ver os valores</span>
            </div>
            <div class="grafico">
              @for (l of eixo().linhas; track l) {
                <div class="grade" [style.bottom.%]="(l / eixo().topo) * 100">
                  <span>{{ moedaCurta(l, l % 1000 ? 1 : 0) }}</span>
                </div>
              }
              <div class="colunas">
                @for (m of d.porMes; track m.mes) {
                  <div
                    class="coluna"
                    tabindex="0"
                    role="img"
                    [attr.aria-label]="
                      mesAno(m.mes) +
                      ': orçado ' +
                      moeda(m.orcado) +
                      ', aprovado ' +
                      moeda(m.aprovado)
                    "
                  >
                    <div class="barra-mes" [style.height.%]="(m.orcado / eixo().topo) * 100">
                      @if (m.orcado > m.aprovado) {
                        <div class="parte orcado" [style.flex-grow]="m.orcado - m.aprovado"></div>
                      }
                      @if (m.aprovado > 0) {
                        <div class="parte aprovado" [style.flex-grow]="m.aprovado"></div>
                      }
                      <div class="balao">
                        <strong>{{ mesAno(m.mes) }}</strong>
                        <span
                          ><i class="cor orcado"></i>Orçado <b>{{ moeda(m.orcado) }}</b></span
                        >
                        <span
                          ><i class="cor aprovado"></i>Aprovado <b>{{ moeda(m.aprovado) }}</b></span
                        >
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>
            <div class="meses" aria-hidden="true">
              @for (m of d.porMes; track m.mes) {
                <span>{{ nomeMes(m.mes) }}</span>
              }
            </div>
          }
        </section>

        <section class="quadro">
          <h2>Esquadrias mais orçadas</h2>
          <div class="sub">Unidades no período</div>
          @for (e of d.esquadrias; track e.id) {
            <div class="modelo">
              <div>
                <span [title]="e.descricao">{{ e.descricao }}</span>
                <b>{{ e.unidades.toLocaleString('pt-BR') }}</b>
              </div>
              <div
                class="medidor"
                [style.width.%]="(e.unidades / d.esquadrias[0].unidades) * 100"
              ></div>
            </div>
          } @empty {
            <p class="sub mt-3 mb-0">Nenhuma esquadria orçada no período.</p>
          }
        </section>
      </div>

      <section class="quadro">
        <h2>Orçamentos esperando resposta</h2>
        @if (d.esperando.length) {
          <div class="sub">
            Os mais antigos primeiro. Vale ligar para estes clientes.
            @if (d.totalEsperando > d.esperando.length) {
              Mostrando {{ d.esperando.length }} de {{ d.totalEsperando }}.
            }
          </div>
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Obra</th>
                  <th scope="col">Cliente</th>
                  <th scope="col" class="num d-none d-sm-table-cell">Valor</th>
                  <th scope="col" class="d-none d-sm-table-cell ps-4">Enviado</th>
                  <th scope="col" class="num">Esperando há</th>
                </tr>
              </thead>
              <tbody>
                @for (o of d.esperando; track o.id) {
                  <tr>
                    <td>
                      <a
                        class="obra"
                        [routerLink]="['/obras', o.id]"
                        [title]="'Abrir a obra ' + o.numero"
                        >{{ o.nome }}</a
                      >
                    </td>
                    <td>{{ o.cliente || '—' }}</td>
                    <td class="num d-none d-sm-table-cell">{{ moeda(o.valor) }}</td>
                    <td class="d-none d-sm-table-cell text-nowrap ps-4">
                      {{ diaMes(o.enviadoEm) }}
                    </td>
                    <td class="num">
                      <b>{{ espera(o.dias) }}</b>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p class="sub mt-3 mb-0">Nenhum orçamento esperando resposta.</p>
        }
      </section>
    } @else if (carregando()) {
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Carregando…</span>
        </div>
      </div>
    }
  `,
})
export class Dashboard {
  private readonly api = inject(DashboardApi);
  private pedido?: Subscription;

  protected readonly periodos: Periodo[] = [3, 6, 12];
  protected readonly moeda = moeda;
  protected readonly moedaCurta = moedaCurta;
  protected readonly nomeMes = nomeMes;
  protected readonly diaMes = diaMes;

  protected readonly meses = signal<Periodo>(12);
  protected readonly dados = signal<DadosDashboard | null>(null);
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly emTabela = signal(false);
  protected readonly baixando = signal(false);

  protected readonly eixo = computed(() =>
    escala(Math.max(0, ...(this.dados()?.porMes ?? []).map((m) => m.orcado))),
  );
  protected readonly atualizadoEm = computed(() => {
    const d = this.dados();
    return d ? `Dados de ${quando(d.geradoEm).toLowerCase().replace(', ', ', às ')}` : '';
  });

  constructor() {
    this.carregar();
  }

  protected trocar(meses: Periodo): void {
    this.meses.set(meses);
    this.carregar();
  }

  protected carregar(): void {
    // Troca rapida de periodo: so vale a ultima resposta.
    this.pedido?.unsubscribe();
    this.carregando.set(true);
    this.erro.set(null);
    this.pedido = this.api.obter(this.meses()).subscribe({
      next: (d) => {
        this.dados.set(d);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        // Numeros de outro periodo sob o botao escolhido enganariam.
        if (this.dados()?.meses !== this.meses()) this.dados.set(null);
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  /** Busca de novo, com as listas inteiras: a tela mostra so o comeco delas. */
  protected baixar(): void {
    this.baixando.set(true);
    this.erro.set(null);
    this.api.obter(this.meses(), true).subscribe({
      next: (d) => {
        this.baixando.set(false);
        baixarCsv(`dashboard-${d.meses}-meses-${diaLocal()}.csv`, linhasCsv(d));
      },
      error: (e: unknown) => {
        this.baixando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  protected mesAno(mes: string): string {
    return `${nomeMes(mes)} ${mes.slice(0, 4)}`;
  }

  protected espera(dias: number): string {
    if (dias <= 0) return 'menos de 1 dia';
    return dias === 1 ? '1 dia' : `${dias} dias`;
  }
}
