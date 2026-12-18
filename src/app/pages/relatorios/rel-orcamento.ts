import { Component, computed, input } from '@angular/core';
import { AUXILIARES, ItemObra } from '../../core/obras-api';
import { valorPorExtenso } from '../../shared/extenso';
import { moeda, numero } from '../../shared/formato';
import { RelCabecalho } from './cabecalho';
import { DadosRelatorio, OpcoesRelatorio, TipoRelatorio } from './catalogo';

/** Linha de item com o que os relatorios de orcamento mostram. */
interface LinhaItem {
  it: ItemObra;
  serie: string;
  esquadria: string;
  descricao: string;
  acabamento: string;
  modulos: string;
  auxiliares: { nome: string; valor: number }[];
  m2: number;
  pesoLiquido: number;
  pesoBruto: number;
  unitario: number | null;
  total: number | null;
}

/** Planilha de orcamento, espelho da obra, espelho resumido e planilha de medicao. */
@Component({
  selector: 'app-rel-orcamento',
  imports: [RelCabecalho],
  styleUrl: './relatorio.scss',
  template: `
    @let d = dados();
    <div class="folha">
      <app-rel-cabecalho [dados]="d" [titulo]="tituloFolha()" />

      @switch (tipo()) {
        @case ('planilha-orcamento') {
          <table class="rel">
            <thead>
              <tr>
                <th>Item</th>
                <th>Tipo</th>
                <th>Elevação</th>
                <th class="num">Qtde.</th>
                <th class="num">Largura × Altura</th>
                @if (opcoes().comPesos) {
                  <th class="num">Peso unit.</th>
                  <th class="num">Peso total</th>
                }
                <th class="num">Unitário (R$)</th>
                <th class="num">Total (R$)</th>
              </tr>
            </thead>
            <tbody>
              @for (l of linhas(); track l.it.id) {
                <tr>
                  <td>{{ l.it.numero }}</td>
                  <td>{{ l.it.tipo }}</td>
                  <td>
                    <strong>{{ l.descricao }}</strong>
                    <div class="apagado">
                      Linha {{ l.serie }}
                      @if (l.acabamento) {
                        · {{ l.acabamento }}
                      }
                      @if (l.it.localizacao) {
                        · {{ l.it.localizacao }}
                      }
                      @if (l.modulos) {
                        · {{ l.modulos }}
                      }
                    </div>
                    @if (l.it.observacao) {
                      <div class="apagado">{{ l.it.observacao }}</div>
                    }
                  </td>
                  <td class="num">{{ l.it.quantidade }}</td>
                  <td class="num">{{ l.it.largura }} × {{ l.it.altura }}</td>
                  @if (opcoes().comPesos) {
                    <td class="num">{{ numero(l.pesoBruto / l.it.quantidade, 3) }}</td>
                    <td class="num">{{ numero(l.pesoBruto, 3) }}</td>
                  }
                  <td class="num">{{ l.unitario === null ? '' : moeda(l.unitario) }}</td>
                  <td class="num">{{ l.total === null ? '' : moeda(l.total) }}</td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr>
                <td [attr.colspan]="opcoes().comPesos ? 6 : 5">Total</td>
                @if (opcoes().comPesos) {
                  <td class="num">{{ numero(totalPeso(), 3) }}</td>
                }
                <td></td>
                <td class="num">{{ d.preco ? moeda(d.preco.resumo.valorVenda) : '' }}</td>
              </tr>
            </tfoot>
          </table>
          @if (d.preco) {
            <div class="extenso">({{ extenso() }})</div>
          }
          @if (opcoes().comPesos) {
            <div class="observacoes">
              <strong>Considerações gerais</strong><br />
              Visando a redução do custo da matéria-prima, o preço final foi calculado em função do
              aproveitamento dos materiais. Caso haja cancelamento ou alteração de medida em algum
              dos itens deste orçamento, será necessário o recálculo dos custos da matéria-prima em
              função do aproveitamento, podendo haver alterações no preço final dos demais itens.
            </div>
          }
          @if (d.obra.observacoes) {
            <div class="observacoes">{{ d.obra.observacoes }}</div>
          }
          @if (d.parametros.observacoesOrcamento) {
            <div class="observacoes">{{ d.parametros.observacoesOrcamento }}</div>
          }
          <div class="assinatura">
            ______________________________________<br />
            De acordo em ____/____/________
          </div>
        }

        @case ('espelho') {
          @for (l of linhasFiltradas(); track l.it.id) {
            <div class="bloco">
              <div class="grade-dados">
                <span><span class="rotulo">Item</span> {{ l.it.numero }}</span>
                <span><span class="rotulo">Tipo</span> {{ l.it.tipo }}</span>
                <span><span class="rotulo">Esquadria</span> {{ l.esquadria }}</span>
                <span><span class="rotulo">Linha</span> {{ l.serie }}</span>
                <span><span class="rotulo">Quantidade</span> {{ l.it.quantidade }}</span>
                <span><span class="rotulo">Largura</span> {{ l.it.largura }}</span>
                <span><span class="rotulo">Altura</span> {{ l.it.altura }}</span>
                @if (l.modulos) {
                  <span><span class="rotulo">Módulos</span> {{ l.modulos }}</span>
                }
              </div>
              <div class="mt-1"><span class="rotulo">Especificação</span> {{ l.descricao }}</div>
              <div class="grade-dados mt-1">
                <span><span class="rotulo">Acabamento</span> {{ l.acabamento || 'Natural' }}</span>
                <span><span class="rotulo">Localização</span> {{ l.it.localizacao }}</span>
              </div>
              @if (l.auxiliares.length) {
                <div class="mt-1">
                  <span class="rotulo">Medidas auxiliares</span>
                  @for (a of l.auxiliares; track a.nome) {
                    {{ a.nome }}: {{ a.valor }}&nbsp;&nbsp;
                  }
                </div>
              }
              @if (l.it.observacao) {
                <div class="mt-1 apagado">{{ l.it.observacao }}</div>
              }
              <div class="grade-dados mt-1">
                <span
                  ><span class="rotulo">Peso unitário</span>
                  {{ numero(l.pesoBruto / l.it.quantidade, 3) }} kg</span
                >
                <span><span class="rotulo">Peso total</span> {{ numero(l.pesoBruto, 3) }} kg</span>
                <span><span class="rotulo">Metros quadrados</span> {{ numero(l.m2, 3) }}</span>
              </div>
            </div>
          }
          <div class="totais">
            <div><span class="rotulo">Peso total bruto</span> {{ numero(totalPeso(), 3) }} kg</div>
            <div>
              <span class="rotulo">Total de metros quadrados</span> {{ numero(totalM2(), 3) }}
            </div>
          </div>
          <div class="assinatura">
            ______________________________________<br />
            Aprovado pelo cliente em ____/____/________
          </div>
        }

        @case ('espelho-resumido') {
          <table class="rel">
            <thead>
              <tr>
                <th>Item</th>
                <th>Tipo</th>
                <th>Descrição</th>
                <th class="num">Qtde</th>
                <th class="num">( L )</th>
                <th class="num">( H )</th>
                <th class="num">P. líquido</th>
                <th class="num">P. bruto</th>
                <th>Acabamento</th>
                <th>Localização</th>
                <th>Série</th>
              </tr>
            </thead>
            <tbody>
              @for (l of linhas(); track l.it.id) {
                <tr>
                  <td>{{ l.it.numero }}</td>
                  <td>{{ l.it.tipo }}</td>
                  <td>{{ l.descricao }}</td>
                  <td class="num">{{ l.it.quantidade }}</td>
                  <td class="num">{{ l.it.largura }}</td>
                  <td class="num">{{ l.it.altura }}</td>
                  <td class="num">{{ numero(l.pesoLiquido, 3) }}</td>
                  <td class="num">{{ numero(l.pesoBruto, 3) }}</td>
                  <td>{{ l.acabamento }}</td>
                  <td>{{ l.it.localizacao }}</td>
                  <td>{{ l.serie }}</td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr>
                <td colspan="6">Peso total</td>
                <td class="num">{{ numero(totalLiquido(), 3) }}</td>
                <td class="num">{{ numero(totalPeso(), 3) }}</td>
                <td colspan="3">{{ numero(totalM2(), 3) }} m²</td>
              </tr>
            </tfoot>
          </table>
        }

        @case ('planilha-medicao') {
          @for (l of linhasFiltradas(); track l.it.id; let primeiro = $first) {
            <div class="bloco" [class.quebra]="!primeiro">
              <div class="grade-dados">
                <span><span class="rotulo">Item</span> {{ l.it.numero }}</span>
                <span><span class="rotulo">Esquadria</span> {{ l.esquadria }}</span>
                <span><span class="rotulo">Série</span> {{ l.serie }}</span>
                <span><span class="rotulo">Tipo</span> {{ l.it.tipo }}</span>
                <span><span class="rotulo">Acabamento</span> {{ l.acabamento || 'Natural' }}</span>
                <span><span class="rotulo">Localização</span> {{ l.it.localizacao }}</span>
                <span><span class="rotulo">Qtde.</span> {{ l.it.quantidade }}</span>
                <span
                  ><span class="rotulo">Módulos</span> horizontais {{ l.it.m ?? '–' }}, verticais
                  {{ l.it.n ?? '–' }}</span
                >
              </div>
              <div class="mt-1">{{ l.descricao }}</div>
              <div class="mt-1">
                <span class="rotulo">Dimensões do orçamento</span> L {{ l.it.largura }} × H
                {{ l.it.altura }}
                @for (a of l.auxiliares; track a.nome) {
                  · {{ a.nome }} {{ a.valor }}
                }
              </div>
              <table class="rel mt-2">
                <thead>
                  <tr>
                    <th class="centro">Peça</th>
                    <th>Largura medida</th>
                    <th>Altura medida</th>
                    <th>Observações</th>
                  </tr>
                </thead>
                <tbody>
                  @for (n of pecas(l.it.quantidade); track n) {
                    <tr>
                      <td class="centro">{{ n }}</td>
                      <td>&nbsp;</td>
                      <td>&nbsp;</td>
                      <td>&nbsp;</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }
      }
    </div>
  `,
})
export class RelOrcamento {
  readonly tipo = input.required<TipoRelatorio>();
  readonly dados = input.required<DadosRelatorio>();
  readonly opcoes = input.required<OpcoesRelatorio>();
  readonly titulo = input.required<string>();

