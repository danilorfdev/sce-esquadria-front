import { Component, computed, input } from '@angular/core';
import { CategoriaPeso } from '../../core/obras-api';
import { moeda, numero } from '../../shared/formato';
import { RelCabecalho } from './cabecalho';
import { DadosRelatorio, NOME_CATEGORIA, OpcoesRelatorio, TipoRelatorio } from './catalogo';

const CATEGORIAS: CategoriaPeso[] = [
  'solidoNatural',
  'solidoBeneficiado',
  'ventilado',
  'tubularNatural',
  'tubularBeneficiado',
];

/** Analise de custo (por item e resumo) e acessorios. */
@Component({
  selector: 'app-rel-custos',
  imports: [RelCabecalho],
  styleUrl: './relatorio.scss',
  template: `
    @let d = dados();
    @let c = d.calculo;
    <div class="folha">
      <app-rel-cabecalho [dados]="d" [titulo]="titulo()" [mostrarCliente]="false" />

      @switch (tipo()) {
        @case ('analise-custo') {
          <table class="rel">
            <thead>
              <tr>
                <th rowspan="2">Item</th>
                <th rowspan="2">Tipo</th>
                <th rowspan="2" class="num">Qtde.</th>
                <th rowspan="2" class="num">L × H</th>
                <th colspan="3" class="centro">Peso líquido (kg)</th>
                <th colspan="3" class="centro">Peso bruto (kg)</th>
                <th colspan="2" class="centro">Mão de obra (R$)</th>
                <th colspan="2" class="centro">Acessórios (R$)</th>
                <th rowspan="2" class="num">Vidro / chapa</th>
              </tr>
              <tr>
                <th class="num">Sólido</th>
                <th class="num">Tubular</th>
                <th class="num">Total</th>
                <th class="num">Sólido</th>
                <th class="num">Tubular</th>
                <th class="num">Total</th>
                <th class="num">Fabric.</th>
                <th class="num">Instal.</th>
                <th class="num">Padrão</th>
                <th class="num">Extra</th>
              </tr>
            </thead>
            <tbody>
              @for (it of c.itens; track it.itemId) {
                @if (it.calcula) {
                  <tr>
                    <td>{{ it.numero }}</td>
                    <td>{{ it.tipo ?? it.esquadria }}</td>
                    <td class="num">{{ it.quantidade }}</td>
                    <td class="num">{{ it.largura }} × {{ it.altura }}</td>
                    <td class="num">{{ n3(solido(it.pesos)) }}</td>
                    <td class="num">{{ n3(tubular(it.pesos)) }}</td>
                    <td class="num">{{ n3(it.pesos.total) }}</td>
                    <td class="num">{{ n3(solido(it.pesosBrutos)) }}</td>
                    <td class="num">{{ n3(tubular(it.pesosBrutos)) }}</td>
                    <td class="num">{{ n3(it.pesosBrutos.total) }}</td>
                    <td class="num">{{ n2(it.valores.maoObraFabricacao) }}</td>
                    <td class="num">{{ n2(it.valores.maoObraInstalacao) }}</td>
                    <td class="num">{{ n2(it.valores.acessorios) }}</td>
                    <td class="num">{{ n2(it.valores.acessorioExtra) }}</td>
                    <td class="num">{{ n2(it.valores.vidros) }}</td>
                  </tr>
                }
              }
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4">Totais</td>
                <td class="num">{{ n3(solido(c.pesos)) }}</td>
                <td class="num">{{ n3(tubular(c.pesos)) }}</td>
                <td class="num">{{ n3(c.pesos.total) }}</td>
                <td class="num">{{ n3(solido(c.aproveitamento.pesosBrutos)) }}</td>
                <td class="num">{{ n3(tubular(c.aproveitamento.pesosBrutos)) }}</td>
                <td class="num">{{ n3(c.aproveitamento.pesosBrutos.total) }}</td>
                <td class="num">{{ n2(c.valores.maoObraFabricacao) }}</td>
                <td class="num">{{ n2(c.valores.maoObraInstalacao) }}</td>
                <td class="num">{{ n2(c.valores.acessorios) }}</td>
                <td class="num">{{ n2(c.valores.acessorioExtra) }}</td>
                <td class="num">{{ n2(c.valores.vidros) }}</td>
              </tr>
            </tfoot>
          </table>

          <div class="totais">
            <table class="rel">
              <thead>
                <tr>
                  <th colspan="2">Informações da perda</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Peso da perda</td>
                  <td class="num">
                    {{ n3(c.aproveitamento.pesosBrutos.total - c.pesos.total) }} kg
                  </td>
                </tr>
                <tr>
                  <td>Percentual</td>
                  <td class="num">{{ n2(c.aproveitamento.perda) }}%</td>
                </tr>
                <tr>
                  <td>Barras</td>
                  <td class="num">{{ c.aproveitamento.barras }}</td>
                </tr>
              </tbody>
            </table>

            @if (d.preco; as pr) {
              <table class="rel">
                <thead>
                  <tr>
                    <th colspan="2">Dados da venda</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Valor de venda</td>
                    <td class="num">{{ moeda(pr.resumo.valorVenda) }}</td>
                  </tr>
                  <tr>
                    <td>( − ) Alumínio</td>
                    <td class="num">{{ moeda(pr.resumo.aluminio) }}</td>
                  </tr>
                  <tr>
                    <td>( − ) Acessórios</td>
                    <td class="num">{{ moeda(pr.resumo.acessorios) }}</td>
                  </tr>
                  <tr>
                    <td>( − ) Beneficiamento</td>
                    <td class="num">{{ moeda(pr.resumo.beneficiamento) }}</td>
                  </tr>
                  <tr>
                    <td>( − ) Acessórios extras</td>
                    <td class="num">{{ moeda(pr.resumo.acessorioExtra) }}</td>
                  </tr>
                  <tr>
                    <td>( − ) Vidro / ACM</td>
                    <td class="num">{{ moeda(pr.resumo.vidros) }}</td>
                  </tr>
                  <tr>
                    <td>( − ) Mão de obra</td>
                    <td class="num">
                      {{ moeda(pr.resumo.maoObraFabricacao + pr.resumo.maoObraInstalacao) }}
                    </td>
                  </tr>
                  <tr>
                    <td>( − ) IPI / ICMS</td>
                    <td class="num">{{ moeda(pr.resumo.ipi + pr.resumo.icms) }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td>Lucro ({{ n2(pr.resumo.percentualLucro) }}%)</td>
                    <td class="num">{{ moeda(pr.resumo.lucro) }}</td>
                  </tr>
                </tfoot>
              </table>
              <table class="rel">
                <thead>
                  <tr>
                    <th colspan="2">Informações adicionais</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Preço por kg (bruto)</td>
                    <td class="num">{{ moeda(pr.resumo.precoKg) }}</td>
                  </tr>
                  <tr>
                    <td>Total de metros quadrados</td>
                    <td class="num">{{ n3(pr.resumo.m2) }}</td>
                  </tr>
                  <tr>
                    <td>Peso líquido por m²</td>
                    <td class="num">{{ n3(pr.resumo.pesoM2Liquido) }}</td>
                  </tr>
                  <tr>
                    <td>Peso bruto por m²</td>
                    <td class="num">{{ n3(pr.resumo.pesoM2Bruto) }}</td>
                  </tr>
                  <tr>
                    <td>Valor por m²</td>
                    <td class="num">{{ moeda(pr.resumo.valorM2) }}</td>
                  </tr>
                  <tr>
                    <td colspan="2" class="apagado">{{ pr.descricao }}</td>
                  </tr>
                </tbody>
              </table>
            } @else {
              <p class="apagado">Sem preço formado: dados da venda em branco.</p>
            }
          </div>
        }

        @case ('analise-custo-resumo') {
          <p>
            <span class="rotulo">Valor por kg com IPI:</span>
            sólido {{ moeda(valorKg().solido) }} · ventilado {{ moeda(valorKg().ventilado) }} ·
            tubular {{ moeda(valorKg().tubular) }}
          </p>
          <table class="rel">
            <thead>
              <tr>
                <th>Alumínio (peso bruto)</th>
                <th class="num">Peso (kg)</th>
                <th class="num">Valor (R$)</th>
              </tr>
            </thead>
            <tbody>
              @for (l of aluminio(); track l.categoria) {
                <tr>
                  <td>{{ l.nome }}</td>
                  <td class="num">{{ n3(l.peso) }}</td>
                  <td class="num">{{ n2(l.valor) }}</td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr>
                <td>Total de sólidos e tubulares</td>
                <td class="num">{{ n3(c.aproveitamento.pesosBrutos.total) }}</td>
                <td class="num">{{ n2(totalAluminio()) }}</td>
              </tr>
            </tfoot>
          </table>
          <table class="rel">
            <thead>
              <tr>
                <th>Demais custos</th>
                <th class="num">Valor (R$)</th>
              </tr>
            </thead>
            <tbody>
              @for (l of demais(); track l[0]) {
                <tr>
                  <td>{{ l[0] }}</td>
                  <td class="num">{{ n2(l[1]) }}</td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr>
                <td>Total calculado</td>
                <td class="num">{{ moeda(totalResumo()) }}</td>
              </tr>
            </tfoot>
          </table>
          <p class="apagado">
            Peso líquido {{ n3(c.pesos.total) }} kg · perda {{ n2(c.aproveitamento.perda) }}% ·
            {{ n3(m2()) }} m² · peso bruto por m²
            {{ n3(m2() ? c.aproveitamento.pesosBrutos.total / m2() : 0) }} kg
          </p>
        }

        @case ('acessorios') {
          @switch (opcoes().modoAcessorios) {
            @case ('sintetico') {
              <table class="rel">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Descrição</th>
                    <th class="num">Quantidade</th>
                    <th>Unidade</th>
                    <th class="num">Valor (R$)</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of c.acessorios; track a.material.id) {
                    <tr>
                      <td>{{ a.material.codigo }}</td>
                      <td>{{ a.material.descricao }}</td>
                      <td class="num">{{ numero(a.quantidade, 2) }}</td>
                      <td>{{ a.unidade }}</td>
                      <td class="num">{{ n2(a.valor) }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="4">Valor total dos acessórios</td>
                    <td class="num">{{ moeda(c.valores.acessorios) }}</td>
                  </tr>
                </tfoot>
              </table>
            }
            @case ('embalagem') {
              <table class="rel">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Descrição</th>
                    <th class="num">Calculado</th>
                    <th class="num">Qtde. embal.</th>
                    <th class="num">Qtde. arred.</th>
                    <th>Unidade</th>
                    <th class="num">R$ unit. s/ IPI</th>
                    <th class="num">% IPI</th>
                    <th class="num">Valor total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of c.acessorios; track a.material.id) {
                    <tr>
                      <td>{{ a.material.codigo }}</td>
                      <td>{{ a.material.descricao }}</td>
                      <td class="num">{{ numero(a.quantidade, 2) }}</td>
                      <td class="num">{{ a.porEmbalagem }}</td>
                      <td class="num">{{ a.embalagens * a.porEmbalagem }}</td>
                      <td>{{ a.unidade }}</td>
                      <td class="num">{{ n2(a.valorUnitario) }}</td>
                      <td class="num">{{ n2(a.ipiPercentual) }}</td>
                      <td class="num">{{ n2(arredondado(a)) }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="8">Valor total dos acessórios (por embalagem)</td>
                    <td class="num">{{ moeda(totalArredondado()) }}</td>
                  </tr>
                </tfoot>
              </table>
            }
            @case ('item') {
              @for (it of c.itens; track it.itemId) {
                @if (it.acessorios.length) {
                  <h3 class="grupo">
                    Item {{ it.numero }} · {{ it.tipo }} · {{ it.descricao }} ({{ it.quantidade }})
                  </h3>
                  <table class="rel">
                    <thead>
                      <tr>
                        <th>Material</th>
                        <th>Descrição</th>
                        <th class="num">Quantidade</th>
                        <th class="num">Valor (R$)</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (a of it.acessorios; track $index) {
                        <tr>
                          <td>{{ a.material.codigo }}</td>
                          <td>{{ a.material.descricao }}</td>
                          <td class="num">{{ numero(a.quantidade, 2) }}</td>
                          <td class="num">{{ n2(a.valor) }}</td>
                        </tr>
                      }
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colspan="3">Total do item</td>
                        <td class="num">{{ n2(it.valores.acessorios) }}</td>
                      </tr>
                    </tfoot>
                  </table>
                }
              }
            }
          }
        }
      }
    </div>
  `,
})
export class RelCustos {
  readonly tipo = input.required<TipoRelatorio>();
  readonly dados = input.required<DadosRelatorio>();
  readonly opcoes = input.required<OpcoesRelatorio>();
  readonly titulo = input.required<string>();

