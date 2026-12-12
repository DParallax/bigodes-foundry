/**
 * BIGODES · A Pesagem no Foundry: rolar, mostrar o cartão no chat e mexer nos dados
 * (virar com Ka, ajustar ±1, re-rolar).
 */
import { REGRAS } from "./regras.mjs";
import { montarPool, lerGato, lerCriatura, grau, oposta } from "./pesagem.mjs";
import { SISTEMA, planoAtual } from "./configuracoes.mjs";
import { alvosAtuais, htmlDosAlvos, htmlDaDisputa, acaoDoEscriba } from "./combate.mjs";

const t = (k, d) => game.i18n.format(`BIGODES.${k}`, d ?? {});
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/* -------------------------------------------- */
/*  Rolar                                       */
/* -------------------------------------------- */

/** Rola d6 de verdade no Foundry (aparece no Dice So Nice, se houver). */
async function rolarD6(n) {
  const roll = await new Roll(`${n}d6`).evaluate();
  const valores = roll.dice[0].results.map(r => ({ v: r.result }));
  return { roll, valores };
}

async function mostrar3D(roll) {
  if (game.dice3d) await game.dice3d.showForRoll(roll, game.user, true);
}

/**
 * Pesagem de um atributo do gato.
 * @param {Actor} actor
 * @param {string} atributo
 * @param {{rapido?:boolean}} opcoes  rapido = sem a janela (Shift+clique)
 */
export async function pesarAtributo(actor, atributo, { rapido = false } = {}) {
  const s = actor.system;
  const plano = planoAtual();
  const patrono = s.atributoPatrono === atributo;
  const pontos = s.atributos[atributo].pontos;
  const ferida = (atributo === "neferu" && s.ferimentos.feridaNeferu) || (atributo === "nakht" && s.ferimentos.feridaNakht) ? 1 : 0;
  const arranhoes = s.ferimentos.arranhoes;

  let escolha = { dificuldade: "normal", bonus: 0, formaDuat: plano === "duat", nome: "" };
  if (!rapido) {
    escolha = await janelaDaPesagem({ actor, atributo, plano, pontos, patrono, arranhoes, ferida, nomes: s.nomesEmUso.filter(n => !n.usado) });
    if (!escolha) return null;
  }
  const nomeGanho = escolha.nome ? s.nomesGanhos[escolha.nome] : null;
  if (nomeGanho) escolha.bonus = 1;

  const pool = montarPool({ pontos, patrono, plano, formaDuat: escolha.formaDuat, bonus: escolha.bonus, penalidade: arranhoes + ferida });
  const { roll, valores } = await rolarD6(pool.dados);

  // O Arranhão vale só para o próximo teste; o Nome Ganho, 1×/sessão.
  const mudancas = {};
  if (arranhoes > 0) mudancas["system.ferimentos.arranhoes"] = 0;
  if (nomeGanho) mudancas[`system.nomesGanhos.${escolha.nome}.usado`] = true;
  if (Object.keys(mudancas).length) await actor.update(mudancas);

  const dados = {
    tipo: "pesagem", modo: "gato", versao: REGRAS.versao,
    actorUuid: actor.uuid,
    atributo, patrono, plano,
    rotulo: t(`Atributo.${atributo}`),
    dificuldade: escolha.dificuldade,
    pool: { ...pool, pontos, arranhoes, ferida, nomeGanho: nomeGanho?.nome ?? null },
    dados: valores,
    kaUsado: false,
    alvos: alvosAtuais()
  };
  return criarMensagem(actor, roll, dados);
}

/** Rolagem de criatura: pool fixo. Isefet conta duplicatas; neutras e de Maat buscam pares de 7. */
export async function rolarCriatura(actor, { dados: n } = {}) {
  const s = actor.system;
  const total = n ?? s.dados;
  const { roll, valores } = await rolarD6(total);
  const dados = {
    tipo: "pesagem", modo: s.natureza === "isefet" ? "criatura" : "criaturaPar",
    actorUuid: actor.uuid,
    rotulo: t(`Natureza.${s.natureza}`),
    natureza: s.natureza,
    pool: { dados: total },
    dados: valores,
    kaUsado: true,
    alvos: alvosAtuais()
  };
  return criarMensagem(actor, roll, dados);
}

/** Pesagem livre, para macros: game.bigodes.pesar(5). */
export async function pesarLivre(n, { dificuldade = "normal" } = {}) {
  const { roll, valores } = await rolarD6(n);
  const actor = game.user.character ?? null;
  const dados = {
    tipo: "pesagem", modo: "gato",
    actorUuid: actor?.uuid ?? null,
    rotulo: t("Cartao.Livre"), dificuldade, plano: planoAtual(),
    pool: { dados: n }, dados: valores, kaUsado: false
  };
  return criarMensagem(actor, roll, dados);
}

