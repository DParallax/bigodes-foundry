/**
 * BIGODES · Configurações do mundo (estado da balança).
 * Só o Grande Escriba escreve nelas; as rolagens dos jogadores são contadas
 * pelo cliente do Grande Escriba ativo (ver balanca.mjs).
 */
export const SISTEMA = "bigodes";

export function registrarConfiguracoes() {
  const reg = (chave, dados) => game.settings.register(SISTEMA, chave, { scope: "world", config: true, ...dados });

  reg("plano", {
    name: "BIGODES.Config.Plano", hint: "BIGODES.Config.PlanoDica",
    type: String, choices: { kemet: "BIGODES.Plano.kemet", duat: "BIGODES.Plano.duat" }, default: "kemet"
  });
  reg("jogadores", {
    name: "BIGODES.Config.Jogadores", hint: "BIGODES.Config.JogadoresDica",
    type: Number, default: 0, range: { min: 0, max: 12, step: 1 }
  });
  reg("pote", { name: "BIGODES.Config.Pote", hint: "BIGODES.Config.PoteDica", type: Number, default: 0 });
  reg("tokensIsefet", { name: "BIGODES.Config.Tokens", hint: "BIGODES.Config.TokensDica", type: Number, default: 0 });
  reg("contrapesos", { name: "BIGODES.Config.Contrapesos", hint: "BIGODES.Config.ContrapesosDica", type: Number, default: 0 });
}

/** Plano em vigor: a cena pode fixar o seu (flags.bigodes.plano); se não, vale o do mundo. */
export function planoAtual() {
  return canvas?.scene?.getFlag(SISTEMA, "plano") || game.settings.get(SISTEMA, "plano");
}

/** Número de jogadores para o limite do Pote: o ajuste do mundo, ou os jogadores cadastrados. */
export function numeroDeJogadores() {
  const n = game.settings.get(SISTEMA, "jogadores");
  if (n > 0) return n;
  return Math.max(1, game.users.filter(u => !u.isGM).length);
}
