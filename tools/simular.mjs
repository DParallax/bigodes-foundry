/**
 * Confere o motor da Pesagem contra as probabilidades da Base (Seção 2).
 * Uso: node tools/simular.mjs [rodadas]
 */
import { lerGato, lerCriatura, rolar } from "../module/pesagem.mjs";

const N = Number(process.argv[2] ?? 200000);

function chance(dados, teste) {
  let ok = 0;
  for (let i = 0; i < N; i++) if (teste(rolar(dados))) ok++;
  return ok / N;
}
function media(dados, f) {
  let s = 0;
  for (let i = 0; i < N; i++) s += f(rolar(dados));
  return s / N;
}
const pct = x => (100 * x).toFixed(1) + "%";

const casos = [
  ["≥1 Equilíbrio, 3 dados", 3, d => lerGato(d).equilibrios >= 1, 0.42],
  ["≥1 Equilíbrio, 4 dados", 4, d => lerGato(d).equilibrios >= 1, 0.64],
  ["≥1 Equilíbrio, 5 dados", 5, d => lerGato(d).equilibrios >= 1, 0.80],
  ["≥1 Equilíbrio, 6 dados", 6, d => lerGato(d).equilibrios >= 1, 0.89],
  ["≥3 Equilíbrios, 7 dados", 7, d => lerGato(d).equilibrios >= 3, 0.16],
  ["≥3 Equilíbrios, 8 dados", 8, d => lerGato(d).equilibrios >= 3, 0.34],
  ["≥3 Equilíbrios, 9 dados", 9, d => lerGato(d).equilibrios >= 3, 0.52],
  ["≥4 (Místico), 8 dados", 8, d => lerGato(d).equilibrios >= 4, 0.027],
  ["≥4 (Místico), 9 dados", 9, d => lerGato(d).equilibrios >= 4, 0.116],
  ["Duplicata, 3 dados", 3, d => lerCriatura(d).sucessos >= 1, 0.44],
  ["Duplicata, 4 dados", 4, d => lerCriatura(d).sucessos >= 1, 0.72],
  ["Duplicata, 5 dados", 5, d => lerCriatura(d).sucessos >= 1, 0.91],
  ["Duplicata, 6 dados", 6, d => lerCriatura(d).sucessos >= 1, 0.98],
  ["Apagamento (2+ seis sem par), 5 dados", 5, d => lerGato(d).apagamento, 0.12]
];

let falhas = 0;
console.log(`Simulação com ${N} rolagens por linha\n`);
for (const [nome, n, f, base] of casos) {
  const p = chance(n, f);
  const ok = Math.abs(p - base) <= Math.max(0.015, base * 0.1);
  if (!ok) falhas++;
  console.log(`${ok ? "ok " : "!! "} ${nome.padEnd(40)} ${pct(p).padStart(7)}  (Base: ${pct(base)})`);
}
for (const [n, base] of [[5, 0.49], [8, 0.63]]) {
  const m = media(n, d => lerGato(d).seis);
  const ok = Math.abs(m - base) <= 0.05;
  if (!ok) falhas++;
  console.log(`${ok ? "ok " : "!! "} ${("6 sem par por rolagem, " + n + " dados").padEnd(40)} ${m.toFixed(2).padStart(7)}  (Base: ${base})`);
}
// Julgamento: 20 dados, Equilíbrios > sobras em ~66%.
{
  let venc = 0, eq = 0, sob = 0;
  for (let i = 0; i < N; i++) {
    const r = lerGato(rolar(20));
    eq += r.equilibrios; sob += r.sobras.length;
    if (r.equilibrios > r.sobras.length) venc++;
  }
  console.log(`\nJulgamento (20 dados): Equilíbrios ${(eq / N).toFixed(2)} × sobras ${(sob / N).toFixed(2)}; Equilíbrios > sobras em ${pct(venc / N)} (Base: ~6,95 × ~6,10; ~66%)`);
}
console.log(falhas ? `\n${falhas} linha(s) fora da Base.` : "\nTudo bate com a Base.");
process.exitCode = falhas ? 1 : 0;