async function criarMensagem(actor, roll, dados) {
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content: htmlDoCartao(dados),
    rolls: [roll],
    sound: CONFIG.sounds.dice,
    flags: { [SISTEMA]: dados }
  });
}

/* -------------------------------------------- */
/*  A janela antes de rolar                     */
/* -------------------------------------------- */

async function janelaDaPesagem({ actor, atributo, plano, pontos, patrono, arranhoes, ferida, nomes = [] }) {
  const difs = ["normal", "dificil", "divina", "mistico"]
    .map(d => `<option value="${d}">${t(`Grau.${d}`)} (${REGRAS.dificuldades[d]})</option>`).join("");
  const pen = [];
  if (arranhoes) pen.push(t("Janela.Arranhao", { n: arranhoes }));
  if (ferida) pen.push(t("Janela.Ferida"));
  const content = `
    <div class="bigodes janela-pesagem">
      <p class="resumo"><strong>${esc(actor.name)}</strong> · ${t(`Atributo.${atributo}`)} ${pontos} ${patrono ? '<i class="fa-solid fa-ankh"></i>' : ""} · ${t(`Plano.${plano}`)}</p>
      <div class="form-group"><label>${t("Janela.Dificuldade")}</label><select name="dificuldade">${difs}</select></div>
      <div class="form-group"><label>${t("Janela.Bonus")}</label><input type="checkbox" name="bonus"></div>
      ${nomes.length ? `<div class="form-group"><label>${t("Janela.NomeGanho")}</label><select name="nome"><option value="">—</option>${nomes.map(n => `<option value="${n.chave}">${esc(n.nome)}${n.feito ? ` (${esc(n.feito)})` : ""}</option>`).join("")}</select></div><p class="dica">${t("Janela.NomeGanhoDica")}</p>` : ""}
      ${plano === "duat" ? `<div class="form-group"><label>${t("Janela.FormaDuat")}</label><input type="checkbox" name="formaDuat" checked></div>` : ""}
      ${pen.length ? `<p class="penalidades">${pen.join(" · ")}</p>` : ""}
    </div>`;
  return foundry.applications.api.DialogV2.wait({
    window: { title: t("Janela.Titulo") },
    content,
    buttons: [{
      action: "rolar", label: t("Janela.Rolar"), default: true,
      callback: (event, button) => {
        const el = button.form.elements;
        return {
          dificuldade: el.dificuldade.value,
          bonus: el.bonus.checked ? 1 : 0,
          formaDuat: el.formaDuat ? el.formaDuat.checked : false,
          nome: el.nome ? el.nome.value : ""
        };
      }
    }],
    rejectClose: false
  });
}

/* -------------------------------------------- */
/*  O cartão no chat                            */
/* -------------------------------------------- */

export function lerMensagem(dados) {
  return dados.modo === "criatura" ? lerCriatura(dados.dados) : lerGato(dados.dados);
}

function htmlDado(d, i, classe = "") {
  const marcas = [d.escolhido ? "escolhido" : "", d.virado ? "virado" : ""].filter(Boolean).join(" ");
  const titulo = [d.escolhido ? t("Cartao.Escolhido") : "", d.virado ? t("Cartao.Virado") : ""].filter(Boolean).join(" · ");
  return `<span class="dado face-${d.v} ${classe} ${marcas}" data-indice="${i}" ${titulo ? `data-tooltip="${esc(titulo)}"` : ""}>${d.v}</span>`;
}

