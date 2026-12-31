import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { HttpErrorResponse } from '@angular/common/http';
import {
  CategoriaPeso,
  ConfigPreco,
  GrupoAproveitamento,
  METODOS_PRECO,
  MetodoPreco,
  ObrasApi,
  ResultadoObra,
  ResultadoPreco,
  Valores,
} from '../core/obras-api';
import { TrilhaService } from '../core/trilha';
import { UltimasObras } from '../core/ultimas-obras';
import { moeda, numero } from '../shared/formato';
import { SrcButton } from '../shared/src-button';

type Aba = 'resumo' | 'itens' | 'corte' | 'vidros' | 'acessorios' | 'aproveitamento' | 'preco';

const CATEGORIAS: { chave: CategoriaPeso; nome: string }[] = [
  { chave: 'solidoNatural', nome: 'Sólido natural' },
  { chave: 'solidoBeneficiado', nome: 'Sólido beneficiado' },
  { chave: 'tubularNatural', nome: 'Tubular natural' },
  { chave: 'tubularBeneficiado', nome: 'Tubular beneficiado' },
  { chave: 'ventilado', nome: 'Ventilado' },
];

const VALORES: { chave: keyof Valores; nome: string }[] = [
  { chave: 'aluminio', nome: 'Alumínio' },
  { chave: 'beneficiamento', nome: 'Anodização / pintura' },
  { chave: 'acessorios', nome: 'Acessórios' },
  { chave: 'acessorioExtra', nome: 'Acessório extra' },
  { chave: 'vidros', nome: 'Vidros / chapas' },
  { chave: 'maoObraFabricacao', nome: 'M.O. fabricação' },
  { chave: 'maoObraInstalacao', nome: 'M.O. instalação' },
];

