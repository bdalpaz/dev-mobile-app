# Rota Map — mapeando a inclusão

Aplicativo para apontar barreiras de acessibilidade nas ruas de Chapecó (SC),
como calçada obstruída, falta de rampa, piso tátil interrompido ou semáforo sem
sinal sonoro, e acompanhar cada denúncia até a obra concluída.

Esta versão é uma **maquete executável**. Todas as telas funcionam, mas não há
backend: os dados de exemplo ficam em `constants/denuncias.ts` e as denúncias
novas ficam em memória enquanto o app está aberto.

## Rodar

```bash
npm install
npx expo start
```

Abra no Expo Go, num emulador ou no navegador (`w` no terminal do Expo).

| Comando | O que faz |
| --- | --- |
| `npm start` | Servidor de desenvolvimento |
| `npm run web` | Abre direto no navegador |
| `npm run android` / `npm run ios` | Build nativo local (`expo run`) |
| `npm run lint` | ESLint com a configuração do Expo |
| `npx tsc --noEmit` | Checagem de tipos |

Para gerar o APK instalável, siga `../entrega/LEIA-ME.md`.

## Telas

- **Acesso:** login e cadastro.
- **Mapa:** denúncias da cidade, com filtro por bairro.
- **Nova denúncia:** bairro, endereço e foto, com validação, seguida da tela de protocolo.
- **Minhas denúncias:** lista com filtro por situação e detalhe com a linha do tempo.
- **Perfil:** contribuição da pessoa e os ajustes (dados pessoais, notificações,
  acessibilidade, termos de uso e sobre).

## Estrutura

```
app/                  rotas (Expo Router, roteamento por arquivo)
  (auth)/             login e cadastro
  (tabs)/             Mapa, Denúncias e Perfil
  denuncia/           nova denúncia, protocolo e detalhe
  ajustes/            telas do menu do perfil
components/
  atoms/              peças indivisíveis (botão, campo, selo…)
  molecules/          combinações com uma função (formulário, card de denúncia…)
  organisms/          cascos de tela (AppScreen, AuthLayout, AppHeader)
constants/
  rotamap.ts          cores, fontes, espaçamentos e alvo de toque
  denuncias.ts        tipos e dados de exemplo
contexts/
  denuncias.tsx       estado das denúncias compartilhado entre as telas
```

Os componentes seguem Atomic Design. A interface parte do frame de 430 × 932 do
Figma e se limita a essa largura em tablet e no navegador.

## Acessibilidade

Por ser um app sobre inclusão, a própria interface segue a WCAG 2.2 AA:
contraste mínimo de 4,5:1 sobre o amarelo da marca, alvos de toque de 48 pontos,
situação das denúncias indicada por ícone e texto (não só cor) e descrição para
leitores de tela em botões, campos e imagens. As decisões estão comentadas nos
componentes em `components/atoms`.

## Ligar a um backend

O formato dos objetos em `constants/denuncias.ts` é o contrato que as telas
consomem. Para trocar os dados fictícios por uma API, basta mudar
`contexts/denuncias.tsx`: `registrar` vira o envio da denúncia e `todas` a
resposta da listagem. As telas não precisam mudar.

## Tecnologias

Expo SDK 54 · React Native 0.81 · React 19 · TypeScript · Expo Router 6 ·
React Compiler