  protected readonly moeda = moeda;
  protected readonly numero = numero;
  protected n2 = (v: number) => numero(v, 2);
  protected n3 = (v: number) => numero(v, 3);
  protected solido = (p: Record<CategoriaPeso, number>) =>
    p.solidoNatural + p.solidoBeneficiado + p.ventilado;
  protected tubular = (p: Record<CategoriaPeso, number>) => p.tubularNatural + p.tubularBeneficiado;

  /** R$/kg da obra com o IPI de compra. */
  protected readonly valorKg = computed(() => {
    const { obra, parametros: p } = this.dados();
    return {
      solido: obra.valorKgSolido * (1 + p.ipiCompraSolido / 100),
      ventilado: obra.valorKgVentilado * (1 + p.ipiCompraSolido / 100),
      tubular: obra.valorKgTubular * (1 + p.ipiCompraTubular / 100),
    };
  });

  protected readonly aluminio = computed(() => {
    const pb = this.dados().calculo.aproveitamento.pesosBrutos;
    const kg = this.valorKg();
    return CATEGORIAS.map((categoria) => {
      const valorKg = categoria.startsWith('tubular')
        ? kg.tubular
        : categoria === 'ventilado'
          ? kg.ventilado
          : kg.solido;
      return {
        categoria,
        nome: NOME_CATEGORIA[categoria],
        peso: pb[categoria],
        valor: pb[categoria] * valorKg,
      };
    });
  });
  protected readonly totalAluminio = computed(() =>
    this.aluminio().reduce((t, l) => t + l.valor, 0),
  );

