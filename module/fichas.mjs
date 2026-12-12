/**
 * BIGODES · Fichas (ApplicationV2).
 */
import { REGRAS } from "./regras.mjs";
import { montarPool } from "./pesagem.mjs";
import { planoAtual } from "./configuracoes.mjs";
import { pesarAtributo, rolarCriatura } from "./rolagem.mjs";
import { OFICIOS } from "./modelos.mjs";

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
      marcarApagamento: FichaGato.#marcarApagamento,
      aba: FichaGato.#aba,
      criarItem: FichaGato.#criarItem,
      editarItem: FichaGato.#editarItem,
      apagarItem: FichaGato.#apagarItem,
      alternarUso: FichaGato.#alternarUso,
      novaSessao: FichaGato.#novaSessao
    }
  };

  /** Aba aberta (frente ou verso); fica guardada enquanto a ficha existir. */
  _aba = "frente";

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

    ctx.abaFrente = this._aba === "frente";
    ctx.abaVerso = this._aba === "verso";

    // Verso
    const itens = actor.items.contents.sort((a, b) => (a.sort - b.sort) || a.name.localeCompare(b.name));
    const doTipo = tipo => itens.filter(i => i.type === tipo).map(i => ({
      id: i.id, nome: i.name, img: i.img, sys: i.system,
      resumo: (i.system.efeito ?? "").replace(/<[^>]+>/g, "").slice(0, 140)
    }));
    ctx.listas = [
      { tipo: "qualidade", rotulo: t("Verso.Qualidades"), itens: doTipo("qualidade"), pontos: true },
      { tipo: "defeito", rotulo: t("Verso.Defeitos"), itens: doTipo("defeito"), pontos: true },
      { tipo: "bencao", rotulo: t("Verso.Bencaos"), itens: doTipo("bencao"), uso: true, limite: 3 },
      { tipo: "maldicao", rotulo: t("Verso.Maldicoes"), itens: doTipo("maldicao"), limite: 2, isefet: true },
      { tipo: "ritual", rotulo: t("Verso.Rituais"), itens: doTipo("ritual"), uso: true, limite: s.atributos.akhu.pontos }
    ];
    const objetos = doTipo("objeto");
    ctx.coleira = objetos.filter(o => o.sys.lugar === "coleira");
    ctx.boca = objetos.filter(o => o.sys.lugar === "boca");
    ctx.guardados = objetos.filter(o => o.sys.lugar === "guardado");
    ctx.balanca = {
      q: itens.filter(i => i.type === "qualidade").reduce((a, i) => a + i.system.pontos, 0),
      d: itens.filter(i => i.type === "defeito").reduce((a, i) => a + i.system.pontos, 0)
    };
    ctx.nomes = Object.entries(s.nomesGanhos).map(([chave, n], i) => ({ chave, n: i + 1, ...n }));
    ctx.carregados = Object.entries(s.carregados).map(([chave, c], i) => ({ chave, n: i + 1, ...c }));
    ctx.marcas = Object.entries(s.marcas).map(([chave, m], i) => ({ chave, n: i + 1, texto: m }));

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

  static #aba(event, alvo) {
    this._aba = alvo.dataset.aba;
    this.render();
  }

  static async #criarItem(event, alvo) {
    if (!this.isEditable) return;
    const tipo = alvo.dataset.tipo;
    const dados = { name: t(`NovoItem.${tipo}`), type: tipo };
    if (alvo.dataset.lugar) dados.system = { lugar: alvo.dataset.lugar };
    const [item] = await this.document.createEmbeddedDocuments("Item", [dados]);
    item?.sheet.render(true);
  }

  static #editarItem(event, alvo) {
    this.document.items.get(alvo.closest("[data-item-id]").dataset.itemId)?.sheet.render(true);
  }

  static async #apagarItem(event, alvo) {
    if (!this.isEditable) return;
    const item = this.document.items.get(alvo.closest("[data-item-id]").dataset.itemId);
    if (!item) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: t("Verso.Apagar") },
      content: `<p>${t("Verso.ApagarPergunta", { nome: foundry.utils.escapeHTML(item.name) })}</p>`,
      rejectClose: false
    });
    if (ok) await item.delete();
  }

  static async #alternarUso(event, alvo) {
    if (!this.isEditable) return;
    const item = this.document.items.get(alvo.closest("[data-item-id]").dataset.itemId);
    if (item) await item.update({ "system.usado": !item.system.usado });
  }

  /** Começo de sessão: libera Nomes Ganhos, Bênçãos, rituais e itens marcados como usados. */
  static async #novaSessao() {
    if (!this.isEditable) return;
    const atualizar = Object.fromEntries(Object.keys(this.document.system.nomesGanhos).map(k => [`system.nomesGanhos.${k}.usado`, false]));
    await this.document.update(atualizar);
    const itens = this.document.items.filter(i => i.system.usado).map(i => ({ _id: i.id, "system.usado": false }));
    if (itens.length) await this.document.updateEmbeddedDocuments("Item", itens);
    ui.notifications.info(t("Verso.SessaoNova", { nome: this.document.name }));
  }

  static async #marcarApagamento(event, alvo) {
    if (!this.isEditable) return;
    const n = Number(alvo.dataset.n);
    const atual = this.document.system.apagamento;
    await this.document.update({ "system.apagamento": n === atual ? n - 1 : n });
  }
}

