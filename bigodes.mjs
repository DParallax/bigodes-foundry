/**
 * BIGODES · Sistema para Foundry VTT
 * RPG de mesa de André «DParallax» Menari. Regras v0.8.
 */
import { REGRAS } from "./module/regras.mjs";
import * as Pesagem from "./module/pesagem.mjs";
import { GatoData, CriaturaData, HumanoData, QualidadeData, DefeitoData, BencaoData, MaldicaoData, ObjetoData, RitualData } from "./module/modelos.mjs";
import { FichaGato, FichaCriatura, FichaHumano, FichaItem } from "./module/fichas.mjs";
import { SISTEMA, registrarConfiguracoes, planoAtual, aplicarTema } from "./module/configuracoes.mjs";
import { pesarAtributo, pesarLivre, rolarCriatura, ativarCartao } from "./module/rolagem.mjs";
import { registrarBalanca, estadoDaBalanca } from "./module/balanca.mjs";
import { ativarFatal } from "./module/combate.mjs";
import { ativarJulgamento, rolarJulgamento } from "./module/julgamento.mjs";
import { PainelDoEscriba, gastarContrapesos, gastarTokens, registrarSocket } from "./module/painel.mjs";
import { montarVaso } from "./module/vaso.mjs";

Hooks.once("init", () => {
  console.log(`Bigodes | Iniciando o sistema (regras v${REGRAS.versao})`);

  CONFIG.Actor.dataModels.gato = GatoData;
  CONFIG.Actor.dataModels.criatura = CriaturaData;
  CONFIG.Actor.dataModels.humano = HumanoData;
  Object.assign(CONFIG.Item.dataModels, {
    qualidade: QualidadeData, defeito: DefeitoData, bencao: BencaoData,
    maldicao: MaldicaoData, objeto: ObjetoData, ritual: RitualData
  });
  CONFIG.Actor.trackableAttributes = {
    gato: { bar: ["ka"], value: ["ib", "apagamento"] },
    criatura: { bar: ["vigor"], value: ["dados"] }
  };

  const Config = foundry.applications.apps.DocumentSheetConfig;
  const FichaPadrao = foundry.appv1?.sheets?.ActorSheet ?? foundry.applications.sheets.ActorSheetV2;
  try { Config.unregisterSheet(Actor, "core", FichaPadrao); } catch (e) { /* nada a remover */ }
  Config.registerSheet(Actor, SISTEMA, FichaGato, { types: ["gato"], makeDefault: true, label: "Ficha do Gato" });
  Config.registerSheet(Actor, SISTEMA, FichaCriatura, { types: ["criatura"], makeDefault: true, label: "Ficha da Criatura" });
  Config.registerSheet(Actor, SISTEMA, FichaHumano, { types: ["humano"], makeDefault: true, label: "Ficha do Humano" });

  const FichaItemPadrao = foundry.appv1?.sheets?.ItemSheet ?? foundry.applications.sheets.ItemSheetV2;
  try { Config.unregisterSheet(Item, "core", FichaItemPadrao); } catch (e) { /* nada a remover */ }
  Config.registerSheet(Item, SISTEMA, FichaItem, { makeDefault: true, label: "Ficha do Bigodes" });

  const carregar = foundry.applications.handlebars?.loadTemplates ?? globalThis.loadTemplates;
  carregar(["systems/bigodes/templates/item-linha.hbs"]);

  registrarConfiguracoes();
  aplicarTema(game.settings.get(SISTEMA, "tema"));

  // API para macros e para o console.
  game.bigodes = {
    REGRAS,
    pesagem: Pesagem,
    pesar: pesarLivre,
    pesarAtributo,
    rolarCriatura,
    plano: planoAtual,
    balanca: estadoDaBalanca,
    julgamento: rolarJulgamento,
    painel: () => PainelDoEscriba.abrir(),
    gastarContrapesos,
    gastarTokens
  };
});

Hooks.once("ready", () => {
  registrarBalanca();
  registrarSocket();
  montarVaso();
  aplicarTema(game.settings.get(SISTEMA, "tema"));
});

Hooks.on("renderChatMessageHTML", (message, html) => {
  ativarCartao(message, html);
  ativarFatal(message, html);
  ativarJulgamento(message, html);
});

// Tema: a imagem da pausa (por exemplo, o logo da balança) vem das configurações do mundo.
function trocarPausa(app, html) {
  const src = game.settings.get(SISTEMA, "imagemPausa");
  if (!src || !document.body.classList.contains("bigodes-tema")) return;
  const raiz = html instanceof HTMLElement ? html : html?.[0];
  const img = raiz?.querySelector("img");
  if (img) { img.src = src; img.classList.add("bigodes-pausa"); }
}
Hooks.on("renderGamePause", trocarPausa);
Hooks.on("renderPause", trocarPausa);
