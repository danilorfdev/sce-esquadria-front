import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { AUXILIARES, GrupoAproveitamento, ItemObra, ResultadoItem } from '../../core/obras-api';
import { moeda, numero } from '../../shared/formato';
import { RelCabecalho } from './cabecalho';
import {
  DadosRelatorio,
  LETRA_CATEGORIA,
  NOME_CATEGORIA,
  OpcoesRelatorio,
  TipoRelatorio,
} from './catalogo';

const MAX_ETIQUETAS = 900;

interface Etiqueta {
  chave: string;
  titulo: string;
  linhas: string[];
  contagem: string;
}

/** Relatorios de producao: corte, barras, sobras, vidros, composicao e etiquetas. */
@Component({
  selector: 'app-rel-producao',
  imports: [NgTemplateOutlet, RelCabecalho],
  styleUrl: './relatorio.scss',
  template: `
    @let d = dados();
    @let c = d.calculo;
    <div class="folha">
      <app-rel-cabecalho
        [dados]="d"
        [titulo]="tituloFolha()"
        [mostrarCliente]="tipo() === 'etiquetas'"
      />

      @switch (tipo()) {
        @case ('folha-corte') {
          @for (r of itensFiltrados(); track r.calc.itemId; let primeiro = $first) {
            <div [class.quebra]="!primeiro">
              <ng-container
                [ngTemplateOutlet]="cabItem"
                [ngTemplateOutletContext]="{ $implicit: r.obra }"
              />
              <table class="rel">
                <thead>
                  <tr>
                    <th>Classe</th>
                    <th>PS</th>
                    <th>Material</th>
                    <th>Descrição</th>
                    <th class="centro">Uso</th>
                    <th class="num">Qtde.</th>
                    <th class="num">Medida</th>
                    <th class="centro">Ângulo</th>
                    <th class="num">Peso</th>
                    @if (opcoes().comRubricas) {
                      <th class="centro">Ok / Nok</th>
                    }
                    <th>Observação</th>
                  </tr>
                </thead>
                <tbody>
                  @if (opcoes().partes.perfis) {
                    @for (l of r.calc.cortes; track $index) {
                      <tr>
                        <td>{{ l.classe }}</td>
                        <td>{{ l.posicao }}</td>
                        <td>{{ l.material.codigo }}</td>
                        <td>{{ l.material.descricao }}</td>
                        <td class="centro">{{ l.uso }}</td>
                        <td class="num">{{ l.quantidade }}</td>
                        <td class="num">{{ numero(l.medida, 1) }}</td>
                        <td class="centro">{{ l.angulo }}</td>
                        <td class="num">{{ numero(l.pesoKg, 3) }}</td>
                        @if (opcoes().comRubricas) {
                          <td class="centro"><span class="caixa-ok"></span></td>
                        }
                        <td>{{ l.observacao }}</td>
                      </tr>
                    }
                  }
                  @if (opcoes().partes.acessorios) {
                    @for (a of r.calc.acessorios; track $index) {
                      <tr>
                        <td>{{ a.classe }}</td>
                        <td></td>
                        <td>{{ a.material.codigo }}</td>
                        <td>{{ a.material.descricao }}</td>
                        <td></td>
                        <td class="num">{{ numero(a.quantidade, 2) }}</td>
                        <td>{{ a.unidade }}</td>
                        <td></td>
                        <td></td>
                        @if (opcoes().comRubricas) {
                          <td class="centro"><span class="caixa-ok"></span></td>
                        }
                        <td></td>
                      </tr>
                    }
                  }
                  @if (opcoes().partes.vidros) {
                    @for (v of r.calc.vidros; track $index) {
                      <tr>
                        <td>CH</td>
                        <td></td>
                        <td>{{ v.material.codigo }}</td>
                        <td>{{ v.material.descricao }}</td>
                        <td class="centro">{{ v.uso }} × {{ v.uso2 }}</td>
                        <td class="num">{{ v.quantidade }}</td>
                        <td class="num" colspan="2">
                          {{ numero(v.largura, 0) }} × {{ numero(v.altura, 0) }}
                        </td>
                        <td class="num">{{ numero(v.m2, 3) }} m²</td>
                        @if (opcoes().comRubricas) {
                          <td class="centro"><span class="caixa-ok"></span></td>
                        }
                        <td></td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
              @if (r.calc.erros.length) {
                <p class="apagado">Linhas fora do cálculo: {{ r.calc.erros.join('; ') }}</p>
              }
              <div class="grade-dados">
                <span
                  ><span class="rotulo">Peso unitário</span>
                  {{ numero(r.calc.pesos.total / r.calc.quantidade, 3) }} kg</span
                >
                <span
                  ><span class="rotulo">Peso total</span>
                  {{ numero(r.calc.pesos.total, 3) }} kg</span
                >
              </div>
              @if (opcoes().comRubricas) {
                <div class="rubricas">
                  @for (etapa of etapas; track etapa) {
                    <div>{{ etapa }}<br />Data ___/___ Rubrica</div>
                  }
                </div>
              }
            </div>
          }
        }

        @case ('orientacao-corte') {
          @for (cor of cores(); track cor) {
            <h3 class="grupo">Beneficiamento {{ cor }} {{ nomeCor(cor) }}</h3>
            @for (g of gruposDaCor(cor); track g.materialId) {
              <div class="bloco">
                <h4 class="subgrupo">
                  {{ g.codigo }} — {{ g.descricao }}
                  <span class="apagado">(barra útil {{ g.comprimentoUtilMm }} mm)</span>
                </h4>
                <table class="rel">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Separar</th>
                      <th>Cortar por barra</th>
                      <th class="centro">Ângulo</th>
                      <th>Sobra</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (p of g.plano; track $index) {
                      <tr>
                        <td>{{ p.item }}</td>
                        <td>
                          {{ p.barras }} {{ p.origem === 'barra' ? 'barra(s)' : 'sobra(s)' }} de
                          {{ numero(p.comprimento, 0) }} mm
                        </td>
                        <td>{{ p.cortesPorBarra }} × {{ numero(p.medida, 1) }} mm</td>
                        <td class="centro">{{ p.angulo }}</td>
                        <td>{{ p.barras }} × {{ numero(p.sobraMm, 1) }} mm</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          }
        }

        @case ('cortes-medida') {
          @for (cor of cores(); track cor) {
            <h3 class="grupo">Beneficiamento {{ cor }} {{ nomeCor(cor) }}</h3>
            @for (m of cortesPorMaterial(cor); track m.codigo) {
              <h4 class="subgrupo">{{ m.codigo }} — {{ m.descricao }}</h4>
              <table class="rel">
                <thead>
                  <tr>
                    <th class="num">Qtde.</th>
                    <th class="num">Medida</th>
                    <th class="centro">Ângulo</th>
                    <th class="num">Peso</th>
                    <th>Esquadrias</th>
                  </tr>
                </thead>
                <tbody>
                  @for (l of m.cortes; track $index) {
                    <tr>
                      <td class="num">{{ l.quantidade }}</td>
                      <td class="num">{{ numero(l.medida, 1) }}</td>
                      <td class="centro">{{ l.angulo }}</td>
                      <td class="num">{{ numero(l.pesoKg, 3) }}</td>
                      <td>{{ l.itens.join(', ') }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="3">Total</td>
                    <td class="num">{{ numero(m.peso, 3) }}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            }
          }
        }

        @case ('barras') {
          @for (cor of cores(); track cor) {
            <h3 class="grupo">Beneficiamento {{ cor }} {{ nomeCor(cor) }}</h3>
            <table class="rel">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Descrição</th>
                  <th class="num">Barra</th>
                  <th class="num">Qtde.</th>
                  <th class="num">Peso (kg)</th>
                  <th class="num">Sobra (kg)</th>
                  <th class="num">(%)</th>
                  <th class="centro">S/T/V</th>
                </tr>
              </thead>
              <tbody>
                @for (g of gruposDaCor(cor); track g.materialId) {
                  <tr>
                    <td>{{ g.codigo }}</td>
                    <td>{{ g.descricao }}</td>
                    <td class="num">{{ g.comprimentoBarraMm }}</td>
                    <td class="num">{{ g.barras }}</td>
                    <td class="num">{{ numero(g.pesoBruto, 3) }}</td>
                    <td class="num">{{ numero(g.pesoBruto - g.pesoLiquido, 3) }}</td>
                    <td class="num">{{ numero(g.perda, 2) }}</td>
                    <td class="centro">{{ letra[g.categoria] }}</td>
                  </tr>
                }
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="4">Peso total do beneficiamento</td>
                  <td class="num">{{ numero(somaCor(cor, 'pesoBruto'), 3) }}</td>
                  <td class="num">
                    {{ numero(somaCor(cor, 'pesoBruto') - somaCor(cor, 'pesoLiquido'), 3) }}
                  </td>
                  <td class="num">{{ numero(perdaCor(cor), 2) }}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          }
          <ng-container [ngTemplateOutlet]="totaisCategoria" />
        }

        @case ('barras-item') {
          @for (r of itensFiltrados(); track r.calc.itemId) {
            @if (barrasDoItem(r.calc.numero).length) {
              <h3 class="grupo">
                Item {{ r.calc.numero }} · {{ r.calc.tipo }} · {{ r.calc.descricao }}
              </h3>
              <table class="rel">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Descrição</th>
                    <th>Cor</th>
                    <th class="num">Barras</th>
                    <th class="num">Peso (kg)</th>
                    <th>Sól./Tub./Vent.</th>
                  </tr>
                </thead>
                <tbody>
                  @for (b of barrasDoItem(r.calc.numero); track $index) {
                    <tr>
                      <td>{{ b.g.codigo }}</td>
                      <td>{{ b.g.descricao }}</td>
                      <td>{{ b.g.cor }}</td>
                      <td class="num">{{ b.barras }}</td>
                      <td class="num">{{ numero(b.pesoBruto, 3) }}</td>
                      <td>{{ nomeCategoria[b.g.categoria] }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="4">Total do item</td>
                    <td class="num">{{ numero(r.calc.pesosBrutos.total, 3) }}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            }
          }
          <ng-container [ngTemplateOutlet]="totaisCategoria" />
        }

        @case ('sobras') {
          @for (cor of cores(); track cor) {
            @if (sobrasDaCor(cor).length) {
              <h3 class="grupo">Beneficiamento {{ cor }} {{ nomeCor(cor) }}</h3>
              @for (s of sobrasDaCor(cor); track s.g.materialId) {
                <h4 class="subgrupo">{{ s.g.codigo }} — {{ s.g.descricao }}</h4>
                <table class="rel">
                  <thead>
                    <tr>
                      <th class="num">Quant.</th>
                      <th class="num">Medida (mm)</th>
                      <th class="num">Peso (kg)</th>
                      <th class="num">Valor de custo</th>
                      <th class="num">Valor da sucata</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (l of s.linhas; track l.medida) {
                      <tr>
                        <td class="num">{{ l.quantidade }}</td>
                        <td class="num">{{ numero(l.medida, 1) }}</td>
                        <td class="num">{{ numero(l.peso, 3) }}</td>
                        <td class="num">{{ moeda(l.custo) }}</td>
                        <td class="num">{{ moeda(l.sucata) }}</td>
                      </tr>
                    }
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colspan="2">Total</td>
                      <td class="num">{{ numero(s.g.pesoSobras, 3) }}</td>
                      <td class="num">{{ moeda(s.custo) }}</td>
                      <td class="num">{{ moeda(s.sucata) }}</td>
                    </tr>
                  </tfoot>
                </table>
              }
            }
          }
          <p>
            <span class="rotulo">Peso total das sobras</span>
            {{ numero(c.aproveitamento.pesoSobras, 3) }} kg · <span class="rotulo">sucata</span>
            {{ moeda(c.aproveitamento.valorSucata) }}
          </p>
        }

        @case ('corte-vidro') {
          @for (m of vidrosPorMaterial(); track m.codigo) {
            <h3 class="grupo">
              {{ m.codigo }} — {{ m.descricao }}
              @if (m.espessura) {
                · espessura {{ m.espessura }} mm
              }
            </h3>
            <table class="rel">
              <thead>
                <tr>
                  <th class="num">Quantidade</th>
                  <th class="num">Largura × Altura</th>
                  <th class="num">M²</th>
                  <th>Item / tipo</th>
                  <th>Observações</th>
                </tr>
              </thead>
              <tbody>
                @for (v of m.pecas; track $index) {
                  <tr>
                    <td class="num">{{ v.quantidade }}</td>
                    <td class="num">{{ numero(v.largura, 0) }} × {{ numero(v.altura, 0) }}</td>
                    <td class="num">{{ numero(v.m2, 3) }}</td>
                    <td>{{ v.item }} · {{ v.tipo }}</td>
                    <td></td>
                  </tr>
                }
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="2">Total</td>
                  <td class="num">{{ numero(m.m2, 3) }}</td>
                  <td colspan="2"></td>
                </tr>
              </tfoot>
            </table>
          } @empty {
            <p class="vazio-rel">Nenhuma peça de vidro ou chapa nesta obra.</p>
          }
        }

        @case ('composicao') {
          @for (r of itensFiltrados(); track r.calc.itemId; let primeiro = $first) {
            <div [class.quebra]="!primeiro">
              <ng-container
                [ngTemplateOutlet]="cabItem"
                [ngTemplateOutletContext]="{ $implicit: r.obra }"
              />
              <table class="rel">
                <thead>
                  <tr>
                    <th>Parte</th>
                    <th>Classe</th>
                    <th>PS</th>
                    <th>Material</th>
                    <th class="num">Qtde.</th>
                    <th class="centro">U</th>
                    <th>Fórmula</th>
                    <th class="centro">U</th>
                    <th>Fórmula 2</th>
                    <th class="centro">Ângulo</th>
                    <th>Condição lógica</th>
                  </tr>
                </thead>
                <tbody>
                  @for (l of composicaoDoItem(r.obra.numero); track l.id) {
                    <tr>
                      <td>{{ l.origem === 'E' ? 'Esq.' : 'CM' }}</td>
                      <td>{{ l.classe }}</td>
                      <td>{{ l.posicao }}</td>
                      <td>
                        {{ l.material?.codigo ?? l.materialCodigoAntigo }}
                        <span class="apagado">{{ l.material?.descricao }}</span>
                      </td>
                      <td class="num">{{ l.quantidade }}</td>
                      <td class="centro">{{ l.uso }}</td>
                      <td>{{ l.formula }}</td>
                      <td class="centro">{{ l.uso2 }}</td>
                      <td>{{ l.formula2 }}</td>
                      <td class="centro">{{ l.angulo }}</td>
                      <td>{{ l.condicao }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        }

        @case ('etiquetas') {
          @if (etiquetas().length >= maxEtiquetas) {
            <p class="apagado">
              Mostrando as primeiras {{ maxEtiquetas }} etiquetas. Escolha um item.
            </p>
          }
          <div class="etiquetas">
            @for (e of etiquetas(); track e.chave) {
              <div class="etiqueta">
                <strong>{{ e.titulo }}</strong>
                @for (l of e.linhas; track $index) {
                  <div>{{ l }}</div>
                }
                <div class="num">{{ e.contagem }}</div>
              </div>
            }
          </div>
        }
      }
    </div>

    <ng-template #cabItem let-it>
      <div class="bloco">
        <div class="grade-dados">
          <span><span class="rotulo">Item</span> {{ it.numero }}</span>
          <span><span class="rotulo">Esquadria</span> {{ it.esquadria.codigo }}</span>
          <span><span class="rotulo">Tipo</span> {{ it.tipo }}</span>
          <span><span class="rotulo">Série</span> {{ it.esquadria.serie }}</span>
          <span><span class="rotulo">Quantidade</span> {{ it.quantidade }}</span>
          <span><span class="rotulo">Largura</span> {{ it.largura }}</span>
          <span><span class="rotulo">Altura</span> {{ it.altura }}</span>
          <span><span class="rotulo">Acabamento</span> {{ descricaoCor(it.corCodigo) }}</span>
          <span><span class="rotulo">Localização</span> {{ it.localizacao }}</span>
          @if (it.m || it.n) {
            <span
              ><span class="rotulo">Módulos</span> M {{ it.m ?? '–' }} · N {{ it.n ?? '–' }}</span
            >
          }
        </div>
        <div>{{ it.esquadria.descricao }}</div>
        @if (auxiliares(it); as aux) {
          @if (aux) {
            <div><span class="rotulo">Medidas auxiliares</span> {{ aux }}</div>
          }
        }
      </div>
    </ng-template>

    <ng-template #totaisCategoria>
      <table class="rel mt-2">
        <thead>
          <tr>
            <th>Totais da obra (peso bruto)</th>
            <th class="num">kg</th>
          </tr>
        </thead>
        <tbody>
          @for (k of categorias; track k) {
            <tr>
              <td>{{ nomeCategoria[k] }}</td>
              <td class="num">{{ numero(dados().calculo.aproveitamento.pesosBrutos[k], 3) }}</td>
            </tr>
          }
        </tbody>
        <tfoot>
          <tr>
            <td>
              Total de sólidos e tubulares · sobras
              {{ numero(dados().calculo.aproveitamento.pesoSobras, 3) }} kg · perda
              {{ numero(dados().calculo.aproveitamento.perda, 2) }}%
            </td>
            <td class="num">{{ numero(dados().calculo.aproveitamento.pesosBrutos.total, 3) }}</td>
          </tr>
        </tfoot>
      </table>
    </ng-template>
  `,
})
export class RelProducao {
  readonly tipo = input.required<TipoRelatorio>();
  readonly dados = input.required<DadosRelatorio>();
  readonly opcoes = input.required<OpcoesRelatorio>();
  readonly titulo = input.required<string>();

