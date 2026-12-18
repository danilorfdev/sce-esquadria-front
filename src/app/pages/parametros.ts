import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { mensagemErro } from '../core/api';
import { Parametros, ParametrosApi } from '../core/parametros-api';
import { ToastService } from '../core/toast';
import { SrcButton } from '../shared/src-button';

type CampoTexto =
  | 'empresaNome'
  | 'empresaCnpj'
  | 'empresaEndereco'
  | 'empresaTelefone'
  | 'empresaEmail'
  | 'observacoesOrcamento';
type CampoNumero = Exclude<
  keyof Parametros,
  'maoObraPor' | 'maoObraSobre' | 'atualizadoEm' | CampoTexto
>;

const CAMPOS_EMPRESA: {
  campo: Exclude<CampoTexto, 'observacoesOrcamento'>;
  rotulo: string;
  max: number;
  col: string;
}[] = [
  { campo: 'empresaNome', rotulo: 'Nome da empresa', max: 80, col: 'col-12 col-md-6' },
  { campo: 'empresaCnpj', rotulo: 'CNPJ', max: 20, col: 'col-6 col-md-3' },
  { campo: 'empresaTelefone', rotulo: 'Telefone', max: 40, col: 'col-6 col-md-3' },
  { campo: 'empresaEndereco', rotulo: 'Endereço', max: 120, col: 'col-12 col-md-8' },
  { campo: 'empresaEmail', rotulo: 'E-mail', max: 80, col: 'col-12 col-md-4' },
];

interface Grupo {
  titulo: string;
  ajuda?: string;
  campos: { campo: CampoNumero; rotulo: string; unidade: string; casas?: number }[];
}

/** Os mesmos grupos da tela de parametros do SCE antigo. */
const GRUPOS: Grupo[] = [
  {
    titulo: 'Alumínio',
    ajuda: 'Valores padrão: cada obra nova nasce com eles e pode alterar.',
    campos: [
      { campo: 'valorKgSolido', rotulo: 'Sólido', unidade: 'R$/kg' },
      { campo: 'valorKgTubular', rotulo: 'Tubular', unidade: 'R$/kg' },
      { campo: 'valorKgVentilado', rotulo: 'Ventilado', unidade: 'R$/kg' },
      { campo: 'ipiCompraSolido', rotulo: 'IPI compra sólido', unidade: '%' },
      { campo: 'ipiCompraTubular', rotulo: 'IPI compra tubular', unidade: '%' },
      { campo: 'acrescimoPeso', rotulo: 'Acréscimo no peso', unidade: '%' },
    ],
  },
  {
    titulo: 'Desconto da serra',
    ajuda: 'Somado à medida de corte conforme o ângulo da linha.',
    campos: [
      { campo: 'descontoSerra4545', rotulo: '45/45', unidade: 'mm' },
      { campo: 'descontoSerra4590', rotulo: '45/90', unidade: 'mm' },
      { campo: 'descontoSerra9090', rotulo: '90/90', unidade: 'mm' },
      { campo: 'descontoSerraOutros', rotulo: 'Outros', unidade: 'mm' },
    ],
  },
  {
    titulo: 'Venda e taxas',
    campos: [
      { campo: 'ipiVenda', rotulo: 'IPI venda', unidade: '%' },
      { campo: 'icmsVenda', rotulo: 'ICMS venda', unidade: '%' },
      { campo: 'taxaTransporte', rotulo: 'Transporte', unidade: '%' },
      { campo: 'taxaFinanceira', rotulo: 'Financeira', unidade: '%' },
      { campo: 'taxaOutros', rotulo: 'Outros', unidade: '%' },
    ],
  },
  {
    titulo: 'Aproveitamento de barras',
    ajuda:
      'Desconto: ponta de cada barra perdida no engate da anodização. Barras especiais: comprimentos simulados para perfis pesados.',
    campos: [
      { campo: 'descontoBarra', rotulo: 'Desconto na barra', unidade: 'mm', casas: 0 },
      { campo: 'otimizacaoDe', rotulo: 'Especial de', unidade: 'mm', casas: 0 },
      { campo: 'otimizacaoAte', rotulo: 'Especial até', unidade: 'mm', casas: 0 },
      { campo: 'otimizacaoIntervalo', rotulo: 'Intervalo', unidade: 'mm', casas: 0 },
      { campo: 'valorSucataKg', rotulo: 'Sucata', unidade: 'R$/kg' },
    ],
  },
];

