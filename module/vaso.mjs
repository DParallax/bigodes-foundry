/**
 * BIGODES · O Pote de Isefet à vista de todos (F5).
 * Um vaso no canto da tela que enche de vermelho a cada 6 sem par,
 * racha em 50% e em 80% do limite e quebra na Hora da Serpente.
 * Os jogadores veem o vaso, não o número (a não ser que o Grande Escriba mostre).
 * Arraste o vaso para mudar de lugar; a posição fica guardada neste navegador.
 *
 * A arte definitiva do vaso sai de um lote do Ateliê; até lá, o desenho é este SVG.
 */
import { SISTEMA } from "./configuracoes.mjs";
import { limiteDoPote } from "./balanca.mjs";
import { gastarContrapesos, PainelDoEscriba } from "./painel.mjs";

const t = (k, d) => game.i18n.format(`BIGODES.${k}`, d ?? {});
const POSICAO = "bigodes.vaso.posicao";
let el = null;

// Silhueta de um vaso de boca larga, em 100 × 140.
const CORPO = "M34 8 H66 V14 C66 20 60 22 60 28 C80 36 90 56 88 82 C86 108 72 126 58 132 H42 C28 126 14 108 12 82 C10 56 20 36 40 28 C40 22 34 20 34 14 Z";
const RACHA1 = "M70 40 L64 54 L70 62 L62 76";
const RACHA2 = "M26 70 L36 80 L30 92 L40 104 M58 96 L66 108 L60 118";

function svg() {
  return `
  <svg viewBox="0 0 100 140" class="desenho" aria-hidden="true">
    <defs><clipPath id="bigodes-vaso-clip"><path d="${CORPO}"/></clipPath></defs>
    <path class="fundo" d="${CORPO}"/>
    <g clip-path="url(#bigodes-vaso-clip)"><rect class="liquido" x="0" y="140" width="100" height="140"/></g>
    <path class="racha r1" d="${RACHA1}"/>
    <path class="racha r2" d="${RACHA2}"/>
    <path class="contorno" d="${CORPO}"/>
    <path class="faixa" d="M22 48 H78 M15 96 H85"/>
  </svg>`;
}

export function montarVaso() {
  if (el) return;
  el = document.createElement("div");
  el.id = "bigodes-vaso";
  el.className = "bigodes";
  el.innerHTML = `
    <div class="vaso" data-tooltip="${t("Vaso.Dica")}">${svg()}<span class="numero"></span></div>
    <div class="botoes">
      <button type="button" class="maat" data-vaso="maat" data-tooltip="${t("Vaso.MaatDica")}"><i class="fa-solid fa-feather"></i> <span class="contrapesos"></span></button>
      ${game.user.isGM ? `<button type="button" data-vaso="painel" data-tooltip="${t("Painel.Titulo")}"><i class="fa-solid fa-scale-balanced"></i></button>` : ""}
    </div>`;
  document.body.append(el);

  const pos = JSON.parse(localStorage.getItem(POSICAO) ?? "null");
  if (pos) Object.assign(el.style, { left: `${pos.x}px`, top: `${pos.y}px`, right: "auto", bottom: "auto" });

  el.querySelector("[data-vaso='maat']").addEventListener("click", () => gastarContrapesos());
  el.querySelector("[data-vaso='painel']")?.addEventListener("click", () => PainelDoEscriba.abrir());
  arrastavel(el, el.querySelector(".vaso"));

  Hooks.on("bigodes.balancaMudou", atualizarVaso);
  Hooks.on("createChatMessage", m => { if (m.getFlag(SISTEMA, "tipo") === "hora") quebrar(); });
  atualizarVaso();
}

export function atualizarVaso() {
  if (!el) return;
  el.hidden = !game.settings.get(SISTEMA, "vaso");
  const pote = game.settings.get(SISTEMA, "pote");
  const limite = limiteDoPote();
  const fracao = Math.clamp(pote / limite, 0, 1);
  el.querySelector(".liquido").setAttribute("y", String(140 - 132 * fracao));
  el.classList.toggle("racha-1", fracao >= 0.5);
  el.classList.toggle("racha-2", fracao >= 0.8);
  const mostrar = game.user.isGM || game.settings.get(SISTEMA, "mostrarPote");
  el.querySelector(".numero").textContent = mostrar ? `${pote}/${limite}` : "";
  el.querySelector(".contrapesos").textContent = game.settings.get(SISTEMA, "contrapesos");
}

function quebrar() {
  if (!el) return;
  el.classList.add("quebrando");
  setTimeout(() => { el?.classList.remove("quebrando"); atualizarVaso(); }, 3500);
}

function arrastavel(caixa, alca) {
  let inicio = null;
  alca.addEventListener("pointerdown", ev => {
    if (ev.button !== 0) return;
    const r = caixa.getBoundingClientRect();
    inicio = { dx: ev.clientX - r.left, dy: ev.clientY - r.top, moveu: false };
    alca.setPointerCapture(ev.pointerId);
  });
  alca.addEventListener("pointermove", ev => {
    if (!inicio) return;
    inicio.moveu = true;
    const x = Math.clamp(ev.clientX - inicio.dx, 0, window.innerWidth - caixa.offsetWidth);
    const y = Math.clamp(ev.clientY - inicio.dy, 0, window.innerHeight - caixa.offsetHeight);
    Object.assign(caixa.style, { left: `${x}px`, top: `${y}px`, right: "auto", bottom: "auto" });
  });
  alca.addEventListener("pointerup", () => {
    if (inicio?.moveu) {
      const r = caixa.getBoundingClientRect();
      localStorage.setItem(POSICAO, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) }));
    }
    inicio = null;
  });
}
