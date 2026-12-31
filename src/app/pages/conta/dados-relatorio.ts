import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { Rascunho, TelaComAlteracoes } from '../../core/alteracoes';
import { mensagemErro } from '../../core/api';
import { Parametros, ParametrosApi } from '../../core/parametros-api';
import { ToastService } from '../../core/toast';
import { cnpjValido, mascaraCep, mascaraCnpj, mascaraTelefone } from '../../shared/mascaras';
import { SrcButton } from '../../shared/src-button';
import { SrcInputEmail } from '../../shared/src-input-email';
import { UFS } from '../../shared/ufs';

const TAMANHO_MAXIMO_LOGO = 1024 * 1024;

const cnpjOpcional = (c: AbstractControl<string>): ValidationErrors | null =>
  !c.value || cnpjValido(c.value) ? null : { cnpj: true };

/** Empresa, logo e endereco do cabecalho dos relatorios, e as observacoes do orcamento. */
@Component({
  selector: 'app-dados-relatorio',
  imports: [ReactiveFormsModule, SrcButton, SrcInputEmail],
  styleUrls: ['../../shared/tela.scss', './conta.scss'],
  template: `
    <h1 class="titulo">Dados do relatório</h1>
    <div class="sub">Aparecem no cabeçalho dos relatórios e orçamentos.</div>

    @if (erro(); as msg) {
      <div class="alert alert-danger py-2 mt-3" role="alert">{{ msg }}</div>
    }

    @if (carregando()) {
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Carregando…</span>
        </div>
      </div>
    } @else if (carregado()) {
      <form class="sce-form" [formGroup]="form" (ngSubmit)="salvar()" novalidate>
        <section class="painel">
          <h2>Empresa</h2>
          <div class="logo">
            @if (logo(); as imagem) {
              <img class="logo-previa" [src]="imagem" alt="Logo da empresa" />
            }
            <input
              #arquivo
              type="file"
              class="d-none"
              accept="image/png,image/jpeg"
              aria-label="Arquivo da logo"
              (change)="escolherLogo(arquivo)"
            />
            <src-button
              variante="secundaria"
              title="Escolher a imagem da logo no computador"
              (click)="arquivo.click()"
              >{{ logo() ? 'Trocar logo' : 'Enviar logo' }}</src-button
            >
            @if (logo()) {
              <src-button
                variante="perigo"
                icone="bi-trash"
                rotulo="Tirar a logo dos relatórios"
                (click)="logo.set(null)"
              />
            }
            <span class="form-text mt-0">PNG ou JPG, até 1 MB</span>
          </div>

          <div class="row g-3">
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="razaoSocial">Razão social</label>
              <input
                id="razaoSocial"
                class="form-control"
                formControlName="empresaRazaoSocial"
                maxlength="160"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="nomeFantasia">Nome fantasia</label>
              <input
                id="nomeFantasia"
                class="form-control"
                formControlName="empresaNome"
                maxlength="80"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="cnpj">CNPJ</label>
              <input
                #cnpj
                id="cnpj"
                class="form-control"
                formControlName="empresaCnpj"
                placeholder="00.000.000/0000-00"
                maxlength="20"
                [class.is-invalid]="
                  form.controls.empresaCnpj.invalid && form.controls.empresaCnpj.touched
                "
                (input)="form.controls.empresaCnpj.setValue(mascaraCnpj(cnpj.value))"
              />
              <div class="invalid-feedback">CNPJ inválido.</div>
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="ie">Inscrição estadual</label>
              <input
                id="ie"
                class="form-control"
                formControlName="empresaInscricaoEstadual"
                maxlength="30"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="telefone">Telefone</label>
              <input
                #telefone
                id="telefone"
                class="form-control"
                formControlName="empresaTelefone"
                placeholder="(00) 00000-0000"
                maxlength="40"
                (input)="form.controls.empresaTelefone.setValue(mascaraTelefone(telefone.value))"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <src-input-email
                formControlName="empresaEmail"
                placeholder="contato@empresa.com.br"
                [tamanhoMaximo]="80"
                [dominios]="[]"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="site">Site</label>
              <input
                id="site"
                class="form-control"
                formControlName="empresaSite"
                placeholder="www.empresa.com.br"
                maxlength="120"
              />
            </div>
          </div>
        </section>

        <section class="painel">
          <h2>Endereço</h2>
          <div class="row g-3">
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="cep">CEP</label>
              <input
                #cep
                id="cep"
                class="form-control"
                formControlName="empresaCep"
                placeholder="00000-000"
                maxlength="9"
                [class.is-invalid]="
                  form.controls.empresaCep.invalid && form.controls.empresaCep.touched
                "
                (input)="form.controls.empresaCep.setValue(mascaraCep(cep.value))"
              />
              <div class="invalid-feedback">O CEP tem 8 dígitos.</div>
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="rua">Rua</label>
              <input id="rua" class="form-control" formControlName="empresaRua" maxlength="160" />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="numero">Número</label>
              <input
                id="numero"
                class="form-control"
                formControlName="empresaNumero"
                maxlength="10"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="complemento">Complemento</label>
              <input
                id="complemento"
                class="form-control"
                formControlName="empresaComplemento"
                maxlength="80"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="bairro">Bairro</label>
              <input
                id="bairro"
                class="form-control"
                formControlName="empresaBairro"
                maxlength="80"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="cidade">Cidade</label>
              <input
                id="cidade"
                class="form-control"
                formControlName="empresaCidade"
                maxlength="80"
              />
            </div>
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="uf">UF</label>
              <select id="uf" class="form-select" formControlName="empresaUf">
                <option value="">Selecione</option>
                @for (uf of ufs; track uf) {
                  <option [value]="uf">{{ uf }}</option>
                }
              </select>
            </div>
          </div>
        </section>

        <section class="painel">
          <h2>Observações do orçamento</h2>
          <label class="form-label" for="observacoes">Texto no fim da planilha de orçamento</label>
          <textarea
            id="observacoes"
            class="form-control"
            rows="3"
            maxlength="2000"
            formControlName="observacoesOrcamento"
            placeholder="Validade da proposta, prazo de entrega, condições de pagamento…"
          ></textarea>
        </section>

        <div class="rodape">
          <src-button
            tipo="submit"
            icone="bi-check-lg"
            title="Salvar os dados usados nos relatórios"
            [carregando]="salvando()"
            >Salvar</src-button
          >
        </div>
      </form>
    }
  `,
})
export class DadosRelatorioPage implements TelaComAlteracoes {
  private readonly api = inject(ParametrosApi);
  private readonly toast = inject(ToastService);

