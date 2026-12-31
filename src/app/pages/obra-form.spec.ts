import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ObraCalculo } from './obra-calculo';
import { ObraForm } from './obra-form';

const API = 'http://localhost:3000/api';

const PARAMETROS = {
  valorKgSolido: 38.5,
  valorKgTubular: 40,
  valorKgVentilado: 42,
  acrescimoPeso: 2.5,
};
const ESQUADRIA = {
  id: 5,
  codigo: 'JC2',
  descricao: 'JANELA CORRER 2 FOLHAS',
  serie: 'SUPREMA',
  larguraMin: 600,
  larguraMax: 2400,
  alturaMin: null,
  alturaMax: null,
  ativo: true,
};
const OBRA = {
  id: 9,
  numero: '0001/26',
  nome: 'RESIDENCIA SILVA',
  clienteId: null,
  cliente: null,
  nomeCliente: 'JOAO',
  aosCuidados: null,
  endereco: null,
  telefone: null,
  data: '2026-12-01',
  valorKgSolido: 38.5,
  valorKgTubular: 40,
  valorKgVentilado: 42,
  acrescimoPeso: 2.5,
  fornecedor: 1,
  observacoes: null,
  cores: [{ corCodigo: 'PRETO', valorKg: 9 }],
  itens: [],
  situacao: 'elaboracao',
  valorEnviado: null,
  enviadoEm: null,
  respondidoEm: null,
};

function criar<T>(componente: Type<T>, params: Record<string, string>) {
  TestBed.configureTestingModule({
    imports: [componente],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap(params) } },
      },
    ],
  });
  const fixture = TestBed.createComponent(componente);
  const http = TestBed.inject(HttpTestingController);
  return { fixture, http, el: fixture.nativeElement as HTMLElement };
}

function digitar(el: HTMLElement, id: string, valor: string): void {
  const campo = el.querySelector<HTMLInputElement>(`#${id}`)!;
  campo.value = valor;
  campo.dispatchEvent(new Event('input'));
}

function iniciarObra(params: Record<string, string>) {
  const r = criar(ObraForm, params);
  r.http.expectOne(`${API}/clientes`).flush([]);
  r.http
    .expectOne(`${API}/cores`)
    .flush([{ id: 1, codigo: 'PRETO', descricao: 'PRETO FOSCO', valorKg: 8, faixa: 2 }]);
  r.http.expectOne(`${API}/parametros`).flush(PARAMETROS);
  return r;
}

describe('ObraForm', () => {
  it('nova obra nasce com os valores dos parâmetros e envia sem número', () => {
    const { fixture, http, el } = iniciarObra({});
    fixture.detectChanges();

    expect(el.querySelector<HTMLInputElement>('#valorKgSolido')!.value).toBe('38.5');
    digitar(el, 'nome', 'Residência Silva');
    el.querySelector<HTMLButtonElement>('src-button[tipo="submit"] button')!.click();

    const pedido = http.expectOne(`${API}/obras`);
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toMatchObject({
      nome: 'Residência Silva',
      valorKgSolido: 38.5,
      acrescimoPeso: 2.5,
      cores: [],
    });
    expect(pedido.request.body.numero).toBeUndefined();
  });

  it('marca como enviado sem perder o que está na tela e registra nas últimas obras', () => {
    localStorage.clear();
    const { fixture, http, el } = iniciarObra({ id: '9' });
    http.expectOne(`${API}/obras/9`).flush(OBRA);
    fixture.detectChanges();
    expect(JSON.parse(localStorage.getItem('sce.obras.ultimas')!)[0]).toMatchObject({
      id: 9,
      nome: 'RESIDENCIA SILVA',
      cliente: 'JOAO',
    });

    const enviar = el.querySelector<HTMLButtonElement>('src-situacao src-button button')!;
    digitar(el, 'nome', 'Outro nome');
    enviar.click();
    fixture.detectChanges();
    http.expectNone(`${API}/obras/9/situacao`);
    expect(el.querySelector('src-situacao [role="alert"]')?.textContent).toContain('Salve');

    digitar(el, 'nome', OBRA.nome);
    enviar.click();
    const pedido = http.expectOne(`${API}/obras/9/situacao`);
    expect(pedido.request.body.situacao).toBe('enviado');
    pedido.flush({
      situacao: 'enviado',
      valorEnviado: 1500,
      enviadoEm: '2026-12-02',
      respondidoEm: null,
    });
    fixture.detectChanges();
    expect(el.querySelector('[data-teste="situacao"]')?.textContent).toBe('Enviado');
    expect(el.querySelector('src-situacao')?.textContent).toContain('enviado em 02/12/2026');
    expect(fixture.componentInstance.temAlteracoes()).toBe(false);
  });

  it('lança item achando a esquadria pelo código e mostra a tolerância', () => {
    const { fixture, http, el } = iniciarObra({ id: '9' });
    http.expectOne(`${API}/obras/9`).flush(OBRA);
    fixture.detectChanges();

    el.querySelector<HTMLButtonElement>('section h2 + src-button button')!.click();
    fixture.detectChanges();
    http.expectOne(`${API}/esquadrias`).flush([ESQUADRIA]);
    http.expectOne((r) => r.url === `${API}/materiais`).flush([]);
    fixture.detectChanges();

    digitar(el, 'esquadria', 'jc2');
    digitar(el, 'quantidade', '2');
    digitar(el, 'largura', '1500');
    digitar(el, 'altura', '1200');
    fixture.detectChanges();
    expect(el.textContent).toContain('JANELA CORRER 2 FOLHAS');
    expect(el.textContent).toContain('L 600 a 2400');

    el.querySelector<HTMLButtonElement>('.editor src-button[tipo="submit"] button')!.click();
    const pedido = http.expectOne(`${API}/obras/9/itens`);
    expect(pedido.request.body).toMatchObject({
      esquadriaId: 5,
      contramarcoId: null,
      quantidade: 2,
      largura: 1500,
      altura: 1200,
      vidroId: null,
      calcula: true,
      a: null,
    });
  });
});

