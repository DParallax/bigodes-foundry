/**
 * BIGODES · O Julgamento (regras v0.8 §23 e Base §4).
 * 20 dados fixos, 4 por atributo; pares de 7; Equilíbrios contra sobras;
 * sobras baixas (1–3) contra altas (4–6); o Ib desempata.
 * Cada Carregado (nome não riscado) re-rola uma sobra.
 * O cartão vai cego e só para o Grande Escriba; a mesa recebe só o aviso de que houve Julgamento.
 */
import { REGRAS } from "./regras.mjs";
import { lerGato } from "./pesagem.mjs";
import { SISTEMA } from "./configuracoes.mjs";

const t = (k, d) => game.i18n.format(`BIGODES.${k}`, d ?? {});
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const TOTAL = REGRAS.julgamento.dadosPorAtributo * REGRAS.atributos.length;

/** Leitura pura do Julgamento (testável fora do Foundry). */
export function lerJulgamento({ dados, ib = 0, renIncompleto = false }) {
  const l = lerGato(dados);
  const sobras = l.sobras.map(i => dados[i].v);
  const baixas = sobras.filter(v => v <= 3).length;
  const altas = sobras.length - baixas;
  const r = { equilibrios: l.equilibrios, sobras: sobras.length, baixas, altas, pares: l.pares, indicesSobras: l.sobras, empate: false };
  if (l.equilibrios > sobras.length) return { ...r, destino: "renasce", lembrancas: l.equilibrios - sobras.length };
  if (baixas > altas) return { ...r, destino: "ladoBom" };
  if (altas > baixas) return { ...r, destino: "isefet" };
  // Empate: o Ib desempata.
  const extremoMaat = ib >= REGRAS.ib.max;
  const extremoIsefet = ib <= REGRAS.ib.min;
  r.empate = true;
  if (extremoMaat && renIncompleto) return { ...r, destino: "equilibrio", motivo: "equilibrio" };
  if (extremoMaat) return { ...r, destino: "ladoBom", motivo: "extremoMaat" };
  if (renIncompleto) return { ...r, destino: "isefet", motivo: "renIncompleto" };
  if (extremoIsefet) return { ...r, destino: "isefet", motivo: "extremoIsefet" };
  if (ib > 0) return { ...r, destino: "ladoBom", motivo: "ibMaat" };
  if (ib < 0) return { ...r, destino: "isefet", motivo: "ibIsefet" };
  return { ...r, destino: "escriba", motivo: "ibCentro" };
}

/** Abre a janela e rola o Julgamento do gato. */
export async function rolarJulgamento(actor) {
  if (!actor || actor.type !== "gato") return;
  const s = actor.system;
  const carregados = Object.values(s.carregados).filter(c => c.nome?.trim() && !c.riscado).length;
  const escolha = await foundry.applications.api.DialogV2.wait({
    window: { title: t("Julgamento.Janela") },
    content: `<div class="bigodes janela-pesagem">
      <p class="resumo"><strong>${esc(actor.name)}</strong> · ${t("Julgamento.Resumo", { n: TOTAL })}</p>
      <p>${t("Julgamento.Ib", { ib: s.ib > 0 ? `+${s.ib}` : s.ib })} · ${t("Julgamento.Carregados", { n: carregados })}</p>
      <div class="form-group"><label>${t("Julgamento.RenIncompleto")}</label><input type="checkbox" name="ren" ${s.ren.inteiro?.trim() ? "" : "checked"}></div>
      <p class="dica">${t("Julgamento.RenDica")}</p>
    </div>`,
    buttons: [{ action: "rolar", label: t("Julgamento.Rolar"), default: true, callback: (ev, b) => ({ ren: b.form.elements.ren.checked }) }],
    rejectClose: false
  });
  if (!escolha) return;

  const roll = await new Roll(`${TOTAL}d6`).evaluate();
  const dados = roll.dice[0].results.map(r => ({ v: r.result }));
  const flags = {
    tipo: "julgamento", actorUuid: actor.uuid, dados,
    ib: s.ib, renIncompleto: escolha.ren,
    carregados, carregadosUsados: 0
  };
  // Só o Grande Escriba vê os dados e o destino; a mesa vê apenas que o Julgamento aconteceu.
  const speaker = ChatMessage.getSpeaker({ actor });
  await ChatMessage.create({
    speaker,
    content: `<div class="bigodes aviso-julgamento"><h3><i class="fa-solid fa-scale-balanced"></i> ${t("Julgamento.Titulo2")}</h3><p>${t("Julgamento.Realizado", { nome: esc(actor.name) })}</p></div>`
  });
  return ChatMessage.create({
    speaker,
    content: htmlDoJulgamento(flags),
    rolls: [roll],
    sound: CONFIG.sounds.dice,
    whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id),
    blind: true,
    flags: { [SISTEMA]: flags }
  });
}

function htmlDado(d, i, classe = "") {
  return `<span class="dado face-${d.v} ${classe} ${d.rerolado ? "rerolado" : ""}" data-indice="${i}">${d.v}</span>`;
}

