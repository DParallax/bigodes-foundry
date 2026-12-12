/**
 * BIGODES · Modelos de dados (Actor: gato e criatura).
 */
import { REGRAS } from "./regras.mjs";

const f = foundry.data.fields;

const inteiro = (initial = 0, extra = {}) => new f.NumberField({ required: true, nullable: false, integer: true, initial, ...extra });
const texto = () => new f.StringField({ required: true, blank: true, initial: "" });
const textoLongo = () => new f.StringField({ required: true, blank: true, initial: "" });

/* -------------------------------------------- */
/*  Gato                                        */
/* -------------------------------------------- */

export class GatoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const atributo = () => new f.SchemaField({
      pontos: inteiro(0, { min: 0, max: REGRAS.pontos.patronoJuramento })
    });
    return {
      nomeDoGato: texto(),
      ren: new f.SchemaField({
        curto: texto(),
        inteiro: texto(),
        forma: new f.StringField({ required: true, blank: true, initial: "", choices: { "": "—", frase: "BIGODES.Ren.Frase", voto: "BIGODES.Ren.Voto", marca: "BIGODES.Ren.Marca" } })
      }),
      idade: new f.StringField({ required: true, initial: "adulto", choices: { filhote: "BIGODES.Idade.Filhote", adulto: "BIGODES.Idade.Adulto", velho: "BIGODES.Idade.Velho" } }),
      atributos: new f.SchemaField(Object.fromEntries(REGRAS.atributos.map(a => [a, atributo()]))),
      ka: new f.SchemaField({
        value: inteiro(REGRAS.ka.max, { min: 0, max: REGRAS.ka.max }),
        max: inteiro(REGRAS.ka.max, { min: 1, max: REGRAS.ka.max })
      }),
      ib: inteiro(0, { min: REGRAS.ib.min, max: REGRAS.ib.max }),
      apagamento: inteiro(0, { min: 0, max: REGRAS.apagamento.caixas }),
      ferimentos: new f.SchemaField({
        arranhoes: inteiro(0, { min: 0, max: 9 }),
        feridaNeferu: new f.BooleanField({ initial: false }),
        feridaNakht: new f.BooleanField({ initial: false })
      }),
      culto: new f.SchemaField({
        patrono: new f.StringField({ required: true, blank: true, initial: "", choices: { "": "—", bastet: "BIGODES.Culto.bastet", horus: "BIGODES.Culto.horus", sekhmet: "BIGODES.Culto.sekhmet", thoth: "BIGODES.Culto.thoth", anubis: "BIGODES.Culto.anubis" } }),
        degrau: inteiro(1, { min: 1, max: 4 }),
        voto: textoLongo(),
        tabu: textoLongo(),
        dom: textoLongo(),
        interditos: textoLongo()
      }),
      humano: new f.SchemaField({
        nome: texto(),
        oficio: texto(),
        descricao: textoLongo()
      }),
      notas: textoLongo()
    };
  }

  /** Atributo do patrono, ou null. */
  get atributoPatrono() {
    return REGRAS.cultos[this.culto.patrono]?.atributo ?? null;
  }

  get pontosTotais() {
    return REGRAS.atributos.reduce((s, a) => s + this.atributos[a].pontos, 0);
  }

  get juramento() {
    const p = this.atributoPatrono;
    return !!p && this.atributos[p].pontos >= REGRAS.pontos.patronoJuramento;
  }

  /** Conferência da ficha (criação e máximos). Devolve uma lista de avisos. */
  get avisos() {
    const avisos = [];
    const p = this.atributoPatrono;
    const pontosCriacao = { filhote: 8, adulto: 10, velho: 12 }[this.idade] ?? REGRAS.pontos.criacao;
    if (!p) avisos.push("Escolha o culto: o patrono define o atributo maior.");
    if (this.pontosTotais < pontosCriacao) avisos.push(`Faltam ${pontosCriacao - this.pontosTotais} ponto(s) para os ${pontosCriacao} da criação.`);
    if (p) {
      const vp = this.atributos[p].pontos;
      for (const a of REGRAS.atributos) {
        if (a === p) continue;
        const v = this.atributos[a].pontos;
        if (v >= vp) avisos.push(`O patrono deve ser sempre o maior: ${a} (${v}) iguala ou passa ${p} (${vp}).`);
        const max = this.juramento ? REGRAS.pontos.demaisMaxAposJuramento : REGRAS.pontos.demaisMax;
        if (v > max) avisos.push(`${a} passa do máximo de ${max} pontos.`);
      }
      if (vp >= REGRAS.pontos.patronoJuramento) {
        const todosEm4 = REGRAS.atributos.filter(a => a !== p).every(a => this.atributos[a].pontos >= REGRAS.pontos.demaisMax);
        if (!todosEm4) avisos.push("O Ponto do Juramento só vem com todos os outros atributos em 4.");
      }
    } else {
      for (const a of REGRAS.atributos) if (this.atributos[a].pontos > REGRAS.pontos.patronoMax) avisos.push(`${a} passa do máximo.`);
    }
    return avisos;
  }
}

/* -------------------------------------------- */
/*  Criatura                                    */
/* -------------------------------------------- */

export class CriaturaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      natureza: new f.StringField({ required: true, initial: "isefet", choices: { isefet: "BIGODES.Natureza.isefet", neutra: "BIGODES.Natureza.neutra", maat: "BIGODES.Natureza.maat" } }),
      plano: new f.StringField({ required: true, initial: "kemet", choices: { kemet: "BIGODES.Plano.kemet", duat: "BIGODES.Plano.duat", ambos: "BIGODES.Plano.ambos" } }),
      dados: inteiro(4, { min: 1, max: 12 }),
      vigor: new f.SchemaField({
        value: inteiro(1, { min: 0 }),
        max: inteiro(1, { min: 1 })
      }),
      pilar: texto(),
      talento: textoLongo(),
      fraqueza: textoLongo(),
      notas: textoLongo()
    };
  }
}