describe('ObraCalculo', () => {
  it('mostra o custo direto e a lista de corte', () => {
    const { fixture, http, el } = criar(ObraCalculo, { id: '9' });
    const zero = {
      solidoNatural: 0,
      solidoBeneficiado: 12.5,
      tubularNatural: 0,
      tubularBeneficiado: 0,
      ventilado: 0,
      total: 12.5,
    };
    const valores = {
      aluminio: 500,
      beneficiamento: 100,
      acessorios: 50,
      acessorioExtra: 0,
      vidros: 300,
      maoObraFabricacao: 0,
      maoObraInstalacao: 0,
      total: 950,
    };
    http.expectOne(`${API}/obras/9/calculo?contramarco=true`).flush({
      obra: { id: 9, numero: '0001/26', nome: 'RESIDENCIA SILVA' },
      itens: [],
      listaCorte: [
        {
          material: { id: 1, codigo: 'SU001', descricao: 'MARCO' },
          cor: 'PRETO',
          medida: 1505,
          angulo: '45/45',
          quantidade: 4,
          pesoKg: 6.25,
          categoria: 'solidoBeneficiado',
          itens: ['10 JC2'],
        },
      ],
      vidros: [],
      acessorios: [],
      pesos: zero,
      valores,
      aproveitamento: {
        pesosBrutos: { ...zero, solidoBeneficiado: 15, total: 15 },
        pesoSobras: 2.5,
        perda: 16.67,
        barras: 3,
        valorAluminioBruto: 600,
        valorBeneficiamentoBruto: 120,
        valorPorMetro: 0,
        valorSucata: 10,
        grupos: [],
        barrasEspeciais: [],
      },
      totalErros: 0,
      avisos: [],
    });
    // Obra ainda sem preco formado.
    http
      .expectOne(`${API}/obras/9/preco?contramarco=true`)
      .flush({ message: 'sem preço' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();

    expect(el.querySelector('.cartao.destaque')!.textContent).toContain('950,00');
    const aba = Array.from(el.querySelectorAll<HTMLButtonElement>('.aba')).find((b) =>
      b.textContent?.includes('Lista de corte'),
    )!;
    aba.click();
    fixture.detectChanges();
    expect(el.querySelector('table')!.textContent).toContain('SU001');
    expect(el.querySelector('table')!.textContent).toContain('1.505,0');
    expect(el.textContent).toContain('15,000 kg');
    expect(el.querySelector('.alert-danger')).toBeNull();

    // Aba de preço: forma pelo método 8 com 60% de lucro.
    Array.from(el.querySelectorAll<HTMLButtonElement>('.aba'))
      .find((b) => b.textContent?.includes('Preço de venda'))!
      .click();
    fixture.detectChanges();
    expect(el.textContent).toContain('ainda não tem preço formado');
    const valor = el.querySelector<HTMLInputElement>('#valorPreco')!;
    valor.value = '60';
    valor.dispatchEvent(new Event('change'));
    el.querySelector<HTMLButtonElement>('src-button[tipo="submit"] button')!.click();
    const pedido = http.expectOne(`${API}/obras/9/preco?contramarco=true`);
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toEqual({
      metodo: 8,
      valor: 60,
      valorAcessorios: 1,
      arredondarAcessorios: true,
      arredondarValor: false,
    });
    pedido.flush({
      config: pedido.request.body,
      descricao: 'Matéria-prima + anodização/pintura + lucro de 60%',
      fatores: { perda: 20, perdaBeneficiado: 20, acessorios: 5 },
      itens: [],
      resumo: {
        valorVenda: 1520,
        aluminio: 600,
        beneficiamento: 120,
        acessorios: 50,
        acessorioExtra: 0,
        vidros: 300,
        porMetro: 0,
        maoObraFabricacao: 0,
        maoObraInstalacao: 0,
        ipi: 0,
        icms: 0,
        lucro: 450,
        percentualLucro: 29.6,
        pesoLiquido: 12.5,
        pesoBruto: 15,
        m2: 2,
        precoKg: 101.33,
        valorM2: 760,
        pesoM2Liquido: 6.25,
        pesoM2Bruto: 7.5,
      },
    });
    fixture.detectChanges();
    const destaques = el.querySelectorAll('.cartao.destaque');
    expect(destaques[destaques.length - 1].textContent).toContain('1.520,00');
  });
});