  protected readonly ufs = UFS;
  protected readonly mascaraCnpj = mascaraCnpj;
  protected readonly mascaraCep = mascaraCep;
  protected readonly mascaraTelefone = mascaraTelefone;

  protected readonly carregando = signal(true);
  /** So mostra o formulario com os dados na mao: salvar em cima de uma falha apagaria tudo. */
  protected readonly carregado = signal(false);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  /** Data URL da logo na tela. So vai para a API ao salvar. */
  protected readonly logo = signal<string | null>(null);
  private logoSalva: string | null = null;
  private arquivoLogo: File | null = null;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    empresaRazaoSocial: [''],
    empresaNome: [''],
    empresaCnpj: ['', cnpjOpcional],
    empresaInscricaoEstadual: [''],
    empresaTelefone: [''],
    empresaEmail: ['', Validators.email],
    empresaSite: [''],
    empresaCep: ['', Validators.pattern(/^\d{5}-\d{3}$/)],
    empresaRua: [''],
    empresaNumero: [''],
    empresaComplemento: [''],
    empresaBairro: [''],
    empresaCidade: [''],
    empresaUf: [''],
    observacoesOrcamento: [''],
  });

  private readonly rascunho = new Rascunho(() => [this.form.getRawValue(), this.logo()]);

  constructor() {
    forkJoin({ parametros: this.api.obter(), logo: this.api.logo() }).subscribe({
      next: ({ parametros, logo }) => {
        this.logo.set(logo);
        this.logoSalva = logo;
        this.preencher(parametros);
        this.carregando.set(false);
        this.carregado.set(true);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  temAlteracoes(): boolean {
    return this.rascunho.mudou();
  }

  protected escolherLogo(campo: HTMLInputElement): void {
    const arquivo = campo.files?.[0];
    // Limpa o campo para o mesmo arquivo poder ser escolhido de novo.
    campo.value = '';
    if (!arquivo) return;
    if (!['image/png', 'image/jpeg'].includes(arquivo.type)) {
      this.toast.mostrar('A logo deve ser PNG ou JPG.');
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_LOGO) {
      this.toast.mostrar('A logo deve ter até 1 MB.');
      return;
    }
    const leitor = new FileReader();
    leitor.onload = () => {
      this.arquivoLogo = arquivo;
      this.logo.set(leitor.result as string);
    };
    leitor.onerror = () => this.toast.mostrar('Não foi possível ler a imagem.');
    leitor.readAsDataURL(arquivo);
  }

  protected salvar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.erro.set('Confira os campos destacados.');
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    this.salvarLogo()
      .pipe(
        // O endereco antigo, em uma linha so, foi para o campo Rua ao abrir a tela.
        switchMap(() =>
          this.api.atualizar({ ...this.form.getRawValue(), empresaEndereco: null }),
        ),
      )
      .subscribe({
        next: (p) => {
          this.preencher(p);
          this.salvando.set(false);
          this.toast.mostrar('Dados do relatório salvos.');
        },
        error: (e: unknown) => {
          this.salvando.set(false);
          this.erro.set(mensagemErro(e));
        },
      });
  }

  private salvarLogo(): Observable<void> {
    const logo = this.logo();
    if (logo === this.logoSalva) return of(undefined);
    const pedido: Observable<string | null> =
      logo && this.arquivoLogo
        ? this.api.enviarLogo(this.arquivoLogo)
        : this.api.removerLogo().pipe(map(() => null));
    return pedido.pipe(
      map((salva) => {
        this.logo.set(salva);
        this.logoSalva = salva;
      }),
    );
  }

  private preencher(p: Parametros): void {
    const campos = Object.keys(this.form.controls) as (keyof typeof this.form.controls)[];
    const valores = Object.fromEntries(campos.map((c) => [c, p[c] ?? '']));
    if (!p.empresaRua && !p.empresaCidade) valores['empresaRua'] = p.empresaEndereco ?? '';
    this.form.reset(valores);
    this.rascunho.marcarSalvo();
  }
}
