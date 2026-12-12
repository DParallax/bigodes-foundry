/**
 * BIGODES · Combate: alvos, ferimentos, Vigor, golpe Fatal e testes opostos.
 */
import { SISTEMA } from "./configuracoes.mjs";

const t = (k, d) => game.i18n.format(`BIGODES.${k}`, d ?? {});
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Os alvos marcados pelo usuário no momento da rolagem. */
export function alvosAtuais() {
  return Array.from(game.user.targets ?? []).filter(tk => tk.actor).map(tk => ({
    uuid: tk.actor.uuid,
    nome: tk.name,
    tipo: tk.actor.type
  }));
}

/** Ferimento pelo número de sucessos inimigos. */
export function ferimentoPorSucessos(n) {
  if (n >= 3) return "fatal";
  if (n === 2) return "ferida";
  if (n === 1) return "arranhao";
  return null;
}

/** Sucessos de uma leitura: duplicatas (Isefet) ou Equilíbrios. */
export function sucessosDe(dados, leitura) {
  return dados.modo === "criatura" ? leitura.sucessos : leitura.equilibrios;
}

/* -------------------------------------------- */
/*  O bloco de alvos no cartão                  */
/* -------------------------------------------- */

export function htmlDosAlvos(dados, leitura) {
  const alvos = dados.alvos ?? [];
  if (!alvos.length) return "";
  const n = sucessosDe(dados, leitura);
  const ehGato = dados.modo === "gato";
  const linhas = alvos.map((a, i) => {
    const feito = dados.aplicado?.[i];
    let botao = "";
    if (ehGato && a.tipo === "criatura") {
      botao = n > 0 ? `<button type="button" data-acao-gm="vigor" data-alvo="${i}" ${feito ? "disabled" : ""}>${t("Combate.TirarVigor", { n })}</button>` : "";
    } else if (!ehGato && a.tipo === "gato") {
      const f = ferimentoPorSucessos(n);
      botao = f ? `<button type="button" data-acao-gm="ferir" data-alvo="${i}" ${feito ? "disabled" : ""}>${t("Combate.Aplicar", { ferimento: t(`Ferimento.${f}`) })}</button>` : "";
    }
    return `<li><span class="alvo">${esc(a.nome)}</span>${botao}${feito ? `<span class="feito">${t("Combate.Aplicado")}</span>` : ""}</li>`;
  }).join("");
  return `<div class="alvos" data-gm><h4>${t("Combate.Alvos")}</h4><ul>${linhas}</ul></div>
    <div class="disputa" data-gm><button type="button" data-acao-gm="disputa" data-tooltip-direction="UP" data-tooltip="${t("Combate.DisputaDica")}"><i class="fa-solid fa-scale-balanced"></i> ${t("Combate.Disputa")}</button></div>`;
}

/** Botão de disputa mesmo sem alvos. */
export function htmlDaDisputa(dados) {
  if (dados.alvos?.length) return "";
  return `<div class="disputa" data-gm><button type="button" data-acao-gm="disputa" data-tooltip-direction="UP" data-tooltip="${t("Combate.DisputaDica")}"><i class="fa-solid fa-scale-balanced"></i> ${t("Combate.Disputa")}</button></div>`;
}

/* -------------------------------------------- */
/*  Ações do Grande Escriba                     */
/* -------------------------------------------- */

/**
 * @param {ChatMessage} message
 * @param {string} acao      vigor | ferir | disputa
 * @param {number} indice    alvo
 * @param {Function} ler     lê os dados da mensagem
 * @param {Function} redesenhar  devolve o HTML do cartão
 */
export async function acaoDoEscriba(message, acao, indice, ler, redesenhar) {
  if (!game.user.isGM) return;
  const dados = foundry.utils.deepClone(message.flags[SISTEMA]);
  const leitura = ler(dados);
  const n = sucessosDe(dados, leitura);

  if (acao === "disputa") return disputa(message, ler);

  const alvo = dados.alvos?.[indice];
  if (!alvo || dados.aplicado?.[indice]) return;
  const actor = await fromUuid(alvo.uuid);
  if (!actor) return ui.notifications.warn(t("Aviso.AlvoSumiu"));

  if (acao === "vigor") await tirarVigor(actor, n);
  if (acao === "ferir") {
    const ok = await ferir(actor, ferimentoPorSucessos(n));
    if (!ok) return;
  }
  dados.aplicado = { ...(dados.aplicado ?? {}), [indice]: true };
  await message.update({ content: redesenhar(dados), [`flags.${SISTEMA}.aplicado`]: dados.aplicado });
}

