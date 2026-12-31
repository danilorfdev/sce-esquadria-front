import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Rascunho, TelaComAlteracoes } from '../../core/alteracoes';
import { mensagemErro } from '../../core/api';
import { AuthService, Perfil } from '../../core/auth';
import { ToastService } from '../../core/toast';
import { mascaraTelefone, soDigitos } from '../../shared/mascaras';
import { SrcButton } from '../../shared/src-button';
import { SrcInputEmail } from '../../shared/src-input-email';

/** Dados e senha de quem esta logado. */
@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, SrcButton, SrcInputEmail],
  styleUrls: ['../../shared/tela.scss', './conta.scss'],
  template: `
    <h1 class="titulo">Meu perfil</h1>
    <div class="sub">Seus dados de acesso ao sistema.</div>

    @if (erro(); as msg) {
      <div class="alert alert-danger py-2 mt-3" role="alert">{{ msg }}</div>
    }

    @if (carregando()) {
      <div class="text-center py-5">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Carregando…</span>
        </div>
      </div>
    } @else if (salvo()) {
      <form
        class="painel sce-form"
        data-teste="dados"
        [formGroup]="form"
        (ngSubmit)="salvar()"
        novalidate
      >
        <h2>Dados pessoais</h2>
        <div class="row g-3">
          <div class="col-12 col-md-6 col-xl-4">
            <label class="form-label" for="nome">Nome</label>
            <input
              id="nome"
              class="form-control"
              formControlName="nome"
              maxlength="120"
              autocomplete="name"
              [class.is-invalid]="form.controls.nome.invalid && form.controls.nome.touched"
            />
            <div class="invalid-feedback">Informe o nome.</div>
          </div>
          <div class="col-12 col-md-6 col-xl-4">
            <src-input-email formControlName="email" [dominios]="[]" />
          </div>
          <div class="col-12 col-md-6 col-xl-4">
            <label class="form-label" for="telefone">Telefone</label>
            <input
              #telefone
              id="telefone"
              class="form-control"
              formControlName="telefone"
              placeholder="(00) 00000-0000"
              autocomplete="tel"
              [class.is-invalid]="form.controls.telefone.invalid && form.controls.telefone.touched"
              (input)="form.controls.telefone.setValue(mascaraTelefone(telefone.value))"
            />
            <div class="invalid-feedback">Informe o DDD e o número.</div>
          </div>
          @if (trocouEmail()) {
            <div class="col-12 col-md-6 col-xl-4">
              <label class="form-label" for="senhaDoEmail">Senha atual</label>
              <input
                id="senhaDoEmail"
                type="password"
                class="form-control"
                formControlName="senhaAtual"
                maxlength="72"
                autocomplete="current-password"
              />
              <div class="form-text">Necessária para trocar o e-mail de login.</div>
            </div>
          }
        </div>
        <div class="rodape">
          <src-button
            tipo="submit"
            icone="bi-check-lg"
            title="Salvar os dados do seu perfil"
            [carregando]="salvando()"
            >Salvar</src-button
          >
        </div>
      </form>

      <form
        class="painel sce-form"
        data-teste="senha"
        [formGroup]="senha"
        (ngSubmit)="trocarSenha()"
        novalidate
      >
        <h2>Senha</h2>
        @if (erroSenha(); as msg) {
          <div class="alert alert-danger py-2" role="alert">{{ msg }}</div>
        }
        <div class="row g-3">
          <div class="col-12 col-md-6 col-xl-4">
            <label class="form-label" for="senhaAtual">Senha atual</label>
            <input
              id="senhaAtual"
              type="password"
              class="form-control"
              formControlName="senhaAtual"
              maxlength="72"
              autocomplete="current-password"
              [class.is-invalid]="
                senha.controls.senhaAtual.invalid && senha.controls.senhaAtual.touched
              "
            />
            <div class="invalid-feedback">Informe a senha atual.</div>
          </div>
          <div class="col-12 col-md-6 col-xl-4">
            <label class="form-label" for="novaSenha">Nova senha</label>
            <input
              id="novaSenha"
              type="password"
              class="form-control"
              formControlName="novaSenha"
              maxlength="72"
              autocomplete="new-password"
              [class.is-invalid]="
                senha.controls.novaSenha.invalid && senha.controls.novaSenha.touched
              "
            />
            <div class="invalid-feedback">A senha precisa ter de 8 a 72 caracteres.</div>
          </div>
          <div class="col-12 col-md-6 col-xl-4">
            <label class="form-label" for="confirmacao">Confirmar nova senha</label>
            <input
              id="confirmacao"
              type="password"
              class="form-control"
              formControlName="confirmacao"
              maxlength="72"
              autocomplete="new-password"
              [class.is-invalid]="diferente()"
            />
            <div class="invalid-feedback">As senhas não conferem.</div>
          </div>
        </div>
        <div class="rodape">
          <src-button
            tipo="submit"
            variante="secundaria"
            icone="bi-key"
            title="Trocar a senha de acesso"
            [carregando]="trocandoSenha()"
            >Trocar senha</src-button
          >
        </div>
      </form>
    }
  `,
})
export class PerfilPage implements TelaComAlteracoes {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly mascaraTelefone = mascaraTelefone;
  protected readonly carregando = signal(true);
  protected readonly salvando = signal(false);
  protected readonly trocandoSenha = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly erroSenha = signal<string | null>(null);
  protected readonly salvo = signal<Perfil | null>(null);