@Component({
  selector: 'app-parametros',
  imports: [ReactiveFormsModule, SrcButton],
  styleUrl: '../shared/tela.scss',
  template: `
    <div class="trilha">SCE › Administração › <strong>Parâmetros</strong></div>
    <h1 class="titulo">Parâmetros do sistema</h1>
    <div class="sub">Valores usados no cálculo das obras.</div>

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
      <form class="painel" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
        @for (g of grupos; track g.titulo; let primeiro = $first) {
          <fieldset [class.secao]="!primeiro">
            <legend class="h6">{{ g.titulo }}</legend>
            @if (g.ajuda) {
              <p class="form-text mt-n2">{{ g.ajuda }}</p>
            }
            <div class="row g-3">
              @for (c of g.campos; track c.campo) {
                <div class="col-6 col-md-4 col-lg-2">
                  <label class="form-label small" [for]="c.campo">{{ c.rotulo }}</label>
                  <div class="input-group input-group-sm">
                    <input
                      [id]="c.campo"
                      class="form-control text-end"
                      type="number"
                      min="0"
                      [step]="c.casas === 0 ? 1 : 0.01"
                      [formControl]="controle(c.campo)"
                      [class.is-invalid]="controle(c.campo).invalid"
                    />
                    <span class="input-group-text">{{ c.unidade }}</span>
                  </div>
                </div>
              }
            </div>
          </fieldset>
        }

        <fieldset class="secao">
          <legend class="h6">Mão de obra de fabricação</legend>
          <div class="row g-3">
            <div class="col-12 col-md-4">
              <label class="form-label small" for="maoObraPor">Calcular por</label>
              <select
                id="maoObraPor"
                class="form-select form-select-sm"
                formControlName="maoObraPor"
              >
                <option value="K">Kg de alumínio (R$/kg do modelo)</option>
                <option value="H">Horas (horas do modelo × valor da hora)</option>
              </select>
            </div>
            <div class="col-12 col-md-4">
              <label class="form-label small" for="maoObraSobre">Peso considerado</label>
              <select
                id="maoObraSobre"
                class="form-select form-select-sm"
                formControlName="maoObraSobre"
              >
                <option value="L">Líquido</option>
                <option value="B">Bruto (com sobras de barra)</option>
              </select>
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label small" for="valorHora">Valor da hora</label>
              <div class="input-group input-group-sm">
                <input
                  id="valorHora"
                  class="form-control text-end"
                  type="number"
                  min="0"
                  step="0.01"
                  [formControl]="controle('valorHora')"
                />
                <span class="input-group-text">R$</span>
              </div>
            </div>
          </div>
        </fieldset>

        <fieldset class="secao">
          <legend class="h6">Empresa (cabeçalho dos relatórios)</legend>
          <div class="row g-3">
            @for (c of camposEmpresa; track c.campo) {
              <div [class]="c.col">
                <label class="form-label small" [for]="c.campo">{{ c.rotulo }}</label>
                <input
                  [id]="c.campo"
                  class="form-control form-control-sm"
                  [maxlength]="c.max"
                  [formControlName]="c.campo"
                />
              </div>
            }
            <div class="col-12">
              <label class="form-label small" for="observacoesOrcamento"
                >Observações da planilha de orçamento</label
              >
              <textarea
                id="observacoesOrcamento"
                class="form-control form-control-sm"
                rows="3"
                maxlength="2000"
                formControlName="observacoesOrcamento"
                placeholder="Validade da proposta, prazo de entrega, condições de pagamento…"
              ></textarea>
            </div>
          </div>
        </fieldset>

        <div class="rodape">
          <src-button variante="secundaria" (click)="carregar()">Descartar</src-button>
          <src-button tipo="submit" icone="bi-check-lg" [carregando]="salvando()"
            >Salvar</src-button
          >
        </div>
      </form>
    }
  `,
})
export class ParametrosPage {
  private readonly api = inject(ParametrosApi);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly grupos = GRUPOS;
  protected readonly camposEmpresa = CAMPOS_EMPRESA;
  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  private readonly numeros = Object.fromEntries(
    [...GRUPOS.flatMap((g) => g.campos.map((c) => c.campo)), 'valorHora' as const].map((c) => [
      c,
      new FormControl(0, {
        nonNullable: true,
        validators: [Validators.required, Validators.min(0)],
      }),
    ]),
  ) as Record<CampoNumero, FormControl<number>>;

  protected readonly form = this.fb.group({
    ...this.numeros,
    maoObraPor: this.fb.control<'K' | 'H'>('K'),
    maoObraSobre: this.fb.control<'L' | 'B'>('L'),
    empresaNome: this.fb.control<string | null>(null),
    empresaCnpj: this.fb.control<string | null>(null),
    empresaEndereco: this.fb.control<string | null>(null),
    empresaTelefone: this.fb.control<string | null>(null),
    empresaEmail: this.fb.control<string | null>(null),
    observacoesOrcamento: this.fb.control<string | null>(null),
  });

  constructor() {
    this.carregar();
  }

  protected controle(campo: CampoNumero): FormControl<number> {
    return this.numeros[campo];
  }

  protected carregar(): void {
    this.carregando.set(true);
    this.api.obter().subscribe({
      next: (p) => {
        this.form.reset(p);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  protected salvar(): void {
    if (this.form.invalid) {
      this.erro.set('Há valores inválidos: use números iguais ou maiores que zero.');
      return;
    }
    const v = this.form.getRawValue();
    const dados = Object.fromEntries(
      Object.entries(v).map(([k, valor]) => [
        k,
        typeof valor === 'string' || valor === null ? valor : Number(valor),
      ]),
    ) as Partial<Parametros>;
    this.salvando.set(true);
    this.erro.set(null);
    this.api.atualizar(dados).subscribe({
      next: (p) => {
        this.form.reset(p);
        this.salvando.set(false);
        this.toast.mostrar('Parâmetros salvos.');
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