@Component({
  selector: 'app-obra-calculo',
  imports: [RouterLink, SrcButton],
  styleUrl: '../shared/tela.scss',
  styles: `
    .abas {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-bottom: 0.75rem;
    }

    .aba {
      padding: 0.35rem 0.8rem;
      font-size: 0.8rem;
      font-weight: 600;
      color: #94a3b8;
      background: #0a0f1c;
      border: 1px solid #263348;
      border-radius: 0.4rem;

      &.ativa {
        color: #93c5fd;
        background: #14244a;
        border-color: #3b82f6;
      }
    }

    .tabela {
      max-height: 65vh;
      overflow-y: auto;

      th {
        position: sticky;
        top: 0;
        z-index: 1;
        background: #0f172a;
      }

      tfoot td {
        font-weight: 600;
        border-top: 1px solid #334155;
      }
    }

    .lista-itens {
      max-width: 220px;
      font-size: 0.72rem;
      color: #94a3b8;
    }

    .peso-especial {
      max-width: 12rem;
    }

    .plano {
      padding: 0.5rem 1rem 1rem 2rem;
      background: #0a0f1c;
    }

    .duas {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 1rem;
    }
  `,
  template: `
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div>
        <h1 class="titulo">Cálculo da obra {{ resultado()?.obra?.numero }}</h1>
        <div class="sub">{{ resultado()?.obra?.nome }}</div>
      </div>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <div class="form-check form-switch mb-0">
          <input
            id="contramarco"
            class="form-check-input"
            type="checkbox"
            [checked]="contramarco()"
            (change)="contramarco.set(!contramarco()); calcular()"
          />
          <label class="form-check-label small" for="contramarco">Calcular contramarco</label>
        </div>
        <src-button
          variante="secundaria"
          icone="bi-arrow-repeat"
          [carregando]="carregando()"
          (click)="calcular()"
          >Recalcular</src-button
        >
        @if (resultado(); as r) {
          <src-button variante="contorno" icone="bi-pencil" [routerLink]="['/obras', r.obra.id]"
            >Itens da obra</src-button
          >
          <src-button
            variante="contorno"
            icone="bi-printer"
            [routerLink]="['/obras', r.obra.id, 'relatorios']"
            >Relatórios</src-button
          >
        }
      </div>
    </div>

    @if (erro(); as msg) {
      <div class="alert alert-danger py-2" role="alert">{{ msg }}</div>
    }

    @if (carregando() && !resultado()) {
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Calculando…</span>
        </div>
      </div>
    } @else if (resultado(); as r) {
      @for (a of r.avisos; track a) {
        <div class="alert alert-warning py-2 small">{{ a }}</div>
      }
      @if (r.totalErros > 0) {
        <div class="alert alert-danger py-2 small">
          {{ r.totalErros }} linha(s) não entraram no cálculo. Veja a aba "Por item".
        </div>
      }

      <div class="cartoes">
        <div class="cartao destaque">
          <div class="rotulo">Custo direto</div>
          <div class="valor">{{ moeda(r.valores.total) }}</div>
        </div>
        <div class="cartao">
          <div class="rotulo">Peso líquido</div>
          <div class="valor">{{ numero(r.pesos.total, 3) }} kg</div>
        </div>
        <div class="cartao">
          <div class="rotulo">Peso bruto (barras)</div>
          <div class="valor">{{ numero(r.aproveitamento.pesosBrutos.total, 3) }} kg</div>
        </div>
        <div class="cartao">
          <div class="rotulo">Alumínio</div>
          <div class="valor">{{ moeda(r.valores.aluminio + r.valores.beneficiamento) }}</div>
        </div>
        <div class="cartao">
          <div class="rotulo">Vidros</div>
          <div class="valor">{{ numero(m2Total(), 2) }} m²</div>
        </div>
        <div class="cartao">
          <div class="rotulo">Itens</div>
          <div class="valor">{{ r.itens.length }}</div>
        </div>
      </div>

      <div class="abas" role="tablist">
        @for (a of abas; track a.valor) {
          <button
            type="button"
            role="tab"
            class="aba"
            [class.ativa]="aba() === a.valor"
            [attr.aria-selected]="aba() === a.valor"
            (click)="aba.set(a.valor)"
          >
            {{ a.nome }}
          </button>
        }
      </div>

      @switch (aba()) {
        @case ('resumo') {
          <div class="duas">
            <div class="tabela table-responsive">
              <table class="table table-sm mb-0">
                <thead>
                  <tr>
                    <th scope="col">Custo</th>
                    <th scope="col" class="num">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  @for (v of valores; track v.chave) {
                    <tr>
                      <td>{{ v.nome }}</td>
                      <td class="num">{{ moeda(r.valores[v.chave]) }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td class="num">{{ moeda(r.valores.total) }}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <div class="tabela table-responsive">
              <table class="table table-sm mb-0">
                <thead>
                  <tr>
                    <th scope="col">Peso do alumínio</th>
                    <th scope="col" class="num">Líquido (kg)</th>
                    <th scope="col" class="num">Bruto (kg)</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of categorias; track c.chave) {
                    <tr>
                      <td>{{ c.nome }}</td>
                      <td class="num">{{ numero(r.pesos[c.chave], 3) }}</td>
                      <td class="num">{{ numero(r.aproveitamento.pesosBrutos[c.chave], 3) }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr>
                    <td>Total</td>
                    <td class="num">{{ numero(r.pesos.total, 3) }}</td>
                    <td class="num">{{ numero(r.aproveitamento.pesosBrutos.total, 3) }}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
          <p class="form-text mt-2">
            Custo direto pelo peso líquido. Pelo peso bruto (com as perdas das barras), o alumínio
            sai {{ moeda(r.aproveitamento.valorAluminioBruto) }} e a anodização/pintura
            {{ moeda(r.aproveitamento.valorBeneficiamentoBruto) }}. O preço de venda está na aba
            "Preço de venda".
          </p>
        }
        @case ('itens') {
          <div class="tabela table-responsive">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  <th scope="col">Esquadria</th>
                  <th scope="col" class="num">Qtd</th>
                  <th scope="col" class="num">L × H</th>
                  <th scope="col" class="num">Peso (kg)</th>
                  <th scope="col" class="num">Bruto (kg)</th>
                  <th scope="col" class="num">Alumínio</th>
                  <th scope="col" class="num">Acessórios</th>
                  <th scope="col" class="num">Vidros</th>
                  <th scope="col" class="num">M.O.</th>
                  <th scope="col" class="num">Total</th>
                </tr>
              </thead>
              <tbody>
                @for (it of r.itens; track it.itemId) {
                  <tr>
                    <td class="num text-start">{{ it.numero }}</td>
                    <td>
                      <strong>{{ it.esquadria }}</strong>
                      @if (!it.calcula) {
                        <span class="etiqueta ms-1">Não calcula</span>
                      }
                      @for (a of it.avisos; track a) {
                        <div class="aviso-linha">{{ a }}</div>
                      }
                      @for (e of it.erros; track e) {
                        <div class="erro-linha">{{ e }}</div>
                      }
                    </td>
                    <td class="num">{{ it.quantidade }}</td>
                    <td class="num">{{ it.largura }} × {{ it.altura }}</td>
                    <td class="num">{{ numero(it.pesos.total, 3) }}</td>
                    <td class="num">{{ numero(it.pesosBrutos.total, 3) }}</td>
                    <td class="num">
                      {{ moeda(it.valores.aluminio + it.valores.beneficiamento) }}
                    </td>
                    <td class="num">
                      {{ moeda(it.valores.acessorios + it.valores.acessorioExtra) }}
                    </td>
                    <td class="num">{{ moeda(it.valores.vidros) }}</td>
                    <td class="num">
                      {{ moeda(it.valores.maoObraFabricacao + it.valores.maoObraInstalacao) }}
                    </td>
                    <td class="num fw-semibold">{{ moeda(it.valores.total) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        @case ('corte') {
          <div class="tabela table-responsive">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Perfil</th>
                  <th scope="col">Cor</th>
                  <th scope="col" class="num">Medida (mm)</th>
                  <th scope="col">Ângulo</th>
                  <th scope="col" class="num">Qtd</th>
                  <th scope="col" class="num">Peso (kg)</th>
                  <th scope="col">Itens</th>
                </tr>
              </thead>
              <tbody>
                @for (c of r.listaCorte; track $index) {
                  <tr>
                    <td>
                      <strong>{{ c.material.codigo }}</strong>
                      <div class="apagado">{{ c.material.descricao }}</div>
                    </td>
                    <td>{{ c.cor }}</td>
                    <td class="num">{{ numero(c.medida, 1) }}</td>
                    <td>{{ c.angulo }}</td>
                    <td class="num">{{ c.quantidade }}</td>
                    <td class="num">{{ numero(c.pesoKg, 3) }}</td>
                    <td class="lista-itens">{{ c.itens.join(', ') }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        @case ('vidros') {
          <div class="tabela table-responsive">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Vidro / chapa</th>
                  <th scope="col" class="num">L × H (mm)</th>
                  <th scope="col" class="num">Qtd</th>
                  <th scope="col" class="num">m²</th>
                  <th scope="col" class="num">Valor</th>
                  <th scope="col">Itens</th>
                </tr>
              </thead>
              <tbody>
                @for (v of r.vidros; track $index) {
                  <tr>
                    <td>
                      <strong>{{ v.material.codigo }}</strong>
                      <div class="apagado">{{ v.material.descricao }}</div>
                    </td>
                    <td class="num">{{ numero(v.largura, 0) }} × {{ numero(v.altura, 0) }}</td>
                    <td class="num">{{ v.quantidade }}</td>
                    <td class="num">{{ numero(v.m2, 3) }}</td>
                    <td class="num">{{ moeda(v.valor) }}</td>
                    <td class="lista-itens">{{ v.itens.join(', ') }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        @case ('aproveitamento') {
          @let ap = r.aproveitamento;
          <div class="cartoes">
            <div class="cartao">
              <div class="rotulo">Barras</div>
              <div class="valor">{{ ap.barras }}</div>
            </div>
            <div class="cartao">
              <div class="rotulo">Perda</div>
              <div class="valor">{{ numero(ap.perda, 2) }}%</div>
            </div>
            <div class="cartao">
              <div class="rotulo">Sobras</div>
              <div class="valor">{{ numero(ap.pesoSobras, 3) }} kg</div>
            </div>
            <div class="cartao">
              <div class="rotulo">Sucata das sobras</div>
              <div class="valor">{{ moeda(ap.valorSucata) }}</div>
            </div>
          </div>
          <div class="tabela table-responsive">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Perfil</th>
                  <th scope="col">Cor</th>
                  <th scope="col" class="num">Barra útil (mm)</th>
                  <th scope="col" class="num">Barras</th>
                  <th scope="col" class="num">Líquido (kg)</th>
                  <th scope="col" class="num">Bruto (kg)</th>
                  <th scope="col" class="num">Perda</th>
                  <th scope="col">Sobras (mm × qtd)</th>
                  <th scope="col"><span class="visually-hidden">Plano</span></th>
                </tr>
              </thead>
              <tbody>
                @for (g of ap.grupos; track g.materialId + g.cor) {
                  <tr>
                    <td>
                      <strong>{{ g.codigo }}</strong>
                      <div class="apagado">{{ g.descricao }}</div>
                    </td>
                    <td>{{ g.cor }}</td>
                    <td class="num">{{ g.comprimentoUtilMm }}</td>
                    <td class="num">{{ g.barras }}</td>
                    <td class="num">{{ numero(g.pesoLiquido, 3) }}</td>
                    <td class="num">{{ numero(g.pesoBruto, 3) }}</td>
                    <td class="num">{{ numero(g.perda, 1) }}%</td>
                    <td class="lista-itens">{{ textoSobras(g) }}</td>
                    <td class="text-end">
                      <src-button
                        variante="contorno"
                        tamanho="sm"
                        icone="bi-scissors"
                        [rotulo]="'Plano de corte de ' + g.codigo"
                        (click)="grupoAberto.set(grupoAberto() === g ? null : g)"
                      />
                    </td>
                  </tr>
                  @if (grupoAberto() === g) {
                    <tr>
                      <td colspan="9" class="plano">
                        <table class="table table-sm mb-0">
                          <thead>
                            <tr>
                              <th scope="col">Item</th>
                              <th scope="col" class="num">Corte (mm)</th>
                              <th scope="col">Ângulo</th>
                              <th scope="col">De</th>
                              <th scope="col" class="num">Qtd</th>
                              <th scope="col" class="num">Cortes em cada</th>
                              <th scope="col" class="num">Sobra (mm)</th>
                            </tr>
                          </thead>
                          <tbody>
                            @for (p of g.plano; track $index) {
                              <tr>
                                <td>{{ p.item }}</td>
                                <td class="num">{{ numero(p.medida, 1) }}</td>
                                <td>{{ p.angulo }}</td>
                                <td>
                                  {{ p.origem === 'barra' ? 'Barra' : 'Sobra' }} de
                                  {{ numero(p.comprimento, 0) }} mm
                                </td>
                                <td class="num">{{ p.barras }}</td>
                                <td class="num">{{ p.cortesPorBarra }}</td>
                                <td class="num">{{ numero(p.sobraMm, 1) }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>

          <div class="painel">
            <div class="d-flex flex-wrap align-items-end gap-2">
              <div>
                <label class="form-label small" for="pesoEspecial"
                  >Simular barras especiais para perfis a partir de</label
                >
                <div class="input-group input-group-sm peso-especial">
                  <input
                    #campoPeso
                    id="pesoEspecial"
                    class="form-control text-end"
                    type="number"
                    min="1"
                    [value]="pesoEspecial()"
                    (change)="pesoEspecial.set(+campoPeso.value || 300)"
                  />
                  <span class="input-group-text">kg</span>
                </div>
              </div>
              <src-button variante="secundaria" icone="bi-rulers" (click)="simularEspeciais()"
                >Simular</src-button
              >
            </div>
            <p class="form-text mb-0 mt-1">
              Usa os comprimentos "especial de/até/intervalo" dos parâmetros. É só uma simulação: o
              cálculo continua com a barra do cadastro.
            </p>
            @if (especiaisSimulado()) {
              @if (ap.barrasEspeciais.length === 0) {
                <p class="sub mt-2 mb-0">
                  Nenhum perfil chega a esse peso, ou os comprimentos especiais não estão nos
                  parâmetros.
                </p>
              }
              @for (e of ap.barrasEspeciais; track e.codigo + e.cor) {
                <h3 class="h6 mt-3">
                  {{ e.codigo }} · {{ e.cor }}
                  <span class="apagado">({{ numero(e.pesoLiquido, 1) }} kg líquidos)</span>
                </h3>
                <div class="tabela table-responsive">
                  <table class="table table-sm mb-0">
                    <thead>
                      <tr>
                        <th scope="col" class="num">Barra (mm)</th>
                        <th scope="col" class="num">Barras</th>
                        <th scope="col" class="num">Bruto (kg)</th>
                        <th scope="col" class="num">Perda</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (o of e.opcoes; track o.comprimentoMm) {
                        <tr [class.fw-semibold]="o === melhor(e.opcoes)">
                          <td class="num">{{ o.comprimentoMm }}</td>
                          <td class="num">{{ o.barras }}</td>
                          <td class="num">{{ numero(o.pesoBruto, 3) }}</td>
                          <td class="num">{{ numero(o.perda, 1) }}%</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            }
          </div>
        }
        @case ('preco') {
          <form class="painel" (submit)="$event.preventDefault(); formar()">
            <div class="row g-3 align-items-end">
              <div class="col-12 col-lg-6">
                <label class="form-label small" for="metodo">Método de cálculo</label>
                <select
                  #campoMetodo
                  id="metodo"
                  class="form-select form-select-sm"
                  (change)="metodo.set($any(+campoMetodo.value))"
                >
                  @for (m of metodos; track m.valor) {
                    <option [value]="m.valor" [selected]="m.valor === metodo()">
                      {{ m.valor }} · {{ m.nome }}
                    </option>
                  }
                </select>
              </div>
              <div class="col-6 col-lg-2">
                <label class="form-label small" for="valorPreco">{{ metodoAtual().campo }}</label>
                <div class="input-group input-group-sm">
                  <input
                    #campoValor
                    id="valorPreco"
                    class="form-control text-end"
                    type="number"
                    min="0"
                    step="0.01"
                    [value]="valorPreco()"
                    (change)="valorPreco.set(+campoValor.value || 0)"
                  />
                  <span class="input-group-text">{{ metodoAtual().unidade }}</span>
                </div>
              </div>
              @if (metodo() === 5) {
                <div class="col-6 col-lg-2">
                  <label class="form-label small" for="valorAcessorios">× acessórios</label>
                  <input
                    #campoAcess
                    id="valorAcessorios"
                    class="form-control form-control-sm text-end"
                    type="number"
                    min="0"
                    step="0.01"
                    [value]="valorAcessorios()"
                    (change)="valorAcessorios.set(+campoAcess.value || 0)"
                  />
                </div>
              }
              <div class="col-12 col-lg">
                <div class="form-check form-switch mb-1">
                  <input
                    id="arredondarAcessorios"
                    class="form-check-input"
                    type="checkbox"
                    [checked]="arredondarAcessorios()"
                    (change)="arredondarAcessorios.set(!arredondarAcessorios())"
                  />
                  <label class="form-check-label small" for="arredondarAcessorios"
                    >Acessórios pela embalagem inteira</label
                  >
                </div>
                <div class="form-check form-switch mb-0">
                  <input
                    id="arredondarValor"
                    class="form-check-input"
                    type="checkbox"
                    [checked]="arredondarValor()"
                    (change)="arredondarValor.set(!arredondarValor())"
                  />
                  <label class="form-check-label small" for="arredondarValor"
                    >Valor do item sem centavos</label
                  >
                </div>
              </div>
            </div>
            <div class="rodape">
              <src-button tipo="submit" icone="bi-cash-coin" [carregando]="formando()"
                >Formar preço</src-button
              >
            </div>
          </form>

          @if (preco(); as pr) {
            <div class="cartoes mt-3">
              <div class="cartao destaque">
                <div class="rotulo">Valor de venda</div>
                <div class="valor">{{ moeda(pr.resumo.valorVenda) }}</div>
              </div>
              <div class="cartao">
                <div class="rotulo">Lucro</div>
                <div class="valor">
                  {{ moeda(pr.resumo.lucro) }}
                  <span class="apagado">({{ numero(pr.resumo.percentualLucro, 1) }}%)</span>
                </div>
              </div>
              <div class="cartao">
                <div class="rotulo">Preço por kg (bruto)</div>
                <div class="valor">{{ moeda(pr.resumo.precoKg) }}</div>
              </div>
              <div class="cartao">
                <div class="rotulo">Valor por m²</div>
                <div class="valor">{{ moeda(pr.resumo.valorM2) }}</div>
              </div>
            </div>
            <p class="sub">
              {{ pr.descricao }} · perda das barras {{ numero(pr.fatores.perda, 2) }}%, do
              beneficiado {{ numero(pr.fatores.perdaBeneficiado, 2) }}%, das embalagens de
              acessórios {{ numero(pr.fatores.acessorios, 2) }}%.
            </p>

            <div class="duas">
              <div class="tabela table-responsive">
                <table class="table table-sm mb-0">
                  <thead>
                    <tr>
                      <th scope="col">Resumo</th>
                      <th scope="col" class="num">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (l of linhasResumo(pr); track l[0]) {
                      <tr>
                        <td>{{ l[0] }}</td>
                        <td class="num">{{ moeda(l[1]) }}</td>
                      </tr>
                    }
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>Lucro</td>
                      <td class="num">{{ moeda(pr.resumo.lucro) }}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div class="tabela table-responsive">
                <table class="table table-sm mb-0">
                  <thead>
                    <tr>
                      <th scope="col">Índices</th>
                      <th scope="col" class="num">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Área total</td>
                      <td class="num">{{ numero(pr.resumo.m2, 3) }} m²</td>
                    </tr>
                    <tr>
                      <td>Peso líquido / bruto</td>
                      <td class="num">
                        {{ numero(pr.resumo.pesoLiquido, 1) }} /
                        {{ numero(pr.resumo.pesoBruto, 1) }} kg
                      </td>
                    </tr>
                    <tr>
                      <td>Peso por m² (líquido / bruto)</td>
                      <td class="num">
                        {{ numero(pr.resumo.pesoM2Liquido, 3) }} /
                        {{ numero(pr.resumo.pesoM2Bruto, 3) }} kg
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="tabela table-responsive mt-3">
              <table class="table table-sm align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Esquadria</th>
                    <th scope="col" class="num">Qtd</th>
                    <th scope="col" class="num">L × H</th>
                    <th scope="col" class="num">Custo</th>
                    <th scope="col" class="num">Venda unitária</th>
                    <th scope="col" class="num">Venda total</th>
                  </tr>
                </thead>
                <tbody>
                  @for (it of pr.itens; track it.itemId) {
                    <tr>
                      <td class="num text-start">{{ it.numero }}</td>
                      <td>
                        <strong>{{ it.esquadria }}</strong>
                        <div class="apagado">{{ it.descricao }}</div>
                      </td>
                      <td class="num">{{ it.quantidade }}</td>
                      <td class="num">{{ it.largura }} × {{ it.altura }}</td>
                      <td class="num">{{ moeda(it.custo) }}</td>
                      <td class="num">{{ moeda(it.valorUnitario) }}</td>
                      <td class="num fw-semibold">{{ moeda(it.valorVenda) }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="6">Total da obra</td>
                    <td class="num">{{ moeda(pr.resumo.valorVenda) }}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          } @else {
            <p class="sub mt-3">
              Esta obra ainda não tem preço formado. Escolha o método e clique em "Formar preço".
            </p>
          }
        }
        @case ('acessorios') {
          <div class="tabela table-responsive">
            <table class="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Acessório</th>
                  <th scope="col">Unid.</th>
                  <th scope="col" class="num">Qtd</th>
                  <th scope="col" class="num">Embalagens</th>
                  <th scope="col" class="num">Valor</th>
                  <th scope="col">Itens</th>
                </tr>
              </thead>
              <tbody>
                @for (a of r.acessorios; track $index) {
                  <tr>
                    <td>
                      <strong>{{ a.material.codigo }}</strong>
                      <div class="apagado">{{ a.material.descricao }}</div>
                    </td>
                    <td>{{ a.unidade }}</td>
                    <td class="num">{{ numero(a.quantidade, 2) }}</td>
                    <td class="num">
                      {{ a.embalagens }}
                      @if (a.porEmbalagem > 1) {
                        <span class="apagado">× {{ a.porEmbalagem }}</span>
                      }
                    </td>
                    <td class="num">{{ moeda(a.valor) }}</td>
                    <td class="lista-itens">{{ a.itens.join(', ') }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    }
  `,
})
export class ObraCalculo {
  private readonly api = inject(ObrasApi);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly moeda = moeda;
  protected readonly numero = numero;
  protected readonly categorias = CATEGORIAS;
  protected readonly valores = VALORES;
  protected readonly abas: { valor: Aba; nome: string }[] = [
    { valor: 'resumo', nome: 'Resumo' },
    { valor: 'itens', nome: 'Por item' },
    { valor: 'corte', nome: 'Lista de corte' },
    { valor: 'vidros', nome: 'Vidros' },
    { valor: 'acessorios', nome: 'Acessórios' },
    { valor: 'aproveitamento', nome: 'Aproveitamento de barras' },
    { valor: 'preco', nome: 'Preço de venda' },
  ];

