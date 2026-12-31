import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, CHAVE_SESSAO } from '../../core/auth';
import { DadosRelatorioPage } from './dados-relatorio';
import { PerfilPage } from './perfil';

const API = 'http://localhost:3000/api';

function criar<T>(componente: Type<T>) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(componente);
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    el,
    http: TestBed.inject(HttpTestingController),
    tela: fixture.componentInstance,
    digitar: (id: string, valor: string) => {
      const campo = el.querySelector<HTMLInputElement>(`#${id}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    },
    enviar: (seletor = 'form') => {
      el.querySelector(seletor)!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    },
  };
}

describe('Dados do relatório', () => {
  it('traz o endereço antigo para a rua, valida o CNPJ e salva só os dados da empresa', () => {
    const { fixture, http, tela, digitar, enviar, el } = criar(DadosRelatorioPage);
    http
      .expectOne(`${API}/parametros`)
      .flush({ valorKgSolido: 30, empresaNome: 'Exemplo', empresaEndereco: 'Rua A, 10' });
    http.expectOne(`${API}/parametros/logo`).flush({ logo: null });
    fixture.detectChanges();
    expect(el.querySelector<HTMLInputElement>('#rua')!.value).toBe('Rua A, 10');
    expect(tela.temAlteracoes()).toBe(false);

    digitar('cnpj', '11222333000182');
    enviar();
    http.expectNone(`${API}/parametros`);
    digitar('cnpj', '11222333000181');
    expect(tela.temAlteracoes()).toBe(true);
    enviar();
    const pedido = http.expectOne(`${API}/parametros`);
    expect(pedido.request.method).toBe('PATCH');
    expect(pedido.request.body).toMatchObject({
      empresaCnpj: '11.222.333/0001-81',
      empresaRua: 'Rua A, 10',
      empresaEndereco: null,
    });
    expect(pedido.request.body).not.toHaveProperty('valorKgSolido');
    pedido.flush(pedido.request.body);
    expect(tela.temAlteracoes()).toBe(false);
  });

  it('se não carregar, não mostra o formulário vazio', () => {
    const { fixture, http, el } = criar(DadosRelatorioPage);
    http.expectOne(`${API}/parametros/logo`).flush({ logo: null });
    http.expectOne(`${API}/parametros`).flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();
    expect(el.querySelector('form')).toBeNull();
    expect(el.querySelector('.alert-danger')).not.toBeNull();
  });
});

describe('Meu perfil', () => {
  const PERFIL = { id: 1, nome: 'Maria', email: 'maria@teste.local', telefone: '11912345678' };

  beforeEach(() =>
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ accessToken: 't', usuario: PERFIL })),
  );
  afterEach(() => localStorage.clear());

  it('salva o nome e atualiza a sessão; trocar o e-mail pede a senha', () => {
    const { fixture, http, tela, digitar, enviar, el } = criar(PerfilPage);
    http.expectOne(`${API}/auth/perfil`).flush(PERFIL);
    fixture.detectChanges();
    expect(el.querySelector('#senhaDoEmail')).toBeNull();
    expect(tela.temAlteracoes()).toBe(false);

    digitar('nome', 'Maria Souza');
    enviar();
    const pedido = http.expectOne(`${API}/auth/perfil`);
    expect(pedido.request.body).toEqual({
      nome: 'Maria Souza',
      email: PERFIL.email,
      telefone: PERFIL.telefone,
    });
    pedido.flush({ ...PERFIL, nome: 'Maria Souza' });
    expect(TestBed.inject(AuthService).usuario()?.nome).toBe('Maria Souza');
    expect(tela.temAlteracoes()).toBe(false);

    digitar('email', 'nova@teste.local');
    enviar();
    http.expectNone(`${API}/auth/perfil`);
    digitar('senhaDoEmail', 'senha12345');
    enviar();
    expect(http.expectOne(`${API}/auth/perfil`).request.body.senhaAtual).toBe('senha12345');
  });

  it('troca a senha e limpa os campos', () => {
    const { fixture, http, tela, digitar, enviar } = criar(PerfilPage);
    http.expectOne(`${API}/auth/perfil`).flush(PERFIL);
    fixture.detectChanges();
    digitar('senhaAtual', 'senha12345');
    digitar('novaSenha', 'outraSenha1');
    digitar('confirmacao', 'diferente1');
    enviar('[data-teste="senha"]');
    http.expectNone(`${API}/auth/trocar-senha`);
    digitar('confirmacao', 'outraSenha1');
    enviar('[data-teste="senha"]');
    http.expectOne(`${API}/auth/trocar-senha`).flush({ mensagem: 'Senha alterada.' });
    expect(tela.temAlteracoes()).toBe(false);
  });
});
