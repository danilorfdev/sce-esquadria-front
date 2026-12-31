import { Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Rascunho, TelaComAlteracoes } from '../core/alteracoes';
import { mensagemErro } from '../core/api';
import {
  ANGULOS,
  CLASSES,
  ClasseComponente,
  DadosComponente,
  DadosEsquadria,
  Esquadria,
  EsquadriasApi,
  USOS,
  erroNaExpressao,
} from '../core/esquadrias-api';
import { Material, MateriaisApi, NOME_GRUPO } from '../core/materiais-api';
import { ToastService } from '../core/toast';
import { TrilhaService } from '../core/trilha';
import { SrcButton } from '../shared/src-button';

/** Linha em edicao: o que vai para a API mais o material carregado e uma chave local. */
interface Linha extends DadosComponente {
  chave: number;
  material: Material | null;
}

type CampoTexto = Exclude<keyof DadosComponente, 'classe' | 'materialId'>;

const EXPRESSOES: CampoTexto[] = ['quantidade', 'formula', 'formula2'];

/** Constante O, P, Q ou R: mesmos caracteres das formulas. */
function expressaoValida(controle: AbstractControl<string>): ValidationErrors | null {
  return erroNaExpressao(controle.value?.replace(/\s+/g, '').toUpperCase())
    ? { expressao: true }
    : null;
}

/** Maxima menor que a minima: "A Largura Máxima é Inferior a Largura Mínima". */
function toleranciasValidas(grupo: AbstractControl): ValidationErrors | null {
  const v = grupo.value as Record<string, number | null>;
  const erros: ValidationErrors = {};
  if (v['larguraMin'] != null && v['larguraMax'] != null && v['larguraMax'] < v['larguraMin']) {
    erros['largura'] = true;
  }
  if (v['alturaMin'] != null && v['alturaMax'] != null && v['alturaMax'] < v['alturaMin']) {
    erros['altura'] = true;
  }
  return Object.keys(erros).length ? erros : null;
}

let proximaChave = 1;

