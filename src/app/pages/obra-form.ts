import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Rascunho, TelaComAlteracoes } from '../core/alteracoes';
import { mensagemErro } from '../core/api';
import { Cliente, ClientesApi } from '../core/clientes-api';
import { Cor, CoresApi } from '../core/cores-api';
import { CLASSES, EsquadriasApi, ResumoEsquadria } from '../core/esquadrias-api';
import { Material, MateriaisApi } from '../core/materiais-api';
import {
  AUXILIARES,
  Auxiliar,
  ComponenteItem,
  CorObra,
  DadosItem,
  ItemObra,
  Obra,
  ObrasApi,
  SituacaoObra,
} from '../core/obras-api';
import { ParametrosApi } from '../core/parametros-api';
import { ToastService } from '../core/toast';
import { TrilhaService } from '../core/trilha';
import { UltimasObras } from '../core/ultimas-obras';
import { moeda } from '../shared/formato';
import { SrcButton } from '../shared/src-button';
import { SrcSituacao } from '../shared/src-situacao';

const texto = (v: string | null | undefined): string | null => v?.trim() || null;
const inteiroOuNulo = (v: string | number | null | undefined): number | null =>
  v === null || v === undefined || v === '' ? null : Math.round(Number(v));
const hoje = (): string => new Date().toISOString().slice(0, 10);

/** Linha da composicao em edicao na tela. */
type LinhaEditavel = ComponenteItem & { removida?: boolean };