  protected arredondado(a: {
    embalagens: number;
    porEmbalagem: number;
    valorUnitario: number;
    ipiPercentual: number;
  }): number {
    return a.embalagens * a.porEmbalagem * a.valorUnitario * (1 + a.ipiPercentual / 100);
  }
  protected readonly totalArredondado = computed(() =>
    this.dados().calculo.acessorios.reduce((t, a) => t + this.arredondado(a), 0),
  );

  protected readonly demais = computed<[string, number][]>(() => {
    const c = this.dados().calculo;
    return [
      ['Acessórios padrão (com arredondamento por embalagem)', this.totalArredondado()],
      ['Acessórios especiais (extra)', c.valores.acessorioExtra],
      ['Perfis vendidos por metro', c.aproveitamento.valorPorMetro],
      ['Anodização / pintura (peso bruto)', c.aproveitamento.valorBeneficiamentoBruto],
      ['Vidro / ACM', c.valores.vidros],
      ['Mão de obra de fabricação', c.valores.maoObraFabricacao],
      ['Mão de obra de instalação', c.valores.maoObraInstalacao],
    ];
  });
  protected readonly totalResumo = computed(
    () => this.totalAluminio() + this.demais().reduce((t, l) => t + l[1], 0),
  );
  protected readonly m2 = computed(() =>
    this.dados()
      .calculo.itens.filter((i) => i.calcula)
      .reduce((t, i) => t + (i.largura / 1000) * (i.altura / 1000) * i.quantidade, 0),
  );
}