/* -------------------------------------------- */
/*  Ficha de item (cartas, Qualidades, rituais) */
/* -------------------------------------------- */

const { ItemSheetV2 } = foundry.applications.sheets;

export class FichaItem extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["bigodes", "ficha", "ficha-item"],
    position: { width: 480, height: 460 },
    window: { resizable: true },
    form: { submitOnChange: true }
  };

  static PARTS = {
    ficha: { template: "systems/bigodes/templates/ficha-item.hbs", scrollable: [".corpo"] }
  };

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const item = this.document;
    ctx.item = item;
    ctx.system = item.system;
    ctx.tipo = item.type;
    ctx.tipoRotulo = game.i18n.localize(`TYPES.Item.${item.type}`);
    ctx.editavel = this.isEditable;
    ctx.e = Object.fromEntries(["qualidade", "defeito", "bencao", "maldicao", "objeto", "ritual"].map(k => [k, item.type === k]));
    ctx.opcoes = {
      familia: { tumba: t("Familia.tumba"), nome: t("Familia.nome"), corpo: t("Familia.corpo"), alma: t("Familia.alma"), lingua: t("Familia.lingua") },
      lugar: { coleira: t("Lugar.coleira"), boca: t("Lugar.boca"), guardado: t("Lugar.guardado") },
      circulo: { 1: "1", 2: "2", 3: "3", 4: "4" },
      pontos: { 1: "1", 2: "2", 3: "3" }
    };
    return ctx;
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

/* -------------------------------------------- */
/*  Humano (PNJ)                                */
/* -------------------------------------------- */

export class FichaHumano extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["bigodes", "ficha", "ficha-humano"],
    position: { width: 560, height: 680 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      sortearOficio: FichaHumano.#sortearOficio
    }
  };

  static PARTS = {
    ficha: { template: "systems/bigodes/templates/ficha-humano.hbs", scrollable: [".corpo"] }
  };

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const s = this.document.system;
    ctx.actor = this.document;
    ctx.system = s;
    ctx.editavel = this.isEditable;
    ctx.opcoes = {
      temperamento: { cetico: t("Humano.Cetico"), devoto: t("Humano.Devoto"), desperto: t("Humano.Desperto") }
    };
    ctx.rotulo = k => t(`Humano.${s.lugar ? "Lugar" : "Pessoa"}.${k}`);
    ctx.r = Object.fromEntries(["Quer", "Teme", "Faria", "NomeDado", "Segredo", "Perigo"].map(k => [k, ctx.rotulo(k)]));
    ctx.avisoDesperto = s.temperamento === "desperto";
    return ctx;
  }

  /** Rola 1d6 duas vezes: coluna (1–3 vila, 4–6 templo e palácio) e linha. */
  static async #sortearOficio() {
    const roll = await new Roll("2d6").evaluate();
    const [coluna, linha] = roll.dice[0].results.map(r => r.result);
    const lista = coluna <= 3 ? OFICIOS.vila : OFICIOS.templo;
    const oficio = lista[linha - 1];
    await this.document.update({ "system.oficio": oficio });
    await roll.toMessage({
      speaker: ChatMessage.getSpeaker({ actor: this.document }),
      flavor: t("Humano.OficioSorteado", { coluna, linha, oficio })
    }, { rollMode: game.settings.get("core", "rollMode") });
  }
}
