/**
 * BIGODES · Regras v0.8 em um só lugar.
 *
 * Este arquivo não depende do Foundry: o mesmo objeto serve ao sistema,
 * ao rolador gratuito e à ferramenta de simulação (tools/simular.mjs).
 * Quando uma regra mudar, muda aqui.
 *
 * Fonte: claude/00_BASE_BIGODES.md (Seções 2, 3 e 5) e sistema/regras_v08.md.
 */

export const REGRAS = Object.freeze({
  versao: "0.8",

  /** Pool: 2 dados + 1 por ponto no atributo. */
  pool: { base: 2, minimo: 1 },

  /** Bônus situacional: no máximo +1 dado por teste. */
  bonusMaximo: 1,

  /** Tetos por plano. O Juramento só vale para o patrono em Kemet. */
  tetos: { kemet: 7, kemetJuramento: 8, duat: 9 },

  /** Forma do Duat: +1 em tudo, +2 no patrono (até o teto de 9). */
  formaDoDuat: { todos: 1, patrono: 2 },

  /** Pontos de atributo. */
  pontos: {
    criacao: 10,           // adulto
    patronoCriacaoMax: 4,
    patronoCriacaoMin: 3,  // porque o patrono é sempre o maior
    demaisMax: 4,
    demaisMaxAposJuramento: 5,
    patronoMax: 5,
    patronoJuramento: 6    // o Ponto do Juramento
  },

  /** Pares que somam 7. */
  soma: 7,

  /** Dificuldades: Equilíbrios necessários. */
  dificuldades: {
    normal: 1,
    dificil: 2,
    divina: 3,
    mistico: 4
  },

  /** Sobras. */
  sobras: {
    isefet: 6,   // 6 sem par = token de Isefet + marca no Pote
    maat: 1      // 1 sem par = Contrapeso no prato de Maat
  },

  /** Ka: sete vidas, nunca nove. */
  ka: { max: 7, maxVelho: 5 },

  /** Ib: balança de 9 posições; -4 = extremo de Isefet, +4 = extremo de Maat. */
  ib: { min: -4, max: 4 },

  /** Apagamento: trilha de 4 caixas; gatilho = 2 ou mais 6 sem par numa rolagem. */
  apagamento: { caixas: 4, gatilhoSeis: 2, borrao: 2, paginaEmBranco: 4 },

  /** Pote da Sessão: limite = 5 × número de jogadores. */
  pote: { multiplicador: 5 },

  /** Ka virado: face oposta. */
  oposta: { 1: 6, 2: 5, 3: 4, 4: 3, 5: 2, 6: 1 },

  /** Extremidade do par, para desempate em testes opostos (1+6 vence 2+5, que vence 3+4). */
  extremidade: { 1: 3, 6: 3, 2: 2, 5: 2, 3: 1, 4: 1 },

  /** Julgamento: 20 dados fixos, 4 por atributo. */
  julgamento: { dadosPorAtributo: 4 },

  atributos: ["neferu", "sia", "nakht", "rekh", "akhu"],

  /** Os cinco Deuses Maiores e seus atributos-patronos. */
  cultos: {
    bastet:  { atributo: "neferu" },
    horus:   { atributo: "sia" },
    sekhmet: { atributo: "nakht" },
    thoth:   { atributo: "rekh" },
    anubis:  { atributo: "akhu" }
  },

  /** Menus do Grande Escriba e do bando (para o painel da F5). */
  menuIsefet: { 1: "+1 dado de criatura ou complicação", 3: "vazamento, Talento extra ou avançar um relógio", 5: "entrada dramática nova" },
  menuContrapesos: { 1: "+1 dado num aliado ou anular complicação menor", 3: "re-rolar sobras, atrasar relógio de Ameaça ou baixar 1 Apagamento", 5: "tirar 5 do Pote da Sessão ou entrada de um aliado" }
});
