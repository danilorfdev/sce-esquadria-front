import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { PessoaForm } from './pessoa-form';

const API = 'http://localhost:3000/api';

function criar(papel: 'cliente' | 'fornecedor', params: Record<string, string> = {}) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap(params), data: { papel } } },
      },
    ],
  });
  const fixture = TestBed.createComponent(PessoaForm);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    el,
    tela: fixture.componentInstance,
    http: TestBed.inject(HttpTestingController),
    digitar: (id: string, valor: string) => {
      const campo = el.querySelector<HTMLInputElement>(`#${id}`)!;
      campo.value = valor;
      campo.dispatchEvent(new Event('input'));
    },
    salvar: () => {
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    },
  };
}

describe('PessoaForm', () => {
  it('cliente abre em pessoa física e não envia dados de fornecedor nem o papel', () => {
    const { el, http, digitar, salvar } = criar('cliente');
    expect(el.querySelector('#nascimento')).not.toBeNull();
    expect(el.querySelector('#razaoSocial')).toBeNull();
    expect(el.querySelectorAll('#email-cadastro').length).toBe(1);
    expect(el.textContent).not.toContain('O que fornece');

    salvar();
    http.expectNone(`${API}/clientes`);
    digitar('nome', 'Ana Souza');
    salvar();
    const { body } = http.expectOne(`${API}/clientes`).request;
    expect(body).toMatchObject({ pessoa: 'F', nome: 'Ana Souza' });
    for (const campo of ['cliente', 'fornecedor', 'fornece', 'contato']) {
      expect(body).not.toHaveProperty(campo);
    }
  });

  it('trocar o tipo de pessoa limpa o que era só do outro', () => {
    const { fixture, el, http, digitar, salvar } = criar('cliente');
    el.querySelector<HTMLInputElement>('#pj')!.click();
    fixture.detectChanges();
    digitar('razaoSocial', 'Exemplo Ltda');
    el.querySelector<HTMLInputElement>('#pf')!.click();
    fixture.detectChanges();
    digitar('nome', 'Ana');
    salvar();
    expect(http.expectOne(`${API}/clientes`).request.body.razaoSocial).toBeNull();
  });

  it('fornecedor: carrega, altera as categorias e salva em /fornecedores', () => {
    const { fixture, el, http, tela, salvar } = criar('fornecedor', { id: '4' });
    http.expectOne(`${API}/fornecedores/4`).flush({
      id: 4,
      pessoa: 'J',
      nome: 'Alumínio Horizonte',
      razaoSocial: 'Horizonte Ltda',
      fornece: ['vidros'],
      contato: 'Sérgio',
      pagamento: '28 dias',
      prazoEntregaDias: 7,
    });
    fixture.detectChanges();
    expect(tela.temAlteracoes()).toBe(false);
    el.querySelector<HTMLButtonElement>('.escolhas button')!.click();
    expect(tela.temAlteracoes()).toBe(true);
    salvar();
    const pedido = http.expectOne(`${API}/fornecedores/4`);
    expect(pedido.request.method).toBe('PATCH');
    expect(pedido.request.body).toMatchObject({
      razaoSocial: 'Horizonte Ltda',
      fornece: ['perfis', 'vidros'],
      contato: 'Sérgio',
      prazoEntregaDias: 7,
    });
  });
});