  protected readonly moeda = moeda;
  protected readonly numero = numero;
  protected readonly letra = LETRA_CATEGORIA;
  protected readonly nomeCategoria = NOME_CATEGORIA;
  protected readonly maxEtiquetas = MAX_ETIQUETAS;
  protected readonly categorias = [
    'solidoNatural',
    'solidoBeneficiado',
    'ventilado',
    'tubularNatural',
    'tubularBeneficiado',
  ] as const;
  protected readonly etapas = [
    'Montagem componentes',
    'Aprov. dir. técnico',
    'Usinagem',
    'Montagem quadros',
    'Embalagem / expedição',
  ];

  protected readonly tituloFolha = computed(() =>
    this.tipo() === 'folha-corte' && !this.opcoes().comRubricas
      ? 'Folha para conferência'
      : this.tipo() === 'etiquetas'
        ? `Etiquetas de ${this.opcoes().modoEtiquetas}`
        : this.titulo(),
  );

  private readonly nomesCores = computed(
    () => new Map(this.dados().cores.map((c) => [c.codigo, c.descricao])),
  );
  protected descricaoCor(codigo: string | null): string {
    return codigo ? (this.nomesCores().get(codigo) ?? codigo) : 'Natural';
  }
  protected nomeCor(codigo: string): string {
    const nome = this.nomesCores().get(codigo);
    return nome && nome !== codigo ? `— ${nome}` : '';
  }

