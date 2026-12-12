/**
 * BIGODES · Ka: sete vidas, nunca nove. Toda queima passa por aqui,
 * para que o Passo Leve de Anúbis e o aviso do Julgamento valham sempre.
 */
import { SISTEMA, planoAtual } from "./configuracoes.mjs";

const t = (k, d) => game.i18n.format(`BIGODES.${k}`, d ?? {});
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Usos 1×/sessão guardados no gato (zerados pelo botão Nova sessão). */
export function usouNaSessao(actor, chave) {
  return !!actor.getFlag(SISTEMA, `sessao.${chave}`);
}
export function marcarUsoNaSessao(actor, chave) {
  return actor.setFlag(SISTEMA, `sessao.${chave}`, true);
}
export function limparSessao(actor) {
  return actor.unsetFlag(SISTEMA, "sessao");
}

/**
 * Queima 1 Ka.
 * @param {Actor} actor
 * @param {"virar"|"fatal"} motivo
 * @returns {Promise<{ok:boolean, poupado?:boolean, restam?:number}>}
 */
export async function queimarKa(actor, motivo) {
  const ka = actor.system.ka.value;
  if (ka <= 0) { ui.notifications.warn(t("Aviso.SemKa")); return { ok: false }; }
  const nome = esc(actor.name);
  const falar = (classe, texto) => ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: `<div class="bigodes ${classe}"><p>${texto}</p></div>`
  });

  // Anúbis · O Passo Leve: 1×/sessão, a primeira queima de Ka no Duat não queima.
  if (actor.system.culto?.patrono === "anubis" && planoAtual() === "duat" && !usouNaSessao(actor, "passoLeve")) {
    await marcarUsoNaSessao(actor, "passoLeve");
    await falar("aviso-dom", t("Dom.PassoLeve", { nome }));
    return { ok: true, poupado: true, restam: ka };
  }

  await actor.update({ "system.ka.value": ka - 1 });
  if (ka - 1 <= 0) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="bigodes aviso-julgamento"><h3>${t("Julgamento.Titulo")}</h3><p>${t("Julgamento.Texto", { nome })}</p>
        <button type="button" data-acao-julgamento="abrir" data-actor="${actor.uuid}"><i class="fa-solid fa-scale-balanced"></i> ${t("Julgamento.Rolar")}</button></div>`
    });
  } else if (motivo === "fatal") {
    await falar("aviso-ka", t("Ka.Fatal", { nome, n: ka - 1 }));
  }
  return { ok: true, restam: ka - 1 };
}