  protected readonly moeda = moeda;
  protected readonly numero = numero;

  protected readonly tituloFolha = computed(() =>
    this.tipo() === 'planilha-orcamento' && this.opcoes().comPesos
      ? 'Planilha de especificação'
      : this.titulo(),
  );

  protected readonly linhas = computed<LinhaItem[]>(() => {
    const d = this.dados();
    const cores = new Map(d.cores.map((c) => [c.codigo, c.descricao]));
    const calc = new Map(d.calculo.itens.map((i) => [i.itemId, i]));
    const venda = new Map((d.preco?.itens ?? []).map((i) => [i.itemId, i]));
    return d.obra.itens
      .filter((it) => it.calcula)
      .map((it) => {
        const c = calc.get(it.id);
        const v = venda.get(it.id);
        return {
          it,
          serie: it.esquadria.serie,
          esquadria: it.esquadria.codigo,
          descricao: it.esquadria.descricao,
          acabamento: it.corCodigo ? (cores.get(it.corCodigo) ?? it.corCodigo) : '',
          modulos: it.m || it.n ? `${it.m ?? 1} × ${it.n ?? 1} módulos` : '',
          auxiliares: AUXILIARES.filter((a) => it[a] !== null).map((a) => ({
            nome: a.toUpperCase(),
            valor: it[a] as number,
          })),
          m2: (it.largura / 1000) * (it.altura / 1000) * it.quantidade,
          pesoLiquido: c?.pesos.total ?? 0,
          pesoBruto: c?.pesosBrutos.total ?? 0,
          unitario: v ? v.valorUnitario : null,
          total: v ? v.valorVenda : null,
        };
      });
  });

  protected readonly linhasFiltradas = computed(() => {
    const item = this.opcoes().item;
    return item ? this.linhas().filter((l) => l.it.numero === item) : this.linhas();
  });

  protected readonly totalPeso = computed(() =>
    this.linhasFiltradas().reduce((t, l) => t + l.pesoBruto, 0),
  );
  protected readonly totalLiquido = computed(() =>
    this.linhas().reduce((t, l) => t + l.pesoLiquido, 0),
  );
  protected readonly totalM2 = computed(() => this.linhasFiltradas().reduce((t, l) => t + l.m2, 0));
  protected readonly extenso = computed(() =>
    valorPorExtenso(this.dados().preco?.resumo.valorVenda ?? 0),
  );

  /** 1..n, para as linhas em branco da medicao (no maximo 30 por item). */
  protected pecas(qtd: number): number[] {
    return Array.from({ length: Math.min(Math.max(qtd, 1), 30) }, (_, i) => i + 1);
  }
}
