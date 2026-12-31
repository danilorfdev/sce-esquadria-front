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
import { Observable } from 'rxjs';
import { Rascunho, TelaComAlteracoes } from '../core/alteracoes';
import { mensagemErro } from '../core/api';
import { Cliente, ClientesApi, DadosCliente } from '../core/clientes-api';
import { ConsultasApi, EnderecoConsulta } from '../core/consultas';
import {
  CATEGORIAS_FORNECEDOR,
  CategoriaFornecedor,
  DadosFornecedor,
  Fornecedor,
  FornecedoresApi,
} from '../core/fornecedores-api';
import { ToastService } from '../core/toast';
import { TrilhaService } from '../core/trilha';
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
import { UFS } from '../shared/ufs';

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
  | 'celular'
  | 'prazoEntregaDias';

/** Cadastro de cliente ou de fornecedor, conforme data.papel da rota. */
@Component({
  selector: 'app-pessoa-form',
  imports: [ReactiveFormsModule, RouterLink, SrcButton, SrcInputEmail],
  styleUrl: './pessoa-form.scss',
  template: `
    <form class="sce-form" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      <div class="folha">
        <h1 class="titulo">{{ id ? 'Editar' : 'Novo' }} {{ papel }}</h1>

        <section class="bloco">
          <div>
            <h2>Identificação</h2>
            <p>Os campos mudam conforme o tipo de pessoa.</p>
          </div>
          <div class="row g-3">
            <div class="col-12">
              <span class="form-label d-block" id="rotulo-pessoa">Pessoa</span>
              <div class="segmentos" role="radiogroup" aria-labelledby="rotulo-pessoa">
                <label
                  ><input id="pf" type="radio" formControlName="pessoa" value="F" />Física</label
                >
                <label
                  ><input id="pj" type="radio" formControlName="pessoa" value="J" />Jurídica</label
                >
              </div>
            </div>
            @if (juridica()) {
              <div class="col-12">
                <label class="form-label" for="documento">CNPJ</label>
                <div class="input-group has-validation com-cnpj">
                  <input
                    id="documento"
                    class="form-control"
                    formControlName="documento"
                    placeholder="00.000.000/0000-00"
                    maxlength="18"
                    autocomplete="off"
                    [class.is-invalid]="invalido('documento')"
                    (input)="mascarar('documento')"
                  />
                  <button
                    type="button"
                    class="buscar"
                    title="Preencher os dados da empresa pelo CNPJ"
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
                  <div class="invalid-feedback">CNPJ inválido.</div>
                </div>
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label" for="nome">Nome fantasia</label>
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
              <div class="col-12 col-md-6">
                <label class="form-label" for="razaoSocial">Razão social</label>
                <input
                  id="razaoSocial"
                  class="form-control"
                  formControlName="razaoSocial"
                  maxlength="160"
                  autocomplete="off"
                />
              </div>
            } @else {
              <div class="col-12 col-md-6">
                <label class="form-label" for="nome">Nome completo</label>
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
              <div class="col-6 col-md-3">
                <label class="form-label" for="documento">CPF</label>
                <input
                  id="documento"
                  class="form-control"
                  formControlName="documento"
                  inputmode="numeric"
                  placeholder="000.000.000-00"
                  maxlength="14"
                  autocomplete="off"
                  [class.is-invalid]="invalido('documento')"
                  (input)="mascarar('documento')"
                />
                <div class="invalid-feedback">CPF inválido.</div>
              </div>
              <div class="col-6 col-md-3">
                <label class="form-label" for="nascimento">Nascimento</label>
                <input
                  id="nascimento"
                  class="form-control"
                  formControlName="nascimento"
                  type="date"
                />
              </div>
            }
          </div>
        </section>

        @if (ehFornecedor) {
          <section class="bloco">
            <div>
              <h2>Fornecimento</h2>
              <p>O que ele vende e as condições combinadas.</p>
            </div>
            <div class="row g-3">
              <div class="col-12">
                <span class="form-label d-block" id="rotulo-fornece">O que fornece</span>
                <div class="escolhas" role="group" aria-labelledby="rotulo-fornece">
                  @for (c of categorias; track c.valor) {
                    <button
                      type="button"
                      [class.ativa]="fornece(c.valor)"
                      [attr.aria-pressed]="fornece(c.valor)"
                      [title]="(fornece(c.valor) ? 'Desmarcar ' : 'Marcar ') + c.nome"
                      (click)="alternarCategoria(c.valor)"
                    >
                      {{ c.nome }}
                    </button>
                  }
                </div>
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label" for="pagamento">Pagamento</label>
                <input
                  id="pagamento"
                  class="form-control"
                  formControlName="pagamento"
                  maxlength="60"
                  placeholder="Ex.: 30 e 60 dias"
                  autocomplete="off"
                />
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label" for="prazoEntregaDias">Prazo de entrega (dias)</label>
                <input
                  id="prazoEntregaDias"
                  class="form-control"
                  formControlName="prazoEntregaDias"
                  type="number"
                  min="0"
                  max="365"
                  step="1"
                  [class.is-invalid]="invalido('prazoEntregaDias')"
                />
                <div class="invalid-feedback">Informe de 0 a 365 dias.</div>
              </div>
            </div>
          </section>
        }

        <section class="bloco">
          <div>
            <h2>Contato</h2>
            <p>Digite o começo do e-mail e toque no provedor para completar.</p>
          </div>
          <div class="row g-3">
            @if (ehFornecedor) {
              <div class="col-12">
                <label class="form-label" for="contato">Nome do contato</label>
                <input
                  id="contato"
                  class="form-control"
                  formControlName="contato"
                  maxlength="80"
                  autocomplete="off"
                />
              </div>
            }
            <div class="col-12 col-md-6">
              <label class="form-label" for="celular">Celular</label>
              <input
                id="celular"
                class="form-control"
                formControlName="celular"
                type="tel"
                inputmode="numeric"
                placeholder="(00) 00000-0000"
                maxlength="15"
                [class.is-invalid]="invalido('celular')"
                (input)="mascarar('celular')"
              />
              <div class="invalid-feedback">Informe o celular com DDD.</div>
            </div>
            <div class="col-12 col-md-6">
              <label class="form-label" for="fone">Telefone fixo</label>
              <input
                id="fone"
                class="form-control"
                formControlName="fone"
                type="tel"
                inputmode="numeric"
                placeholder="(00) 0000-0000"
                maxlength="15"
                [class.is-invalid]="invalido('fone')"
                (input)="mascarar('fone')"
              />
              <div class="invalid-feedback">Informe o telefone com DDD.</div>
            </div>
            <div class="col-12">
              <src-input-email
                id="email-cadastro"
                formControlName="email"
                placeholder="nome@exemplo.com.br"
                autocomplete="off"
                dominioCompleto
                [dominios]="dominios"
              />
            </div>
          </div>
        </section>

        <section class="bloco">
          <div>
            <h2>Endereço</h2>
            <p>Busque pelo CEP para preencher rua, bairro, cidade, UF e código IBGE.</p>
          </div>
          <div class="row g-3">
            <div class="col-12">
              <label class="form-label" for="cep">CEP</label>
              <div class="input-group has-validation com-busca">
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
                <button
                  type="button"
                  class="buscar"
                  title="Preencher o endereço pelo CEP"
                  [disabled]="buscandoCep()"
                  (click)="buscarCep()"
                >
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
            <div class="col-12 col-md-6">
              <label class="form-label" for="endereco">Endereço</label>
              <input
                id="endereco"
                class="form-control"
                formControlName="endereco"
                maxlength="160"
              />
            </div>
            <div class="col-4 col-md-2">
              <label class="form-label" for="numero">Número</label>
              <input id="numero" class="form-control" formControlName="numero" maxlength="10" />
            </div>
            <div class="col-8 col-md-4">
              <label class="form-label" for="complemento">Complemento</label>
              <input
                id="complemento"
                class="form-control"
                formControlName="complemento"
                maxlength="80"
              />
            </div>
            <div class="col-12 col-md-4">
              <label class="form-label" for="bairro">Bairro</label>
              <input id="bairro" class="form-control" formControlName="bairro" maxlength="80" />
            </div>
            <div class="col-12 col-md-4">
              <label class="form-label" for="cidade">Cidade</label>
              <input id="cidade" class="form-control" formControlName="cidade" maxlength="80" />
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label" for="uf">UF</label>
              <select id="uf" class="form-select" formControlName="uf">
                <option value="">Escolha</option>
                @for (uf of ufs; track uf) {
                  <option [value]="uf">{{ uf }}</option>
                }
              </select>
            </div>
            <div class="col-6 col-md-2">
              <label class="form-label" for="codigoIbge">Código IBGE</label>
              <input
                id="codigoIbge"
                class="form-control"
                formControlName="codigoIbge"
                inputmode="numeric"
                maxlength="7"
                [class.is-invalid]="invalido('codigoIbge')"
                (input)="mascarar('codigoIbge')"
              />
              <div class="invalid-feedback">São 7 dígitos.</div>
            </div>
          </div>
        </section>

        <section class="bloco">
          <div>
            <h2>Observação</h2>
            <p>Referências do local, combinados e o que mais a equipe precisar lembrar.</p>
          </div>
          <div>
            <label class="form-label" for="observacao">Anotações</label>
            <textarea
              id="observacao"
              class="form-control"
              rows="4"
              formControlName="observacao"
              maxlength="500"
            ></textarea>
          </div>
        </section>
      </div>

      <footer class="acoes">
        <div class="folha">
          @if (erro(); as msg) {
            <div class="erro" role="alert">{{ msg }}</div>
          }
          <src-button
            variante="secundaria"
            [routerLink]="lista"
            [title]="'Voltar para a lista de ' + (ehFornecedor ? 'fornecedores' : 'clientes')"
            >Cancelar</src-button
          >
          <src-button
            tipo="submit"
            [title]="'Salvar o cadastro do ' + papel"
            [carregando]="salvando()"
            [desabilitado]="carregando()"
            >Salvar {{ papel }}</src-button
          >
        </div>
      </footer>
    </form>
  `,
})
export class PessoaForm implements TelaComAlteracoes {
  private readonly clientesApi = inject(ClientesApi);
  private readonly fornecedoresApi = inject(FornecedoresApi);
  private readonly consultas = inject(ConsultasApi);
  private readonly router = inject(Router);
  protected readonly toast = inject(ToastService);
  private readonly trilha = inject(TrilhaService);