export function htmlDoJulgamento(f) {
  const r = lerJulgamento(f);
  const pares = r.pares.map(([a, b]) => `<span class="par equilibrio">${htmlDado(f.dados[a], a)}${htmlDado(f.dados[b], b)}</span>`).join("");
  const sobras = r.indicesSobras.map(i => htmlDado(f.dados[i], i, `sobra ${f.dados[i].v <= 3 ? "baixa" : "alta"}`)).join("");
  const destino = t(`Julgamento.Destino.${r.destino}`, { n: r.lembrancas ?? 0 });
  const motivo = r.motivo ? `<p class="motivo">${t(`Julgamento.Motivo.${r.motivo}`)}</p>` : "";
  const restam = f.carregados - f.carregadosUsados;
  return `
  <div class="bigodes cartao-pesagem cartao-julgamento destino-${r.destino}">
    <header><h3><i class="fa-solid fa-scale-balanced"></i> ${t("Julgamento.Titulo2")}</h3></header>
    <div class="composicao">${t("Julgamento.Resumo", { n: TOTAL })}${f.renIncompleto ? ` · ${t("Julgamento.RenIncompletoCurto")}` : ""} · Ib ${f.ib > 0 ? `+${f.ib}` : f.ib}</div>
    <div class="mesa-de-dados">
      ${pares ? `<div class="pares">${pares}</div>` : ""}
      ${sobras ? `<div class="sobras">${sobras}</div>` : ""}
    </div>
    <div class="placar"><span><strong>${r.equilibrios}</strong> ${t("Cartao.Equilibrios")}</span> × <span><strong>${r.sobras}</strong> ${t("Julgamento.Sobras")}</span>
      <span class="baixas-altas">(${t("Julgamento.BaixasAltas", { b: r.baixas, a: r.altas })})</span></div>
    <div class="destino">${destino}</div>
    ${motivo}
    <div class="acoes">
      <button type="button" data-julg="carregado" ${restam > 0 ? "" : "disabled"} data-tooltip-direction="UP" data-tooltip="${t("Julgamento.CarregadoDica")}"><i class="fa-solid fa-feather"></i> ${t("Julgamento.Carregado", { n: restam })}</button>
      <button type="button" data-julg="pagina" data-gm data-tooltip-direction="UP" data-tooltip="${t("Julgamento.PaginaDica")}"><i class="fa-solid fa-scroll"></i> ${t("Julgamento.Pagina")}</button>
    </div>
    <p class="dica-selecao">${t("Julgamento.Selecione")}</p>
  </div>`;
}

/** Liga o cartão do Julgamento e o botão "Rolar o Julgamento" do aviso da sétima queima. */
export function ativarJulgamento(message, html) {
  html.querySelectorAll("[data-acao-julgamento]").forEach(btn => {
    const actor = fromUuidSync(btn.dataset.actor);
    if (!actor?.isOwner) return btn.remove();
    btn.addEventListener("click", ev => { ev.preventDefault(); rolarJulgamento(actor); });
  });

  if (message.getFlag(SISTEMA, "tipo") !== "julgamento") return;
  const cartao = html.querySelector(".cartao-julgamento");
  if (!cartao) return;
  // Os detalhes e os botões são só do Grande Escriba (a mensagem já vai cega para os jogadores).
  if (!game.user.isGM) {
    cartao.querySelectorAll(".acoes, .dica-selecao").forEach(el => el.remove());
    return;
  }
  cartao.querySelectorAll(".dado.sobra").forEach(el => el.addEventListener("click", ev => {
    ev.preventDefault();
    const ja = el.classList.contains("selecionado");
    cartao.querySelectorAll(".dado.selecionado").forEach(d => d.classList.remove("selecionado"));
    if (!ja) el.classList.add("selecionado");
  }));
  cartao.querySelectorAll("[data-julg]").forEach(btn => btn.addEventListener("click", async ev => {
    ev.preventDefault();
    btn.disabled = true;
    try {
      if (btn.dataset.julg === "pagina") return testarPagina();
      const sel = cartao.querySelector(".dado.selecionado");
      if (!sel) return ui.notifications.warn(t("Aviso.SelecioneSobra"));
      await rerolarPeloCarregado(message, Number(sel.dataset.indice));
    } finally { btn.disabled = false; }
  }));
}

async function rerolarPeloCarregado(message, indice) {
  const f = foundry.utils.deepClone(message.flags[SISTEMA]);
  if (f.carregadosUsados >= f.carregados) return ui.notifications.warn(t("Aviso.SemCarregados"));
  if (!lerJulgamento(f).indicesSobras.includes(indice)) return ui.notifications.warn(t("Aviso.SelecioneSobra"));
  const roll = await new Roll("1d6").evaluate();
  if (game.dice3d) await game.dice3d.showForRoll(roll, game.user, true);
  f.dados[indice] = { v: roll.total, rerolado: true };
  f.carregadosUsados += 1;
  await message.update({ content: htmlDoJulgamento(f), [`flags.${SISTEMA}`]: f });
}

/** Página Nova: no primeiro uso, o Grande Escriba rola 2d6; duplicata = a Página era falsa. */
async function testarPagina() {
  const roll = await new Roll("2d6").evaluate();
  const [a, b] = roll.dice[0].results.map(r => r.result);
  await roll.toMessage({
    flavor: `<div class="bigodes"><strong>${t("Julgamento.Pagina")}</strong>: ${a === b ? t("Julgamento.PaginaFalsa") : t("Julgamento.PaginaVale")}</div>`
  });
}
