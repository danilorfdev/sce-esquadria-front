import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { AuthService } from '../core/auth';
import { mascaraTelefone } from '../shared/mascaras';
import { SrcButton } from '../shared/src-button';
import { SrcInputEmail } from '../shared/src-input-email';

@Component({
  selector: 'app-cadastro',
  imports: [ReactiveFormsModule, RouterLink, SrcButton, SrcInputEmail],
  template: `
    <div class="auth-tela">
      <div class="auth-marca">SCE <span>Esquadrias</span></div>

      <form class="auth-card" [formGroup]="form" (ngSubmit)="cadastrar()" novalidate>
        <h1>Criar conta</h1>
        <p class="auth-sub">Preencha os seus dados para começar a usar o sistema.</p>

        @if (erro(); as msg) {
          <div class="auth-aviso erro" role="alert">{{ msg }}</div>
        }

        <div class="mb-3">
          <label class="form-label" for="nome">Nome</label>
          <input
            id="nome"
            type="text"
            class="form-control"
            formControlName="nome"
            placeholder="Seu nome completo"
            autocomplete="name"
            maxlength="120"
            [class.is-invalid]="invalido('nome')"
          />
          <div class="invalid-feedback">Informe o seu nome.</div>
        </div>

        <src-input-email class="mb-3" formControlName="email" autocomplete="email" />

        <div class="mb-3">
          <label class="form-label" for="telefone">Telefone</label>
          <input
            id="telefone"
            type="tel"
            inputmode="numeric"
            class="form-control"
            formControlName="telefone"
            placeholder="(11) 91234-5678"
            autocomplete="tel-national"
            maxlength="15"
            (input)="mascarar()"
            [class.is-invalid]="invalido('telefone')"
          />
          <div class="invalid-feedback">Informe o telefone com DDD.</div>
        </div>

        <div class="mb-3">
          <label class="form-label" for="senha">Senha</label>
          <input
            id="senha"
            type="password"
            class="form-control"
            formControlName="senha"
            placeholder="Mínimo de 8 caracteres"
            autocomplete="new-password"
            maxlength="72"
            [class.is-invalid]="invalido('senha')"
          />
          <div class="invalid-feedback">A senha precisa ter de 8 a 72 caracteres.</div>
        </div>

        <div class="mb-3">
          <label class="form-label" for="confirmacao">Confirmar senha</label>
          <input
            id="confirmacao"
            type="password"
            class="form-control"
            formControlName="confirmacao"
            placeholder="Repita a senha"
            autocomplete="new-password"
            maxlength="72"
            [class.is-invalid]="diferente()"
          />
          <div class="invalid-feedback">As senhas não conferem.</div>
        </div>

        <div class="form-check mb-3">
          <input
            id="termos"
            type="checkbox"
            class="form-check-input"
            formControlName="termosDeUso"
            [class.is-invalid]="invalido('termosDeUso')"
          />
          <label class="form-check-label" for="termos">Li e aceito os termos de uso</label>
          <div class="invalid-feedback">É preciso aceitar os termos de uso.</div>
        </div>

        <src-button class="mb-3" tipo="submit" bloco [carregando]="enviando()">
          Criar conta
        </src-button>

        <div class="text-center auth-rodape">
          Já tem conta? <a class="auth-link" routerLink="/login">Entrar</a>
        </div>
      </form>
    </div>
  `,
})
export class Cadastro {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly enviando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    // Com a mascara: 10 ou 11 digitos, como a API exige.
    telefone: ['', [Validators.required, Validators.pattern(/^\(\d{2}\) \d{4,5}-\d{4}$/)]],
    senha: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmacao: [''],
    termosDeUso: [false, Validators.requiredTrue],
  });

  constructor() {
    if (this.auth.logado()) void this.router.navigate(['/']);
  }

  protected invalido(campo: 'nome' | 'email' | 'telefone' | 'senha' | 'termosDeUso'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && controle.touched;
  }

  protected diferente(): boolean {
    const { senha, confirmacao } = this.form.controls;
    return confirmacao.touched && senha.value !== confirmacao.value;
  }

  protected mascarar(): void {
    const controle = this.form.controls.telefone;
    controle.setValue(mascaraTelefone(controle.value));
  }

  protected cadastrar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.diferente()) return;

    const { nome, email, telefone, senha, termosDeUso } = this.form.getRawValue();
    this.enviando.set(true);
    this.erro.set(null);
    this.auth
      .cadastrar({
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefone.replace(/\D/g, ''),
        senha,
        termosDeUso,
      })
      .subscribe({
        next: () => void this.router.navigate(['/']),
        error: (e: unknown) => {
          this.enviando.set(false);
          this.erro.set(mensagemErro(e));
        },
      });
  }
}