  /** Itens que calculam, com o item da obra ao lado do resultado. */
  protected readonly itensFiltrados = computed(() => {
    const d = this.dados();
    const obra = new Map(d.obra.itens.map((i) => [i.id, i]));
    const item = this.opcoes().item;
    return d.calculo.itens
      .filter((i) => i.calcula && (!item || i.numero === item))
      .map((calc) => ({ calc, obra: obra.get(calc.itemId) as ItemObra }))
      .filter((r) => r.obra);
  });

  protected auxiliares(it: ItemObra): string {
    return AUXILIARES.filter((a) => it[a] !== null)
      .map((a) => `${a.toUpperCase()}: ${it[a]}`)
      .join('  ');
  }

  protected readonly cores = computed(() => [
    ...new Set(this.dados().calculo.aproveitamento.grupos.map((g) => g.cor)),
  ]);
  protected gruposDaCor(cor: string): GrupoAproveitamento[] {
    return this.dados().calculo.aproveitamento.grupos.filter((g) => g.cor === cor);
  }
  protected somaCor(cor: string, campo: 'pesoBruto' | 'pesoLiquido'): number {
    return this.gruposDaCor(cor).reduce((t, g) => t + g[campo], 0);
  }
  protected perdaCor(cor: string): number {
    const b = this.somaCor(cor, 'pesoBruto');
    return b ? ((b - this.somaCor(cor, 'pesoLiquido')) / b) * 100 : 0;
  }

