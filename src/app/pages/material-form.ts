import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Rascunho, TelaComAlteracoes } from '../core/alteracoes';
import { mensagemErro } from '../core/api';
import { Fornecedor, FornecedoresApi } from '../core/fornecedores-api';
import {
  DadosMaterial,
  FABRICANTES,
  GRUPOS,
  GrupoMaterial,
  Material,
  MateriaisApi,
  NOME_GRUPO,
  TIPOS_SECAO,
  TipoSecao,
} from '../core/materiais-api';
import { ToastService } from '../core/toast';
import { TrilhaService } from '../core/trilha';
import { SrcButton } from '../shared/src-button';

const GRUPOS_VALIDOS: GrupoMaterial[] = ['01', '02', '03'];

/** Perfil vendido por metro (secao P) precisa do valor do metro. */
function valorMetroDoTipoP(grupo: AbstractControl): ValidationErrors | null {
  const tipo = grupo.get('tipoSecao')?.value as TipoSecao;
  const valor = Number(grupo.get('valorMetro')?.value) || 0;
  return tipo === 'P' && valor <= 0 ? { valorMetro: true } : null;
}

@Component({
  selector: 'app-material-form',
  imports: [ReactiveFormsModule, RouterLink, SrcButton],
  template: `
    <form class="painel sce-form" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      <h1 class="titulo">{{ id ? 'Editar' : 'Novo' }} material</h1>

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
        <div class="row g-3">
          <div class="col-12">
            <span class="form-label d-block" id="rotulo-grupo">Grupo</span>
            <div class="d-flex flex-wrap gap-2" role="group" aria-labelledby="rotulo-grupo">
              @for (g of grupos; track g.valor) {
                <input
                  [id]="'grupo' + g.valor"
                  type="radio"
                  class="btn-check"
                  formControlName="grupo"
                  [value]="g.valor"
                />
                <label class="btn btn-outline-primary opcao" [for]="'grupo' + g.valor">
                  <i class="bi {{ g.icone }}" aria-hidden="true"></i> {{ g.valor }} · {{ g.nome }}
                </label>
              }
            </div>
            @if (id) {
              <div class="form-text">
                O grupo e o código não mudam depois de criados.
                @if (codigoAntigo()) {
                  Importado do SCE antigo: <code>{{ codigoAntigo() }}</code>
                }
              </div>
            }
          </div>

          <div class="col-6 col-md-3">
            <label class="form-label" for="codigo">Código</label>
            <input
              id="codigo"
              class="form-control text-uppercase"
              formControlName="codigo"
              maxlength="20"
              autocomplete="off"
              [class.is-invalid]="invalido(form.controls.codigo)"
            />
            <div class="invalid-feedback">Informe o código, sem espaços.</div>
          </div>

          <div class="col-6 col-md-2">
            <label class="form-label" for="unidade">Unidade</label>
            <input
              id="unidade"
              class="form-control text-uppercase"
              formControlName="unidade"
              maxlength="10"
              [placeholder]="placeholderUnidade()"
            />
          </div>

          <div class="col-12 col-md-7">
            <label class="form-label" for="descricao">Descrição</label>
            <input
              id="descricao"
              class="form-control text-uppercase"
              formControlName="descricao"
              maxlength="120"
              [class.is-invalid]="invalido(form.controls.descricao)"
            />
            <div class="invalid-feedback">Informe a descrição.</div>
          </div>

          @if (grupo() !== '03') {
            <div class="col-6 col-md-3">
              <label class="form-label" for="valorNatural">{{
                grupo() === '02' ? 'Valor da embalagem (R$)' : 'Valor natural (R$)'
              }}</label>
              <input
                id="valorNatural"
                type="number"
                min="0"
                step="0.01"
                class="form-control"
                formControlName="valorNatural"
                [class.is-invalid]="invalido(form.controls.valorNatural)"
              />
              <div class="invalid-feedback">Valor não pode ser negativo.</div>
            </div>
          }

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
              [class.is-invalid]="invalido(form.controls.ipiPercentual)"
            />
            <div class="invalid-feedback">Entre 0 e 100.</div>
          </div>

          <div class="col-12 col-md-auto d-flex align-items-end">
            <div class="form-check form-switch mb-2">
              <input id="ativo" class="form-check-input" type="checkbox" formControlName="ativo" />
              <label class="form-check-label" for="ativo">Ativo</label>
            </div>
          </div>
        </div>

        <!-- ===== Grupo 01: perfil ===== -->
        @if (grupo() === '01') {
          <fieldset class="secao" [formGroup]="form.controls.perfil">
            <legend><i class="bi bi-rulers" aria-hidden="true"></i> Perfil</legend>
            <div class="row g-3">
              <div class="col-6 col-md-3">
                <label class="form-label" for="comprimentoBarraMm">Comprimento da barra (mm)</label>
                <input
                  id="comprimentoBarraMm"
                  type="number"
                  min="1"
                  step="1"
                  class="form-control"
                  formControlName="comprimentoBarraMm"
                  [class.is-invalid]="invalido(form.controls.perfil.controls.comprimentoBarraMm)"
                />
                <div class="invalid-feedback">Informe o comprimento (1 a 20.000 mm).</div>
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="pesoMetroKg">Peso por metro (kg)</label>
                <input
                  id="pesoMetroKg"
                  type="number"
                  min="0"
                  step="0.001"
                  class="form-control"
                  formControlName="pesoMetroKg"
                  [class.is-invalid]="invalido(form.controls.perfil.controls.pesoMetroKg)"
                />
                <div class="invalid-feedback">Informe o peso por metro.</div>
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label" for="tipoSecao">Seção</label>
                <select id="tipoSecao" class="form-select" formControlName="tipoSecao">
                  @for (t of tiposSecao; track t.valor) {
                    <option [value]="t.valor">{{ t.valor }} · {{ t.nome }}</option>
                  }
                </select>
                <div class="form-text">Define o preço por kg usado no orçamento.</div>
              </div>

              <div class="col-12">
                <div class="form-check form-switch">
                  <input
                    id="beneficiavel"
                    class="form-check-input"
                    type="checkbox"
                    formControlName="beneficiavel"
                  />
                  <label class="form-check-label" for="beneficiavel">
                    Beneficiável: recebe a cor da esquadria (anodização/pintura)
                  </label>
                </div>
              </div>

              @if (form.controls.perfil.controls.beneficiavel.value) {
                <div class="col-6 col-md-3">
                  <label class="form-label" for="valorAnodizado">Valor anodizado (R$)</label>
                  <input
                    id="valorAnodizado"
                    type="number"
                    min="0"
                    step="0.01"
                    class="form-control"
                    formControlName="valorAnodizado"
                  />
                </div>
                <div class="col-6 col-md-3">
                  <label class="form-label" for="valorPintado">Valor pintado (R$)</label>
                  <input
                    id="valorPintado"
                    type="number"
                    min="0"
                    step="0.01"
                    class="form-control"
                    formControlName="valorPintado"
                  />
                </div>
              }
              @if (form.controls.perfil.controls.tipoSecao.value === 'P') {
                <div class="col-6 col-md-3">
                  <label class="form-label" for="valorMetro">Valor do metro (R$)</label>
                  <input
                    id="valorMetro"
                    type="number"
                    min="0"
                    step="0.01"
                    class="form-control"
                    formControlName="valorMetro"
                    [class.is-invalid]="
                      form.controls.perfil.hasError('valorMetro') && mostrarErros()
                    "
                  />
                  <div class="invalid-feedback">Perfil vendido por metro: informe o valor.</div>
                </div>
              }
            </div>
          </fieldset>
        }

        <!-- ===== Grupo 02: acessorio ===== -->
        @if (grupo() === '02') {
          <fieldset class="secao" [formGroup]="form.controls.acessorio">
            <legend><i class="bi bi-nut" aria-hidden="true"></i> Acessório</legend>
            <div class="row g-3">
              <div class="col-6 col-md-3">
                <label class="form-label" for="embalagem">Embalagem</label>
                <input
                  id="embalagem"
                  class="form-control text-uppercase"
                  formControlName="embalagem"
                  maxlength="20"
                  placeholder="CX, PCT, RL…"
                />
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="qtdEmbalagem">Qtde por embalagem</label>
                <input
                  id="qtdEmbalagem"
                  type="number"
                  min="0"
                  step="1"
                  class="form-control"
                  formControlName="qtdEmbalagem"
                />
                <div class="form-text">Vazio ou zero conta como 1.</div>
              </div>
              <div class="col-12 col-md-6 d-flex align-items-center">
                <div class="form-check form-switch">
                  <input
                    id="medidaEmMm"
                    class="form-check-input"
                    type="checkbox"
                    formControlName="medidaEmMm"
                  />
                  <label class="form-check-label" for="medidaEmMm">
                    Medida em milímetros (o cálculo converte para metros)
                  </label>
                </div>
              </div>
            </div>
          </fieldset>
        }

        <!-- ===== Grupo 03: vidro/chapa ===== -->
        @if (grupo() === '03') {
          <fieldset class="secao" [formGroup]="form.controls.chapa">
            <legend><i class="bi bi-window" aria-hidden="true"></i> Vidro / chapa / ACM</legend>
            <div class="row g-3">
              <div class="col-6 col-md-3">
                <label class="form-label" for="espessuraMm">Espessura (mm)</label>
                <input
                  id="espessuraMm"
                  type="number"
                  min="0"
                  step="0.1"
                  class="form-control"
                  formControlName="espessuraMm"
                  [class.is-invalid]="invalido(form.controls.chapa.controls.espessuraMm)"
                />
                <div class="invalid-feedback">Informe a espessura.</div>
                <div class="form-text">Vira a variável EV nas fórmulas das esquadrias.</div>
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="valorM2">Valor do m² (R$)</label>
                <input
                  id="valorM2"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control"
                  formControlName="valorM2"
                  [class.is-invalid]="invalido(form.controls.chapa.controls.valorM2)"
                />
                <div class="invalid-feedback">Informe o valor do m².</div>
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="larguraMm">Largura da chapa (mm)</label>
                <input
                  id="larguraMm"
                  type="number"
                  min="1"
                  step="1"
                  class="form-control"
                  formControlName="larguraMm"
                  [class.is-invalid]="invalido(form.controls.chapa.controls.larguraMm)"
                />
                <div class="invalid-feedback">Informe a largura da chapa.</div>
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="alturaMm">Altura da chapa (mm)</label>
                <input
                  id="alturaMm"
                  type="number"
                  min="1"
                  step="1"
                  class="form-control"
                  formControlName="alturaMm"
                  [class.is-invalid]="invalido(form.controls.chapa.controls.alturaMm)"
                />
                <div class="invalid-feedback">Informe a altura da chapa.</div>
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="arredondamentoCm">Arredondamento (cm)</label>
                <input
                  id="arredondamentoCm"
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  class="form-control"
                  formControlName="arredondamentoCm"
                  [class.is-invalid]="invalido(form.controls.chapa.controls.arredondamentoCm)"
                />
                <div class="invalid-feedback">Informe o fator (1 a 100).</div>
                <div class="form-text">
                  {{ exemploArredondamento() }}
                </div>
              </div>
              <div class="col-12 col-md-9 d-flex align-items-center">
                <div class="form-check form-switch">
                  <input
                    id="rotaciona"
                    class="form-check-input"
                    type="checkbox"
                    formControlName="rotaciona"
                  />
                  <label class="form-check-label" for="rotaciona">
                    Rotaciona: a peça pode girar na chapa (sem desenho ou veio)
                  </label>
                </div>
              </div>
            </div>
          </fieldset>
        }

        <!-- ===== Fornecedores ===== -->
        <fieldset class="secao">
          <legend><i class="bi bi-truck" aria-hidden="true"></i> Fornecedores</legend>
          @if (fornecedoresDisponiveis().length === 0) {
            <p class="apagado mb-2">
              Nenhum fornecedor cadastrado.
              <a routerLink="/fornecedores/novo">Cadastrar fornecedor</a>
            </p>
          }
          @for (linha of form.controls.fornecedores.controls; track linha; let i = $index) {
            <div class="row g-2 align-items-start mb-2" [formGroup]="linha">
              <div class="col-12 col-md-6">
                <label class="visually-hidden" [for]="'forn' + i">Fornecedor</label>
                <select
                  [id]="'forn' + i"
                  class="form-select"
                  formControlName="fornecedorId"
                  [class.is-invalid]="invalido(linha.controls.fornecedorId)"
                >
                  <option [ngValue]="null" disabled>Escolha o fornecedor</option>
                  @for (f of fornecedoresDisponiveis(); track f.id) {
                    <option [ngValue]="f.id">{{ f.nome }}</option>
                  }
                </select>
                <div class="invalid-feedback">Escolha o fornecedor.</div>
              </div>
              <div class="col-8 col-md-4">
                <label class="visually-hidden" [for]="'codforn' + i">Código no fornecedor</label>
                <input
                  [id]="'codforn' + i"
                  class="form-control"
                  formControlName="codigoNoFornecedor"
                  maxlength="30"
                  placeholder="Código no fornecedor"
                />
              </div>
              <div class="col-4 col-md-2 d-flex gap-1 align-items-center">
                @if (i === 0) {
                  <span class="etiqueta azul" title="Fornecedor principal">1º</span>
                } @else {
                  <src-button
                    variante="secundaria"
                    tamanho="sm"
                    icone="bi-arrow-up"
                    rotulo="Subir prioridade"
                    (click)="subirFornecedor(i)"
                  />
                }
                <src-button
                  variante="perigo"
                  tamanho="sm"
                  icone="bi-x-lg"
                  rotulo="Remover fornecedor"
                  (click)="form.controls.fornecedores.removeAt(i)"
                />
              </div>
            </div>
          }
          <src-button
            variante="contorno"
            tamanho="sm"
            icone="bi-plus-lg"
            [desabilitado]="fornecedoresDisponiveis().length === 0"
            (click)="adicionarFornecedor()"
          >
            Adicionar fornecedor
          </src-button>
        </fieldset>

        <!-- ===== Equivalencias ===== -->
        <fieldset class="secao">
          <legend><i class="bi bi-arrow-left-right" aria-hidden="true"></i> Equivalências</legend>
          <p class="apagado mb-2">Código do mesmo material em outros fabricantes.</p>
          <datalist id="fabricantes">
            @for (f of fabricantes; track f) {
              <option [value]="f"></option>
            }
          </datalist>
          @for (linha of form.controls.equivalencias.controls; track linha; let i = $index) {
            <div class="row g-2 align-items-start mb-2" [formGroup]="linha">
              <div class="col-6 col-md-4">
                <label class="visually-hidden" [for]="'fab' + i">Fabricante</label>
                <input
                  [id]="'fab' + i"
                  class="form-control text-uppercase"
                  formControlName="fabricante"
                  list="fabricantes"
                  maxlength="30"
                  placeholder="Fabricante"
                  [class.is-invalid]="invalido(linha.controls.fabricante)"
                />
                <div class="invalid-feedback">Informe o fabricante.</div>
              </div>
              <div class="col-6 col-md-4">
                <label class="visually-hidden" [for]="'codeq' + i">Código</label>
                <input
                  [id]="'codeq' + i"
                  class="form-control text-uppercase"
                  formControlName="codigo"
                  maxlength="30"
                  placeholder="Código no fabricante"
                  [class.is-invalid]="invalido(linha.controls.codigo)"
                />
                <div class="invalid-feedback">Informe o código.</div>
              </div>
              @if (grupo() === '01') {
                <div class="col-8 col-md-3">
                  <label class="visually-hidden" [for]="'peq' + i">Peso por metro (kg)</label>
                  <input
                    [id]="'peq' + i"
                    type="number"
                    min="0"
                    step="0.001"
                    class="form-control"
                    formControlName="pesoMetroKg"
                    placeholder="kg/m"
                  />
                </div>
              }
              <div class="col-4 col-md-1 d-flex align-items-center">
                <src-button
                  variante="perigo"
                  tamanho="sm"
                  icone="bi-x-lg"
                  rotulo="Remover equivalência"
                  (click)="form.controls.equivalencias.removeAt(i)"
                />
              </div>
            </div>
          }
          <src-button
            variante="contorno"
            tamanho="sm"
            icone="bi-plus-lg"
            (click)="adicionarEquivalencia()"
          >
            Adicionar equivalência
          </src-button>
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
        <src-button variante="secundaria" routerLink="/cadastros/materiais">Cancelar</src-button>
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

    .opcao {
      padding: 0.5rem 0.85rem;
      font-size: 0.85rem;
      --bs-btn-color: #cbd5e1;
      --bs-btn-border-color: #263348;
      --bs-btn-hover-bg: #1e293b;
      --bs-btn-hover-border-color: #475569;
      --bs-btn-active-bg: #14244a;
      --bs-btn-active-border-color: #3b82f6;
      --bs-btn-active-color: #93c5fd;
    }

    .btn-check:disabled + .opcao {
      opacity: 0.45;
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

        .bi {
          margin-right: 0.3rem;
          color: #3b82f6;
        }
      }
    }

    .form-text,
    .apagado {
      font-size: 0.75rem;
      color: #94a3b8;
    }

    .etiqueta {
      padding: 0.15rem 0.55rem;
      font-size: 0.7rem;
      font-weight: 600;
      border-radius: 999px;

      &.azul {
        color: #93c5fd;
        background: #14244a;
      }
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
export class MaterialForm implements TelaComAlteracoes {
  private readonly api = inject(MateriaisApi);
  private readonly fornecedoresApi = inject(FornecedoresApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly trilha = inject(TrilhaService);
  private readonly fb = inject(FormBuilder).nonNullable;

  private readonly rota = inject(ActivatedRoute).snapshot.paramMap;
  /** Id da rota /cadastros/materiais/:id/editar. null = cadastro novo. */
  protected readonly id = Number(this.rota.get('id')) || null;

  protected readonly grupos = GRUPOS;
  protected readonly tiposSecao = TIPOS_SECAO;
  protected readonly fabricantes = FABRICANTES;

  protected readonly carregando = signal(this.id !== null);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly mostrarErros = signal(false);
  protected readonly fornecedoresDisponiveis = signal<Fornecedor[]>([]);
  /** Chave no SCE antigo, quando o material veio da importacao. */
  protected readonly codigoAntigo = signal<string | null>(null);
  protected readonly grupo = signal<GrupoMaterial>(this.grupoInicial());

  protected readonly form = this.fb.group({
    grupo: [this.grupo()],
    codigo: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/^\S+$/)]],
    descricao: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
    unidade: ['', Validators.maxLength(10)],
    valorNatural: [0 as number | null, Validators.min(0)],
    ipiPercentual: [0 as number | null, [Validators.min(0), Validators.max(100)]],
    ativo: [true],
    observacoes: [''],
    perfil: this.fb.group(
      {
        comprimentoBarraMm: [
          6000 as number | null,
          [Validators.required, Validators.min(1), Validators.max(20000)],
        ],
        pesoMetroKg: [null as number | null, [Validators.required, Validators.min(0.0001)]],
        tipoSecao: ['S' as TipoSecao],
        beneficiavel: [true],
        valorAnodizado: [0 as number | null, Validators.min(0)],
        valorPintado: [0 as number | null, Validators.min(0)],
        valorMetro: [0 as number | null, Validators.min(0)],
      },
      { validators: valorMetroDoTipoP },
    ),
    acessorio: this.fb.group({
      embalagem: ['', Validators.maxLength(20)],
      qtdEmbalagem: [1 as number | null, Validators.min(0)],
      medidaEmMm: [false],
    }),
    chapa: this.fb.group({
      larguraMm: [null as number | null, [Validators.required, Validators.min(1)]],
      alturaMm: [null as number | null, [Validators.required, Validators.min(1)]],
      espessuraMm: [null as number | null, [Validators.required, Validators.min(0.01)]],
      valorM2: [0 as number | null, [Validators.required, Validators.min(0)]],
      arredondamentoCm: [
        1 as number | null,
        [Validators.required, Validators.min(1), Validators.max(100)],
      ],
      rotaciona: [false],
    }),
    fornecedores: this.fb.array<FormGroup<LinhaFornecedor>>([]),
    equivalencias: this.fb.array<FormGroup<LinhaEquivalencia>>([]),
  });

  private readonly rascunho = new Rascunho(() => this.form.getRawValue());

  constructor() {
    // So o detalhe do grupo escolhido vale: os outros ficam desabilitados (fora da validacao e do valor).
    this.form.controls.grupo.valueChanges.pipe(takeUntilDestroyed()).subscribe((grupo) => {
      this.grupo.set(grupo);
      this.ativarDetalhe(grupo);
    });
    this.ativarDetalhe(this.grupo());

    this.fornecedoresApi.listar().subscribe({
      next: (lista) => this.fornecedoresDisponiveis.set(lista),
      error: () => this.fornecedoresDisponiveis.set([]),
    });

    if (this.id !== null) this.carregar(this.id);
  }

  temAlteracoes(): boolean {
    return this.rascunho.mudou();
  }

  protected invalido(controle: AbstractControl): boolean {
    return controle.invalid && (controle.touched || this.mostrarErros());
  }

  protected placeholderUnidade(): string {
    return { '01': 'BR', '02': 'PC', '03': 'M2' }[this.grupo()];
  }

  /** Mostra o efeito do fator na previsao de compra (rotina ARQCALVI do SCE antigo). */
  protected exemploArredondamento(): string {
    const fator = Number(this.form.controls.chapa.controls.arredondamentoCm.value) || 0;
    if (fator < 1) return 'Arredonda a medida para comprar.';
    const passo = fator * 10;
    const exemplo = 1234;
    const arredondado = Math.ceil(exemplo / passo) * passo;
    return `Na compra, ${exemplo} mm vira ${arredondado} mm (múltiplos de ${passo} mm).`;
  }

  protected adicionarFornecedor(id: number | null = null, codigo = ''): void {
    this.form.controls.fornecedores.push(
      this.fb.group({
        fornecedorId: [id, Validators.required],
        codigoNoFornecedor: [codigo, Validators.maxLength(30)],
      }),
    );
  }

  protected subirFornecedor(i: number): void {
    const lista = this.form.controls.fornecedores;
    const linha = lista.at(i);
    lista.removeAt(i);
    lista.insert(i - 1, linha);
  }

  protected adicionarEquivalencia(
    fabricante = '',
    codigo = '',
    pesoMetroKg: number | null = null,
  ): void {
    this.form.controls.equivalencias.push(
      this.fb.group({
        fabricante: [
          fabricante,
          [Validators.required, Validators.pattern(/\S/), Validators.maxLength(30)],
        ],
        codigo: [codigo, [Validators.required, Validators.pattern(/\S/), Validators.maxLength(30)]],
        pesoMetroKg: [pesoMetroKg, Validators.min(0.0001)],
      }),
    );
  }

  protected salvar(): void {
    this.mostrarErros.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.erro.set('Confira os campos destacados.');
      return;
    }

    const dados = this.montarDados();
    // Na alteracao grupo e codigo nao vao: a API recusa a troca.
    const { grupo: _grupo, codigo: _codigo, ...alteracao } = dados;
    const pedido = this.id ? this.api.atualizar(this.id, alteracao) : this.api.criar(dados);

    this.salvando.set(true);
    this.erro.set(null);
    pedido.subscribe({
      next: (m) => {
        this.salvando.set(false);
        this.toast.mostrar(`Material ${m.codigo} salvo.`);
        this.rascunho.marcarSalvo();
        void this.router.navigateByUrl('/cadastros/materiais');
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  private montarDados(): DadosMaterial {
    const v = this.form.getRawValue();
    const num = (valor: number | null | undefined): number => Number(valor) || 0;
    const dados: DadosMaterial = {
      grupo: v.grupo,
      codigo: v.codigo.trim().toUpperCase(),
      descricao: v.descricao.trim().toUpperCase(),
      unidade: v.unidade.trim().toUpperCase() || null,
      valorNatural: v.grupo === '03' ? 0 : num(v.valorNatural),
      ipiPercentual: num(v.ipiPercentual),
      ativo: v.ativo,
      observacoes: v.observacoes.trim() || null,
      fornecedores: v.fornecedores.map((f) => ({
        fornecedorId: Number(f.fornecedorId),
        codigoNoFornecedor: f.codigoNoFornecedor.trim() || null,
      })),
      equivalencias: v.equivalencias.map((e) => ({
        fabricante: e.fabricante.trim().toUpperCase(),
        codigo: e.codigo.trim().toUpperCase(),
        pesoMetroKg: v.grupo === '01' && e.pesoMetroKg ? Number(e.pesoMetroKg) : null,
      })),
    };
    if (v.grupo === '01') {
      const p = v.perfil;
      dados.perfil = {
        comprimentoBarraMm: num(p.comprimentoBarraMm),
        pesoMetroKg: num(p.pesoMetroKg),
        tipoSecao: p.tipoSecao,
        beneficiavel: p.beneficiavel,
        valorAnodizado: p.beneficiavel ? num(p.valorAnodizado) : 0,
        valorPintado: p.beneficiavel ? num(p.valorPintado) : 0,
        valorMetro: p.tipoSecao === 'P' ? num(p.valorMetro) : 0,
      };
    } else if (v.grupo === '02') {
      const a = v.acessorio;
      dados.acessorio = {
        embalagem: a.embalagem.trim().toUpperCase() || null,
        qtdEmbalagem: num(a.qtdEmbalagem) > 0 ? num(a.qtdEmbalagem) : 1,
        medidaEmMm: a.medidaEmMm,
      };
    } else {
      const c = v.chapa;
      dados.chapa = {
        larguraMm: num(c.larguraMm),
        alturaMm: num(c.alturaMm),
        espessuraMm: num(c.espessuraMm),
        valorM2: num(c.valorM2),
        arredondamentoCm: num(c.arredondamentoCm),
        rotaciona: c.rotaciona,
      };
    }
    return dados;
  }

  private ativarDetalhe(grupo: GrupoMaterial): void {
    const detalhes = { '01': 'perfil', '02': 'acessorio', '03': 'chapa' } as const;
    for (const [g, campo] of Object.entries(detalhes)) {
      const controle = this.form.controls[campo];
      if (g === grupo) controle.enable({ emitEvent: false });
      else controle.disable({ emitEvent: false });
    }
  }

  /** /cadastros/materiais/novo/03 ja abre em vidro/chapa. */
  private grupoInicial(): GrupoMaterial {
    const g = this.rota.get('grupo') as GrupoMaterial | null;
    return g && GRUPOS_VALIDOS.includes(g) ? g : '01';
  }

  private carregar(id: number): void {
    this.api.buscar(id).subscribe({
      next: (m) => {
        this.preencher(m);
        this.rascunho.marcarSalvo();
        this.trilha.nomear('material', m.codigo);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  private preencher(m: Material): void {
    this.codigoAntigo.set(m.codigoAntigo);
    this.form.controls.grupo.setValue(m.grupo);
    this.form.patchValue({
      codigo: m.codigo,
      descricao: m.descricao,
      unidade: m.unidade ?? '',
      valorNatural: m.valorNatural,
      ipiPercentual: m.ipiPercentual,
      ativo: m.ativo,
      observacoes: m.observacoes ?? '',
    });
    if (m.perfil) this.form.controls.perfil.patchValue(m.perfil);
    if (m.acessorio) {
      this.form.controls.acessorio.patchValue({
        ...m.acessorio,
        embalagem: m.acessorio.embalagem ?? '',
      });
    }
    if (m.chapa) this.form.controls.chapa.patchValue(m.chapa);
    for (const f of m.fornecedores ?? []) {
      this.adicionarFornecedor(f.fornecedorId, f.codigoNoFornecedor ?? '');
    }
    for (const e of m.equivalencias ?? []) {
      this.adicionarEquivalencia(e.fabricante, e.codigo, e.pesoMetroKg);
    }
    // Grupo e codigo nao mudam depois de criados (os modelos de esquadria apontam para eles).
    this.form.controls.grupo.disable({ emitEvent: false });
    this.form.controls.codigo.disable();
  }
}

interface LinhaFornecedor {
  fornecedorId: FormControl<number | null>;
  codigoNoFornecedor: FormControl<string>;
}

interface LinhaEquivalencia {
  fabricante: FormControl<string>;
  codigo: FormControl<string>;
  pesoMetroKg: FormControl<number | null>;
}