@Component({
  selector: 'app-obra-form',
  imports: [ReactiveFormsModule, RouterLink, SrcButton, SrcSituacao],
  styleUrl: '../shared/tela.scss',
  styles: `
    .input-group-text {
      min-width: 2rem;
      justify-content: center;
      font-size: 0.78rem;
      font-weight: 600;
      color: #93c5fd;
      background: #14244a;
      border-color: #263348;
    }

    .editor {
      margin-top: 1rem;
      padding: 1rem 1.1rem;
      background: #0a0f1c;
      border: 1px solid #263348;
      border-radius: 0.5rem;
    }

    .linha-item {
      cursor: pointer;

      &.selecionada td {
        background: #14244a;
      }
    }

    .grade {
      max-height: 420px;
      overflow-y: auto;

      th {
        position: sticky;
        top: 0;
        z-index: 1;
        background: #0f172a;
      }

      input {
        min-width: 4.5rem;
        font-family: var(--bs-font-monospace);
        font-size: 0.75rem;
      }

      tr.removida td {
        opacity: 0.4;
        text-decoration: line-through;
      }
    }

    .cor-obra {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.4rem;
    }
  `,
  template: `
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-2">
      <div>
        <h1 class="titulo">{{ obra() ? 'Obra ' + obra()!.numero : 'Nova obra' }}</h1>
        @if (obra(); as o) {
          <div class="sub">{{ o.nome }} · {{ o.itens.length }} itens</div>
        }
      </div>
      @if (obra(); as o) {
        <div class="d-flex gap-2">
          <src-button
            variante="secundaria"
            icone="bi-printer"
            [routerLink]="['/obras', o.id, 'relatorios']"
            >Relatórios</src-button
          >
          <src-button icone="bi-calculator" [routerLink]="['/obras', o.id, 'calculo']"
            >Calcular obra</src-button
          >
        </div>
      }
    </div>

    @if (erro(); as msg) {
      <div class="alert alert-danger py-2 mt-3" role="alert">{{ msg }}</div>
    }

    @if (carregando()) {
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Carregando…</span>
        </div>
      </div>
    } @else {
      @if (obra(); as o) {
        <src-situacao [obra]="o" [pendente]="pendente" (mudou)="situacaoMudou($event)" />
      }

      <!-- Cabeçalho da obra -->
      <form class="painel" [formGroup]="form" (ngSubmit)="salvarObra()" novalidate>
        <div class="row g-3">
          @if (!obra()) {
            <div class="col-6 col-md-2">
              <label class="form-label small" for="numero">Número</label>
              <input
                id="numero"
                class="form-control form-control-sm"
                formControlName="numero"
                maxlength="10"
                placeholder="Automático"
              />
            </div>
          }
          <div class="col-12" [class.col-md-6]="!obra()" [class.col-md-8]="obra()">
            <label class="form-label small" for="nome">Nome da obra</label>
            <input
              id="nome"
              class="form-control form-control-sm"
              formControlName="nome"
              maxlength="60"
              [class.is-invalid]="form.controls.nome.invalid && form.controls.nome.touched"
            />
            <div class="invalid-feedback">Informe o nome da obra.</div>
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label small" for="data">Data</label>
            <input
              id="data"
              class="form-control form-control-sm"
              type="date"
              formControlName="data"
            />
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label small" for="fornecedor">Fornecedor (FO)</label>
            <input
              id="fornecedor"
              class="form-control form-control-sm"
              type="number"
              min="1"
              formControlName="fornecedor"
            />
          </div>

          <div class="col-12 col-md-4">
            <label class="form-label small" for="clienteId">Cliente cadastrado</label>
            <select
              id="clienteId"
              class="form-select form-select-sm"
              formControlName="clienteId"
              (change)="clienteEscolhido()"
            >
              <option [ngValue]="null">— nenhum —</option>
              @for (c of clientes(); track c.id) {
                <option [ngValue]="c.id">{{ c.nome }}</option>
              }
            </select>
          </div>
          <div class="col-12 col-md-4">
            <label class="form-label small" for="nomeCliente">Nome do cliente</label>
            <input
              id="nomeCliente"
              class="form-control form-control-sm"
              formControlName="nomeCliente"
              maxlength="60"
            />
          </div>
          <div class="col-12 col-md-4">
            <label class="form-label small" for="aosCuidados">Aos cuidados</label>
            <input
              id="aosCuidados"
              class="form-control form-control-sm"
              formControlName="aosCuidados"
              maxlength="40"
            />
          </div>
          <div class="col-12 col-md-8">
            <label class="form-label small" for="endereco">Endereço</label>
            <input
              id="endereco"
              class="form-control form-control-sm"
              formControlName="endereco"
              maxlength="80"
            />
          </div>
          <div class="col-12 col-md-4">
            <label class="form-label small" for="telefone">Telefone</label>
            <input
              id="telefone"
              class="form-control form-control-sm"
              formControlName="telefone"
              maxlength="30"
            />
          </div>
        </div>

        <fieldset class="secao">
          <legend class="h6">Alumínio desta obra</legend>
          <div class="row g-3">
            @for (c of camposAluminio; track c.campo) {
              <div class="col-6 col-md-3">
                <label class="form-label small" [for]="c.campo">{{ c.rotulo }}</label>
                <div class="input-group input-group-sm">
                  <input
                    [id]="c.campo"
                    class="form-control text-end"
                    type="number"
                    min="0"
                    step="0.01"
                    [formControlName]="c.campo"
                  />
                  <span class="input-group-text">{{ c.unidade }}</span>
                </div>
              </div>
            }
          </div>
        </fieldset>

        <fieldset class="secao">
          <legend class="h6">Cores da obra</legend>
          <p class="form-text mt-n2">
            Valor de anodização/pintura por kg só nesta obra. Sem valor aqui, vale o do cadastro de
            cores.
          </p>
          @for (c of coresObra(); track $index; let i = $index) {
            <div class="cor-obra">
              <select
                class="form-select form-select-sm w-auto"
                [attr.aria-label]="'Cor ' + (i + 1)"
                (change)="alterarCorObra(i, 'corCodigo', $any($event.target).value)"
              >
                @for (cor of cores(); track cor.id) {
                  <option [value]="cor.codigo" [selected]="cor.codigo === c.corCodigo">
                    {{ cor.codigo }} - {{ cor.descricao }}
                  </option>
                }
              </select>
              <div class="input-group input-group-sm w-auto">
                <span class="input-group-text">R$/kg</span>
                <input
                  class="form-control text-end"
                  type="number"
                  min="0"
                  step="0.01"
                  [value]="c.valorKg"
                  [attr.aria-label]="'Valor por kg da cor ' + c.corCodigo"
                  (change)="alterarCorObra(i, 'valorKg', $any($event.target).value)"
                />
              </div>
              <src-button
                variante="perigo"
                tamanho="sm"
                icone="bi-x-lg"
                [rotulo]="'Tirar a cor ' + c.corCodigo"
                (click)="tirarCorObra(i)"
              />
            </div>
          }
          <src-button
            variante="secundaria"
            tamanho="sm"
            icone="bi-plus-lg"
            [desabilitado]="cores().length === 0"
            (click)="adicionarCorObra()"
            >Adicionar cor</src-button
          >
        </fieldset>

        <div class="mt-3">
          <label class="form-label small" for="observacoes">Observações</label>
          <textarea
            id="observacoes"
            class="form-control form-control-sm"
            rows="2"
            formControlName="observacoes"
          ></textarea>
        </div>

        <div class="rodape">
          <src-button variante="secundaria" routerLink="/obras">Voltar</src-button>
          <src-button tipo="submit" icone="bi-check-lg" [carregando]="salvando()">{{
            obra() ? 'Salvar obra' : 'Criar obra e lançar itens'
          }}</src-button>
        </div>
      </form>

      <!-- Itens -->
      @if (obra(); as o) {
        <section class="painel">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <h2 class="h6 mb-0">Itens da obra</h2>
            <src-button tamanho="sm" icone="bi-plus-lg" (click)="novoItem()">Novo item</src-button>
          </div>

          @if (o.itens.length === 0) {
            <p class="sub mb-0">Nenhum item lançado. Use "Novo item".</p>
          } @else {
            <div class="tabela table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Esquadria</th>
                    <th scope="col" class="num">Qtd</th>
                    <th scope="col" class="num">L × H</th>
                    <th scope="col" class="d-none d-md-table-cell">Cor</th>
                    <th scope="col" class="d-none d-lg-table-cell">Vidro</th>
                    <th scope="col" class="d-none d-lg-table-cell">Local</th>
                    <th scope="col" class="text-end">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  @for (it of o.itens; track it.id) {
                    <tr
                      class="linha-item"
                      [class.selecionada]="itemEditando()?.id === it.id"
                      (click)="editarItem(it)"
                    >
                      <td class="num text-start">{{ it.numero }}</td>
                      <td>
                        <strong>{{ it.esquadria.codigo }}</strong>
                        @if (it.contramarco) {
                          <span class="etiqueta ms-1">CM {{ it.contramarco.codigo }}</span>
                        }
                        @if (!it.calcula) {
                          <span class="etiqueta ms-1">Não calcula</span>
                        }
                        <div class="apagado">{{ it.esquadria.descricao }}</div>
                        @for (a of it.avisos; track a) {
                          <div class="aviso-linha">
                            <i class="bi bi-exclamation-triangle"></i> {{ a }}
                          </div>
                        }
                      </td>
                      <td class="num">{{ it.quantidade }}</td>
                      <td class="num">{{ it.largura }} × {{ it.altura }}</td>
                      <td class="d-none d-md-table-cell">{{ it.corCodigo }}</td>
                      <td class="d-none d-lg-table-cell apagado">{{ it.vidro?.codigo }}</td>
                      <td class="d-none d-lg-table-cell apagado">{{ it.localizacao }}</td>
                      <td class="text-end text-nowrap" (click)="$event.stopPropagation()">
                        <src-button
                          class="me-1"
                          variante="contorno"
                          tamanho="sm"
                          icone="bi-list-columns"
                          [rotulo]="'Composição do item ' + it.numero"
                          (click)="abrirComposicao(it)"
                        />
                        <src-button
                          variante="perigo"
                          tamanho="sm"
                          icone="bi-trash"
                          [rotulo]="'Excluir item ' + it.numero"
                          (click)="excluirItem(it)"
                        />
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          <!-- Editor do item -->
          @if (editorAberto()) {
            <form class="editor" [formGroup]="item" (ngSubmit)="salvarItem()" novalidate>
              <h3 class="h6">
                {{ itemEditando() ? 'Item ' + itemEditando()!.numero : 'Novo item' }}
              </h3>
              <datalist id="lista-esquadrias">
                @for (e of esquadrias(); track e.id) {
                  <option [value]="e.codigo">{{ e.descricao }}</option>
                }
              </datalist>
              <datalist id="lista-vidros">
                @for (v of vidros(); track v.id) {
                  <option [value]="v.codigo">{{ v.descricao }}</option>
                }
              </datalist>
              <div class="row g-2">
                <div class="col-12 col-md-3">
                  <label class="form-label small" for="esquadria">Esquadria</label>
                  <input
                    id="esquadria"
                    class="form-control form-control-sm"
                    list="lista-esquadrias"
                    formControlName="esquadria"
                    autocomplete="off"
                    [class.is-invalid]="item.controls.esquadria.touched && !esquadriaDoItem()"
                  />
                  <div class="form-text text-truncate">
                    {{ esquadriaDoItem()?.descricao ?? 'Digite o código do modelo' }}
                  </div>
                </div>
                <div class="col-12 col-md-3">
                  <label class="form-label small" for="contramarco">Contramarco</label>
                  <input
                    id="contramarco"
                    class="form-control form-control-sm"
                    list="lista-esquadrias"
                    formControlName="contramarco"
                    autocomplete="off"
                  />
                </div>
                <div class="col-4 col-md-2">
                  <label class="form-label small" for="quantidade">Quantidade</label>
                  <input
                    id="quantidade"
                    class="form-control form-control-sm text-end"
                    type="number"
                    min="1"
                    formControlName="quantidade"
                  />
                </div>
                <div class="col-4 col-md-2">
                  <label class="form-label small" for="largura">Largura (L)</label>
                  <input
                    id="largura"
                    class="form-control form-control-sm text-end"
                    type="number"
                    min="1"
                    formControlName="largura"
                    [class.is-invalid]="
                      item.controls.largura.invalid && item.controls.largura.touched
                    "
                  />
                </div>
                <div class="col-4 col-md-2">
                  <label class="form-label small" for="altura">Altura (H)</label>
                  <input
                    id="altura"
                    class="form-control form-control-sm text-end"
                    type="number"
                    min="1"
                    formControlName="altura"
                    [class.is-invalid]="
                      item.controls.altura.invalid && item.controls.altura.touched
                    "
                  />
                </div>
                @if (toleranciaTexto(); as t) {
                  <div class="col-12 form-text">Tolerância do modelo: {{ t }}</div>
                }

                <div class="col-6 col-md-3">
                  <label class="form-label small" for="corCodigo">Cor</label>
                  <select
                    id="corCodigo"
                    class="form-select form-select-sm"
                    formControlName="corCodigo"
                  >
                    <option [ngValue]="null">Natural</option>
                    @for (c of cores(); track c.id) {
                      <option [ngValue]="c.codigo">{{ c.codigo }} - {{ c.descricao }}</option>
                    }
                  </select>
                </div>
                <div class="col-6 col-md-3">
                  <label class="form-label small" for="vidro">Vidro / chapa</label>
                  <input
                    id="vidro"
                    class="form-control form-control-sm"
                    list="lista-vidros"
                    formControlName="vidro"
                    autocomplete="off"
                    placeholder="O do modelo"
                  />
                </div>
                <div class="col-6 col-md-2">
                  <label class="form-label small" for="tipo">Tipo</label>
                  <input
                    id="tipo"
                    class="form-control form-control-sm"
                    formControlName="tipo"
                    maxlength="10"
                  />
                </div>
                <div class="col-6 col-md-4">
                  <label class="form-label small" for="localizacao">Localização</label>
                  <input
                    id="localizacao"
                    class="form-control form-control-sm"
                    formControlName="localizacao"
                    maxlength="40"
                  />
                </div>
              </div>

              <details class="mt-3" [open]="temAuxiliares()">
                <summary class="small fw-semibold">
                  Medidas auxiliares, módulos e constantes
                </summary>
                <div class="row g-2 mt-1">
                  @for (a of auxiliares; track a) {
                    <div class="col-4 col-md-2 col-xl-1">
                      <div class="input-group input-group-sm">
                        <label class="input-group-text" [for]="'aux-' + a">{{
                          a.toUpperCase()
                        }}</label>
                        <input
                          [id]="'aux-' + a"
                          class="form-control text-end"
                          type="number"
                          [formControlName]="a"
                        />
                      </div>
                    </div>
                  }
                  @for (m of ['m', 'n']; track m) {
                    <div class="col-4 col-md-2 col-xl-1">
                      <div class="input-group input-group-sm">
                        <label class="input-group-text" [for]="'mod-' + m">{{
                          m.toUpperCase()
                        }}</label>
                        <input
                          [id]="'mod-' + m"
                          class="form-control text-end"
                          type="number"
                          min="0"
                          [formControlName]="m"
                        />
                      </div>
                    </div>
                  }
                  @for (k of ['o', 'p', 'q', 'r']; track k) {
                    <div class="col-6 col-md-3 col-xl-2">
                      <div class="input-group input-group-sm">
                        <label class="input-group-text" [for]="'const-' + k">{{
                          k.toUpperCase()
                        }}</label>
                        <input
                          [id]="'const-' + k"
                          class="form-control"
                          maxlength="30"
                          [formControlName]="k"
                        />
                      </div>
                    </div>
                  }
                </div>
                <div class="form-text">
                  M e N: módulos (quantidade de folhas/divisões). O a R: constantes; vazias usam as
                  do modelo.
                </div>
              </details>

              <details class="mt-2">
                <summary class="small fw-semibold">Mão de obra e valores extras</summary>
                <div class="row g-2 mt-1">
                  <div class="col-6 col-md-3">
                    <label class="form-label small" for="maoObraFabricacao">M.O. fabricação</label>
                    <input
                      id="maoObraFabricacao"
                      class="form-control form-control-sm text-end"
                      type="number"
                      min="0"
                      step="0.01"
                      formControlName="maoObraFabricacao"
                    />
                  </div>
                  <div class="col-6 col-md-3">
                    <label class="form-label small" for="maoObraInstalacao"
                      >M.O. instalação (R$/m²)</label
                    >
                    <input
                      id="maoObraInstalacao"
                      class="form-control form-control-sm text-end"
                      type="number"
                      min="0"
                      step="0.01"
                      formControlName="maoObraInstalacao"
                    />
                  </div>
                  <div class="col-6 col-md-3">
                    <label class="form-label small" for="valorAcessorio"
                      >Acessório extra (R$)</label
                    >
                    <input
                      id="valorAcessorio"
                      class="form-control form-control-sm text-end"
                      type="number"
                      min="0"
                      step="0.01"
                      formControlName="valorAcessorio"
                    />
                  </div>
                  <div class="col-6 col-md-3 d-flex align-items-end">
                    <div class="form-check form-switch">
                      <input
                        id="calcula"
                        class="form-check-input"
                        type="checkbox"
                        formControlName="calcula"
                      />
                      <label class="form-check-label small" for="calcula">Entra no cálculo</label>
                    </div>
                  </div>
                  <div class="col-12">
                    <label class="form-label small" for="observacao">Observação</label>
                    <input
                      id="observacao"
                      class="form-control form-control-sm"
                      formControlName="observacao"
                      maxlength="120"
                    />
                  </div>
                </div>
              </details>

              <div class="rodape">
                <src-button variante="secundaria" (click)="fecharEditor()">Cancelar</src-button>
                <src-button tipo="submit" icone="bi-check-lg" [carregando]="salvandoItem()">{{
                  itemEditando() ? 'Salvar item' : 'Lançar item'
                }}</src-button>
              </div>
            </form>
          }

          <!-- Composição do item -->
          @if (composicao(); as linhas) {
            <div class="editor">
              <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <div>
                  <h3 class="h6 mb-0">Composição do item {{ itemComposicao()?.numero }}</h3>
                  <div class="form-text">
                    Cópia do modelo feita quando o item foi lançado. Ajustes aqui valem só para este
                    item.
                  </div>
                </div>
                <div class="d-flex gap-2">
                  <src-button
                    variante="secundaria"
                    tamanho="sm"
                    icone="bi-arrow-counterclockwise"
                    (click)="recompor()"
                    >Restaurar do modelo</src-button
                  >
                  <src-button variante="secundaria" tamanho="sm" (click)="composicao.set(null)"
                    >Fechar</src-button
                  >
                </div>
              </div>
              <div class="tabela grade table-responsive">
                <table class="table table-sm align-middle mb-0">
                  <thead>
                    <tr>
                      <th scope="col">Parte</th>
                      <th scope="col">Classe</th>
                      <th scope="col">Material</th>
                      <th scope="col">Qtd</th>
                      <th scope="col">Fórmula</th>
                      <th scope="col">Fórmula 2</th>
                      <th scope="col">Ângulo</th>
                      <th scope="col">Condição</th>
                      <th scope="col"><span class="visually-hidden">Ações</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (l of linhas; track l.id) {
                      <tr [class.removida]="l.removida">
                        <td>
                          <span class="etiqueta">{{
                            l.origem === 'E' ? 'Esquadria' : 'Contramarco'
                          }}</span>
                        </td>
                        <td [title]="nomeClasse(l.classe)">{{ l.classe }}</td>
                        <td>
                          <strong>{{ l.material?.codigo ?? l.materialCodigoAntigo }}</strong>
                          @if (!l.material) {
                            <div class="erro-linha">Material não cadastrado</div>
                          }
                        </td>
                        @for (campo of camposLinha; track campo) {
                          <td>
                            <input
                              class="form-control form-control-sm"
                              [value]="l[campo] ?? ''"
                              [attr.aria-label]="campo + ' da linha ' + l.ordem"
                              [disabled]="!!l.removida"
                              (change)="alterarLinha(l, campo, $any($event.target).value)"
                            />
                          </td>
                        }
                        <td class="text-end">
                          <src-button
                            [variante]="l.removida ? 'secundaria' : 'perigo'"
                            tamanho="sm"
                            [icone]="l.removida ? 'bi-arrow-counterclockwise' : 'bi-x-lg'"
                            [rotulo]="l.removida ? 'Voltar a linha' : 'Tirar a linha'"
                            (click)="l.removida = !l.removida; composicao.set([...linhas])"
                          />
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <div class="rodape">
                <src-button
                  icone="bi-check-lg"
                  [carregando]="salvandoComposicao()"
                  (click)="salvarComposicao()"
                  >Salvar composição</src-button
                >
              </div>
            </div>
          }
        </section>
      }
    }
  `,
})
export class ObraForm implements TelaComAlteracoes {
  private readonly api = inject(ObrasApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly trilha = inject(TrilhaService);
  private readonly ultimas = inject(UltimasObras);
  private readonly fb = inject(FormBuilder);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;
  private readonly clientesApi = inject(ClientesApi);
  private readonly coresApi = inject(CoresApi);
  private readonly esquadriasApi = inject(EsquadriasApi);
  private readonly materiaisApi = inject(MateriaisApi);
  private readonly parametrosApi = inject(ParametrosApi);

  protected readonly moeda = moeda;
  protected readonly auxiliares = AUXILIARES;
  protected readonly camposLinha = [
    'quantidade',
    'formula',
    'formula2',
    'angulo',
    'condicao',
  ] as const;
  protected readonly camposAluminio = [
    { campo: 'valorKgSolido', rotulo: 'Sólido', unidade: 'R$/kg' },
    { campo: 'valorKgTubular', rotulo: 'Tubular', unidade: 'R$/kg' },
    { campo: 'valorKgVentilado', rotulo: 'Ventilado', unidade: 'R$/kg' },
    { campo: 'acrescimoPeso', rotulo: 'Acréscimo no peso', unidade: '%' },
  ] as const;

  protected readonly obra = signal<Obra | null>(null);
  protected readonly clientes = signal<Cliente[]>([]);
  protected readonly cores = signal<Cor[]>([]);
  protected readonly esquadrias = signal<ResumoEsquadria[]>([]);
  protected readonly vidros = signal<Material[]>([]);
  protected readonly coresObra = signal<CorObra[]>([]);

  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly salvandoItem = signal(false);
  protected readonly salvandoComposicao = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly editorAberto = signal(false);
  protected readonly itemEditando = signal<ItemObra | null>(null);
  protected readonly composicao = signal<LinhaEditavel[] | null>(null);
  protected readonly itemComposicao = signal<ItemObra | null>(null);

  protected readonly form = this.fb.group({
    numero: [''],
    nome: ['', [Validators.required, Validators.maxLength(60)]],
    data: [hoje()],
    fornecedor: [1],
    clienteId: this.fb.control<number | null>(null),
    nomeCliente: [''],
    aosCuidados: [''],
    endereco: [''],
    telefone: [''],
    valorKgSolido: [0],
    valorKgTubular: [0],
    valorKgVentilado: [0],
    acrescimoPeso: [0],
    observacoes: [''],
  });

  protected readonly item = this.fb.group({
    esquadria: ['', Validators.required],
    contramarco: [''],
    quantidade: [1, [Validators.required, Validators.min(1)]],
    largura: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    altura: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
    corCodigo: this.fb.control<string | null>(null),
    vidro: [''],
    tipo: [''],
    localizacao: [''],
    m: this.fb.control<number | null>(null),
    n: this.fb.control<number | null>(null),
    o: [''],
    p: [''],
    q: [''],
    r: [''],
    maoObraFabricacao: [0],
    maoObraInstalacao: [0],
    valorAcessorio: [0],
    calcula: [true],
    observacao: [''],
    ...(Object.fromEntries(
      AUXILIARES.map((a) => [a, this.fb.control<number | null>(null)]),
    ) as Record<Auxiliar, ReturnType<FormBuilder['control']>>),
  });

  /** Valor atual do campo esquadria, para a descricao e a tolerancia aparecerem ao digitar. */
  private readonly codigoEsquadria = signal('');
  protected readonly esquadriaDoItem = computed(() => this.porCodigo(this.codigoEsquadria()));
  protected readonly toleranciaTexto = computed(() => {
    const e = this.esquadriaDoItem();
    if (!e) return '';
    const f = (a: number | null, b: number | null) =>
      a === null && b === null ? '' : `${a ?? '…'} a ${b ?? '…'}`;
    const l = f(e.larguraMin, e.larguraMax);
    const h = f(e.alturaMin, e.alturaMax);
    return [l && `L ${l}`, h && `H ${h}`].filter(Boolean).join(' · ');
  });
  protected readonly temAuxiliares = signal(false);

  // Tres partes salvas em separado: a obra, o item aberto e a composicao aberta.
  private readonly rascunho = new Rascunho(() => [this.form.getRawValue(), this.coresObra()]);
  private readonly rascunhoItem = new Rascunho(() => this.item.getRawValue());
  private readonly rascunhoComposicao = new Rascunho(() =>
    this.composicao()?.map((l) => ({ ...l, removida: !!l.removida })),
  );

  constructor() {
    this.item.controls.esquadria.valueChanges.subscribe((v) =>
      this.codigoEsquadria.set((v ?? '').trim().toUpperCase()),
    );
    forkJoin({
      clientes: this.clientesApi.listar(),
      cores: this.coresApi.listar(),
      parametros: this.parametrosApi.obter(),
    }).subscribe({
      next: ({ clientes, cores, parametros }) => {
        this.clientes.set(clientes);
        this.cores.set(cores);
        if (this.id) {
          this.carregarObra();
        } else {
          this.form.patchValue({
            valorKgSolido: parametros.valorKgSolido,
            valorKgTubular: parametros.valorKgTubular,
            valorKgVentilado: parametros.valorKgVentilado,
            acrescimoPeso: parametros.acrescimoPeso,
          });
          this.rascunho.marcarSalvo();
          this.carregando.set(false);
        }
      },
      error: (e: unknown) => this.falhou(e),
    });
  }

  temAlteracoes(): boolean {
    return (
      this.rascunho.mudou() ||
      (this.editorAberto() && this.rascunhoItem.mudou()) ||
      (this.composicao() !== null && this.rascunhoComposicao.mudou())
    );
  }

  // ---------- Obra ----------

  protected readonly pendente = (): boolean => this.temAlteracoes();

  protected situacaoMudou(nova: SituacaoObra): void {
    this.obra.update((o) => o && { ...o, ...nova });
  }

  protected clienteEscolhido(): void {
    const c = this.clientes().find((x) => x.id === this.form.controls.clienteId.value);
    if (!c) return;
    const endereco = [c.endereco, c.numero, c.bairro, c.cidade && `${c.cidade}/${c.uf ?? ''}`]
      .filter(Boolean)
      .join(', ');
    this.form.patchValue({
      nomeCliente: c.nome,
      endereco: endereco || this.form.controls.endereco.value,
      telefone: c.celular ?? c.fone ?? this.form.controls.telefone.value,
    });
  }

  protected adicionarCorObra(): void {
    const usadas = new Set(this.coresObra().map((c) => c.corCodigo));
    const livre = this.cores().find((c) => !usadas.has(c.codigo));
    if (!livre) {
      this.toast.mostrar('Todas as cores já estão na obra.');
      return;
    }
    this.coresObra.update((l) => [...l, { corCodigo: livre.codigo, valorKg: livre.valorKg }]);
  }

  protected alterarCorObra(i: number, campo: keyof CorObra, valor: string): void {
    this.coresObra.update((l) =>
      l.map((c, j) =>
        j === i ? { ...c, [campo]: campo === 'valorKg' ? Number(valor) || 0 : valor } : c,
      ),
    );
  }

  protected tirarCorObra(i: number): void {
    this.coresObra.update((l) => l.filter((_, j) => j !== i));
  }

  protected salvarObra(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados = {
      nome: (v.nome ?? '').trim(),
      data: v.data || null,
      fornecedor: Number(v.fornecedor) || 1,
      clienteId: v.clienteId,
      nomeCliente: texto(v.nomeCliente),
      aosCuidados: texto(v.aosCuidados),
      endereco: texto(v.endereco),
      telefone: texto(v.telefone),
      valorKgSolido: Number(v.valorKgSolido) || 0,
      valorKgTubular: Number(v.valorKgTubular) || 0,
      valorKgVentilado: Number(v.valorKgVentilado) || 0,
      acrescimoPeso: Number(v.acrescimoPeso) || 0,
      observacoes: texto(v.observacoes),
      cores: this.coresObra(),
    };
    const atual = this.obra();
    const pedido = atual
      ? this.api.atualizar(atual.id, dados)
      : this.api.criar({ ...dados, numero: texto(v.numero) ?? undefined });
    this.salvando.set(true);
    this.erro.set(null);
    pedido.subscribe({
      next: (o) => {
        this.salvando.set(false);
        this.toast.mostrar(atual ? 'Obra salva.' : `Obra ${o.numero} criada. Lance os itens.`);
        if (atual) {
          this.aplicarObra(o);
        } else {
          this.rascunho.marcarSalvo();
          void this.router.navigate(['/obras', o.id]);
        }
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  // ---------- Itens ----------

  protected novoItem(): void {
    this.composicao.set(null);
    this.itemEditando.set(null);
    this.item.reset({
      quantidade: 1,
      calcula: true,
      maoObraFabricacao: 0,
      maoObraInstalacao: 0,
      valorAcessorio: 0,
    });
    this.temAuxiliares.set(false);
    this.abrirEditor();
  }

  protected editarItem(it: ItemObra): void {
    this.composicao.set(null);
    this.itemEditando.set(it);
    this.item.reset({
      ...it,
      esquadria: it.esquadria.codigo,
      contramarco: it.contramarco?.codigo ?? '',
      vidro: it.vidro?.codigo ?? '',
      tipo: it.tipo ?? '',
      localizacao: it.localizacao ?? '',
      o: it.o ?? '',
      p: it.p ?? '',
      q: it.q ?? '',
      r: it.r ?? '',
      observacao: it.observacao ?? '',
    });
    this.temAuxiliares.set(
      AUXILIARES.some((a) => it[a] !== null) || it.m !== null || it.n !== null,
    );
    this.abrirEditor();
  }

  protected fecharEditor(): void {
    this.editorAberto.set(false);
    this.itemEditando.set(null);
  }

  protected salvarItem(): void {
    const obra = this.obra();
    if (!obra) return;
    this.item.markAllAsTouched();
    const v = this.item.getRawValue() as Record<string, unknown> & typeof this.item.value;
    const esquadria = this.porCodigo(String(v.esquadria ?? ''));
    if (!esquadria) {
      this.erro.set('Este código de esquadria não existe.');
      return;
    }
    const cm = String(v.contramarco ?? '').trim();
    const contramarco = cm ? this.porCodigo(cm) : null;
    if (cm && !contramarco) {
      this.erro.set('O código do contramarco informado não existe.');
      return;
    }
    const vd = String(v.vidro ?? '')
      .trim()
      .toUpperCase();
    const vidro = vd ? this.vidros().find((x) => x.codigo.toUpperCase() === vd) : null;
    if (vd && !vidro) {
      this.erro.set('Este código de chapa não existe.');
      return;
    }
    if (this.item.invalid) {
      this.erro.set('Informe quantidade, largura e altura.');
      return;
    }
    const dados: Partial<DadosItem> = {
      esquadriaId: esquadria.id,
      contramarcoId: contramarco?.id ?? null,
      quantidade: Number(v.quantidade),
      largura: Number(v.largura),
      altura: Number(v.altura),
      corCodigo: v.corCodigo ?? null,
      vidroId: vidro?.id ?? null,
      tipo: texto(v.tipo as string),
      localizacao: texto(v.localizacao as string),
      m: inteiroOuNulo(v.m as number | null),
      n: inteiroOuNulo(v.n as number | null),
      o: texto(v.o as string),
      p: texto(v.p as string),
      q: texto(v.q as string),
      r: texto(v.r as string),
      maoObraFabricacao: Number(v.maoObraFabricacao) || 0,
      maoObraInstalacao: Number(v.maoObraInstalacao) || 0,
      valorAcessorio: Number(v.valorAcessorio) || 0,
      calcula: !!v.calcula,
      observacao: texto(v.observacao as string),
      ...Object.fromEntries(AUXILIARES.map((a) => [a, inteiroOuNulo(v[a] as number | null)])),
    };
    const atual = this.itemEditando();
    const pedido = atual
      ? this.api.atualizarItem(obra.id, atual.id, dados)
      : this.api.criarItem(obra.id, dados);
    this.salvandoItem.set(true);
    this.erro.set(null);
    pedido.subscribe({
      next: (salvo) => {
        this.salvandoItem.set(false);
        this.toast.mostrar(
          salvo.avisos.length
            ? `Item ${salvo.numero} salvo. ${salvo.avisos.join(' ')}`
            : `Item ${salvo.numero} salvo.`,
        );
        this.fecharEditor();
        this.carregarObra();
      },
      error: (e: unknown) => {
        this.salvandoItem.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  protected excluirItem(it: ItemObra): void {
    const obra = this.obra();
    if (!obra || !confirm(`Excluir o item ${it.numero} (${it.esquadria.codigo})?`)) return;
    this.api.removerItem(obra.id, it.id).subscribe({
      next: () => {
        if (this.itemEditando()?.id === it.id) this.fecharEditor();
        if (this.itemComposicao()?.id === it.id) this.composicao.set(null);
        this.carregarObra();
      },
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  // ---------- Composição ----------

  protected abrirComposicao(it: ItemObra): void {
    const obra = this.obra();
    if (!obra) return;
    this.fecharEditor();
    this.itemComposicao.set(it);
    this.api.composicao(obra.id, it.id).subscribe({
      next: (linhas) => this.mostrarComposicao(linhas),
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  private mostrarComposicao(linhas: LinhaEditavel[]): void {
    this.composicao.set(linhas);
    this.rascunhoComposicao.marcarSalvo();
  }

  protected alterarLinha(
    linha: LinhaEditavel,
    campo: (typeof this.camposLinha)[number],
    valor: string,
  ): void {
    linha[campo] = valor.trim().toUpperCase() || null;
  }

  protected salvarComposicao(): void {
    const obra = this.obra();
    const it = this.itemComposicao();
    const linhas = this.composicao();
    if (!obra || !it || !linhas) return;
    const dados = linhas
      .filter((l) => !l.removida)
      .map((l) => ({
        origem: l.origem,
        classe: l.classe,
        materialId: l.materialId,
        materialCodigoAntigo: l.materialId ? null : l.materialCodigoAntigo,
        quantidade: l.quantidade,
        uso: l.uso,
        formula: l.formula,
        uso2: l.uso2,
        formula2: l.formula2,
        angulo: l.angulo,
        posicao: l.posicao,
        condicao: l.condicao,
        observacao: l.observacao,
      }));
    this.salvandoComposicao.set(true);
    this.erro.set(null);
    this.api.alterarComposicao(obra.id, it.id, dados).subscribe({
      next: (novas) => {
        this.salvandoComposicao.set(false);
        this.mostrarComposicao(novas);
        this.toast.mostrar(`Composição do item ${it.numero} salva.`);
      },
      error: (e: unknown) => {
        this.salvandoComposicao.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  protected recompor(): void {
    const obra = this.obra();
    const it = this.itemComposicao();
    if (!obra || !it) return;
    if (!confirm('Descartar os ajustes e copiar de novo a composição do modelo?')) return;
    this.api.recompor(obra.id, it.id).subscribe({
      next: (linhas) => {
        this.mostrarComposicao(linhas);
        this.toast.mostrar('Composição restaurada do modelo.');
      },
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  protected nomeClasse(classe: string): string {
    return CLASSES.find((c) => c.valor === classe)?.nome ?? classe;
  }

  // ---------- Apoio ----------

  private abrirEditor(): void {
    this.rascunhoItem.marcarSalvo();
    this.editorAberto.set(true);
    // Modelos e vidros so sao buscados quando o primeiro item e aberto.
    if (this.esquadrias().length === 0) {
      this.esquadriasApi.listar().subscribe({
        next: (l) => this.esquadrias.set(l.filter((e) => e.ativo)),
        error: (e: unknown) => this.erro.set(mensagemErro(e)),
      });
    }
    if (this.vidros().length === 0) {
      this.materiaisApi.listar({ grupo: '03', ativos: true, limite: 500 }).subscribe({
        next: (l) => this.vidros.set(l),
        error: (e: unknown) => this.erro.set(mensagemErro(e)),
      });
    }
  }

  private porCodigo(codigo: string): ResumoEsquadria | undefined {
    const c = codigo.trim().toUpperCase();
    if (!c) return undefined;
    const achada = this.esquadrias().find((e) => e.codigo === c);
    if (achada) return achada;
    // Item salvo cujo modelo ainda nao foi carregado na lista.
    const it = this.obra()?.itens.find(
      (i) => i.esquadria.codigo === c || i.contramarco?.codigo === c,
    );
    const e = it?.esquadria.codigo === c ? it.esquadria : it?.contramarco;
    return e ? ({ ...e, ativo: true } as unknown as ResumoEsquadria) : undefined;
  }

  private carregarObra(): void {
    if (!this.id) return;
    this.api.buscar(this.id).subscribe({
      next: (o) => this.aplicarObra(o),
      error: (e: unknown) => this.falhou(e),
    });
  }

  private aplicarObra(o: Obra): void {
    this.obra.set(o);
    this.trilha.nomear('obra', o.numero);
    this.ultimas.registrar({ id: o.id, nome: o.nome, cliente: o.cliente?.nome ?? o.nomeCliente });
    this.coresObra.set(o.cores.map((c) => ({ corCodigo: c.corCodigo, valorKg: c.valorKg })));
    this.form.reset({
      numero: o.numero,
      nome: o.nome,
      data: o.data,
      fornecedor: o.fornecedor,
      clienteId: o.clienteId,
      nomeCliente: o.nomeCliente ?? '',
      aosCuidados: o.aosCuidados ?? '',
      endereco: o.endereco ?? '',
      telefone: o.telefone ?? '',
      valorKgSolido: o.valorKgSolido,
      valorKgTubular: o.valorKgTubular,
      valorKgVentilado: o.valorKgVentilado,
      acrescimoPeso: o.acrescimoPeso,
      observacoes: o.observacoes ?? '',
    });
    this.rascunho.marcarSalvo();
    this.carregando.set(false);
  }

  private falhou(e: unknown): void {
    this.carregando.set(false);
    this.erro.set(mensagemErro(e));
    // Obra excluida em outro computador: sai das ultimas abertas.
    if (this.id && e instanceof HttpErrorResponse && e.status === 404)
      this.ultimas.esquecer(this.id);
  }
}
