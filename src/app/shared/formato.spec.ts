import { diaMes, moedaCurta, quando } from './formato';

describe('formato', () => {
  it('resume valores grandes', () => {
    expect(moedaCurta(1_900_000)).toBe('R$ 1,90 mi');
    expect(moedaCurta(61_240)).toBe('R$ 61,2 mil');
    expect(moedaCurta(400_000, 0)).toBe('R$ 400 mil');
    expect(moedaCurta(999_960)).toBe('R$ 1,00 mi');
    expect(moedaCurta(950)).toBe('R$ 950');
  });

  it('diz quando a obra foi aberta', () => {
    const agora = new Date(2027, 0, 1, 15, 0);
    expect(quando(new Date(2027, 0, 1, 14, 20).toISOString(), agora)).toBe('Hoje, 14:20');
    expect(quando(new Date(2026, 11, 31, 23, 5).toISOString(), agora)).toBe('Ontem, 23:05');
    expect(quando(new Date(2026, 11, 28, 9, 0).toISOString(), agora)).toBe('28 dez. 2026');
    expect(diaMes('2027-01-02', agora)).toBe('2 jan.');
  });
});
