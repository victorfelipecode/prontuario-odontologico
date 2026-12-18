# Publicação do prontuário (passo a passo)

Roteiro para colocar o sistema no ar com a conta Google **da clínica**, feito uma única vez. Não é preciso saber programar; os pontos que usam comando estão escritos pronto para copiar. Quem acompanha pode ser a pessoa que montou o sistema (como editor temporário) ou alguém de confiança da clínica.

Antes de começar: tenha o Node 22 ou mais novo instalado, a pasta do projeto no computador e uma conta Google criada **em nome da clínica**.

## A. Criar o projeto no Firebase

1. Entre em https://console.firebase.google.com com a conta Google da clínica e clique em **Criar um projeto**. Dê um nome (ex.: `clinica-exemplo-prontuario`) e anote o **ID do projeto** que o Firebase mostrar. Pode desligar o Google Analytics (o sistema não usa).
2. Se outra pessoa for ajudar, em **Configurações do projeto → Usuários e permissões** adicione-a como **Editor** (temporário; ela sai no item F).
3. Use o plano **Spark** (grátis). Nada neste sistema exige o plano pago.

## B. Ligar os serviços

4. **Authentication → Começar → Método de login:** ative **E-mail/senha** (somente a primeira opção; deixe "Link por e-mail" desligado).
5. **Authentication → Configurações → Ações do usuário:** deixe **marcado "Ativar criação (cadastro)"**. A tela **Equipe** do sistema cria as contas da equipe pelo navegador e precisa disso. É seguro: uma conta só acessa os dados se um administrador a cadastrou na tela Equipe (as regras conferem o e-mail **e** a identificação única da conta). Uma conta criada por outra pessoa, mesmo com o e-mail de alguém da equipe, não vê nada. Deixe **desmarcado "Ativar exclusão"**.
6. **Firestore Database → Criar banco de dados:** escolha a localização **`southamerica-east1` (São Paulo)**. Essa escolha não pode ser mudada depois. Modo de produção (as regras entram no passo 9).
7. **Hosting:** não precisa configurar nada no painel (o comando abaixo faz).
8. **Configurações do projeto → Seus aplicativos → ícone `</>` (Web):** registre um app (nome qualquer, **sem** marcar o Hosting) e copie o trecho `firebaseConfig` que o Firebase mostra.

## C. Colocar as chaves no projeto

9. Abra `public/js/config.js`, procure `export const FIREBASE_CONFIG = null;` e troque `null` pelo objeto copiado no passo 8, assim:

```js
export const FIREBASE_CONFIG = {
  apiKey: '...',
  authDomain: '...',
  projectId: '...',
  storageBucket: '...',
  messagingSenderId: '...',
  appId: '...',
};
```

   Aproveite para preencher em `CLINICA` (no mesmo arquivo) o nome, endereço, telefone, dentista responsável, CRO e cidade. A chave `apiKey` do Firebase pode ficar no site: ela só identifica o projeto, quem protege os dados são as regras.

10. Abra `.firebaserc` e troque `demo-clinica-exemplo` pelo ID do projeto (passo 1):

```json
{ "projects": { "default": "ID-DO-PROJETO" } }
```

## D. Publicar

11. Num terminal, dentro da pasta do projeto, rode (a primeira vez abre o navegador para entrar com a conta Google da clínica):

```
npm install
npx firebase login
npx firebase deploy --only firestore:rules,hosting
```

12. O terminal mostra o endereço do site (`Hosting URL`). Abra-o para conferir; esse é o endereço que a equipe vai usar.

## E. Cadastrar a equipe e testar

13. **Criar o primeiro administrador (só uma vez, pelo console):**
    1. **Authentication → Users → Add user:** e-mail e senha da pessoa responsável da clínica.
    2. Na lista de usuários, copie o **UID** dela (coluna *User UID*).
    3. **Firestore Database → Iniciar coleção `autorizados`:** em *ID do documento* escreva o **e-mail em letras minúsculas**, exatamente igual ao de Authentication, e crie os campos:
       - `email` (texto): o mesmo e-mail em minúsculas;
       - `nome` (texto): ex. Dra. Maria Souza;
       - `cro` (texto): número do CRO, ou vazio;
       - `uid` (texto): o UID copiado no passo 2;
       - `admin` (booleano): `true`;
       - `ativo` (booleano): `true`.
    4. **O resto da equipe é cadastrado pelo próprio sistema:** a administradora entra, abre **Equipe** (tela de pacientes, canto superior direito) e preenche nome, e-mail, CRO e senha inicial. Ver `docs/manual-de-uso.md`, item 7.
