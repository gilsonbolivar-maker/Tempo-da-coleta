/**
 * Referência da grade de coleta da URA.
 * Fonte dos materiais/locais: "PONTOS DE AMOSTRAGEM - URA" (lista de 13/11/2026, /workspace/oraculo/pontos.txt).
 * Notas das IOs: levantamento anterior das IOs PD-05, PD-06, PD-22, PD-23, PD-27, PD-28, PD-40, PD-55 etc.
 * Nada aqui foi inventado; textos cortados na lista original estão marcados.
 */

export interface PointReference {
  /** Material — Local, conforme a lista de pontos */
  detail?: string;
  /** Nota de IO quando difere do painel ou acrescenta regra */
  ioNote?: string;
}

export const POINT_REFERENCE: Record<string, PointReference> = {
  'ap-1403': { detail: 'Solução lixiviante — Descarga da BA-1406A ou BA-1406W' },
  'ap-1404': {
    detail: 'Licor bruto — Canaleta do Pátio de Lixiviação para o TQ-1401',
    ioNote: 'PD-27 marca 04h, 12h, 20h; PD-28 marca 02h, 13h, 21h; o painel usa 00h, 08h, 16h.',
  },
  'ap-1406': { detail: 'Licor — Descarga da BA-1401A ou BA-1401W', ioNote: 'PD-28: 02h, 13h, 21h.' },
  'ap-1407': {
    detail: 'Licor especificado — TQ-1405',
    ioNote: 'PD-28: 01h, 10h, 18h (e nota mensal no último dia do mês, turno 16h–00h).',
  },
  'ap-1409': {
    detail: 'Efluente da 1ª lavagem (água ácida) de pilha de lixiviação — Canaleta para o TQ-1402 ou TQ-1403A ou TQ-1403B',
    ioNote: 'PD-27 marca 04h, 12h, 20h; PD-28 marca 02h, 13h, 21h; o painel usa 00h, 08h, 16h.',
  },
  'ap-1410': {
    detail: 'Efluente da 2ª lavagem (água neutra) de pilha de lixiviação — Canaleta para o TQ-1402 ou TQ-1403A ou TQ-1403B',
    ioNote: 'PD-27 marca 04h, 12h, 20h; PD-28 marca 05h, 14h, 19h; o painel usa 00h, 08h, 16h.',
  },

  'ap-1601': { detail: 'Licor filtrado — Alimentação do AG-1601 (TQ-1501)' },
  'ap-1602': { detail: 'Fase aquosa da Extração — Florantin da CE-1601', ioNote: 'Não consta no anexo da PD-05.' },
  'ap-1603': { detail: 'Fase aquosa da Extração — Florantin da CE-1602' },
  'ap-1604': { detail: 'Fase aquosa da Extração — Florantin da CE-1603' },
  'ap-1605': { detail: 'Rafinado aquoso — Florantin da CE-1604' },
  'ap-1606': { detail: 'Solvente carregado — Alimentação do DC-1602', ioNote: 'PD-05 marca 00h, 08h, 16h; o painel usa 4/4h.' },
  'ap-1607': { detail: 'Fase aquosa da Re-extração — Florantin da CE-1608', ioNote: 'PD-05 marca 00h, 08h, 16h; o painel usa 4/4h.' },
  'ap-1608': { detail: 'Fase aquosa da Re-extração — Florantin da CE-1607', ioNote: 'PD-05 marca 00h, 08h, 16h; o painel usa 4/4h.' },
  'ap-1610': { detail: 'Re-extrato carregado (eluato) — Florantin da CE-1605', ioNote: 'PD-05 marca 00h, 08h, 16h; o painel usa 4/4h.' },
  'ap-1611': { detail: 'Solvente descarregado — Alimentação do DC-1604', ioNote: 'PD-05 marca 00h, 08h, 16h; o painel usa 4/4h.' },

  'ap-1701': { detail: 'Re-extrato carregado (eluato) — Saída do TQ-1705' },
  'ap-1702': { detail: 'Polpa de DUA — TQ-1701', ioNote: 'PD-22 e PD-23 marcam só 00h, 08h, 16h; o painel e a PD-06 usam 4/4h.' },
  'ap-1703': { detail: 'Polpa de DUA — TQ-1702', ioNote: 'PD-22 e PD-23 marcam só 00h, 08h, 16h; o painel e a PD-06 usam 4/4h.' },
  'ap-1705': { detail: 'Sobrenadante da polpa de DUA — Overflow do DC-1701' },
  'ap-1708': { detail: 'Água de lavagem das torres de gases — TQ-1711' },
  'ap-1709': { detail: 'Água de lavagem das torres de gases — TQ-1712' },
  'ap-1706': { detail: 'Polpa de DUA espessada — Underflow do DC-1701' },
  'ap-1707': { detail: 'Polpa de DUA filtrada — Saída do TQ-1707' },

  'ap-2203': { detail: 'Efluente líquido tratado — Saída do TQ-2205' },
  'ap-2204': { detail: 'Suspensão de Cal — Transbordo do TQ-2201' },

  'ap-3202': { detail: 'Solução ácida de NaCl — Saída do TQ-3208' },
  'ap-3203': { detail: 'Solução de (NH4)2SO4 — Saída do TQ-3206' },
  'ap-3204': { detail: 'Solução de NH4OH — Saída do TQ-3214 A' },
  'ap-3205': { detail: 'Solução de NH4OH — Saída do TQ-3214 B' },

  'ap-3302': { detail: 'Solução de Na2CO3 — TQ-3301' },
  'ap-3303': { detail: 'Solução de Na2CO3 regenerada — TQ-3307' },

  'ap-4102': { detail: 'Água filtrada — Saída do FL4101 A/B' },
  'ap-4104': { detail: 'Água potável — TQ-4106' },
  'ap-4106': { detail: 'Água tratada — Restaurante' },
  'ap-4111': {
    detail: 'Saída da resina aniônica — Saída da EE-4103',
    ioNote: 'PD-55 pede de hora em hora quando a desmineralização está operando.',
  },
  'ap-4201-4202': {
    detail: 'AP-4201: Água de alimentação da CA-4201 — Sucção das BA-4203A ou BA-4203 W · AP-4202: Água da CA-4201 — Purga da CA-4201',
  },
};

