/**
 * BIGODES · A balança do mundo: tokens de Isefet, Pote da Sessão, Contrapesos e Apagamento.
 *
 * Quem conta é o cliente do Grande Escriba ativo, a cada rolagem criada ou alterada.
 * A contagem é por diferença: se um dado é virado com Ka e um 6 sem par some,
 * o token e a marca no Pote voltam atrás.
 */
import { REGRAS } from "./regras.mjs";
import { lerGato } from "./pesagem.mjs";
import { SISTEMA, numeroDeJogadores } from "./configuracoes.mjs";

const t = (k, d) => game.i18n.format(`BIGODES.${k}`, d ?? {});
let fila = Promise.resolve();

export function registrarBalanca() {
  Hooks.on("createChatMessage", message => enfileirar(message));
  Hooks.on("updateChatMessage", (message, mudancas) => {
    if (foundry.utils.hasProperty(mudancas, `flags.${SISTEMA}.dados`)) enfileirar(message);
  });
}

function enfileirar(message) {
  if (!game.users.activeGM?.isSelf) return;
  const dados = message.flags?.[SISTEMA];
  if (dados?.tipo !== "pesagem" || dados.modo !== "gato") return;
  fila = fila.then(() => contar(message)).catch(err => console.error("Bigodes | balança", err));
}

async function contar(message) {
  const dados = message.flags[SISTEMA];
  const l = lerGato(dados.dados);
  const actor = dados.actorUuid ? await fromUuid(dados.actorUuid) : null;
  const antes = dados.contado ?? { seis: 0, uns: 0, pote: 0, apagamento: false };

  // Página em Branco: os 6 sem par do gato contam em dobro no Pote.
  // Decide-se na primeira contagem da rolagem, com o Apagamento de antes dela.
  // Os Cinco Dias Fora do Ano também dobram (e somam com a Página em Branco: ×4).
  const dobro = dados.contado ? !!antes.dobro
    : actor?.type === "gato" && actor.system.apagamento >= REGRAS.apagamento.paginaEmBranco;
  const cinco = dados.contado ? !!antes.cinco : game.settings.get(SISTEMA, "cincoDias");
  const fator = (dobro ? 2 : 1) * (cinco ? 2 : 1);
  const agora = { seis: l.seis, uns: l.uns, pote: l.seis * fator, apagamento: l.apagamento, dobro, cinco };

  const dTokens = agora.seis - antes.seis;
  const dUns = agora.uns - antes.uns;
  const dPote = agora.pote - antes.pote;
  const dApag = Number(agora.apagamento) - Number(antes.apagamento);
  if (!dTokens && !dUns && !dPote && !dApag && dados.contado) return;

  const somar = async (chave, d) => {
    if (!d) return;
    await game.settings.set(SISTEMA, chave, Math.max(0, game.settings.get(SISTEMA, chave) + d));
  };
  await somar("tokensIsefet", dTokens);
  await somar("contrapesos", dUns);
  await somar("pote", dPote);

  if (dApag && actor?.type === "gato") {
    const antesA = actor.system.apagamento;
    const depois = Math.clamp(antesA + dApag, 0, REGRAS.apagamento.caixas);
    await actor.update({ "system.apagamento": depois });
    if (dApag > 0) avisarApagamento(actor, antesA, depois);
  }

  await message.update({ [`flags.${SISTEMA}.contado`]: agora });
  await conferirPote();
  Hooks.callAll("bigodes.balancaMudou");
}

function avisarApagamento(actor, antes, depois) {
  let chave = null;
  if (antes < REGRAS.apagamento.borrao && depois >= REGRAS.apagamento.borrao) chave = "Apagamento.Borrao";
  if (antes < REGRAS.apagamento.paginaEmBranco && depois >= REGRAS.apagamento.paginaEmBranco) chave = "Apagamento.PaginaEmBranco";
  if (!chave) return;
  ChatMessage.create({
    whisper: ChatMessage.getWhisperRecipients("GM"),
    content: `<div class="bigodes aviso-apagamento"><p>${t(chave, { nome: foundry.utils.escapeHTML(actor.name) })}</p></div>`
  });
}

export function limiteDoPote() {
  return REGRAS.pote.multiplicador * numeroDeJogadores();
}

export async function conferirPote() {
  const pote = game.settings.get(SISTEMA, "pote");
  if (pote < limiteDoPote()) return;
  await game.settings.set(SISTEMA, "pote", 0);
  await ChatMessage.create({
    content: `<div class="bigodes hora-da-serpente"><h3>${t("Hora.Titulo")}</h3><p>${t("Hora.Texto")}</p></div>`,
    flags: { [SISTEMA]: { tipo: "hora" } }
  });
  Hooks.callAll("bigodes.horaDaSerpente");
}

/** Resumo para o console e para o painel (F5). */
export function estadoDaBalanca() {
  return {
    pote: game.settings.get(SISTEMA, "pote"),
    limite: limiteDoPote(),
    tokensIsefet: game.settings.get(SISTEMA, "tokensIsefet"),
    contrapesos: game.settings.get(SISTEMA, "contrapesos")
  };
}
