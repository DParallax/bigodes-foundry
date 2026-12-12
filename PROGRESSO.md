# PROGRESSO · Bigodes no Foundry VTT

Leia isto antes de qualquer etapa. Plano completo: "Bigodes Digital — Plano de Escopo" (Claude Doc, 12/11/2026).
Regras: `claude/00_BASE_BIGODES.md` e `sistema/regras_v08.md`, no projeto Bigodes.

## Estado

| Etapa | Situação |
|---|---|
| F0 · Preparação | feita em 12/12: manifesto, arquivo de regras, sistema instalável. Falta: Base atualizada (VTT reaberto) |
| F1 · A Pesagem | feita e testada pelo André em 12/12 (Forge): pares, sobras, Contrapesos, tokens, Apagamento e Hora da Serpente conferidos. 0.1.2: ankh como ícone, dicas acima dos botões, pool "2 + pontos" |
| F2 · Ficha, frente | adiantada em 12/12: ficha do gato com atributos, Ka, Ib, Apagamento, Culto, Humano. Falta revisão visual |
| F3 · Ficha, verso | feita em 12/12 (0.2.0): abas Frente/Verso; Nomes Ganhos (3, com "usado" e invocação na janela da Pesagem), Nomes Esquecidos, coleira e boca, Qualidades, Defeitos, Bênçãos, Maldições e rituais como Items arrastáveis; Marcas (3) e Carregados (7, com riscado); botão Nova sessão; conferência da Balança da Criação e dos limites. Testada pelo André em 12/12 |
| F4 · Criaturas e Humanos | feita em 12/12 (0.3.0): alvos guardados na rolagem; no cartão da criatura o Grande Escriba aplica Arranhão / Ferida (escolhe Neferu ou Nakht) / golpe Fatal no gato-alvo; no Fatal, o dono do gato recebe o botão Queimar 1 Ka; no cartão do gato, −Equilíbrios no Vigor da criatura-alvo (aviso de derrota em 0); botão Disputar (teste oposto contra a Pesagem anterior de outro personagem, empate pelo par mais extremo); Humano como PNJ (ofício sorteado na tabela, três linhas, temperamento, nome dado, segredo, fio de perigo; variante lugar). **Falta o teste do André** (Ratos de Bronze × Tuya) |
| F5 · Painel e Pote | a fazer: painel do Grande Escriba, vaso do Pote à vista dos jogadores (racha em 50% e 80%) |
| F6 · Julgamento e Dons | a fazer |
| F7 · Mesa de teste | a fazer |
| F8 · Tema do Bigodes | pedido do André em 12/12, depois do teste atual: o Foundry inteiro com a cara do Bigodes (paleta oficial, títulos sans-serif em caixa-alta, barra lateral, chat, tela de entrada e pausa) usando as imagens que já existem (ilustrações do livro, Fastplay, arte dos mapas). Apep nunca como animal |

## Compêndios

- **No sistema (público):** Qualidades e Defeitos, 35 + 34, gerados de `sistema/qualidades_e_defeitos.md` com as correções da v0.8 (`tools/gerar-qualidades.py`, depois `node tools/compilar-packs.mjs <foundryvtt-cli>`).
- **Fora do repositório público:** os três baralhos (Bênçãos, Maldições, Itens) ficam no módulo privado **Bigodes: Pacote VTT** (`bigodes-pacote-vtt`), entregue em zip. Fonte e gerador em `/mnt/project-files/foundry/pacote-vtt/` no projeto. Decisão do André em 12/12: cartas são conteúdo pago e não entram no repo público.

## Decisões técnicas

- **Versões:** `compatibility.minimum` 13, `verified` 14. Só ApplicationV2 e TypeDataModel; nada de AppV1.
- **Hospedagem:** o André usa The Forge. Repositório público desde 12/12. Instalação por manifesto: `https://raw.githubusercontent.com/DParallax/bigodes-foundry/main/system.json`.
- **Publicar versão:** subir `version` no `system.json`, rodar `tools/empacotar.sh` (gera `dist/bigodes-<versão>.zip` e acerta o `download`), commitar e dar push no `main`. Esta sessão não pode criar releases do GitHub, por isso o zip mora em `dist/`.
- **Uma regra, um lugar:** `module/regras.mjs`. O motor (`module/pesagem.mjs`) não depende do Foundry e serve também ao rolador gratuito.
- **Quem conta a balança:** o cliente do Grande Escriba ativo (`module/balanca.mjs`), por diferença, a cada rolagem criada ou alterada. Estado em configurações do mundo: `pote`, `tokensIsefet`, `contrapesos`, `plano`, `jogadores`.
- **Plano:** configuração do mundo; uma cena pode fixar o seu com `flags.bigodes.plano` (a interface para isso vem na F5).
- **Idioma:** o Forge roda em inglês por padrão, e o Foundry só carrega o arquivo do idioma escolhido (mais o inglês, como reserva). Por isso `lang/pt-BR.json` também está registrado como `en` (correção da 0.1.1).
- **Grade:** 1 quadrado = 1/2 côvado (decisão de 19/11, mapas da Primeira Noite).

## Leituras de regra que pedem confirmação do André

1. **Duplicatas de criatura:** cada dado entra em uma duplicata só (três 4 = 1 sucesso). Bate com as probabilidades da Base, que só olham "ao menos 1".
2. **Ordem do pool:** o teto corta primeiro e as penalidades (Arranhão, Ferida) vêm depois, para sempre morderem. Mínimo de 1 dado.
3. **Dado escolhido e pares:** quando há escolha, o dado escolhido entra no par e o natural fica como sobra (e fala pela balança).
4. **Arranhões somam:** dois Arranhões tiram 2 dados do próximo teste; depois do teste, somem.
5. **Rolagens de criatura não alimentam a balança** (tokens, Pote, Contrapesos vêm só dos gatos).
6. **Re-rolar sobras** não desconta Contrapesos sozinho: o bando paga à mão, até o painel da F5.

## Leituras de regra da F4 (confirmar)

7. Ferimento pelos sucessos da criatura numa rolagem só: 1 Arranhão, 2 Ferida, 3+ Fatal. Uma terceira Ferida (Neferu e Nakht já feridos) fica para o Grande Escriba decidir.
8. Botões de combate só para o Grande Escriba; o jogador só queima o Ka no golpe Fatal.
9. Disputa compara Equilíbrios (gatos e criaturas neutras/de Maat) com duplicatas (criaturas de Isefet) como "sucessos"; o par mais extremo só desempata entre pares de 7.

## Simulação (12/12, 100 mil rolagens por linha)

Todas as 16 probabilidades da Seção 2 da Base batem, e o Julgamento com 20 dados dá 6,96 × 6,09 e 66,0%. Rodar: `node tools/simular.mjs`.
