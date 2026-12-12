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
| F4 · Criaturas e Humanos | feita em 12/12 (0.3.0): alvos guardados na rolagem; no cartão da criatura o Grande Escriba aplica Arranhão / Ferida (escolhe Neferu ou Nakht) / golpe Fatal no gato-alvo; no Fatal, o dono do gato recebe o botão Queimar 1 Ka; no cartão do gato, −Equilíbrios no Vigor da criatura-alvo (aviso de derrota em 0); botão Disputar (teste oposto contra a Pesagem anterior de outro personagem, empate pelo par mais extremo); Humano como PNJ (ofício sorteado na tabela, três linhas, temperamento, nome dado, segredo, fio de perigo; variante lugar). Falta o teste do André |
| F5 · Painel e Pote | feita em 12/12 (0.4.0): Painel do Grande Escriba (botão no vaso ou `game.bigodes.painel()`): Kemet/Duat, Cinco Dias Fora do Ano, Pote com ±1 e opção de mostrar o número, tokens de Isefet e Contrapesos com ±1 e menu de 1/3/5, Nova sessão (zera o Pote e devolve usos de sessão a todos os gatos), Nova aventura (zera tokens, Contrapesos e Pote). Vaso do Pote em SVG para todos (enche, racha em 50% e 80%, treme, quebra na Hora da Serpente; arrastável), com o botão do prato de Maat para os jogadores (pedido via socket, executado pelo Grande Escriba ativo). Falta: arte do vaso, cujos prompts estão na sessão "VTT · Foundry" do Ateliê (VTT1 a VTT5) |
| F6 · Julgamento e Dons | feita em 12/12 (0.4.0): Julgamento com 20 dados (botão na ficha e no aviso da sétima queima), Carregados re-rolam sobras, Ib e Ren incompleto no empate, Página Nova (2d6). Desde a 0.4.1 (pedido do André) o cartão vai cego, só para o Grande Escriba, e a mesa vê apenas "O Julgamento de X foi realizado"; os Carregados são re-rolados pelo Escriba. Dons: Sétima Dança e Sopro da Leoa no cartão; Olho do Falcão e Palavra Escrita na janela da Pesagem; Passo Leve automático na queima de Ka no Duat; Ponto do Juramento re-rola uma sobra. Usos de sessão em `flags.bigodes.sessao` |
| F7 · Mesa de teste | feita em 12/12: compêndio "A Primeira Noite · mesa de teste" no módulo privado Bigodes: Pacote VTT 0.2.0 (Tuya, Hori, Satiah, Pepi, Henutsen, Ratos de Bronze em bando e rato remanescente). Não está no repo público |
| F8 · Tema do Bigodes | parte sem imagens feita em 12/12 (0.4.0): tema liga/desliga por navegador; cabeçalhos das janelas, barra lateral, chat em papiro, pausa "A BALANÇA ESPERA" com imagem configurável. 0.4.2: o tema cobre o Foundry inteiro (moldura em Umbra/Ouro; janelas, mensagens e dicas em Papiro/Sépia; botões Ouro que viram Turquesa; formulários, abas, menus, avisos, controles da cena, combate, jogadores, barra de atalhos), pelas variáveis de cor do Foundry v13/v14. Falta: imagens (prompts da tela de entrada e de duas cenas genéricas na sessão VTT do Ateliê, VTT6 a VTT8; pausa com o logo da balança) e as fontes Cooperative/Ethna, se a licença permitir embutir. Pedido original: o Foundry inteiro com a cara do Bigodes (paleta oficial, títulos sans-serif em caixa-alta, barra lateral, chat, tela de entrada e pausa) usando as imagens que já existem (ilustrações do livro, Fastplay, arte dos mapas). Apep nunca como animal |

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
6. **Re-rolar sobras** pelo prato de Maat: o painel desconta os 3 Contrapesos e anuncia; o jogador então clica ↻ Sobras no cartão.

## Leituras de regra da F4 (confirmar)

7. Ferimento pelos sucessos da criatura numa rolagem só: 1 Arranhão, 2 Ferida, 3+ Fatal. Uma terceira Ferida (Neferu e Nakht já feridos) fica para o Grande Escriba decidir.
8. Botões de combate só para o Grande Escriba; o jogador só queima o Ka no golpe Fatal.
9. Disputa compara Equilíbrios (gatos e criaturas neutras/de Maat) com duplicatas (criaturas de Isefet) como "sucessos"; o par mais extremo só desempata entre pares de 7.

## Leituras de regra das F5 a F7 (confirmar)

10. Página em Branco e Cinco Dias Fora do Ano se somam: cada 6 sem par vale 4 no Pote.
11. O botão Nova sessão zera o Pote (é o Pote da Sessão); tokens e Contrapesos só zeram em Nova aventura.
12. Julgamento: as rolagens não alimentam a balança. O empate é baixas = altas (quando Equilíbrios ≤ sobras). Fora dos extremos, o Ib desempata pelo lado: acima do centro vence, abaixo perde, no centro o Grande Escriba decide. Ren incompleto e extremo de Isefet fazem perder; extremo de Maat faz vencer; extremo de Maat com Ren incompleto dá o empate em equilíbrio.
13. Ren Original incompleto vem marcado quando o campo "Ren inteiro" está vazio (dá para desmarcar na janela).
14. Palavra Escrita: o número declarado substitui um dos dados do pool (não é dado extra) e não fala pela balança.
15. Sétima Dança: o dado escolhido precisa ter outro igual na rolagem; virado, ele fala pela balança, como o virado com Ka.
16. Passo Leve: automático, vale para a primeira queima no Duat na sessão, seja para virar dado ou diante de golpe Fatal.
17. Olho do Falcão conta como o +1 de bônus (não soma com outro bônus nem com Nome Ganho).
18. Ponto do Juramento: o cartão deixa re-rolar uma sobra por rolagem; o "1×/cena" fica com a mesa.
19. Mesa de teste: Pepi velho, sem culto (o anexo não diz), Ka 2 de 7; os Ratos são uma criatura só com Vigor 5 (um por rato) e Dados 4, que o Grande Escriba baixa para 2 com 2 ou menos ratos.

## Simulação (12/12, 100 mil rolagens por linha)

Todas as 16 probabilidades da Seção 2 da Base batem, e o Julgamento com 20 dados dá 6,96 × 6,09 e 66,0%. Com a leitura completa do Julgamento (F6): renasce 65,7%, lado bom 15,5%, Isefet 15,1%, empate com Ib no centro 3,8%. Rodar: `node tools/simular.mjs`.