  protected cortesPorMaterial(cor: string) {
    const porMaterial = new Map<
      string,
      { codigo: string; descricao: string; peso: number; cortes: ResultadoCorte[] }
    >();
    for (const l of this.dados().calculo.listaCorte.filter((x) => x.cor === cor)) {
      const m = porMaterial.get(l.material.codigo) ?? {
        codigo: l.material.codigo,
        descricao: l.material.descricao,
        peso: 0,
        cortes: [],
      };
      m.cortes.push(l);
      m.peso += l.pesoKg;
      porMaterial.set(l.material.codigo, m);
    }
    return [...porMaterial.values()];
  }

  protected barrasDoItem(numero: number) {
    return this.dados().calculo.aproveitamento.grupos.flatMap((g) =>
      g.barrasPorItem.filter((b) => b.item === numero).map((b) => ({ ...b, g })),
    );
  }

  /** Sobras de cada perfil, com o peso repartido pelo comprimento, custo e sucata. */
  protected sobrasDaCor(cor: string) {
    const d = this.dados();
    const ipiSol = 1 + d.parametros.ipiCompraSolido / 100;
    const ipiTub = 1 + d.parametros.ipiCompraTubular / 100;
    const valorKg = (g: GrupoAproveitamento) =>
      g.categoria.startsWith('tubular')
        ? d.obra.valorKgTubular * ipiTub
        : g.categoria === 'ventilado'
          ? d.obra.valorKgVentilado * ipiSol
          : d.obra.valorKgSolido * ipiSol;
    return this.gruposDaCor(cor)
      .filter((g) => g.sobras.length)
      .map((g) => {
        const comprimento = g.sobras.reduce((t, s) => t + s.medida * s.quantidade, 0);
        const linhas = g.sobras.map((s) => {
          const peso = comprimento ? (g.pesoSobras * s.medida * s.quantidade) / comprimento : 0;
          return {
            ...s,
            peso,
            custo: peso * valorKg(g),
            sucata: peso * d.parametros.valorSucataKg,
          };
        });
        return {
          g,
          linhas,
          custo: linhas.reduce((t, l) => t + l.custo, 0),
          sucata: linhas.reduce((t, l) => t + l.sucata, 0),
        };
      });
  }