  protected readonly resultado = signal<ResultadoObra | null>(null);
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly aba = signal<Aba>('resumo');
  protected readonly contramarco = signal(true);
  protected readonly grupoAberto = signal<GrupoAproveitamento | null>(null);
  protected readonly pesoEspecial = signal(300);
  protected readonly especiaisSimulado = signal(false);

  protected readonly metodos = METODOS_PRECO;
  protected readonly metodo = signal<MetodoPreco>(8);
  protected readonly metodoAtual = computed(
    () => METODOS_PRECO.find((m) => m.valor === this.metodo()) ?? METODOS_PRECO[0],
  );
  protected readonly valorPreco = signal(0);
  protected readonly valorAcessorios = signal(1);
  protected readonly arredondarAcessorios = signal(true);
  protected readonly arredondarValor = signal(false);
  protected readonly preco = signal<ResultadoPreco | null>(null);
  protected readonly formando = signal(false);

  protected readonly m2Total = computed(() =>
    (this.resultado()?.vidros ?? []).reduce((t, v) => t + v.m2, 0),
  );

  private readonly trilha = inject(TrilhaService);
  private readonly ultimas = inject(UltimasObras);

  constructor() {
    this.calcular();
    this.carregarPreco();
  }

  protected textoSobras(g: GrupoAproveitamento): string {
    return g.sobras.map((s) => `${numero(s.medida, 0)} × ${s.quantidade}`).join(', ');
  }

