/**
 * BIGODES · Fichas (ApplicationV2).
 */
import { REGRAS } from "./regras.mjs";
import { montarPool } from "./pesagem.mjs";
import { planoAtual } from "./configuracoes.mjs";
import { pesarAtributo, rolarCriatura } from "./rolagem.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;
const t = (k, d) => game.i18n.format(`BIGODES.${k}`, d ?? {});

/** Partes do corpo de cada atributo (a ficha anatômica). */
const CORPO = { neferu: "cauda e patas", sia: "orelhas e bigodes", nakht: "ombros e garras", rekh: "cabeça e olhos", akhu: "a sombra (Shut)" };

/* -------------------------------------------- */
/*  Ficha do gato                               */
/* -------------------------------------------- */

export class FichaGato extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["bigodes", "ficha", "ficha-gato"],
    position: { width: 760, height: 820 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      pesar: FichaGato.#pesar,
      marcarKa: FichaGato.#marcarKa,
      queimarKa: FichaGato.#queimarKa,
      marcarIb: FichaGato.#marcarIb,
      marcarApagamento: FichaGato.#marcarApagamento
    }
  };

  static PARTS = {
    ficha: { template: "systems/bigodes/templates/ficha-gato.hbs", scrollable: [".corpo"] }
  };

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const actor = this.document;
    const s = actor.system;
    const plano = planoAtual();
    const patrono = s.atributoPatrono;

    ctx.actor = actor;
    ctx.system = s;
    ctx.fields = s.schema.fields;
    ctx.editavel = this.isEditable;
    ctx.plano = plano;
    ctx.planoRotulo = t(`Plano.${plano}`);

    ctx.atributos = REGRAS.atributos.map(a => {
      const pontos = s.atributos[a].pontos;
      const ehPatrono = a === patrono;
      const ferida = (a === "neferu" && s.ferimentos.feridaNeferu) || (a === "nakht" && s.ferimentos.feridaNakht) ? 1 : 0;
      const pool = montarPool({ pontos, patrono: ehPatrono, plano, penalidade: s.ferimentos.arranhoes + ferida });
      return {
        chave: a,
        rotulo: t(`Atributo.${a}`),
        corpo: CORPO[a],
        pontos,
        dados: pool.dados,
        teto: pool.teto,
        patrono: ehPatrono,
        penalizado: pool.penalidade > 0,
        campo: `system.atributos.${a}.pontos`
      };
    });

    ctx.ka = Array.from({ length: s.ka.max }, (_, i) => ({ n: i + 1, viva: i < s.ka.value }));
    ctx.ib = Array.from({ length: REGRAS.ib.max - REGRAS.ib.min + 1 }, (_, i) => {
      const v = REGRAS.ib.max - i; // da esquerda (Maat, +4) para a direita (Isefet, -4)
      return { v, atual: v === s.ib, lado: v > 0 ? "maat" : v < 0 ? "isefet" : "centro", extremo: Math.abs(v) === REGRAS.ib.max };
    });
    ctx.apagamento = Array.from({ length: REGRAS.apagamento.caixas }, (_, i) => ({ n: i + 1, marcada: i < s.apagamento, nome: i + 1 === REGRAS.apagamento.borrao ? t("Apagamento.NomeBorrao") : i + 1 === REGRAS.apagamento.paginaEmBranco ? t("Apagamento.NomePagina") : "" }));

    ctx.pontosTotais = s.pontosTotais;
    ctx.avisos = s.avisos;
    ctx.juramento = s.juramento;
    ctx.opcoes = {
      patrono: { "": "—", bastet: t("Culto.bastet"), horus: t("Culto.horus"), sekhmet: t("Culto.sekhmet"), thoth: t("Culto.thoth"), anubis: t("Culto.anubis") },
      idade: { filhote: t("Idade.Filhote"), adulto: t("Idade.Adulto"), velho: t("Idade.Velho") },
      degrau: { 1: t("Degrau.1"), 2: t("Degrau.2"), 3: t("Degrau.3"), 4: t("Degrau.4") },
      forma: { "": "—", frase: t("Ren.Frase"), voto: t("Ren.Voto"), marca: t("Ren.Marca") }
    };
    return ctx;
  }

  static async #pesar(event, alvo) {
    await pesarAtributo(this.document, alvo.dataset.atributo, { rapido: event.shiftKey });
  }

  static async #marcarKa(event, alvo) {
    if (!this.isEditable) return;
    const n = Number(alvo.dataset.n);
    const atual = this.document.system.ka.value;
    await this.document.update({ "system.ka.value": n === atual ? n - 1 : n });
  }

  /** Golpe Fatal: queimar 1 Ka para ficar de pé. */
  static async #queimarKa() {
    if (!this.isEditable) return;
    const atual = this.document.system.ka.value;
    if (atual <= 0) return ui.notifications.warn(t("Aviso.SemKa"));
    await this.document.update({ "system.ka.value": atual - 1 });
    const nome = foundry.utils.escapeHTML(this.document.name);
    const texto = atual - 1 <= 0 ? t("Julgamento.Texto", { nome }) : t("Ka.Fatal", { nome, n: atual - 1 });
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this.document }),
      content: `<div class="bigodes ${atual - 1 <= 0 ? "aviso-julgamento" : "aviso-ka"}"><p>${texto}</p></div>`
    });
  }

  static async #marcarIb(event, alvo) {
    if (!this.isEditable) return;
    await this.document.update({ "system.ib": Number(alvo.dataset.v) });
  }

  static async #marcarApagamento(event, alvo) {
    if (!this.isEditable) return;
    const n = Number(alvo.dataset.n);
    const atual = this.document.system.apagamento;
    await this.document.update({ "system.apagamento": n === atual ? n - 1 : n });
  }
}

/* -------------------------------------------- */
/*  Ficha da criatura                           */
/* -------------------------------------------- */

export class FichaCriatura extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["bigodes", "ficha", "ficha-criatura"],
    position: { width: 560, height: 640 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rolar: FichaCriatura.#rolar
    }
  };

  static PARTS = {
    ficha: { template: "systems/bigodes/templates/ficha-criatura.hbs", scrollable: [".corpo"] }
  };

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const s = this.document.system;
    ctx.actor = this.document;
    ctx.system = s;
    ctx.editavel = this.isEditable;
    ctx.leitura = s.natureza === "isefet" ? t("Criatura.LeDuplicatas") : t("Criatura.LePares");
    ctx.opcoes = {
      natureza: { isefet: t("Natureza.isefet"), neutra: t("Natureza.neutra"), maat: t("Natureza.maat") },
      plano: { kemet: t("Plano.kemet"), duat: t("Plano.duat"), ambos: t("Plano.ambos") }
    };
    ctx.precisaFraqueza = s.natureza === "isefet" && s.dados >= 6 && !s.fraqueza.trim();
    return ctx;
  }

  static async #rolar() {
    await rolarCriatura(this.document);
  }
}