  protected readonly vidrosPorMaterial = computed(() => {
    const porMaterial = new Map<
      string,
      {
        codigo: string;
        descricao: string;
        espessura: number | null;
        m2: number;
        pecas: (ResultadoItem['vidros'][number] & { item: number; tipo: string | null })[];
      }
    >();
    for (const it of this.dados().calculo.itens) {
      for (const v of it.vidros) {
        const m = porMaterial.get(v.material.codigo) ?? {
          codigo: v.material.codigo,
          descricao: v.material.descricao,
          espessura: v.espessuraMm,
          m2: 0,
          pecas: [],
        };
        m.pecas.push({ ...v, item: it.numero, tipo: it.tipo });
        m.m2 += v.m2;
        porMaterial.set(v.material.codigo, m);
      }
    }
    return [...porMaterial.values()]
      .map((m) => ({
        ...m,
        pecas: m.pecas.sort((a, b) => b.largura - a.largura || b.altura - a.altura),
      }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
  });

  protected composicaoDoItem(numero: number) {
    return (this.dados().composicao ?? []).filter((l) => l.item.numero === numero);
  }

  protected readonly etiquetas = computed<Etiqueta[]>(() => {
    const d = this.dados();
    const lista: Etiqueta[] = [];
    const cliente = d.obra.cliente?.nome ?? d.obra.nomeCliente ?? '';
    for (const r of this.itensFiltrados()) {
      const it = r.obra;
      if (this.opcoes().modoEtiquetas === 'esquadria') {
        for (let n = 1; n <= it.quantidade && lista.length < MAX_ETIQUETAS; n++) {
          lista.push({
            chave: `${it.id}-${n}`,
            titulo: `${d.obra.nome}`,
            linhas: [
              cliente,
              `Item ${it.numero} · ${it.tipo ?? ''} · ${it.esquadria.codigo}`,
              it.esquadria.descricao,
              `${it.largura} × ${it.altura} · ${it.corCodigo ?? 'NATURAL'}`,
              it.localizacao ?? '',
            ].filter(Boolean),
            contagem: `${n} / ${it.quantidade}`,
          });
        }
      } else {
        r.calc.vidros.forEach((v, iv) => {
          for (let n = 1; n <= v.quantidade && lista.length < MAX_ETIQUETAS; n++) {
            lista.push({
              chave: `${it.id}-${iv}-${n}`,
              titulo: `${numero(v.largura, 0)} × ${numero(v.altura, 0)}`,
              linhas: [
                v.material.descricao,
                `${d.obra.nome} · ${cliente}`,
                `Item ${it.numero} · ${it.tipo ?? ''} · ${it.esquadria.descricao}`,
                it.localizacao ?? '',
              ].filter(Boolean),
              contagem: `${n} / ${v.quantidade}`,
            });
          }
        });
      }
    }
    return lista;
  });
}

type ResultadoCorte = DadosRelatorio['calculo']['listaCorte'][number];
