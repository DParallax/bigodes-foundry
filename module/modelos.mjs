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
      nomesGanhos: new f.SchemaField(Object.fromEntries([1, 2, 3].map(n => [`n${n}`, new f.SchemaField({
        nome: texto(),
        feito: texto(),
        usado: new f.BooleanField({ initial: false })
      })]))),
      nomesEsquecidos: textoLongo(),
      carregados: new f.SchemaField(Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(n => [`c${n}`, new f.SchemaField({
        nome: texto(),
        riscado: new f.BooleanField({ initial: false })
      })]))),
      marcas: new f.SchemaField(Object.fromEntries([1, 2, 3].map(n => [`m${n}`, texto()]))),
      renDito: new f.BooleanField({ initial: false }),
      notas: textoLongo()
    };
  }

  /** Nomes Ganhos em uso, com o espaço de cada um. */
  get nomesEmUso() {
    return Object.entries(this.nomesGanhos).filter(([, n]) => n.nome.trim()).map(([chave, n]) => ({ chave, ...n }));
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
    return avisos.concat(this.avisosDoVerso);
  }

  /** Conferências do verso: Balança da Criação, cartas e rituais. */
  get avisosDoVerso() {
    const avisos = [];
    const itens = this.parent?.items;
    if (!itens) return avisos;
    const soma = tipo => itens.filter(i => i.type === tipo).reduce((s, i) => s + (i.system.pontos ?? 0), 0);
    const q = soma("qualidade"), d = soma("defeito");
    if (q !== d) avisos.push(`Balança da Criação: Qualidades somam ${q} e Defeitos somam ${d}; os dois lados devem ser iguais.`);
    if (q > 7 || d > 7) avisos.push("Balança da Criação: no máximo 7 pontos de cada lado.");
    const grandes = itens.filter(i => i.type === "defeito" && i.system.grande);
    if (grandes.length > 1) avisos.push("Sete-Inteiras e Sem-Balança não podem ser tomados juntos.");
    const conta = tipo => itens.filter(i => i.type === tipo).length;
    if (conta("bencao") > 3) avisos.push("Um gato carrega no máximo 3 Bênçãos.");
    if (conta("maldicao") > 2) avisos.push("A 3ª Maldição não pega: Ammit fica sabendo do seu nome.");
    const akhu = this.atributos.akhu.pontos;
    const extra = itens.some(i => i.type === "qualidade" && /kheri-heb/i.test(i.name)) ? 2 : 0;
    const rituais = itens.filter(i => i.type === "ritual");
    if (rituais.length > akhu + extra) avisos.push(`Rituais: o gato sabe ${akhu + extra} (pontos em Akhu${extra ? " + Kheri-heb" : ""}) e tem ${rituais.length}.`);
    if (rituais.some(r => r.system.circulo > akhu)) avisos.push(`Rituais: só até o Círculo ${akhu} (igual aos pontos em Akhu).`);
    for (const lugar of ["coleira", "boca"]) {
      if (itens.filter(i => i.type === "objeto" && i.system.lugar === lugar).length > 1) avisos.push(`Só cabe 1 item ${lugar === "coleira" ? "na coleira" : "na boca ou no pelo"}.`);
    }
    return avisos;
  }
}

/* -------------------------------------------- */
/*  Itens (cartas, Qualidades, Defeitos, rituais) */
/* -------------------------------------------- */

const efeito = () => ({ efeito: textoLongo() });
const uso = () => ({ usado: new f.BooleanField({ initial: false }) });

export class QualidadeData extends foundry.abstract.TypeDataModel {
  static defineSchema() { return { pontos: inteiro(1, { min: 1, max: 3 }), ...efeito() }; }
}
export class DefeitoData extends foundry.abstract.TypeDataModel {
  static defineSchema() { return { pontos: inteiro(1, { min: 1, max: 3 }), grande: new f.BooleanField({ initial: false }), ...efeito() }; }
}
export class BencaoData extends foundry.abstract.TypeDataModel {
  static defineSchema() { return { deus: texto(), frequencia: texto(), ...efeito(), ...uso() }; }
}
export class MaldicaoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      familia: new f.StringField({ required: true, initial: "tumba", choices: { tumba: "BIGODES.Familia.tumba", nome: "BIGODES.Familia.nome", corpo: "BIGODES.Familia.corpo", alma: "BIGODES.Familia.alma", lingua: "BIGODES.Familia.lingua" } }),
      ...efeito(),
      quebra: textoLongo()
    };
  }
}
export class ObjetoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      lugar: new f.StringField({ required: true, initial: "guardado", choices: { coleira: "BIGODES.Lugar.coleira", boca: "BIGODES.Lugar.boca", guardado: "BIGODES.Lugar.guardado" } }),
      ...efeito(), ...uso()
    };
  }
}
export class RitualData extends foundry.abstract.TypeDataModel {
  static defineSchema() { return { circulo: inteiro(1, { min: 1, max: 4 }), componente: texto(), ...efeito(), ...uso() }; }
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

/* -------------------------------------------- */
/*  Humano (PNJ) · regras v0.8 §15             */
/* -------------------------------------------- */

export const OFICIOS = Object.freeze({
  vila: ["padeira", "oleiro", "lavadeira", "pescador", "parteira", "cortador de pedra"],
  templo: ["aprendiz de escriba", "sacerdote wab", "cantora do templo", "intendente de celeiro", "embalsamador", "criança da casa do vizir"]
});

export class HumanoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      lugar: new f.BooleanField({ initial: false }),
      oficio: texto(),
      quer: textoLongo(),
      teme: textoLongo(),
      faria: textoLongo(),
      temperamento: new f.StringField({ required: true, initial: "cetico", choices: { cetico: "BIGODES.Humano.Cetico", devoto: "BIGODES.Humano.Devoto", desperto: "BIGODES.Humano.Desperto" } }),
      nomeDado: texto(),
      porque: textoLongo(),
      segredo: textoLongo(),
      perigo: textoLongo(),
      gato: texto(),
      notas: textoLongo()
    };
  }
}