@Component({
  selector: 'app-esquadria-form',
  imports: [ReactiveFormsModule, RouterLink, SrcButton],
  template: `
    <form class="painel sce-form" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      <h1 class="titulo">{{ id ? 'Editar' : 'Nova' }} esquadria</h1>

      @if (erro(); as msg) {
        <div class="alert alert-danger py-2" role="alert">{{ msg }}</div>
      }

      @if (carregando()) {
        <div class="text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Carregando…</span>
          </div>
        </div>
      } @else {
        <!-- ===== Cabecalho (como a tela do SCE antigo) ===== -->
        <div class="row g-3">
          <div class="col-6 col-md-3">
            <label class="form-label" for="codigo">Esquadria</label>
            <input
              id="codigo"
              class="form-control text-uppercase"
              formControlName="codigo"
              maxlength="13"
              autocomplete="off"
              [class.is-invalid]="invalido('codigo')"
            />
            <div class="invalid-feedback">Informe o código, sem espaços.</div>
          </div>
          <div class="col-6 col-md-3">
            <label class="form-label" for="serie">Série</label>
            <input
              id="serie"
              class="form-control text-uppercase"
              formControlName="serie"
              maxlength="10"
              list="series"
              [class.is-invalid]="invalido('serie')"
            />
            <datalist id="series">
              @for (s of series(); track s) {
                <option [value]="s"></option>
              }
            </datalist>
            <div class="invalid-feedback">Favor informar a SÉRIE da esquadria.</div>
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label" for="elevacao">Elevação</label>
            <input
              id="elevacao"
              class="form-control text-uppercase"
              formControlName="elevacao"
              maxlength="8"
            />
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label" for="ipiPercentual">IPI (%)</label>
            <input
              id="ipiPercentual"
              type="number"
              min="0"
              max="100"
              step="0.01"
              class="form-control"
              formControlName="ipiPercentual"
            />
          </div>
          <div class="col-12 col-md-2 d-flex align-items-end">
            <div class="form-check form-switch mb-2">
              <input id="ativo" class="form-check-input" type="checkbox" formControlName="ativo" />
              <label class="form-check-label" for="ativo">Ativa</label>
            </div>
          </div>

          <div class="col-12">
            <label class="form-label" for="descricao">Descrição</label>
            <input
              id="descricao"
              class="form-control text-uppercase"
              formControlName="descricao"
              maxlength="60"
              [class.is-invalid]="invalido('descricao')"
            />
            <div class="invalid-feedback">Favor informar o nome da esquadria.</div>
          </div>

          <div class="col-12 col-lg-6">
            <span class="form-label d-block">Constantes</span>
            <div class="row g-2">
              @for (c of constantes; track c) {
                <div class="col-6">
                  <div class="input-group input-group-sm">
                    <label class="input-group-text" [for]="'const-' + c">{{
                      c.toUpperCase()
                    }}</label>
                    <input
                      [id]="'const-' + c"
                      class="form-control text-uppercase"
                      [formControlName]="c"
                      maxlength="30"
                      [class.is-invalid]="invalido(c)"
                    />
                  </div>
                </div>
              }
            </div>
            <div class="form-text">
              Valores ou expressões usados nas fórmulas e condições (ex.: Q=10 escolhe o vidro).
            </div>
          </div>

          <div class="col-12 col-lg-6">
            <span class="form-label d-block">Tolerâncias (mm)</span>
            <div class="row g-2">
              <div class="col-6">
                <div class="input-group input-group-sm">
                  <span class="input-group-text">L</span>
                  <input
                    type="number"
                    min="0"
                    class="form-control"
                    placeholder="Mínima"
                    aria-label="Largura mínima"
                    formControlName="larguraMin"
                    [class.is-invalid]="form.hasError('largura') && mostrarErros()"
                  />
                  <input
                    type="number"
                    min="0"
                    class="form-control"
                    placeholder="Máxima"
                    aria-label="Largura máxima"
                    formControlName="larguraMax"
                    [class.is-invalid]="form.hasError('largura') && mostrarErros()"
                  />
                </div>
              </div>
              <div class="col-6">
                <div class="input-group input-group-sm">
                  <span class="input-group-text">H</span>
                  <input
                    type="number"
                    min="0"
                    class="form-control"
                    placeholder="Mínima"
                    aria-label="Altura mínima"
                    formControlName="alturaMin"
                    [class.is-invalid]="form.hasError('altura') && mostrarErros()"
                  />
                  <input
                    type="number"
                    min="0"
                    class="form-control"
                    placeholder="Máxima"
                    aria-label="Altura máxima"
                    formControlName="alturaMax"
                    [class.is-invalid]="form.hasError('altura') && mostrarErros()"
                  />
                </div>
              </div>
            </div>
            @if (form.hasError('largura')) {
              <div class="text-danger small mt-1">
                A Largura Máxima é Inferior a Largura Mínima.
              </div>
            }
            @if (form.hasError('altura')) {
              <div class="text-danger small mt-1">A Altura Máxima é Inferior a Altura Mínima.</div>
            }
            <div class="form-text">Fora da faixa o orçamento só avisa, não bloqueia.</div>
          </div>
        </div>

        <!-- ===== Componentes por classe ===== -->
        <fieldset class="secao">
          <legend>Componentes</legend>
          <div class="classes" role="tablist" aria-label="Classe dos componentes">
            @for (c of classes; track c.valor) {
              <button
                type="button"
                role="tab"
                class="classe"
                [class.ativa]="classe() === c.valor"
                [attr.aria-selected]="classe() === c.valor"
                (click)="trocarClasse(c.valor)"
              >
                <i class="bi {{ c.icone }}" aria-hidden="true"></i>
                <span>{{ c.nome }}</span>
                <span class="contagem">{{ contagem()[c.valor] }}</span>
                @if (classesComErro().has(c.valor)) {
                  <i
                    class="bi bi-exclamation-triangle-fill text-danger"
                    title="Linhas com erro"
                  ></i>
                }
              </button>
            }
          </div>

          <div class="grade table-responsive">
            <table class="table table-sm table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Material</th>
                  <th scope="col" class="d-none d-md-table-cell">Descrição</th>
                  <th scope="col">Qtde.</th>
                  <th scope="col">Uso / Fórmula</th>
                  @if (classe() === 'CH') {
                    <th scope="col">Uso / Fórmula 2</th>
                  }
                  @if (classe() === 'AL' || classe() === 'CM') {
                    <th scope="col">Ângulo</th>
                  }
                  <th scope="col" class="d-none d-lg-table-cell">Pos.</th>
                  <th scope="col" class="d-none d-lg-table-cell">Condição</th>
                </tr>
              </thead>
              <tbody>
                @for (l of linhasDaClasse(); track l.chave; let i = $index) {
                  <tr
                    class="linha"
                    [class.selecionada]="selecionada() === l.chave"
                    [class.com-erro]="erros().get(l.chave)"
                    (click)="selecionar(l.chave)"
                  >
                    <td class="apagado">{{ i + 1 }}</td>
                    <td class="text-nowrap">
                      @if (l.material) {
                        <strong>{{ l.material.codigo }}</strong>
                      } @else if (l.materialCodigoAntigo) {
                        <span class="text-warning" title="Material não existe no cadastro">
                          <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
                          {{ l.materialCodigoAntigo }}
                        </span>
                      } @else {
                        <span class="apagado">—</span>
                      }
                    </td>
                    <td class="d-none d-md-table-cell apagado text-truncate desc">
                      {{ l.material?.descricao }}
                    </td>
                    <td>
                      <code>{{ l.quantidade }}</code>
                    </td>
                    <td class="text-nowrap">
                      <span class="apagado">{{ l.uso }}</span> <code>{{ l.formula }}</code>
                    </td>
                    @if (classe() === 'CH') {
                      <td class="text-nowrap">
                        <span class="apagado">{{ l.uso2 }}</span> <code>{{ l.formula2 }}</code>
                      </td>
                    }
                    @if (classe() === 'AL' || classe() === 'CM') {
                      <td>{{ l.angulo }}</td>
                    }
                    <td class="d-none d-lg-table-cell apagado">{{ l.posicao }}</td>
                    <td class="d-none d-lg-table-cell">
                      <code>{{ l.condicao }}</code>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="9" class="text-center apagado py-3">
                      Nenhuma linha em {{ nomeClasse() }}.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="d-flex flex-wrap gap-2 mt-2">
            <src-button variante="contorno" tamanho="sm" icone="bi-plus-lg" (click)="novaLinha()">
              Nova linha
            </src-button>
            @if (linhaAtual()) {
              <src-button
                variante="secundaria"
                tamanho="sm"
                icone="bi-arrow-up"
                rotulo="Subir linha"
                (click)="mover(-1)"
              />
              <src-button
                variante="secundaria"
                tamanho="sm"
                icone="bi-arrow-down"
                rotulo="Descer linha"
                (click)="mover(1)"
              />
              <src-button
                variante="secundaria"
                tamanho="sm"
                icone="bi-copy"
                (click)="duplicarLinha()"
              >
                Duplicar linha
              </src-button>
              <src-button variante="perigo" tamanho="sm" icone="bi-trash" (click)="excluirLinha()">
                Excluir linha
              </src-button>
            }
          </div>

          <!-- ===== Editor da linha selecionada ===== -->
          @if (linhaAtual(); as l) {
            <div class="editor mt-3">
              @if (erros().get(l.chave); as msg) {
                <div class="alert alert-danger py-1 px-2 small mb-2">{{ msg }}</div>
              } @else if (!l.material && l.materialCodigoAntigo) {
                <div class="alert alert-warning py-1 px-2 small mb-2">
                  O material {{ l.materialCodigoAntigo }} (do SCE antigo) não existe no cadastro.
                  Escolha um material para esta linha entrar no cálculo.
                </div>
              }
              <div class="row g-2">
                <div class="col-5 col-md-3">
                  <label class="form-label" for="material">Material</label>
                  <input
                    id="material"
                    class="form-control form-control-sm text-uppercase"
                    autocomplete="off"
                    list="sugestoes"
                    [value]="codigoDigitado()"
                    [class.is-invalid]="erroMaterial()"
                    (input)="digitarMaterial($any($event.target).value)"
                    (change)="resolverMaterial($any($event.target).value)"
                    (keydown.enter)="
                      $event.preventDefault(); resolverMaterial($any($event.target).value)
                    "
                  />
                  <datalist id="sugestoes">
                    @for (m of sugestoes(); track m.id) {
                      <option [value]="m.codigo">{{ m.descricao }}</option>
                    }
                  </datalist>
                  @if (erroMaterial(); as msg) {
                    <div class="invalid-feedback">{{ msg }}</div>
                  }
                </div>
                <div class="col-7 col-md-9">
                  <span class="form-label d-block">Descrição</span>
                  <div class="descricao-material">
                    @if (l.material) {
                      {{ l.material.descricao }}
                      <span class="apagado">· {{ nomeGrupo[l.material.grupo] }}</span>
                      @if (l.material.perfil) {
                        <span class="apagado">
                          · barra {{ l.material.perfil.comprimentoBarraMm }} mm ·
                          {{ l.material.perfil.pesoMetroKg }} kg/m
                        </span>
                      }
                    } @else {
                      <span class="apagado">Digite o código e tecle Enter.</span>
                    }
                  </div>
                </div>

                <div class="col-12 col-md-5">
                  <label class="form-label" for="quantidade">Qtde.</label>
                  <input
                    id="quantidade"
                    class="form-control form-control-sm text-uppercase font-monospace"
                    maxlength="40"
                    placeholder="2, M+1, (L+H)*4"
                    [value]="l.quantidade ?? ''"
                    (input)="alterar('quantidade', $any($event.target).value)"
                  />
                </div>
                <div class="col-3 col-md-1">
                  <label class="form-label" for="uso">Uso</label>
                  <select
                    id="uso"
                    class="form-select form-select-sm"
                    [value]="l.uso ?? ''"
                    (change)="alterar('uso', $any($event.target).value)"
                  >
                    <option value=""></option>
                    @for (u of usos; track u) {
                      <option [value]="u" [selected]="u === l.uso">{{ u }}</option>
                    }
                  </select>
                </div>
                <div class="col-9 col-md-4">
                  <label class="form-label" for="formula">Fórmula</label>
                  <input
                    id="formula"
                    class="form-control form-control-sm text-uppercase font-monospace"
                    maxlength="40"
                    placeholder="L-26"
                    [value]="l.formula ?? ''"
                    (input)="alterar('formula', $any($event.target).value)"
                  />
                </div>
                <div class="col-6 col-md-1">
                  <label class="form-label" for="angulo">Ângulo</label>
                  <input
                    id="angulo"
                    class="form-control form-control-sm"
                    maxlength="5"
                    list="angulos"
                    [value]="l.angulo ?? ''"
                    (input)="alterar('angulo', $any($event.target).value)"
                  />
                  <datalist id="angulos">
                    @for (a of angulos; track a) {
                      <option [value]="a"></option>
                    }
                  </datalist>
                </div>
                <div class="col-6 col-md-1">
                  <label class="form-label" for="posicao">Posição</label>
                  <input
                    id="posicao"
                    class="form-control form-control-sm"
                    maxlength="4"
                    [value]="l.posicao ?? ''"
                    (input)="alterar('posicao', $any($event.target).value)"
                  />
                </div>

                @if (classe() === 'CH' || l.formula2 || l.uso2) {
                  <div class="col-3 col-md-1 offset-md-5">
                    <label class="form-label" for="uso2">Uso 2</label>
                    <select
                      id="uso2"
                      class="form-select form-select-sm"
                      (change)="alterar('uso2', $any($event.target).value)"
                    >
                      <option value=""></option>
                      @for (u of usos; track u) {
                        <option [value]="u" [selected]="u === l.uso2">{{ u }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-9 col-md-4">
                    <label class="form-label" for="formula2">Fórmula 2</label>
                    <input
                      id="formula2"
                      class="form-control form-control-sm text-uppercase font-monospace"
                      maxlength="40"
                      placeholder="H-127"
                      [value]="l.formula2 ?? ''"
                      (input)="alterar('formula2', $any($event.target).value)"
                    />
                  </div>
                }

                <div class="col-12 col-md-7">
                  <label class="form-label" for="condicao">Condição</label>
                  <input
                    id="condicao"
                    class="form-control form-control-sm text-uppercase font-monospace"
                    maxlength="80"
                    placeholder="H>=1601 & H<=2600"
                    [value]="l.condicao ?? ''"
                    (input)="alterar('condicao', $any($event.target).value)"
                  />
                </div>
                <div class="col-12 col-md-5">
                  <label class="form-label" for="observacao">Obs.</label>
                  <input
                    id="observacao"
                    class="form-control form-control-sm text-uppercase"
                    maxlength="60"
                    [value]="l.observacao ?? ''"
                    (input)="alterar('observacao', $any($event.target).value)"
                  />
                </div>
              </div>
            </div>
          }
        </fieldset>

        <div class="mt-3">
          <label class="form-label" for="observacoes">Observações</label>
          <textarea
            id="observacoes"
            class="form-control"
            rows="2"
            formControlName="observacoes"
          ></textarea>
        </div>
      }

      <div class="rodape">
        <src-button variante="secundaria" routerLink="/cadastros/esquadrias">Cancelar</src-button>
        <src-button
          tipo="submit"
          icone="bi-check-lg"
          [carregando]="salvando()"
          [desabilitado]="carregando()"
        >
          Salvar
        </src-button>
      </div>
    </form>
  `,
  styles: `
    .painel {
      margin-top: 0.75rem;
      padding: 1.25rem 1.5rem 1.5rem;
      background: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 0.75rem;
    }

    .titulo {
      margin-bottom: 1rem;
      font-size: 1.15rem;
      font-weight: 600;
    }

    .input-group-text {
      min-width: 2rem;
      justify-content: center;
      font-size: 0.8rem;
      font-weight: 600;
      color: #93c5fd;
      background: #14244a;
      border-color: #263348;
    }

    .secao {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid #1e293b;

      legend {
        margin-bottom: 0.75rem;
        font-size: 0.9rem;
        font-weight: 600;
        color: #e2e8f0;
      }
    }

    .classes {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin-bottom: 0.6rem;
    }

    .classe {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.35rem 0.75rem;
      font-size: 0.8rem;
      font-weight: 600;
      color: #94a3b8;
      background: #0a0f1c;
      border: 1px solid #263348;
      border-radius: 0.4rem;

      &:hover {
        color: #e2e8f0;
      }

      &.ativa {
        color: #93c5fd;
        background: #14244a;
        border-color: #3b82f6;
      }
    }

    .contagem {
      padding: 0 0.4rem;
      font-size: 0.7rem;
      color: #cbd5e1;
      background: #1e293b;
      border-radius: 999px;
    }

    .grade {
      max-height: 340px;
      overflow-y: auto;
      border: 1px solid #1e293b;
      border-radius: 0.5rem;

      .table {
        --bs-table-bg: transparent;
        --bs-table-hover-bg: rgba(148, 163, 184, 0.06);
        font-size: 0.8rem;
      }

      th {
        position: sticky;
        top: 0;
        z-index: 1;
        font-size: 0.68rem;
        font-weight: 600;
        color: #94a3b8;
        text-transform: uppercase;
        background: #0f172a;
      }

      code {
        font-size: 0.78rem;
        color: #fcd34d;
      }

      .desc {
        max-width: 260px;
      }
    }

    .linha {
      cursor: pointer;

      &.selecionada td {
        background: #14244a;
      }

      &.com-erro td:first-child {
        box-shadow: inset 3px 0 0 #ef4444;
      }
    }

    .editor {
      padding: 0.9rem 1rem;
      background: #0a0f1c;
      border: 1px solid #263348;
      border-radius: 0.5rem;
    }

    .descricao-material {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.3rem;
      min-height: 2rem;
      font-size: 0.82rem;
    }

    .form-text,
    .apagado {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .rodape {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid #1e293b;
    }
  `,
})
export class EsquadriaForm implements TelaComAlteracoes {
  private readonly api = inject(EsquadriasApi);
  private readonly materiaisApi = inject(MateriaisApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly trilha = inject(TrilhaService);

  /** Id da rota /cadastros/esquadrias/:id/editar. null = cadastro novo. */
  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;

  protected readonly classes = CLASSES;
  protected readonly usos = USOS;
  protected readonly angulos = ANGULOS;
  protected readonly nomeGrupo = NOME_GRUPO;
  protected readonly constantes = ['o', 'p', 'q', 'r'] as const;

  protected readonly carregando = signal(this.id !== null);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly mostrarErros = signal(false);
  protected readonly series = signal<string[]>([]);

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      codigo: ['', [Validators.required, Validators.maxLength(13), Validators.pattern(/^\S+$/)]],
      descricao: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
      serie: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(10)]],
      elevacao: ['', Validators.maxLength(8)],
      o: ['', expressaoValida],
      p: ['', expressaoValida],
      q: ['', expressaoValida],
      r: ['', expressaoValida],
      larguraMin: [null as number | null, Validators.min(0)],
      larguraMax: [null as number | null, Validators.min(0)],
      alturaMin: [null as number | null, Validators.min(0)],
      alturaMax: [null as number | null, Validators.min(0)],
      ipiPercentual: [0 as number | null, [Validators.min(0), Validators.max(100)]],
      ativo: [true],
      observacoes: [''],
    },
    { validators: toleranciasValidas },
  );

  // ----- Linhas -----
  protected readonly linhas = signal<Linha[]>([]);
  protected readonly classe = signal<ClasseComponente>('AL');
  protected readonly selecionada = signal<number | null>(null);
  protected readonly codigoDigitado = signal('');
  protected readonly erroMaterial = signal<string | null>(null);
  protected readonly sugestoes = signal<Material[]>([]);
  private esperaSugestao?: ReturnType<typeof setTimeout>;

  protected readonly linhasDaClasse = computed(() =>
    this.linhas().filter((l) => l.classe === this.classe()),
  );
  protected readonly linhaAtual = computed(
    () => this.linhas().find((l) => l.chave === this.selecionada()) ?? null,
  );
  protected readonly nomeClasse = computed(
    () => CLASSES.find((c) => c.valor === this.classe())?.nome ?? '',
  );
  protected readonly contagem = computed(() => {
    const total = { CM: 0, AL: 0, AM: 0, AI: 0, CH: 0 } as Record<ClasseComponente, number>;
    for (const l of this.linhas()) total[l.classe]++;
    return total;
  });
  /** Erro de cada linha, pelas mesmas regras da API (que confere de novo ao salvar). */
  protected readonly erros = computed(
    () => new Map(this.linhas().map((l) => [l.chave, this.erroDaLinha(l)] as const)),
  );
  protected readonly classesComErro = computed(
    () =>
      new Set(
        this.linhas()
          .filter((l) => this.erros().get(l.chave))
          .map((l) => l.classe),
      ),
  );

  private readonly rascunho = new Rascunho(() => [
    this.form.getRawValue(),
    // O material carregado e a chave local nao contam: o que se salva e o materialId.
    this.linhas().map(({ chave: _c, material: _m, ...l }) => l),
  ]);

  constructor() {
    this.api.series().subscribe({ next: (s) => this.series.set(s), error: () => undefined });
    if (this.id !== null) this.carregar(this.id);
  }

  temAlteracoes(): boolean {
    return this.rascunho.mudou();
  }

  protected invalido(campo: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[campo];
    return c.invalid && (c.touched || this.mostrarErros());
  }

  protected trocarClasse(classe: ClasseComponente): void {
    this.classe.set(classe);
    this.selecionar(this.linhasDaClasse()[0]?.chave ?? null);
  }

  protected selecionar(chave: number | null): void {
    this.selecionada.set(chave);
    const linha = this.linhas().find((l) => l.chave === chave);
    this.codigoDigitado.set(linha?.material?.codigo ?? linha?.materialCodigoAntigo ?? '');
    this.erroMaterial.set(null);
    this.sugestoes.set([]);
  }

  protected novaLinha(): void {
    const nova = this.linhaVazia(this.classe());
    this.inserirDepoisDaAtual(nova);
    setTimeout(() => document.getElementById('material')?.focus());
  }

  protected duplicarLinha(): void {
    const atual = this.linhaAtual();
    if (atual) this.inserirDepoisDaAtual({ ...atual, chave: proximaChave++ });
  }

  protected excluirLinha(): void {
    const atual = this.linhaAtual();
    if (!atual) return;
    const daClasse = this.linhasDaClasse();
    const indice = daClasse.findIndex((l) => l.chave === atual.chave);
    this.linhas.update((lista) => lista.filter((l) => l.chave !== atual.chave));
    const vizinha = daClasse[indice + 1] ?? daClasse[indice - 1];
    this.selecionar(vizinha && vizinha.chave !== atual.chave ? vizinha.chave : null);
  }

  /** Troca a linha com a vizinha da mesma classe. */
  protected mover(direcao: -1 | 1): void {
    const atual = this.linhaAtual();
    if (!atual) return;
    const daClasse = this.linhasDaClasse();
    const vizinha = daClasse[daClasse.findIndex((l) => l.chave === atual.chave) + direcao];
    if (!vizinha) return;
    this.linhas.update((lista) => {
      const copia = [...lista];
      const a = copia.findIndex((l) => l.chave === atual.chave);
      const b = copia.findIndex((l) => l.chave === vizinha.chave);
      [copia[a], copia[b]] = [copia[b], copia[a]];
      return copia;
    });
  }

  protected alterar(campo: CampoTexto, valor: string): void {
    const chave = this.selecionada();
    let limpo: string | null = valor.toUpperCase();
    if (EXPRESSOES.includes(campo)) limpo = limpo.replace(/\s+/g, '');
    limpo = limpo.trim() || null;
    this.linhas.update((lista) =>
      lista.map((l) => (l.chave === chave ? { ...l, [campo]: limpo } : l)),
    );
  }

  /** Sugestoes enquanto digita (so materiais das classes aceitas). */
  protected digitarMaterial(texto: string): void {
    this.codigoDigitado.set(texto.toUpperCase());
    this.erroMaterial.set(null);
    clearTimeout(this.esperaSugestao);
    if (texto.trim().length < 2) {
      this.sugestoes.set([]);
      return;
    }
    this.esperaSugestao = setTimeout(() => {
      this.buscarMateriais(texto).subscribe((lista) => this.sugestoes.set(lista));
    }, 250);
  }

  /**
   * Acha o material pelo codigo exato, no grupo da classe (no contra marco, perfil e depois acessorio),
   * como o SCE antigo fazia ao digitar o codigo.
   */
  protected resolverMaterial(texto: string): void {
    const codigo = texto.trim().toUpperCase();
    const chave = this.selecionada();
    if (!codigo || chave === null) return;
    const grupos = CLASSES.find((c) => c.valor === this.classe())?.grupos ?? [];
    this.buscarMateriais(codigo).subscribe((lista) => {
      const achado = grupos
        .map((g) => lista.find((m) => m.codigo === codigo && m.grupo === g))
        .find((m) => !!m);
      if (!achado) {
        const outroGrupo = lista.find((m) => m.codigo === codigo);
        this.erroMaterial.set(
          outroGrupo
            ? 'Este material informado não pertence a esta classe.'
            : 'Material não cadastrado.',
        );
        return;
      }
      this.erroMaterial.set(null);
      this.codigoDigitado.set(achado.codigo);
      this.linhas.update((lista) =>
        lista.map((l) =>
          l.chave === chave
            ? {
                ...l,
                material: achado,
                materialId: achado.id,
                materialCodigoAntigo: null,
                // Perfil sem angulo: comeca em 90/90, como o menu do SCE antigo.
                angulo: achado.grupo === '01' ? (l.angulo ?? '90/90') : l.angulo,
              }
            : l,
        ),
      );
    });
  }

  protected salvar(): void {
    this.mostrarErros.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.erro.set('Confira os campos destacados do cabeçalho.');
      return;
    }
    const comErro = this.linhas().find((l) => this.erros().get(l.chave));
    if (comErro) {
      this.trocarClasse(comErro.classe);
      this.selecionar(comErro.chave);
      this.erro.set(
        `Há linhas com erro em ${this.nomeClasse()}: ${this.erros().get(comErro.chave)}`,
      );
      return;
    }

    const v = this.form.getRawValue();
    const texto = (s: string) => s.trim().toUpperCase() || null;
    const expressao = (s: string) => s.replace(/\s+/g, '').toUpperCase() || null;
    const dados: DadosEsquadria = {
      codigo: v.codigo.trim().toUpperCase(),
      descricao: v.descricao.trim().toUpperCase(),
      serie: v.serie.trim().toUpperCase(),
      elevacao: texto(v.elevacao),
      o: expressao(v.o),
      p: expressao(v.p),
      q: expressao(v.q),
      r: expressao(v.r),
      larguraMin: v.larguraMin ?? null,
      larguraMax: v.larguraMax ?? null,
      alturaMin: v.alturaMin ?? null,
      alturaMax: v.alturaMax ?? null,
      ipiPercentual: Number(v.ipiPercentual) || 0,
      ativo: v.ativo,
      observacoes: v.observacoes.trim() || null,
      // Na ordem das classes; dentro de cada uma, a ordem da grade.
      componentes: CLASSES.flatMap((c) =>
        this.linhas()
          .filter((l) => l.classe === c.valor)
          .map(({ chave: _c, material, ...l }) => ({
            ...l,
            materialId: material?.id ?? null,
            materialCodigoAntigo: material ? null : l.materialCodigoAntigo,
          })),
      ),
    };

    const { codigo: _codigo, ...alteracao } = dados;
    const pedido = this.id ? this.api.atualizar(this.id, alteracao) : this.api.criar(dados);
    this.salvando.set(true);
    this.erro.set(null);
    pedido.subscribe({
      next: (e) => {
        this.salvando.set(false);
        this.toast.mostrar(`Esquadria ${e.codigo} salva.`);
        this.rascunho.marcarSalvo();
        void this.router.navigateByUrl('/cadastros/esquadrias');
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  private erroDaLinha(l: Linha): string | null {
    const grupos = CLASSES.find((c) => c.valor === l.classe)?.grupos ?? [];
    if (!l.material && !l.materialCodigoAntigo) return 'Favor informar o código do material.';
    if (l.material && !grupos.includes(l.material.grupo)) {
      return 'Este material informado não pertence a esta classe.';
    }
    for (const [campo, nome] of [
      ['quantidade', 'Qtde.'],
      ['formula', 'Fórmula'],
      ['formula2', 'Fórmula 2'],
    ] as const) {
      const erro = erroNaExpressao(l[campo]);
      if (erro) return `${nome}: ${erro}.`;
    }
    const perfil = l.material?.grupo === '01';
    if (perfil && !l.angulo) return 'Informe o ângulo de corte do perfil.';
    if (!perfil && ['AM', 'AI', 'CM'].includes(l.classe) && l.quantidade && l.formula) {
      return 'Favor preencher somente a Quantidade ou a Fórmula.';
    }
    if (!l.quantidade && !l.formula) return 'Informe a quantidade.';
    return null;
  }

  private buscarMateriais(texto: string) {
    return this.materiaisApi.listar({ busca: texto.trim(), limite: 30 });
  }

  private linhaVazia(classe: ClasseComponente): Linha {
    return {
      chave: proximaChave++,
      classe,
      material: null,
      materialId: null,
      materialCodigoAntigo: null,
      quantidade: classe === 'AL' || classe === 'CH' ? '1' : null,
      uso: classe === 'CH' ? 'L' : classe === 'AL' ? 'L' : 'C',
      formula: null,
      uso2: classe === 'CH' ? 'H' : null,
      formula2: null,
      angulo: null,
      posicao: null,
      condicao: null,
      observacao: null,
    };
  }

  private inserirDepoisDaAtual(nova: Linha): void {
    this.linhas.update((lista) => {
      const indice = lista.findIndex((l) => l.chave === this.selecionada());
      if (indice < 0 || lista[indice].classe !== nova.classe) return [...lista, nova];
      return [...lista.slice(0, indice + 1), nova, ...lista.slice(indice + 1)];
    });
    this.selecionar(nova.chave);
  }

  private carregar(id: number): void {
    this.api.buscar(id).subscribe({
      next: (e) => {
        this.preencher(e);
        this.rascunho.marcarSalvo();
        this.trilha.nomear('esquadria', e.codigo);
        this.carregando.set(false);
      },
      error: (err: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(err));
      },
    });
  }

  private preencher(e: Esquadria): void {
    this.form.patchValue({
      codigo: e.codigo,
      descricao: e.descricao,
      serie: e.serie,
      elevacao: e.elevacao ?? '',
      o: e.o ?? '',
      p: e.p ?? '',
      q: e.q ?? '',
      r: e.r ?? '',
      larguraMin: e.larguraMin,
      larguraMax: e.larguraMax,
      alturaMin: e.alturaMin,
      alturaMax: e.alturaMax,
      ipiPercentual: e.ipiPercentual,
      ativo: e.ativo,
      observacoes: e.observacoes ?? '',
    });
    // O codigo nao muda depois de criado (os orcamentos apontam para ele).
    this.form.controls.codigo.disable();
    const ordemClasse = (c: ClasseComponente) => CLASSES.findIndex((x) => x.valor === c);
    this.linhas.set(
      [...e.componentes]
        .sort((a, b) => ordemClasse(a.classe) - ordemClasse(b.classe) || a.ordem - b.ordem)
        .map(({ id: _id, ordem: _ordem, ...c }) => ({ ...c, chave: proximaChave++ })),
    );
    const primeira = CLASSES.find((c) => this.contagem()[c.valor] > 0)?.valor ?? 'AL';
    this.trocarClasse(primeira);
  }
}
