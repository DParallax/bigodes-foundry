/**
 * BIGODES · Painel do Grande Escriba (F5) e o prato de Maat do bando.
 *
 * Tokens de Isefet: só o Grande Escriba gasta (menu de 1, 3 e 5).
 * Contrapesos: o prato é do bando; qualquer jogador pede o gasto, e o cliente
 * do Grande Escriba ativo executa (as configurações do mundo só ele escreve).
 */
import { REGRAS } from "./regras.mjs";
import { SISTEMA, planoAtual, numeroDeJogadores } from "./configuracoes.mjs";
import { limiteDoPote, conferirPote } from "./balanca.mjs";
import { limparSessao } from "./ka.mjs";

const { HandlebarsApplicationMixin, ApplicationV2, DialogV2 } = foundry.applications.api;
const t = (k, d) => game.i18n.format(`BIGODES.${k}`, d ?? {});
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const CANAL = `system.${SISTEMA}`;
const get = k => game.settings.get(SISTEMA, k);
const set = (k, v) => game.settings.set(SISTEMA, k, v);

/** Os efeitos de cada menu, por custo. */
export const MENUS = {
  isefet: {
    1: ["dadoCriatura", "complicacao"],
    3: ["vazamento", "talento", "relogio"],
    5: ["entrada"]
  },
  maat: {
    1: ["dadoAliado", "anular"],
    3: ["sobras", "atrasar", "apagamento"],
    5: ["pote", "aliado"]
  }
};

/* -------------------------------------------- */
/*  Gastar                                      */
/* -------------------------------------------- */

/** Pergunta qual efeito comprar. Devolve {custo, efeito, alvo} ou null. */
async function escolherEfeito(lado, total) {
  const linhas = Object.entries(MENUS[lado]).map(([custo, efeitos]) => efeitos.map(e =>
    `<label class="opcao ${Number(custo) > total ? "cara" : ""}"><input type="radio" name="efeito" value="${custo}:${e}" ${Number(custo) > total ? "disabled" : ""}>
      <strong>${custo}</strong> · ${t(`Menu.${lado}.${e}`)}</label>`).join("")).join("");
  const gatos = game.actors.filter(a => a.type === "gato" && a.system.apagamento > 0);
  const alvo = lado === "maat" && gatos.length
    ? `<div class="form-group"><label>${t("Menu.GatoApagamento")}</label><select name="alvo">${gatos.map(g => `<option value="${g.uuid}">${esc(g.name)} (${g.system.apagamento})</option>`).join("")}</select></div>` : "";
  return DialogV2.wait({
    window: { title: t(lado === "maat" ? "Painel.GastarMaat" : "Painel.GastarIsefet") },
    content: `<div class="bigodes janela-menu"><p>${t(lado === "maat" ? "Painel.TemMaat" : "Painel.TemIsefet", { n: total })}</p>${linhas}${alvo}</div>`,
    buttons: [{
      action: "gastar", label: t("Painel.Gastar"), default: true,
      callback: (ev, b) => {
        const v = b.form.elements.efeito?.value;
        if (!v) return null;
        const [custo, efeito] = v.split(":");
        return { custo: Number(custo), efeito, alvo: b.form.elements.alvo?.value ?? null };
      }
    }],
    rejectClose: false
  });
}

/** Executa um gasto. Só roda no cliente do Grande Escriba ativo. */
async function executarGasto({ lado, custo, efeito, alvo, userId }) {
  const chave = lado === "maat" ? "contrapesos" : "tokensIsefet";
  const total = get(chave);
  if (custo > total) return;
  if (!MENUS[lado][custo]?.includes(efeito)) return;
  await set(chave, total - custo);

  let extra = "";
  if (lado === "maat" && efeito === "pote") {
    await set("pote", Math.max(0, get("pote") - 5));
  }
  if (lado === "maat" && efeito === "apagamento" && alvo) {
    const gato = await fromUuid(alvo);
    if (gato?.type === "gato") {
      await gato.update({ "system.apagamento": Math.max(0, gato.system.apagamento - 1) });
      extra = ` (${esc(gato.name)})`;
    }
  }
  const quem = game.users.get(userId)?.name ?? "";
  await ChatMessage.create({
    content: `<div class="bigodes gasto gasto-${lado}"><h3>${t(lado === "maat" ? "Painel.PratoDeMaat" : "Painel.TokensIsefet")}</h3>
      <p>${t(lado === "maat" ? "Painel.GastoMaat" : "Painel.GastoIsefet", { quem: esc(quem), n: custo })}: <strong>${t(`Menu.${lado}.${efeito}`)}</strong>${extra}</p></div>`
  });
}

/** Gastar Contrapesos: qualquer jogador. */
export async function gastarContrapesos() {
  const total = get("contrapesos");
  if (total < 1) return ui.notifications.info(t("Aviso.SemContrapesos"));
  const e = await escolherEfeito("maat", total);
  if (!e) return;
  const pedido = { lado: "maat", ...e, userId: game.user.id };
  if (game.users.activeGM?.isSelf) return executarGasto(pedido);
  if (!game.users.activeGM) return ui.notifications.warn(t("Aviso.SemEscriba"));
  game.socket.emit(CANAL, { tipo: "gasto", pedido });
}