  protected readonly form = this.fb.group({
    nome: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    telefone: ['', Validators.pattern(/^\(\d{2}\) \d{4,5}-\d{4}$/)],
    senhaAtual: [''],
  });

  protected readonly senha = this.fb.group({
    senhaAtual: ['', Validators.required],
    novaSenha: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmacao: [''],
  });

  private readonly emailDigitado = toSignal(this.form.controls.email.valueChanges, {
    initialValue: '',
  });
  protected readonly trocouEmail = computed(
    () => this.emailDigitado().trim().toLowerCase() !== this.salvo()?.email,
  );

  private readonly rascunho = new Rascunho(() => this.form.getRawValue());
  /** Formulario a parte: comeca vazio e volta a ficar vazio depois da troca. */
  private readonly rascunhoSenha = new Rascunho(() => this.senha.getRawValue());

  constructor() {
    this.auth.perfil().subscribe({
      next: (p) => {
        this.preencher(p);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }

  temAlteracoes(): boolean {
    return this.rascunho.mudou() || this.rascunhoSenha.mudou();
  }

  protected diferente(): boolean {
    const { novaSenha, confirmacao } = this.senha.controls;
    return confirmacao.touched && novaSenha.value !== confirmacao.value;
  }

  protected salvar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    if (this.trocouEmail() && !v.senhaAtual) {
      this.erro.set('Informe a senha atual para trocar o e-mail.');
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    this.auth
      .alterarPerfil({
        nome: v.nome.trim(),
        email: v.email.trim(),
        telefone: soDigitos(v.telefone) || null,
        ...(this.trocouEmail() && { senhaAtual: v.senhaAtual }),
      })
      .subscribe({
        next: (p) => {
          this.salvando.set(false);
          this.preencher(p);
          this.toast.mostrar('Perfil salvo.');
        },
        error: (e: unknown) => {
          this.salvando.set(false);
          this.erro.set(mensagemErro(e));
        },
      });
  }

  protected trocarSenha(): void {
    this.senha.markAllAsTouched();
    if (this.senha.invalid || this.diferente()) return;
    const { senhaAtual, novaSenha } = this.senha.getRawValue();
    this.trocandoSenha.set(true);
    this.erroSenha.set(null);
    this.auth.trocarSenha(senhaAtual, novaSenha).subscribe({
      next: (mensagem) => {
        this.trocandoSenha.set(false);
        this.senha.reset();
        this.toast.mostrar(mensagem);
      },
      error: (e: unknown) => {
        this.trocandoSenha.set(false);
        this.erroSenha.set(mensagemErro(e));
      },
    });
  }

  private preencher(p: Perfil): void {
    this.salvo.set(p);
    this.form.reset({ nome: p.nome, email: p.email, telefone: mascaraTelefone(p.telefone ?? '') });
    this.rascunho.marcarSalvo();
  }
}