  private readonly rota = inject(ActivatedRoute).snapshot;
  /** Id da rota .../:id/editar. null = cadastro novo. */
  protected readonly id = Number(this.rota.paramMap.get('id')) || null;
  protected readonly papel = this.rota.data['papel'] as 'cliente' | 'fornecedor';
  protected readonly ehFornecedor = this.papel === 'fornecedor';
  protected readonly lista = this.ehFornecedor ? '/fornecedores' : '/clientes';
  protected readonly categorias = CATEGORIAS_FORNECEDOR;
  protected readonly dominios = ['gmail.com', 'hotmail.com', 'icloud.com', 'yahoo.com.br'];
  /** true enquanto busca na API o cadastro que vai ser editado. */
  protected readonly carregando = signal(this.id !== null);

  protected readonly ufs = UFS;
  protected readonly salvando = signal(false);
  protected readonly buscandoCnpj = signal(false);
  protected readonly buscandoCep = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly juridica = signal(this.ehFornecedor);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    pessoa: [(this.ehFornecedor ? 'J' : 'F') as 'F' | 'J'],
    documento: ['', documentoValido],
    nome: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
    razaoSocial: ['', Validators.maxLength(160)],
    nascimento: [''],
    cep: ['', cepValido],
    cidade: [''],
    codigoIbge: ['', Validators.pattern(/^\d{7}$/)],
    uf: [''],
    endereco: [''],
    numero: [''],
    complemento: [''],
    bairro: [''],
    fone: ['', telefoneValido],
    celular: ['', telefoneValido],
    email: ['', [Validators.email, Validators.maxLength(160)]],
    observacao: ['', Validators.maxLength(500)],
    // So no fornecedor.
    fornece: [[] as CategoriaFornecedor[]],
    contato: [''],
    pagamento: [''],
    prazoEntregaDias: [
      null as number | null,
      [Validators.min(0), Validators.max(365), Validators.pattern(/^\d+$/)],
    ],
  });

  private readonly rascunho = new Rascunho(() => this.form.getRawValue());

  constructor() {
    // Trocar entre fisica e juridica muda os campos: o que era so do outro tipo sai junto.
    this.form.controls.pessoa.valueChanges.pipe(takeUntilDestroyed()).subscribe((pessoa) => {
      this.juridica.set(pessoa === 'J');
      this.form.controls.documento.reset('');
      this.form.controls[pessoa === 'J' ? 'nascimento' : 'razaoSocial'].reset('');
    });

    if (this.id !== null) this.carregar(this.id);
  }

  temAlteracoes(): boolean {
    return this.rascunho.mudou();
  }

  private carregar(id: number): void {
    const pedido: Observable<Cliente | Fornecedor> = this.ehFornecedor
      ? this.fornecedoresApi.buscar(id)
      : this.clientesApi.buscar(id);
    pedido.subscribe({
      next: (c) => {
        // "pessoa" primeiro: a troca limpa o documento, que entra logo depois ja com a mascara certa.
        this.form.controls.pessoa.setValue(c.pessoa);
        this.form.patchValue({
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
          ...('fornece' in c && {
            fornece: c.fornece ?? [],
            contato: c.contato ?? '',
            pagamento: c.pagamento ?? '',
            prazoEntregaDias: c.prazoEntregaDias,
          }),
        });
        this.rascunho.marcarSalvo();
        this.trilha.nomear('pessoa', c.nome);
        this.carregando.set(false);
      },
      error: (e: unknown) => this.erro.set(mensagemErro(e)),
    });
  }

  protected invalido(campo: CampoTexto): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && controle.touched;
  }

  protected fornece(categoria: CategoriaFornecedor): boolean {
    return this.form.controls.fornece.value.includes(categoria);
  }

  protected alternarCategoria(categoria: CategoriaFornecedor): void {
    const marcadas = this.form.controls.fornece.value;
    // Na ordem da lista, e nao na dos cliques.
    this.form.controls.fornece.setValue(
      CATEGORIAS_FORNECEDOR.map((c) => c.valor).filter((v) =>
        v === categoria ? !marcadas.includes(v) : marcadas.includes(v),
      ),
    );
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
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.erro.set('Confira os campos destacados.');
      // Leva ate o primeiro campo com erro, que pode estar fora da tela.
      setTimeout(() => document.querySelector<HTMLElement>('.form-control.is-invalid')?.focus());
      return;
    }

    const v = this.form.getRawValue();
    const ouNulo = (valor: string): string | null => valor.trim() || null;
    const dados: DadosCliente = {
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
    const pedido = this.enviar(dados);
    pedido.subscribe({
      next: (salvo) => {
        const nome = this.ehFornecedor ? 'Fornecedor' : 'Cliente';
        this.toast.mostrar(
          salvo.cliente && salvo.fornecedor
            ? `${nome} salvo. Ele está em Clientes e em Fornecedores, com os mesmos dados.`
            : `${nome} salvo.`,
        );
        this.rascunho.marcarSalvo();
        void this.router.navigate([this.lista]);
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  private enviar(dados: DadosCliente): Observable<Cliente> {
    if (!this.ehFornecedor) {
      return this.id === null
        ? this.clientesApi.criar(dados)
        : this.clientesApi.atualizar(this.id, dados);
    }
    const v = this.form.getRawValue();
    const completo: DadosFornecedor = {
      ...dados,
      fornece: v.fornece,
      contato: v.contato.trim() || null,
      pagamento: v.pagamento.trim() || null,
      prazoEntregaDias: v.prazoEntregaDias,
    };
    return this.id === null
      ? this.fornecedoresApi.criar(completo)
      : this.fornecedoresApi.atualizar(this.id, completo);
  }
}
