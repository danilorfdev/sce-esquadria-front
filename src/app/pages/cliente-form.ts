import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { ClientesApi, DadosCliente } from '../core/clientes-api';
import { ConsultasApi, EnderecoConsulta } from '../core/consultas';
import { ToastService } from '../core/toast';
import {
  cnpjValido,
  cpfValido,
  limparCnpj,
  mascaraCep,
  mascaraCnpj,
  mascaraCpf,
  mascaraTelefone,
  soDigitos,
} from '../shared/mascaras';
import { SrcButton } from '../shared/src-button';
import { SrcInputEmail } from '../shared/src-input-email';

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]; // prettier-ignore

/** CPF ou CNPJ, conforme o campo "pessoa" do mesmo formulario. Vazio e aceito. */
function documentoValido(controle: AbstractControl<string>): ValidationErrors | null {
  if (!controle.value) return null;
  const juridica = controle.parent?.get('pessoa')?.value === 'J';
  return (juridica ? cnpjValido : cpfValido)(controle.value) ? null : { documento: true };
}

/** Telefone opcional, mas completo quando preenchido: 10 ou 11 digitos. */
function telefoneValido(controle: AbstractControl<string>): ValidationErrors | null {
  const digitos = soDigitos(controle.value).length;
  return digitos === 0 || digitos === 10 || digitos === 11 ? null : { telefone: true };
}

function cepValido(controle: AbstractControl<string>): ValidationErrors | null {
  const digitos = soDigitos(controle.value).length;
  return digitos === 0 || digitos === 8 ? null : { cep: true };
}

type CampoTexto =
  | 'documento'
  | 'nome'
  | 'razaoSocial'
  | 'cep'
  | 'cidade'
  | 'codigoIbge'
  | 'endereco'
  | 'numero'
  | 'complemento'
  | 'bairro'
  | 'fone'
  | 'celular';