  /** Comprimento especial que da o menor peso bruto. */
  protected melhor<T extends { pesoBruto: number }>(opcoes: T[]): T | undefined {
    return opcoes.reduce<T | undefined>(
      (a, o) => (!a || o.pesoBruto < a.pesoBruto ? o : a),
      undefined,
    );
  }

  protected simularEspeciais(): void {
    this.especiaisSimulado.set(true);
    this.calcular();
  }

  /** Linhas do resumo do preco: venda e, abaixo, cada custo e imposto descontado. */
  protected linhasResumo(pr: ResultadoPreco): [string, number][] {
    const r = pr.resumo;
    const linhas: [string, number][] = [
      ['Valor de venda', r.valorVenda],
      ['Alumínio', -r.aluminio],
      ['Anodização / pintura', -r.beneficiamento],
      ['Acessórios', -r.acessorios],
      ['Acessório extra', -r.acessorioExtra],
      ['Vidros / chapas', -r.vidros],
      ['Perfis por metro', -r.porMetro],
      ['M.O. fabricação', -r.maoObraFabricacao],
      ['M.O. instalação', -r.maoObraInstalacao],
      ['IPI', -r.ipi],
      ['ICMS', -r.icms],
    ];
    return linhas.filter(([, v], i) => i === 0 || v !== 0);
  }

