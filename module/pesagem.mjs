/**
 * BIGODES · O motor da Pesagem.
 *
 * Funções puras, sem Foundry: montam o pool, formam os pares de 7 e leem as sobras.
 * Usado pelo sistema, pelo rolador gratuito e por tools/simular.mjs.
 *
 * Um dado é sempre um objeto { v, escolhido?, virado? }:
 *  - v          valor de 1 a 6
 *  - escolhido  valor declarado (Thoth) ou ajustado (±1): não fala pela balança
 *  - virado     virado com Ka: conta normalmente
 */
import { REGRAS } from "./regras.mjs";

const PARES = [[1, 6], [2, 5], [3, 4]];

/**
 * Monta o pool de um atributo.
 * @param {object} o
 * @param {number} o.pontos       pontos no atributo
 * @param {boolean} o.patrono     é o atributo do patrono?
 * @param {string} o.plano        "kemet" ou "duat"
 * @param {boolean} o.formaDuat   aplica a Forma do Duat (padrão: sim, se plano = duat)
 * @param {number} o.bonus        bônus situacional pedido (cortado em +1)
 * @param {number} o.penalidade   dados perdidos (Arranhão, Ferida)
 * @returns {{dados:number, base:number, duat:number, bonus:number, penalidade:number, teto:number, cortados:number, juramento:boolean}}
 */
export function montarPool({ pontos = 0, patrono = false, plano = "kemet", formaDuat, bonus = 0, penalidade = 0 } = {}) {
  const base = REGRAS.pool.base + Math.max(0, pontos);
  const juramento = patrono && pontos >= REGRAS.pontos.patronoJuramento;
  const noDuat = plano === "duat";
  const usarForma = formaDuat ?? noDuat;
  const duat = noDuat && usarForma ? (patrono ? REGRAS.formaDoDuat.patrono : REGRAS.formaDoDuat.todos) : 0;
  const bonusReal = Math.max(0, Math.min(bonus, REGRAS.bonusMaximo));
  const teto = noDuat ? REGRAS.tetos.duat : (juramento ? REGRAS.tetos.kemetJuramento : REGRAS.tetos.kemet);
  const bruto = base + duat + bonusReal;
  const cortados = Math.max(0, bruto - teto);
  // O teto corta o que passa; as penalidades vêm depois, para que sempre mordam.
  const dados = Math.max(REGRAS.pool.minimo, Math.min(bruto, teto) - Math.max(0, penalidade));
  return { dados, base, duat, bonus: bonusReal, penalidade: Math.max(0, penalidade), teto, cortados, juramento };
}

/**
 * Lê uma rolagem de gato: pares que somam 7.
 * Dados escolhidos entram nos pares primeiro, para que os dados naturais
 * fiquem como sobras e falem pela balança.
 * @param {{v:number, escolhido?:boolean}[]} dados
 */
export function lerGato(dados) {
  const porFace = {};
  for (let f = 1; f <= 6; f++) porFace[f] = [];
  dados.forEach((d, i) => porFace[d.v]?.push(i));
  for (let f = 1; f <= 6; f++) porFace[f].sort((a, b) => Number(!!dados[b].escolhido) - Number(!!dados[a].escolhido));

  const pares = [];
  const usados = new Set();
  for (const [a, b] of PARES) {
    const n = Math.min(porFace[a].length, porFace[b].length);
    for (let k = 0; k < n; k++) {
      pares.push([porFace[a][k], porFace[b][k]]);
      usados.add(porFace[a][k]); usados.add(porFace[b][k]);
    }
  }
  const sobras = dados.map((_, i) => i).filter(i => !usados.has(i));
  const naturais = sobras.filter(i => !dados[i].escolhido);
  const seis = naturais.filter(i => dados[i].v === REGRAS.sobras.isefet).length;
  const uns = naturais.filter(i => dados[i].v === REGRAS.sobras.maat).length;
  const equilibrios = pares.length;
  const extremo = pares.reduce((m, [i]) => Math.max(m, REGRAS.extremidade[dados[i].v]), 0);
  return {
    modo: "gato",
    pares, sobras, equilibrios, extremo,
    seis, uns,
    apagamento: seis >= REGRAS.apagamento.gatilhoSeis
  };
}

/**
 * Lê uma rolagem de criatura de Isefet: duplicatas são sucessos.
 * Cada dado entra em uma duplicata só (três 4 = 1 sucesso e uma sobra).
 * @param {{v:number}[]} dados
 */
export function lerCriatura(dados) {
  const porFace = {};
  for (let f = 1; f <= 6; f++) porFace[f] = [];
  dados.forEach((d, i) => porFace[d.v]?.push(i));
  const pares = [];
  const usados = new Set();
  for (let f = 6; f >= 1; f--) {
    const l = porFace[f];
    for (let k = 0; k + 1 < l.length; k += 2) {
      pares.push([l[k], l[k + 1]]);
      usados.add(l[k]); usados.add(l[k + 1]);
    }
  }
  const sobras = dados.map((_, i) => i).filter(i => !usados.has(i));
  return { modo: "criatura", pares, sobras, sucessos: pares.length, equilibrios: pares.length, seis: 0, uns: 0, apagamento: false, extremo: 0 };
}

/** Nome do grau alcançado. */
export function grau(equilibrios) {
  if (equilibrios >= REGRAS.dificuldades.mistico) return "mistico";
  if (equilibrios >= REGRAS.dificuldades.divina) return "divina";
  if (equilibrios >= REGRAS.dificuldades.dificil) return "dificil";
  if (equilibrios >= REGRAS.dificuldades.normal) return "normal";
  return "falha";
}

/** Vira um dado à face oposta. */
export function oposta(v) {
  return REGRAS.oposta[v];
}

/** Rola n dados com um gerador (padrão: Math.random). Útil fora do Foundry. */
export function rolar(n, aleatorio = Math.random) {
  return Array.from({ length: n }, () => ({ v: 1 + Math.floor(aleatorio() * 6) }));
}