async function tirarVigor(actor, n) {
  const antes = actor.system.vigor.value;
  const depois = Math.max(0, antes - n);
  await actor.update({ "system.vigor.value": depois });
  if (depois === 0) {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="bigodes aviso-vigor"><p>${t("Combate.Derrotada", { nome: esc(actor.name) })}</p></div>`
    });
  }
}

/** Aplica um ferimento num gato. Devolve false se o Grande Escriba desistiu. */
export async function ferir(actor, ferimento) {
  const s = actor.system;
  const nome = esc(actor.name);
  if (ferimento === "arranhao") {
    await actor.update({ "system.ferimentos.arranhoes": s.ferimentos.arranhoes + 1 });
    return aviso(actor, t("Combate.Arranhao", { nome }));
  }
  if (ferimento === "ferida") {
    const livres = ["neferu", "nakht"].filter(a => !s.ferimentos[a === "neferu" ? "feridaNeferu" : "feridaNakht"]);
    if (!livres.length) {
      // Duas Feridas já abertas: a terceira não tem onde cair. Fica com o Grande Escriba.
      return aviso(actor, t("Combate.SemLugarParaFerida", { nome }));
    }
    let onde = livres[0];
    if (livres.length === 2) {
      onde = await foundry.applications.api.DialogV2.wait({
        window: { title: t("Combate.OndeFerida") },
        content: `<p>${t("Combate.OndeFeridaTexto", { nome })}</p>`,
        buttons: livres.map((a, i) => ({ action: a, label: t(`Atributo.${a}`), default: i === 0 })),
        rejectClose: false
      });
      if (!onde) return false;
    }
    await actor.update({ [`system.ferimentos.${onde === "neferu" ? "feridaNeferu" : "feridaNakht"}`]: true });
    return aviso(actor, t("Combate.Ferida", { nome, atributo: t(`Atributo.${onde}`) }));
  }
  if (ferimento === "fatal") {
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="bigodes aviso-fatal"><h3>${t("Combate.FatalTitulo")}</h3><p>${t("Combate.FatalTexto", { nome })}</p>
        <button type="button" data-acao-fatal="queimar">${'<i class="fa-solid fa-ankh"></i>'} ${t("Combate.QueimarKa")}</button></div>`,
      flags: { [SISTEMA]: { tipo: "fatal", actorUuid: actor.uuid } }
    });
    return true;
  }
  return false;
}

async function aviso(actor, texto) {
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content: `<div class="bigodes aviso-ferimento"><p>${texto}</p></div>` });
  return true;
}

/** O botão do golpe Fatal: só quem controla o gato pode queimar o Ka. */
export function ativarFatal(message, html) {
  if (message.getFlag(SISTEMA, "tipo") !== "fatal") return;
  const btn = html.querySelector("[data-acao-fatal]");
  if (!btn) return;
  const uuid = message.getFlag(SISTEMA, "actorUuid");
  const actor = fromUuidSync(uuid);
  if (!actor?.isOwner) { btn.remove(); return; }
  btn.addEventListener("click", async ev => {
    ev.preventDefault();
    btn.disabled = true;
    const ka = actor.system.ka.value;
    if (ka <= 0) return ui.notifications.warn(t("Aviso.SemKa"));
    await actor.update({ "system.ka.value": ka - 1 });
    const nome = esc(actor.name);
    const julgamento = ka - 1 <= 0;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: julgamento
        ? `<div class="bigodes aviso-julgamento"><h3>${t("Julgamento.Titulo")}</h3><p>${t("Julgamento.Texto", { nome })}</p></div>`
        : `<div class="bigodes aviso-ka"><p>${t("Ka.Fatal", { nome, n: ka - 1 })}</p></div>`
    });
  });
}

/* -------------------------------------------- */
/*  Testes opostos                              */
/* -------------------------------------------- */

/** Compara esta rolagem com a Pesagem anterior de outro personagem. */
async function disputa(message, ler) {
  const msgs = game.messages.contents;
  const i = msgs.findIndex(m => m.id === message.id);
  const minha = message.flags[SISTEMA];
  const outra = msgs.slice(0, i).reverse().find(m =>
    m.flags?.[SISTEMA]?.tipo === "pesagem" && m.flags[SISTEMA].actorUuid !== minha.actorUuid);
  if (!outra) return ui.notifications.warn(t("Aviso.SemDisputa"));

  const lado = m => {
    const d = m.flags[SISTEMA];
    const l = ler(d);
    return { nome: m.speaker.alias ?? m.alias ?? "?", n: sucessosDe(d, l), extremo: d.modo === "criatura" ? 0 : l.extremo };
  };
  const a = lado(outra), b = lado(message);
  let vencedor = null, motivo = "";
  if (a.n !== b.n) { vencedor = a.n > b.n ? a : b; motivo = t("Combate.MaisSucessos"); }
  else if (a.extremo !== b.extremo) { vencedor = a.extremo > b.extremo ? a : b; motivo = t("Combate.ParMaisExtremo"); }

  await ChatMessage.create({
    content: `<div class="bigodes cartao-disputa"><h3><i class="fa-solid fa-scale-balanced"></i> ${t("Combate.Disputa")}</h3>
      <p>${esc(a.nome)}: <strong>${a.n}</strong> · ${esc(b.nome)}: <strong>${b.n}</strong></p>
      <p class="veredito">${vencedor ? t("Combate.Vence", { nome: esc(vencedor.nome), motivo }) : t("Combate.Empate")}</p></div>`
  });
}
