# Bigodes · Sistema para Foundry VTT

Sistema gratuito para o RPG de mesa **Bigodes**, de André «DParallax» Menari: gatos guardiões no Egito Antigo.
Regras **v0.8**. Compatível com o Foundry **v13** e verificado para a **v14**.

## O que já faz (versão 0.1.0)

- **A Pesagem:** o pool é montado sozinho (2 dados + 1 por ponto, bônus máximo de +1, teto de 7 em Kemet, 8 no patrono com o Ponto do Juramento e 9 no Duat, Forma do Duat, Arranhão e Ferida).
- **O cartão no chat:** pares de 7 agrupados, 6 sem par em vermelho, 1 sem par em turquesa, grau alcançado (Normal, Difícil, Divina, Místico) e o veredito contra a dificuldade pedida. Com botões para virar com Ka (1× por rolagem), ajustar ±1 (o dado escolhido não fala pela balança), re-rolar um dado e re-rolar as sobras.
- **A balança:** cada 6 sem par vira token de Isefet e marca o Pote da Sessão. Cada 1 sem par vira Contrapeso. Duas ou mais sobras de 6 marcam Apagamento na ficha. A Página em Branco conta em dobro, e o Pote cheio anuncia a Hora da Serpente. Tudo se corrige sozinho quando um dado é virado ou re-rolado.
- **Ficha do gato (frente):** Ren Original, Nome do Gato, idade, culto e Degrau, Ib de 9 casas, cinco atributos com conferência da criação, Ka em sete ankhs, Apagamento, ferimentos, Voto, Tabu, Dom, Interditos e Humano.
- **Ficha da criatura:** natureza (Isefet lê duplicatas; neutras e de Maat buscam pares de 7), dados, Vigor, Pilar, Talento e Fraqueza.

## Instalar

- **Foundry no seu computador:** descompacte o zip em `Data/systems/bigodes/` e reinicie o Foundry.
- **The Forge:** envie o zip como pacote próprio na configuração do jogo.
- **Por link (manifesto):** disponível quando o repositório for público.

## Para macros

```js
game.bigodes.pesar(5)                 // Pesagem livre com 5 dados
game.bigodes.balanca()                // Pote, limite, tokens de Isefet e Contrapesos
game.bigodes.pesagem.lerGato([{v:1},{v:6},{v:6}])
```

## Para quem mexe no código

- `module/regras.mjs`: todas as regras v0.8 num lugar só.
- `module/pesagem.mjs`: o motor (funções puras, sem Foundry).
- `node tools/simular.mjs`: confere o motor contra as probabilidades da Base.
- `PROGRESSO.md`: o estado do projeto, etapa por etapa.
