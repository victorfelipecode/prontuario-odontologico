# Prontuário Odontológico Online

Prontuário odontológico completo, com anamnese, editável no navegador. Foi feito para uma clínica pequena e roda **sem servidor próprio e sem custo**. Este repositório é a versão de portfólio: o nome da clínica foi trocado por "Clínica Exemplo" e todos os dados são fictícios.

## O problema

A clínica precisava de um prontuário digital que:

- funcionasse em vários aparelhos (recepção, consultório, celular);
- não dependesse totalmente da internet nem de um banco de dados;
- tivesse login fácil para uma equipe pequena que divide aparelhos;
- custasse zero por mês;
- respeitasse a LGPD (dados de saúde) e a guarda de 20 anos do prontuário (Lei 13.787/2018).

## O que o sistema faz

- **Prontuário completo:** identificação, queixa principal, anamnese médica e odontológica, exame clínico, odontograma interativo (permanente e decíduo), plano de tratamento com total em reais, evolução clínica e termo de consentimento.
- **Alertas médicos:** alergias, cardiopatia, hipertensão, diabetes, coagulação, bifosfonatos e gestação aparecem numa faixa vermelha no topo da ficha.
- **Impressão A4:** a ficha sai pronta para assinatura, com odontograma, legenda e termo.
- **Salvar duplo:** cada "Salvar" baixa um arquivo `.json` **e** grava no banco ao mesmo tempo. O arquivo é baixado primeiro, então existe mesmo se o banco falhar.
- **Funciona sem internet:** a gravação fica na fila e sincroniza quando a conexão volta. Um service worker permite abrir a página offline depois da primeira visita. O **modo arquivo** funciona sem nenhum banco.
- **Busca de pacientes:** por nome (sem precisar de acentos), CPF ou telefone, filtrando no próprio navegador.
- **Histórico de versões:** toda gravação gera uma versão que não pode ser alterada. Dá para abrir uma versão antiga em modo somente leitura e restaurá-la.
- **Aviso de conflito:** se outra pessoa salvou o prontuário depois que você o abriu, o sistema pergunta antes de sobrescrever.
- **Perfis de um clique:** depois do primeiro login, cada pessoa fica com um perfil na tela "Quem está usando?" e troca de usuário sem digitar senha de novo.
- **Rascunho automático:** se a página fechar no meio do atendimento, o trabalho é oferecido de volta.
- **Importação em lote** de vários `.json` de uma vez.
- **Pasta própria para os arquivos:** no Chrome e no Edge, o Salvar grava o `.json` direto numa pasta escolhida pela pessoa (API File System Access), em vez de espalhar arquivos em Downloads.
- **Gestão da equipe:** quem é administrador cadastra pessoas (nome, e-mail, CRO e senha inicial), vê quem tem acesso, desativa (afastamento) ou remove quem saiu, sem abrir o console do Firebase. Há também "Esqueci minha senha".

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| HTML + JavaScript puro (módulos ES), sem build | Simples de manter e de publicar; não há o que compilar |
| Firebase no plano gratuito (Auth, Firestore em `southamerica-east1`, Hosting) | Custo zero, dados no Brasil, cache offline nativo |
| Uma instância do Firebase por perfil | Cada pessoa mantém a própria sessão e o próprio cache no aparelho |
| Índice de busca num único documento | Uma leitura carrega a lista inteira; a busca acontece no cliente |
| SDK do Firebase carregado sob demanda | Se o Firebase não carregar, o modo arquivo continua funcionando |
| Regras do Firestore com lista de autorizados amarrada ao uid | Só contas cadastradas por um administrador (e-mail **e** uid conferidos, e ativas) leem ou gravam; versões não podem ser alteradas; nada pode ser apagado |

## Testes

- **51 testes unitários** da lógica pura: validação de CPF, valores em reais, idade, alertas, índice, odontograma, gravação, perfis, rascunho e equipe.
- **20 testes das regras de segurança**, rodando no emulador do Firestore, incluindo o lote real que o app grava, conta com e-mail de outra pessoa, membro desativado e permissões de administrador.

```bash
npm install
npm test             # testes unitários (Node 22+)
npm run test:rules   # regras de segurança (precisa de Java 17+)
```

## Rodar localmente

```bash
npx firebase emulators:start --only auth,firestore,hosting --project demo-clinica-exemplo
npm run seed         # cria usuários fictícios no emulador
```

Abra http://127.0.0.1:5000. Os usuários de teste estão em `scripts/seed-emulador.mjs` e só existem no emulador local.

## Estrutura

```
public/
  index.html, styles.css, print.css, sw.js
  js/core/   lógica pura e testada (validação, prontuário, alertas, índice, odontograma, gravação, perfis)
  js/ui/     telas e componentes (formulário, odontograma, tabelas, impressão, perfis, pacientes)
  js/fb/     acesso ao Firebase (SDK, sessão, repositório)
firestore.rules      regras de segurança
tests/               testes unitários e das regras
docs/                manual de uso e passo a passo de publicação
```
