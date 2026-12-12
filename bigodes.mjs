/**
 * BIGODES · Sistema para Foundry VTT
 * RPG de mesa de André «DParallax» Menari. Regras v0.8.
 */
import { REGRAS } from "./module/regras.mjs";
import * as Pesagem from "./module/pesagem.mjs";
import { GatoData, CriaturaData } from "./module/modelos.mjs";
import { FichaGato, FichaCriatura } from "./module/fichas.mjs";
import { SISTEMA, registrarConfiguracoes, planoAtual } from "./module/configuracoes.mjs";
import { pesarAtributo, pesarLivre, rolarCriatura, ativarCartao } from "./module/rolagem.mjs";
import { registrarBalanca, estadoDaBalanca } from "./module/balanca.mjs";

Hooks.once("init", () => {
  console.log(`Bigodes | Iniciando o sistema (regras v${REGRAS.versao})`);

  CONFIG.Actor.dataModels.gato = GatoData;
  CONFIG.Actor.dataModels.criatura = CriaturaData;
  CONFIG.Actor.trackableAttributes = {
    gato: { bar: ["ka"], value: ["ib", "apagamento"] },
    criatura: { bar: ["vigor"], value: ["dados"] }
  };

  const Config = foundry.applications.apps.DocumentSheetConfig;
  const FichaPadrao = foundry.appv1?.sheets?.ActorSheet ?? foundry.applications.sheets.ActorSheetV2;
  try { Config.unregisterSheet(Actor, "core", FichaPadrao); } catch (e) { /* nada a remover */ }
  Config.registerSheet(Actor, SISTEMA, FichaGato, { types: ["gato"], makeDefault: true, label: "Ficha do Gato" });
  Config.registerSheet(Actor, SISTEMA, FichaCriatura, { types: ["criatura"], makeDefault: true, label: "Ficha da Criatura" });

  registrarConfiguracoes();

  // API para macros e para o console.
  game.bigodes = {
    REGRAS,
    pesagem: Pesagem,
    pesar: pesarLivre,
    pesarAtributo,
    rolarCriatura,
    plano: planoAtual,
    balanca: estadoDaBalanca
  };
});

Hooks.once("ready", () => {
  registrarBalanca();
});

Hooks.on("renderChatMessageHTML", (message, html) => ativarCartao(message, html));
