# Hub ValorIdle

<img src="assets/icone.png" width="128" align="right">

App para Windows que abre **4 contas do [Valor Idle](https://valoridle.com.br) em uma janela só**, cada uma com login próprio e salvo.

## Como usar

1. **[⬇️ Baixar o Hub ValorIdle](https://github.com/massitacaio/hub-valoridle/releases/latest/download/Hub-ValorIdle-App.zip)** (Hub-ValorIdle-App.zip, ~146 MB).
   Não baixe o "Source code (zip)" da página de releases: ele só tem o código, sem o app.
2. Clique com o botão direito no zip → **Extrair tudo**. Abra a pasta e dê dois cliques em **Hub ValorIdle.exe**. Não precisa instalar nada.
3. Faça login com uma conta diferente em cada painel.

> O Windows pode mostrar um aviso azul na primeira vez (o app não tem assinatura digital). Clique em **Mais informações → Executar assim mesmo**.
> Se o **Hub ValorIdle.exe** sumir depois de extrair, o antivírus pode ter removido: veja em Segurança do Windows → Proteção contra vírus e ameaças → Histórico de proteção.

Requer Windows 10 ou 11 de 64 bits.

## O que ele faz

- Layouts **2×2**, **1 + 3** (uma conta grande e três pequenas), **lado a lado** e **empilhado**
- Bordas arrastáveis para redimensionar os painéis; arraste o **⠿** para trocar contas de lugar
- Zoom automático, modo compacto, som só na conta em foco
- 🌙 Modo economia por conta (usa menos CPU)
- Lembra a posição da janela e o layout
- **Atualiza sozinho**: quando sai versão nova, aparece o botão "Reiniciar agora"

### Atalhos

| Atalho | Ação |
|---|---|
| `Ctrl+1` … `Ctrl+4` | Ampliar a conta 1 a 4 |
| `Ctrl+0` | Voltar a ver todas |
| `F5` | Recarregar a conta em foco |
| `Ctrl+F5` | Recarregar todas |

## Como funciona a atualização

O app procura a release mais nova deste repositório ao abrir e a cada 3 horas. Se a versão for maior que a instalada, ele baixa os arquivos `main.js`, `index.html`, `preload.js` e `version.json` anexados à release e usa eles a partir do próximo início.

Para publicar uma atualização:

1. Altere os arquivos em `app/hub/` e aumente o número em `app/hub/version.json` (ex.: `1.0.1`).
2. Envie para a branch `main`.

O GitHub Actions (`.github/workflows/release.yml`) vê o número novo, monta o app para Windows e cria a release `v1.0.1` sozinho. Se o número não mudou, ele não publica nada. Em até 3 horas, todo mundo que usa o hub recebe a versão nova.

## Estrutura

```
app/
  package.json     # aponta para bootstrap.js
  bootstrap.js     # carrega o código mais novo e procura atualizações
  icone.ico
  hub/             # código que é atualizado pelas releases
    main.js        # janela, atalhos, modo economia, posição da janela
    index.html     # interface e painéis das contas
    preload.js
    version.json
seticon.mjs        # coloca o ícone e o nome no executável
```

O app é feito com [Electron](https://www.electronjs.org/). O workflow de release monta o pacote automaticamente; para montar à mão: extraia o Electron para Windows x64, apague `resources/default_app.asar`, copie a pasta `app/` para `resources/app`, renomeie `electron.exe` para `Hub ValorIdle.exe` e rode `node seticon.mjs "Hub ValorIdle.exe" app/icone.ico` (precisa de `npm i resedit pe-library`).