@Component({
  selector: 'app-cliente-form',
  imports: [ReactiveFormsModule, RouterLink, SrcButton, SrcInputEmail],
  template: `
    <div class="trilha">
      SCE › Clientes › <strong>{{ id ? 'Editar' : 'Novo' }}</strong>
    </div>

    <form class="painel sce-form" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      <h1 class="titulo">{{ id ? 'Editar' : 'Novo' }} fornecedor / cliente</h1>

      @if (erro(); as msg) {
        <div class="alert alert-danger py-2" role="alert">{{ msg }}</div>
      }

      <div class="row g-3">
        <div class="col-12 col-md-auto">
          <span class="form-label d-block" id="rotulo-classificacao">Classificação</span>
          <div
            class="caixa"
            role="group"
            aria-labelledby="rotulo-classificacao"
            [class.invalida]="semClassificacao()"
          >
            <div class="form-check form-check-inline mb-0">
              <input
                id="fornecedor"
                type="checkbox"
                class="form-check-input"
                formControlName="fornecedor"
              />
              <label class="form-check-label" for="fornecedor">Fornecedor</label>
            </div>
            <div class="form-check form-check-inline mb-0 me-0">
              <input
                id="cliente"
                type="checkbox"
                class="form-check-input"
                formControlName="cliente"
              />
              <label class="form-check-label" for="cliente">Cliente</label>
            </div>
          </div>
          @if (semClassificacao()) {
            <div class="invalid-feedback d-block">Marque fornecedor, cliente ou os dois.</div>
          }
        </div>

        <div class="col-12 col-md-auto">
          <span class="form-label d-block" id="rotulo-pessoa">Pessoa</span>
          <div class="d-flex gap-2" role="group" aria-labelledby="rotulo-pessoa">
            <input id="pf" type="radio" class="btn-check" formControlName="pessoa" value="F" />
            <label class="btn btn-outline-primary pessoa" for="pf">Física</label>
            <input id="pj" type="radio" class="btn-check" formControlName="pessoa" value="J" />
            <label class="btn btn-outline-primary pessoa" for="pj">Jurídica</label>
          </div>
        </div>

        <div class="col-12 col-md">
          <label class="form-label" for="documento">{{ juridica() ? 'CNPJ' : 'CPF' }}</label>
          <div class="com-busca">
            <input
              id="documento"
              class="form-control"
              formControlName="documento"
              [attr.inputmode]="juridica() ? 'text' : 'numeric'"
              [placeholder]="juridica() ? '00.000.000/0000-00' : '000.000.000-00'"
              [attr.maxlength]="juridica() ? 18 : 14"
              autocomplete="off"
              [class.is-invalid]="invalido('documento')"
              (input)="mascarar('documento')"
            />
            @if (juridica()) {
              <button
                type="button"
                class="busca"
                [disabled]="buscandoCnpj()"
                (click)="buscarCnpj()"
              >
                @if (buscandoCnpj()) {
                  <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                } @else {
                  <i class="bi bi-search" aria-hidden="true"></i>
                }
                Buscar CNPJ
              </button>
            }
            <div class="invalid-feedback">{{ juridica() ? 'CNPJ' : 'CPF' }} inválido.</div>
          </div>
        </div>

        <div class="col-12">
          <label class="form-label" for="nome">Nome</label>
          <input
            id="nome"
            class="form-control"
            formControlName="nome"
            maxlength="120"
            autocomplete="off"
            [class.is-invalid]="invalido('nome')"
          />
          <div class="invalid-feedback">Informe o nome.</div>
        </div>

        <div class="col-12 col-md-9">
          <label class="form-label" for="razaoSocial">Razão social</label>
          <input
            id="razaoSocial"
            class="form-control"
            formControlName="razaoSocial"
            maxlength="160"
            autocomplete="off"
          />
        </div>
        <div class="col-12 col-md-3">
          <label class="form-label" for="nascimento">Nascimento</label>
          <input id="nascimento" type="date" class="form-control" formControlName="nascimento" />
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <label class="form-label" for="cep">CEP</label>
          <div class="com-busca">
            <input
              id="cep"
              class="form-control"
              formControlName="cep"
              inputmode="numeric"
              placeholder="00000-000"
              maxlength="9"
              autocomplete="off"
              [class.is-invalid]="invalido('cep')"
              (input)="mascarar('cep')"
            />
            <button type="button" class="busca" [disabled]="buscandoCep()" (click)="buscarCep()">
              @if (buscandoCep()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              } @else {
                <i class="bi bi-search" aria-hidden="true"></i>
              }
              Buscar CEP
            </button>
            <div class="invalid-feedback">CEP incompleto.</div>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-md-5">
          <label class="form-label" for="cidade">Cidade</label>
          <input id="cidade" class="form-control" formControlName="cidade" maxlength="80" />
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label" for="codigoIbge">Código IBGE</label>
          <input
            id="codigoIbge"
            class="form-control"
            formControlName="codigoIbge"
            inputmode="numeric"
            maxlength="7"
            (input)="mascarar('codigoIbge')"
          />
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label" for="uf">UF</label>
          <select id="uf" class="form-select" formControlName="uf">
            <option value=""></option>
            @for (uf of ufs; track uf) {
              <option [value]="uf">{{ uf }}</option>
            }
          </select>
        </div>

        <div class="col-12 col-md-7">
          <label class="form-label" for="endereco">Endereço</label>
          <input id="endereco" class="form-control" formControlName="endereco" maxlength="160" />
        </div>
        <div class="col-4 col-md-2">
          <label class="form-label" for="numero">Número</label>
          <input id="numero" class="form-control" formControlName="numero" maxlength="10" />
        </div>
        <div class="col-8 col-md-3">
          <label class="form-label" for="complemento">Complemento</label>
          <input
            id="complemento"
            class="form-control"
            formControlName="complemento"
            maxlength="80"
          />
        </div>

        <div class="col-12">
          <label class="form-label" for="bairro">Bairro</label>
          <input id="bairro" class="form-control" formControlName="bairro" maxlength="80" />
        </div>

        <div class="col-6 col-md-3">
          <label class="form-label" for="fone">Fone</label>
          <input
            id="fone"
            type="tel"
            class="form-control"
            formControlName="fone"
            inputmode="numeric"
            maxlength="15"
            [class.is-invalid]="invalido('fone')"
            (input)="mascarar('fone')"
          />
          <div class="invalid-feedback">Informe o telefone com DDD.</div>
        </div>
        <div class="col-6 col-md-3">
          <label class="form-label" for="celular">Celular</label>
          <input
            id="celular"
            type="tel"
            class="form-control"
            formControlName="celular"
            inputmode="numeric"
            maxlength="15"
            [class.is-invalid]="invalido('celular')"
            (input)="mascarar('celular')"
          />
          <div class="invalid-feedback">Informe o celular com DDD.</div>
        </div>
        <div class="col-12 col-md-6">
          <src-input-email
            id="email-cliente"
            formControlName="email"
            placeholder="contato@empresa.com.br"
            autocomplete="off"
          />
        </div>

        <div class="col-12">
          <label class="form-label" for="observacao">Observação</label>
          <textarea
            id="observacao"
            class="form-control"
            rows="3"
            formControlName="observacao"
            maxlength="500"
          ></textarea>
        </div>
      </div>

      <div class="rodape">
        <src-button variante="secundaria" routerLink="/clientes">Cancelar</src-button>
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
    .trilha {
      font-size: 0.72rem;
      color: #94a3b8;

      strong {
        color: #e2e8f0;
      }
    }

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

    .caixa {
      display: flex;
      align-items: center;
      min-height: 2.45rem;
      padding: 0 0.75rem;
      border: 1px solid #263348;
      border-radius: 0.375rem;

      &.invalida {
        border-color: var(--bs-form-invalid-border-color);
      }
    }

    .pessoa {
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

    /* Campo com o botao "Buscar ..." dentro, encostado na direita. */
    .com-busca {
      position: relative;

      .form-control {
        padding-right: 7.2rem;
        background-image: none;
      }
    }

    .busca {
      position: absolute;
      top: 0;
      right: 0.35rem;
      display: flex;
      align-items: center;
      gap: 0.35rem;
      height: 2.45rem;
      padding: 0 0.4rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: #3b82f6;
      white-space: nowrap;
      background: none;
      border: 0;

      &:hover:not(:disabled) {
        color: #60a5fa;
      }

      &:disabled {
        opacity: 0.6;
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
export class ClienteForm {
  private readonly api = inject(ClientesApi);
  private readonly consultas = inject(ConsultasApi);
  private readonly router = inject(Router);
  protected readonly toast = inject(ToastService);

  /** Id da rota /clientes/:id/editar. null = cadastro novo. */
  protected readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;
  /** true enquanto busca na API o cadastro que vai ser editado. */
  protected readonly carregando = signal(this.id !== null);

  protected readonly ufs = UFS;
  protected readonly salvando = signal(false);
  protected readonly buscandoCnpj = signal(false);
  protected readonly buscandoCep = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly juridica = signal(true);
  private tentouSalvar = false;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    fornecedor: [false],
    cliente: [true],
    pessoa: ['J' as 'F' | 'J'],
    documento: ['', documentoValido],
    nome: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
    razaoSocial: ['', Validators.maxLength(160)],
    nascimento: [''],
    cep: ['', cepValido],
    cidade: [''],
    codigoIbge: [''],
    uf: [''],
    endereco: [''],
    numero: [''],
    complemento: [''],
    bairro: [''],
    fone: ['', telefoneValido],
    celular: ['', telefoneValido],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    observacao: ['', Validators.maxLength(500)],
  });

  constructor() {
    // Trocar entre fisica e juridica muda a mascara do documento: o que estava digitado nao serve mais.
    this.form.controls.pessoa.valueChanges.pipe(takeUntilDestroyed()).subscribe((pessoa) => {
      this.juridica.set(pessoa === 'J');
      this.form.controls.documento.reset('');
    });

    if (this.id !== null) this.carregar(this.id);
  }

  private carregar(id: number): void {
    this.api.buscar(id).subscribe({
      next: (c) => {
        // "pessoa" primeiro: a troca limpa o documento, que entra logo depois ja com a mascara certa.
        this.form.controls.pessoa.setValue(c.pessoa);
        this.form.patchValue({
          fornecedor: c.fornecedor,
          cliente: c.cliente,
          documento: c.documento ? (c.pessoa === 'J' ? mascaraCnpj : mascaraCpf)(c.documento) : '',
          nome: c.nome,
          razaoSocial: c.razaoSocial ?? '',
          nascimento: c.nascimento ?? '',
          cep: mascaraCep(c.cep ?? ''),
          cidade: c.cidade ?? '',
          codigoIbge: c.codigoIbge ?? '',
          uf: c.uf ?? '',
          endereco: c.endereco ?? '',
          numero: c.numero ?? '',
          complemento: c.complemento ?? '',
          bairro: c.bairro ?? '',
          fone: mascaraTelefone(c.fone ?? ''),
          celular: mascaraTelefone(c.celular ?? ''),
          email: c.email ?? '',
          observacao: c.observacao ?? '',
        });
        this.carregando.set(false);
      },
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  protected invalido(campo: CampoTexto): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && controle.touched;
  }

  protected semClassificacao(): boolean {
    const { fornecedor, cliente } = this.form.controls;
    return this.tentouSalvar && !fornecedor.value && !cliente.value;
  }

  protected mascarar(campo: 'documento' | 'cep' | 'codigoIbge' | 'fone' | 'celular'): void {
    const controle = this.form.controls[campo];
    const mascara =
      campo === 'documento'
        ? this.juridica()
          ? mascaraCnpj
          : mascaraCpf
        : campo === 'cep'
          ? mascaraCep
          : campo === 'codigoIbge'
            ? soDigitos
            : mascaraTelefone;
    controle.setValue(mascara(controle.value));
  }

  protected buscarCnpj(): void {
    const documento = this.form.controls.documento;
    if (!cnpjValido(documento.value)) {
      documento.markAsTouched();
      this.toast.mostrar('Digite um CNPJ válido para buscar.');
      return;
    }
    this.buscandoCnpj.set(true);
    this.consultas.buscarCnpj(limparCnpj(documento.value)).subscribe({
      next: (empresa) => {
        this.buscandoCnpj.set(false);
        this.preencherEndereco(empresa);
        this.form.patchValue({
          nome: empresa.nome,
          razaoSocial: empresa.razaoSocial,
          ...(empresa.fone && { fone: mascaraTelefone(empresa.fone) }),
          ...(empresa.email && { email: empresa.email }),
        });
        this.toast.mostrar('Dados do CNPJ preenchidos. Confira antes de salvar.');
      },
      error: (e: unknown) => {
        this.buscandoCnpj.set(false);
        const naoAchou = e instanceof HttpErrorResponse && (e.status === 404 || e.status === 400);
        this.toast.mostrar(
          naoAchou ? 'CNPJ não encontrado na Receita.' : 'Não foi possível consultar o CNPJ agora.',
        );
      },
    });
  }

  protected buscarCep(): void {
    const cep = this.form.controls.cep;
    const digitos = soDigitos(cep.value);
    if (digitos.length !== 8) {
      cep.markAsTouched();
      this.toast.mostrar('Digite o CEP completo para buscar.');
      return;
    }
    this.buscandoCep.set(true);
    this.consultas.buscarCep(digitos).subscribe({
      next: (endereco) => {
        this.buscandoCep.set(false);
        this.preencherEndereco(endereco);
      },
      error: (e: unknown) => {
        this.buscandoCep.set(false);
        this.toast.mostrar(
          e instanceof HttpErrorResponse
            ? 'Não foi possível consultar o CEP agora.'
            : 'CEP não encontrado.',
        );
      },
    });
  }

  /** So sobrescreve o que o servico informou: numero e complemento digitados a mao ficam. */
  private preencherEndereco(e: EnderecoConsulta): void {
    this.form.patchValue({
      ...(e.cep && { cep: mascaraCep(e.cep) }),
      cidade: e.cidade,
      codigoIbge: e.codigoIbge,
      uf: UFS.includes(e.uf) ? e.uf : '',
      endereco: e.endereco,
      bairro: e.bairro,
      ...(e.numero && { numero: e.numero }),
      ...(e.complemento && { complemento: e.complemento }),
    });
  }

  protected salvar(): void {
    this.tentouSalvar = true;
    this.form.markAllAsTouched();
    if (this.form.invalid || this.semClassificacao()) return;

    const v = this.form.getRawValue();
    const ouNulo = (valor: string): string | null => valor.trim() || null;
    const dados: DadosCliente = {
      fornecedor: v.fornecedor,
      cliente: v.cliente,
      pessoa: v.pessoa,
      documento: ouNulo(v.pessoa === 'J' ? limparCnpj(v.documento) : soDigitos(v.documento)),
      nome: v.nome.trim(),
      razaoSocial: ouNulo(v.razaoSocial),
      nascimento: ouNulo(v.nascimento),
      cep: ouNulo(soDigitos(v.cep)),
      cidade: ouNulo(v.cidade),
      codigoIbge: ouNulo(v.codigoIbge),
      uf: ouNulo(v.uf),
      endereco: ouNulo(v.endereco),
      numero: ouNulo(v.numero),
      complemento: ouNulo(v.complemento),
      bairro: ouNulo(v.bairro),
      fone: ouNulo(soDigitos(v.fone)),
      celular: ouNulo(soDigitos(v.celular)),
      email: ouNulo(v.email.toLowerCase()),
      observacao: ouNulo(v.observacao),
    };

    this.salvando.set(true);
    this.erro.set(null);
    const pedido = this.id === null ? this.api.criar(dados) : this.api.atualizar(this.id, dados);
    pedido.subscribe({
      next: () => {
        this.toast.mostrar(this.id === null ? 'Cadastro salvo.' : 'Cadastro alterado.');
        void this.router.navigate(['/clientes']);
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