export function htmlDoCartao(dados) {
  const l = lerMensagem(dados);
  const ehGato = dados.modo === "gato";
  const ehCriatura = dados.modo === "criatura";

  const pares = l.pares.map(([a, b]) =>
    `<span class="par ${ehCriatura ? "duplicata" : "equilibrio"}">${htmlDado(dados.dados[a], a)}${htmlDado(dados.dados[b], b)}</span>`).join("");
  const sobras = l.sobras.map(i => {
    const d = dados.dados[i];
    let c = "sobra";
    if (ehGato && !d.escolhido && d.v === 6) c += " isefet";
    if (ehGato && !d.escolhido && d.v === 1) c += " maat";
    return htmlDado(d, i, c);
  }).join("");

  // Resultado
  let resultado;
  if (ehCriatura) {
    resultado = `<div class="resultado criatura"><span class="numero">${l.sucessos}</span> ${t(l.sucessos === 1 ? "Cartao.Sucesso" : "Cartao.Sucessos")}</div>`;
  } else {
    const g = grau(l.equilibrios);
    const pedido = dados.dificuldade ? REGRAS.dificuldades[dados.dificuldade] : null;
    let veredito = "";
    if (pedido && ehGato) {
      const ok = l.equilibrios >= pedido;
      veredito = `<span class="veredito ${ok ? "ok" : "falhou"}">${t("Grau." + dados.dificuldade)}: ${t(ok ? "Cartao.Passou" : "Cartao.NaoPassou")}</span>`;
    }
    resultado = `<div class="resultado ${g}"><span class="numero">${l.equilibrios}</span> ${t(l.equilibrios === 1 ? "Cartao.Equilibrio" : "Cartao.Equilibrios")}`
      + (l.equilibrios ? ` · <span class="grau">${t("Grau." + g)}</span>` : "")
      + `${veredito}</div>`;
  }

  // Consequências (só gatos)
  const cons = [];
  if (ehGato) {
    if (l.seis) cons.push(`<li class="isefet">${t(l.seis === 1 ? "Cartao.Token" : "Cartao.Tokens", { n: l.seis })}</li>`);
    if (l.uns) cons.push(`<li class="maat">${t(l.uns === 1 ? "Cartao.Contrapeso" : "Cartao.Contrapesos", { n: l.uns })}</li>`);
    if (l.apagamento) cons.push(`<li class="isefet">${t("Cartao.Apagamento")}</li>`);
  }

  // Composição do pool
  const p = dados.pool ?? {};
  let composicao = `${p.dados} ${t("Cartao.Dados")}`;
  if (ehGato && p.base !== undefined) {
    const partes = [p.pontos !== undefined ? `2 + ${p.pontos} ${t("Cartao.Pontos")}` : `${p.base}`];
    if (p.duat) partes.push(`+${p.duat} ${t("Cartao.Duat")}`);
    if (p.bonus) partes.push(p.nomeGanho ? `+1 ${t("Cartao.NomeGanho")} «${esc(p.nomeGanho)}»` : `+${p.bonus} ${t("Cartao.Bonus")}`);
    if (p.cortados) partes.push(`${t("Cartao.Teto")} ${p.teto}`);
    if (p.arranhoes) partes.push(`−${p.arranhoes} ${t("Cartao.Arranhao")}`);
    if (p.ferida) partes.push(`−1 ${t("Cartao.Ferida")}`);
    composicao = `${partes.join(" ")} = ${p.dados} ${t("Cartao.Dados")}`;
  }

  const acoes = ehGato ? `
    <div class="acoes">
      <button type="button" data-tooltip-direction="UP" data-acao="virar" ${dados.kaUsado ? "disabled" : ""} data-tooltip="${t("Cartao.VirarDica")}"><i class="fa-solid fa-ankh"></i> ${t("Cartao.Virar")}</button>
      <button type="button" data-tooltip-direction="UP" data-acao="menos" data-tooltip="${t("Cartao.AjustarDica")}">−1</button>
      <button type="button" data-tooltip-direction="UP" data-acao="mais" data-tooltip="${t("Cartao.AjustarDica")}">+1</button>
      <button type="button" data-tooltip-direction="UP" data-acao="rerolarDado" data-tooltip="${t("Cartao.RerolarDadoDica")}">↻ ${t("Cartao.RerolarDado")}</button>
      <button type="button" data-tooltip-direction="UP" data-acao="rerolarSobras" data-tooltip="${t("Cartao.RerolarSobrasDica")}">↻ ${t("Cartao.RerolarSobras")}</button>
    </div>
    <p class="dica-selecao">${t("Cartao.Selecione")}</p>` : "";

  const plano = dados.plano ? `<span class="plano ${dados.plano}">${t("Plano." + dados.plano)}</span>` : "";

  return `
  <div class="bigodes cartao-pesagem modo-${dados.modo}">
    <header><h3>${ehGato ? t("Cartao.Titulo") : t("Cartao.TituloCriatura")} · ${esc(dados.rotulo)}${dados.patrono ? ' <i class="fa-solid fa-ankh"></i>' : ""}</h3>${plano}</header>
    <div class="composicao">${composicao}</div>
    <div class="mesa-de-dados">
      ${pares ? `<div class="pares">${pares}</div>` : ""}
      ${sobras ? `<div class="sobras">${sobras}</div>` : ""}
    </div>
    ${resultado}
    ${cons.length ? `<ul class="consequencias">${cons.join("")}</ul>` : ""}
    ${htmlDosAlvos(dados, l)}${htmlDaDisputa(dados)}
    ${acoes}
  </div>`;
}