/** Gastar tokens de Isefet: só o Grande Escriba. */
export async function gastarTokens() {
  if (!game.user.isGM) return;
  const total = get("tokensIsefet");
  if (total < 1) return ui.notifications.info(t("Aviso.SemTokens"));
  const e = await escolherEfeito("isefet", total);
  if (e) await executarGasto({ lado: "isefet", ...e, userId: game.user.id });
}

export function registrarSocket() {
  game.socket.on(CANAL, msg => {
    if (msg?.tipo === "gasto" && game.users.activeGM?.isSelf) executarGasto(msg.pedido);
  });
}

/* -------------------------------------------- */
/*  O Painel                                    */
/* -------------------------------------------- */

export class PainelDoEscriba extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "bigodes-painel",
    classes: ["bigodes", "painel-escriba"],
    window: { title: "BIGODES.Painel.Titulo", icon: "fa-solid fa-scale-balanced", resizable: true },
    position: { width: 420, height: "auto" },
    actions: {
      plano: PainelDoEscriba.#plano,
      cincoDias: PainelDoEscriba.#cincoDias,
      mostrar: PainelDoEscriba.#mostrar,
      somar: PainelDoEscriba.#somar,
      gastarTokens: () => gastarTokens(),
      gastarMaat: () => gastarContrapesos(),
      novaSessao: PainelDoEscriba.#novaSessao,
      novaAventura: PainelDoEscriba.#novaAventura
    }
  };

  static PARTS = { painel: { template: "systems/bigodes/templates/painel.hbs" } };

  static abrir() {
    if (!game.user.isGM) return;
    const app = foundry.applications.instances.get("bigodes-painel") ?? new PainelDoEscriba();
    app.render({ force: true });
  }

  async _prepareContext() {
    const pote = get("pote"), limite = limiteDoPote();
    return {
      plano: planoAtual(),
      planoCena: !!canvas?.scene?.getFlag(SISTEMA, "plano"),
      kemet: planoAtual() === "kemet",
      cincoDias: get("cincoDias"),
      mostrarPote: get("mostrarPote"),
      pote, limite, jogadores: numeroDeJogadores(),
      porcento: Math.round(100 * pote / limite),
      tokens: get("tokensIsefet"),
      contrapesos: get("contrapesos"),
      menuIsefet: Object.entries(REGRAS.menuIsefet).map(([c, e]) => ({ c, e })),
      menuMaat: Object.entries(REGRAS.menuContrapesos).map(([c, e]) => ({ c, e }))
    };
  }

  _onFirstRender() {
    this._ouvinte = Hooks.on("bigodes.balancaMudou", () => this.render());
  }
  _onClose() {
    Hooks.off("bigodes.balancaMudou", this._ouvinte);
  }

  static async #plano(event, alvo) {
    const plano = alvo.dataset.plano;
    await set("plano", plano);
    // Se a cena fixou um plano, o botão também muda o da cena.
    if (canvas?.scene?.getFlag(SISTEMA, "plano")) await canvas.scene.setFlag(SISTEMA, "plano", plano);
    this.render();
  }
  static async #cincoDias() { await set("cincoDias", !get("cincoDias")); }
  static async #mostrar() { await set("mostrarPote", !get("mostrarPote")); }

  static async #somar(event, alvo) {
    const chave = alvo.dataset.chave, n = Number(alvo.dataset.n);
    await set(chave, Math.max(0, get(chave) + n));
    if (chave === "pote" && n > 0) await conferirPote();
  }

  /** Nova sessão: o Pote zera e todo gato recupera os usos de sessão (Dons, Nomes Ganhos, cartas). */
  static async #novaSessao() {
    const ok = await DialogV2.confirm({ window: { title: t("Painel.NovaSessao") }, content: `<p>${t("Painel.NovaSessaoPergunta")}</p>`, rejectClose: false });
    if (!ok) return;
    await set("pote", 0);
    for (const gato of game.actors.filter(a => a.type === "gato")) {
      const nomes = Object.fromEntries(Object.keys(gato.system.nomesGanhos).map(k => [`system.nomesGanhos.${k}.usado`, false]));
      await gato.update(nomes);
      await limparSessao(gato);
      const itens = gato.items.filter(i => i.system.usado).map(i => ({ _id: i.id, "system.usado": false }));
      if (itens.length) await gato.updateEmbeddedDocuments("Item", itens);
    }
    ui.notifications.info(t("Painel.SessaoComecou"));
  }

  /** Nova aventura: tokens e Contrapesos somem entre aventuras. */
  static async #novaAventura() {
    const ok = await DialogV2.confirm({ window: { title: t("Painel.NovaAventura") }, content: `<p>${t("Painel.NovaAventuraPergunta")}</p>`, rejectClose: false });
    if (!ok) return;
    await set("tokensIsefet", 0);
    await set("contrapesos", 0);
    await set("pote", 0);
  }
}