export interface AreaObservation {
  area: string;
  lines: string[];
}

export const AREA_OBSERVATIONS: AreaObservation[] = [
  {
    area: 'AA-140',
    lines: [
      'Em parada das Bacias, coletar Pto-04, 04A e 05 4h após o retorno.',
      'AP-1415 (TQ-1403A) — Água de processo, TQ-1403A. PD-28: 01h, 10h, 18h e último dia do mês, turno 16h–00h.',
      'AP-1411 (Pto-02) — Rejeito da lixiviação, Pilha de Lixiviação. Fim de lixiviação (grade de 48 amostras, sem horário fixo).',
    ],
  },
  {
    area: 'AA-160',
    lines: [
      'Pontos fora da grade fixa:',
      'AP-1609 (Pto-19B) — Fase aquosa da Re-extração, Florantin da CE-1606.',
      'AP-1612 (Pto-17B) — Solvente regenerado, Saída do TQ-3302.',
      'AP-1613 (Pto-105) — Solução de H2SO4, Descarga do TQ-1601.',
    ],
  },
  {
    area: 'AA-170',
    lines: [
      'No último dia de cada mês (turno 16h–00h), testes de densidade em Pto-20, 21, 22, 23, 27, 28 e 29.',
      'AP-1710 (Pto-26) — DUA seco em pó, Saída do EE-1701. Por tamboramento (PD-01), sem horário fixo.',
    ],
  },
  {
    area: 'AA-330',
    lines: ['AP-3304 (Pto-41) — Solvente regenerado, TQ-3308. Quando solicitado (PD-40).'],
  },
  {
    area: 'Demais pontos',
    lines: [
      'DDR (DB, DL, DS), AA-630 e UV: sem grade fixa encontrada nos documentos.',
      'UV Pto-98 (Solvente regenerado, CE-3301): quando solicitado (PD-40).',
    ],
  },
];