/* -------------------------------------------- */
/*  Mexer nos dados depois de rolar             */
/* -------------------------------------------- */

export function ativarCartao(message, html) {
  const dados = message.getFlag(SISTEMA, "tipo") === "pesagem" ? message.flags[SISTEMA] : null;
  if (!dados) return;
  const cartao = html.querySelector(".cartao-pesagem");
  if (!cartao) return;

  // O que é do Grande Escriba (aplicar ferimento, tirar Vigor, disputa) só ele vê.
  if (!game.user.isGM) cartao.querySelectorAll("[data-gm]").forEach(el => el.remove());
  else cartao.querySelectorAll("[data-acao-gm]").forEach(btn => btn.addEventListener("click", async ev => {
    ev.preventDefault();
    btn.disabled = true;
    try {
      await acaoDoEscriba(message, btn.dataset.acaoGm, Number(btn.dataset.alvo), lerMensagem, htmlDoCartao);
    } finally { btn.disabled = false; }
  }));

  if (!message.isOwner) {
    cartao.querySelector(".acoes")?.remove();
    cartao.querySelector(".dica-selecao")?.remove();
    return;
  }

  cartao.querySelectorAll(".dado").forEach(el => el.addEventListener("click", ev => {
    ev.preventDefault();
    const ja = el.classList.contains("selecionado");
    cartao.querySelectorAll(".dado.selecionado").forEach(d => d.classList.remove("selecionado"));
    if (!ja) el.classList.add("selecionado");
  }));

  cartao.querySelectorAll("[data-acao]").forEach(btn => btn.addEventListener("click", async ev => {
    ev.preventDefault();
    const sel = cartao.querySelector(".dado.selecionado");
    const indice = sel ? Number(sel.dataset.indice) : null;
    try {
      btn.disabled = true;
      await acaoNoCartao(message, btn.dataset.acao, indice);
    } finally {
      btn.disabled = false;
    }
  }));
}

async function acaoNoCartao(message, acao, indice) {
  const dados = foundry.utils.deepClone(message.flags[SISTEMA]);
  const precisaDado = ["virar", "menos", "mais", "rerolarDado"].includes(acao);
  if (precisaDado && (indice === null || !dados.dados[indice])) {
    return ui.notifications.warn(t("Aviso.SelecioneDado"));
  }
  const d = dados.dados[indice];
  let rodape = null;

  switch (acao) {
    case "virar": {
      if (dados.kaUsado) return ui.notifications.warn(t("Aviso.KaJaUsado"));
      const actor = dados.actorUuid ? await fromUuid(dados.actorUuid) : null;
      if (!actor || actor.type !== "gato") return ui.notifications.warn(t("Aviso.SemGato"));
      if (!actor.isOwner) return ui.notifications.warn(t("Aviso.SemPermissao"));
      const ka = actor.system.ka.value;
      if (ka <= 0) return ui.notifications.warn(t("Aviso.SemKa"));
      d.v = oposta(d.v);
      d.virado = true;
      dados.kaUsado = true;
      await actor.update({ "system.ka.value": ka - 1 });
      if (ka - 1 <= 0) rodape = "julgamento";
      break;
    }
    case "menos":
    case "mais": {
      const nv = Math.clamp(d.v + (acao === "mais" ? 1 : -1), 1, 6);
      if (nv === d.v) return;
      d.v = nv;
      d.escolhido = true;
      break;
    }
    case "rerolarDado": {
      const { roll, valores } = await rolarD6(1);
      await mostrar3D(roll);
      dados.dados[indice] = valores[0];
      break;
    }
    case "rerolarSobras": {
      const l = lerMensagem(dados);
      const alvo = l.sobras.filter(i => !dados.dados[i].escolhido);
      if (!alvo.length) return ui.notifications.info(t("Aviso.SemSobras"));
      const { roll, valores } = await rolarD6(alvo.length);
      await mostrar3D(roll);
      alvo.forEach((i, k) => { dados.dados[i] = valores[k]; });
      break;
    }
    default: return;
  }

  await message.update({ content: htmlDoCartao(dados), [`flags.${SISTEMA}`]: dados });
  if (rodape === "julgamento") {
    const actor = await fromUuid(dados.actorUuid);
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="bigodes aviso-julgamento"><h3>${t("Julgamento.Titulo")}</h3><p>${t("Julgamento.Texto", { nome: esc(actor.name) })}</p></div>`
    });
  }
}