14. **Teste de fumaça (em 2 aparelhos: computador e celular):**
    1. No computador, entre com um usuário, clique em **+ Novo paciente**, preencha o nome **"Paciente Fictício Teste"** e alguns campos, e clique em **Salvar**.
    2. No celular, entre com outro usuário (ou o mesmo) e confira se o paciente fictício aparece na busca em poucos segundos e abre com os mesmos dados.
    3. No celular, altere um campo e salve; no computador, confira que a alteração chegou e que **Histórico** mostra as duas versões.
    4. Teste também um e-mail que **não** está em `autorizados` (ou crie um usuário só em Authentication): o sistema deve dizer que o e-mail não tem acesso.
    5. Na tela **Equipe**, desative uma pessoa de teste e confirme que ela não consegue mais abrir a lista de pacientes. Reative depois, se for o caso.
15. **Apagar o paciente fictício pelo console (o sistema não apaga):** em **Firestore Database**:
    1. `pacientes` → abra o documento do paciente fictício (o ID começa com `p_`). Antes de apagar, anote o ID.
    2. Dentro dele, na subcoleção `versoes`, apague **todos** os documentos (os menus ⋮ → *Excluir documento*).
    3. Apague o documento do paciente em `pacientes`.
    4. Em `indice` → documento `pacientes` → campo `lista` → apague o item cujo nome é o ID anotado (⋮ → *Excluir campo*). Não apague o documento `indice/pacientes` inteiro nem outros itens da lista.
    5. Recarregue o sistema nos dois aparelhos e confirme que o paciente fictício sumiu da busca.

## F. Passagem para a clínica

16. Em **Configurações do projeto → Usuários e permissões** (IAM do Google Cloud), **remova o acesso de quem montou o sistema**. Confirme que a clínica (conta Google dela) é a **única proprietária** (*Proprietário*). Peça à pessoa responsável da clínica para conferir a lista.
17. Entregue à clínica: o endereço do site, o `docs/manual-de-uso.md` e a lista de quem tem acesso. Guarde a senha da conta Google da clínica em local seguro: quem a perder perde também a administração da equipe.

## G. Combinados de guarda de dados

- **Retenção: 20 anos** (Lei 13.787/2018). O sistema não apaga pacientes nem versões.
- **A folha impressa e assinada é o registro oficial** do atendimento; os dados do sistema são a cópia digital.
- Os arquivos **`.json`** baixados em cada Salvar devem ir para **uma pasta com backup** (nuvem ou HD externo copiado com frequência).
- A cada mudança de equipe, use a tela **Equipe**: **Cadastrar** (entrada) ou **Desativar** (saída), conforme o manual.

## H. Manutenção: tamanho do índice de pacientes

A lista de pacientes (busca) fica num único documento do Firestore, `indice/pacientes`, que aceita no máximo **1 MiB**: cabem cerca de **5 000 pacientes**. Quando a lista passar de 4 000, a tela de pacientes mostra "O índice de pacientes está ficando cheio — avise o responsável técnico." (e o navegador registra um aviso no console).

- **Ver o tamanho:** no console do Firebase, **Firestore Database → `indice` → `pacientes`**; conte os itens do campo `lista` (cada paciente é um item, cerca de 200 bytes).
- **O que fazer:** chamar um desenvolvedor para **dividir o índice em mais de um documento** (ex.: por letra inicial do nome). Não é preciso apagar pacientes. Faça isso antes de chegar a 5 000: passando do limite, novos pacientes deixam de entrar na busca.

## Resumo dos itens que não podem faltar

- [ ] E-mail/senha ligado; **criação (cadastro) ligada** e **exclusão desligada** (passo 5).
- [ ] Firestore em **`southamerica-east1`**.
- [ ] `FIREBASE_CONFIG` colado em `public/js/config.js` e ID em `.firebaserc`.
- [ ] `npx firebase deploy --only firestore:rules,hosting` concluído sem erro.
- [ ] Primeiro administrador criado no console com `uid`, `admin: true` e `ativo: true` (passo 13); restante da equipe pela tela **Equipe**.
- [ ] Teste de fumaça em 2 aparelhos e paciente fictício apagado (documento, `versoes` e item em `indice/pacientes`).
- [ ] Quem montou o sistema removido do IAM; clínica única proprietária.
