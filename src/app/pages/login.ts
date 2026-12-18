import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { mensagemErro } from '../core/api';
import { AuthService } from '../core/auth';
import { SrcButton } from '../shared/src-button';
import { SrcInputEmail } from '../shared/src-input-email';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, SrcButton, SrcInputEmail],
  template: `
    <div class="auth-tela">
      <div class="auth-marca">SCE <span>Esquadrias</span></div>

      <form class="auth-card" [formGroup]="form" (ngSubmit)="entrar()" novalidate>
        <h1>Entrar</h1>
        <p class="auth-sub">Use o e-mail que a sua empresa cadastrou para você.</p>

        @if (erro(); as msg) {
          <div class="auth-aviso erro" role="alert">{{ msg }}</div>
        }

        <src-input-email class="mb-3" formControlName="email" autocomplete="username" />

        <div class="mb-3">
          <label class="form-label" for="senha">Senha</label>
          <input
            id="senha"
            type="password"
            class="form-control"
            formControlName="senha"
            placeholder="Sua senha"
            autocomplete="current-password"
            maxlength="72"
            [class.is-invalid]="invalido('senha')"
          />
          <div class="invalid-feedback">Informe a senha.</div>
        </div>

        <div class="d-flex justify-content-between align-items-center mb-3">
          <div class="form-check mb-0">
            <input id="manter" type="checkbox" class="form-check-input" formControlName="manter" />
            <label class="form-check-label" for="manter">Manter conectado</label>
          </div>
          <a class="auth-link" routerLink="/esqueci-senha">Esqueci minha senha</a>
        </div>

        <src-button tipo="submit" bloco [carregando]="entrando()">Entrar</src-button>

        <div class="text-center auth-rodape mt-3">
          Ainda não tem conta? <a class="auth-link" routerLink="/cadastro">Criar conta</a>
        </div>
      </form>
    </div>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly entrando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    senha: ['', [Validators.required, Validators.maxLength(72)]],
    manter: [false],
  });

  constructor() {
    if (this.auth.logado()) void this.router.navigate(['/']);
  }

  protected invalido(campo: 'email' | 'senha'): boolean {
    const controle = this.form.controls[campo];
    return controle.invalid && controle.touched;
  }

  protected entrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, senha, manter } = this.form.getRawValue();
    this.entrando.set(true);
    this.erro.set(null);
    this.auth.entrar(email.trim(), senha, manter).subscribe({
      next: () => void this.router.navigate(['/']),
      error: (e: unknown) => {
        this.entrando.set(false);
        this.erro.set(mensagemErro(e));
      },
    });
  }
}