  protected formar(): void {
    const config: ConfigPreco = {
      metodo: this.metodo(),
      valor: this.valorPreco(),
      valorAcessorios: this.valorAcessorios(),
      arredondarAcessorios: this.arredondarAcessorios(),
      arredondarValor: this.arredondarValor(),
    };
    this.formando.set(true);
    this.erro.set(null);
    this.api.formarPreco(this.id, config, this.contramarco()).subscribe({
      next: (p) => {
        this.preco.set(p);
        this.formando.set(false);
      },
      error: (e: unknown) => {
        this.formando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  private carregarPreco(): void {
    this.api.preco(this.id, this.contramarco()).subscribe({
      next: (p) => {
        this.preco.set(p);
        this.metodo.set(p.config.metodo);
        this.valorPreco.set(p.config.valor);
        this.valorAcessorios.set(p.config.valorAcessorios || 1);
        this.arredondarAcessorios.set(p.config.arredondarAcessorios);
        this.arredondarValor.set(p.config.arredondarValor);
      },
      error: (e: unknown) => {
        // 400 = obra ainda sem preco formado: a aba mostra so o formulario.
        if (!(e instanceof HttpErrorResponse && e.status === 400)) this.erro.set(mensagemErro(e));
      },
    });
  }

  protected calcular(): void {
    this.carregando.set(true);
    this.erro.set(null);
    this.api
      .calculo(this.id, this.contramarco(), this.especiaisSimulado() ? this.pesoEspecial() : 0)
      .subscribe({
        next: (r) => {
          this.resultado.set(r);
          this.trilha.nomear('obra', r.obra.numero);
          this.ultimas.registrar(r.obra);
          this.carregando.set(false);
        },
        error: (e: unknown) => {
          this.carregando.set(false);
          this.erro.set(mensagemErro(e));
        },
      });
  }
}
