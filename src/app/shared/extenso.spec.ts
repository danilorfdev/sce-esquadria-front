import { valorPorExtenso } from './extenso';

describe('valorPorExtenso', () => {
  it('escreve valores em reais', () => {
    expect(valorPorExtenso(1)).toBe('um real');
    expect(valorPorExtenso(100)).toBe('cem reais');
    expect(valorPorExtenso(1520.5)).toBe('mil quinhentos e vinte reais e cinquenta centavos');
    expect(valorPorExtenso(2100)).toBe('dois mil e cem reais');
    expect(valorPorExtenso(71515.67)).toBe(
      'setenta e um mil quinhentos e quinze reais e sessenta e sete centavos',
    );
    expect(valorPorExtenso(1_000_000)).toBe('um milhão de reais');
    expect(valorPorExtenso(0.01)).toBe('um centavo');
  });
});
