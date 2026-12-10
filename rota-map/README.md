# Rota Map — mapeando a inclusão

Aplicativo para apontar barreiras de acessibilidade nas ruas de Chapecó (SC),
como calçada obstruída, falta de rampa, piso tátil interrompido ou semáforo sem
sinal sonoro, e acompanhar cada denúncia até a obra concluída.

As denúncias ficam no **Supabase**: todo celular vê o mesmo mapa, as fotos
ficam no servidor e uma denúncia nova aparece nos outros aparelhos na hora.
Cada pessoa cria a própria conta (nome, e-mail, telefone e senha) pela tela de
cadastro. Contas marcadas como administradoras, da equipe da prefeitura,
atualizam o andamento das denúncias pelo próprio app.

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
- **Nova denúncia:** bairro, ponto exato no mapa (arrastando o mapa sob o
  alfinete ou pelo GPS, que preenche rua, número e bairro pelo OpenStreetMap),
  endereço, descrição e foto, seguida da tela de protocolo.
- **Minhas denúncias:** lista com filtro por situação e detalhe com a linha do
  tempo e a foto em tela cheia. Para admins, a lista mostra a cidade inteira e o
  detalhe ganha os botões de andamento.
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
  organisms/          cascos de tela, mapas e visualizador de foto
constants/
  rotamap.ts          cores, fontes, espaçamentos e alvo de toque
  denuncias.ts        tipo da denúncia e rótulos das situações
  bairros.ts          bairros de Chapecó e o centro de cada um
contexts/
  sessao.tsx          login, cadastro, saída e perfil da conta
  denuncias.tsx       denúncias do Supabase, compartilhadas entre as telas
lib/
  supabase.ts         cliente do Supabase
utils/
  validacao.ts        regras dos formulários de login e cadastro
  mensagensAuth.ts    erros do login do Supabase em português
supabase/
  schema.sql          tabelas, regras de acesso, bucket de fotos e exemplos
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
- **Banco:** `supabase/schema.sql` cria as tabelas `denuncias` e `perfis`, o
  bucket `fotos`, as regras de acesso (qualquer pessoa vê o mapa; cada conta só
  registra em nome próprio e só envia foto para a própria pasta; só admins
  mudam o andamento) e as seis denúncias de exemplo. Para montar um projeto
  novo, cole o arquivo em *SQL Editor* e rode.
- **Cadastro sem e-mail de confirmação:** em *Authentication → Sign In /
  Providers → Email*, desligue *Confirm email*. Ligado, a pessoa só entra
  depois de clicar no link, e o envio gratuito do Supabase é limitado a poucos
  e-mails por hora.
- **Admins:** cadastre a conta pelo app. No *Table Editor*, abra a tabela
  `perfis`, ache a linha pelo e-mail e mude `admin` para `TRUE` (ou rode
  `update public.perfis set admin = true where email = 'email@da.conta';` no
  *SQL Editor*). Depois, saia e entre de novo no app.
- **Andamento das denúncias:** a situação sai das datas (`vistoria_em`,
  `obra_iniciada_em`, `obra_concluida_em`). O admin marca cada etapa no detalhe
  da denúncia, com a data do dia; quem denunciou vê a mudança ao vivo.
- **No app:** `lib/supabase.ts` cria o cliente, `contexts/sessao.tsx` cuida da
  conta e `contexts/denuncias.tsx` lê, grava e escuta as mudanças.

## Tecnologias

Expo SDK 54 · React Native 0.81 · React 19 · TypeScript · Expo Router 6 ·
React Compiler
