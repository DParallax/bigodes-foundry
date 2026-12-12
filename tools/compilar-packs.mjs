// Compila packs/_fonte/<pack> (JSON) em packs/<pack> (LevelDB), o formato que o Foundry lê.
// Uso: node tools/compilar-packs.mjs <caminho do foundryvtt-cli> [pasta-base]
import fs from "node:fs";
import path from "node:path";
const [cli, base = "packs"] = process.argv.slice(2);
const { compilePack } = await import(path.resolve(cli, "index.mjs"));
const fonte = path.join(base, "_fonte");
for (const pack of fs.readdirSync(fonte)) {
  const destino = path.join(base, pack);
  fs.rmSync(destino, { recursive: true, force: true });
  await compilePack(path.join(fonte, pack), destino, { log: false });
  console.log("compilado:", destino);
}
