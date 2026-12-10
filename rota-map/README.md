# Rota Map — mapeando a inclusão

Aplicativo para apontar barreiras de acessibilidade nas ruas de Chapecó (SC),
como calçada obstruída, falta de rampa, piso tátil interrompido ou semáforo sem
sinal sonoro, e acompanhar cada denúncia até a obra concluída.

As denúncias ficam no **Supabase**: todo celular vê o mesmo mapa, as fotos
ficam no servidor e uma denúncia nova aparece nos outros aparelhos na hora.
Não há tela de login de verdade: cada aparelho ganha uma conta anônima
invisível, que separa "minhas denúncias" das outras. As telas de login,
cadastro e perfil continuam como maquete, com dados fictícios.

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
  organisms/          cascos de tela e o mapa (AppScreen, MapaDenuncias…)
constants/
  rotamap.ts          cores, fontes, espaçamentos e alvo de toque
  denuncias.ts        tipo da denúncia e rótulos das situações
  bairros.ts          bairros de Chapecó e o centro de cada um
contexts/
  sessao.tsx          conta anônima do aparelho
  denuncias.tsx       denúncias do Supabase, compartilhadas entre as telas
lib/
  supabase.ts         cliente do Supabase
utils/
  validacao.ts        regras dos formulários de login e cadastro
supabase/
  schema.sql          tabela, regras de acesso, bucket de fotos e exemplos
__tests__/            testes (Jest + Testing Library), com um Supabase falso
```

Os componentes seguem Atomic Design. A interface parte do frame de 430 × 932 do
Figma e se limita a essa largura em tablet e no navegador.

## Acessibilidade

Por ser um app sobre inclusão, a própria interface segue a WCAG 2.2 AA:
contraste mínimo de 4,5:1 sobre o amarelo da marca, alvos de toque de 48 pontos,
situação das denúncias indicada por ícone e texto (não só cor) e descrição para
leitores de tela em botões, campos e imagens. As decisões estão comentadas nos
componentes em `components/atoms`.

## Backend (Supabase)

- **Conexão:** `.env` traz a URL do projeto e a chave *publishable*. As duas
  são públicas por definição; quem protege os dados são as regras do banco.
  Nunca coloque ali a *secret key* nem a senha do banco.
- **Banco:** `supabase/schema.sql` cria a tabela `denuncias`, o bucket `fotos`,
  as regras de acesso (qualquer pessoa vê o mapa; cada aparelho só registra em
  nome próprio e só envia foto para a própria pasta) e as seis denúncias de
  exemplo. Para montar um projeto novo, cole o arquivo em *SQL Editor* e rode.
  No painel, ligue também *Authentication → Sign In / Providers → Allow
  anonymous sign-ins*.
- **Andamento das denúncias:** a situação sai das datas. Para simular a
  prefeitura, abra a tabela `denuncias` no *Table Editor* e preencha
  `vistoria_em`, `obra_iniciada_em` ou `obra_concluida_em`; o app atualiza ao
  vivo.
- **No app:** `lib/supabase.ts` cria o cliente, `contexts/sessao.tsx` garante a
  conta anônima e `contexts/denuncias.tsx` lê, grava e escuta as mudanças.

## Tecnologias

Expo SDK 54 · React Native 0.81 · React 19 · TypeScript · Expo Router 6 ·
React Compiler
