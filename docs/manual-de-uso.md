# Manual de uso: Prontuário — Clínica Exemplo

Este manual explica o dia a dia do prontuário. A publicação do sistema (feita uma única vez) está em `docs/publicacao.md`.

## 1. Entrar no sistema

1. Abra o endereço do prontuário no navegador (computador ou celular).
2. Na primeira vez aparece direto a tela de **Entrar**: digite seu e-mail e sua senha e clique em **Entrar**. (O botão **+ Adicionar perfil** só aparece depois, para incluir outra pessoa no mesmo aparelho.)
3. Nas próximas vezes não pede senha: o perfil continua conectado neste aparelho (mesmo depois de fechar o navegador) até você removê-lo. Se a sessão expirar, clique no seu perfil (aparece **entrar novamente**) e digite só a senha.
4. Depois da primeira visita a página também abre **sem internet** (mostra a tela de entrada ou a última ficha do aparelho); para buscar pacientes na nuvem é preciso ter conexão, e o que for salvo sem internet fica **Salvo neste aparelho** até a conexão voltar.

**Perfis no aparelho.** Se mais de uma pessoa usa o mesmo aparelho, cada uma tem o seu perfil. A tela **Quem está usando?** mostra os perfis: **clique no seu próprio perfil antes de salvar qualquer coisa**, porque o nome que aparece no histórico é o do perfil ativo.

- **Adicionar:** botão **+ Adicionar perfil**.
- **Trocar:** botão **Trocar perfil** (canto superior direito), depois um clique no perfil desejado. Não pede senha.
- **Remover do aparelho:** na tela **Quem está usando?**, clique nos três pontinhos (⋯) do perfil e em **Remover deste aparelho**. O perfil some e, para voltar, será preciso digitar a senha de novo. **Não remova um perfil sem internet se houver algo "Salvo neste aparelho"**: o que ainda não sincronizou pode se perder.
- Se aparecer **entrar novamente** embaixo do perfil, a sessão terminou: clique nele e digite a senha.

## 2. Buscar e abrir um paciente

Na tela **Pacientes**, digite no campo de busca parte do nome (com ou sem acento), o CPF (com ou sem pontos) ou o telefone. Clique no paciente para abrir o prontuário. A busca é igual em todos os aparelhos. O símbolo ⚠ ao lado do nome indica alerta médico (alergia, problema cardíaco etc.).

## 3. Preencher e salvar

- **+ Novo paciente** abre uma ficha em branco. O nome é obrigatório.
- Os números no topo (1 a 9) levam direto a cada parte da ficha. O odontograma e as tabelas (plano de tratamento e evolução) preenchem pelos botões da própria tela.
- **Salvar** faz duas coisas ao mesmo tempo: grava na nuvem (aparece em todos os aparelhos em poucos segundos) **e baixa um arquivo `.json`** no aparelho. **Confira se o arquivo `.json` foi baixado** (o navegador pode bloquear o download ou o aviso de salvamento pode ser fechado sem querer): ele é a segunda cópia dos dados.
- O indicador no topo mostra o estado: *salvando*, *salvo na nuvem*, *pendente* (sem internet: sincroniza sozinho quando a conexão voltar) ou *erro* (tente de novo).
- Se outra pessoa alterou o mesmo paciente depois que você abriu, o sistema avisa e pergunta se deseja salvar por cima. A versão anterior nunca se perde: fica no **Histórico**.
- **Histórico** lista as versões salvas. Dá para abrir uma versão antiga (somente leitura) e **Restaurar esta versão**.
- Se a página fechar sem querer, ao reabrir o sistema oferece continuar de onde parou (rascunho), mesmo que seja de outro paciente.

## 4. Imprimir

Clique em **Imprimir/PDF**. A página sai em A4, sem botões, com o odontograma inteiro e as linhas de assinatura no fim (paciente e dentista). A via **impressa e assinada** é o registro oficial.

## 5. Modo arquivo (sem login)

Se não houver internet ou login, clique em **Usar sem login (modo arquivo)** na tela de entrada. Tudo funciona, só que sem a nuvem: **Salvar arquivo** baixa o `.json` e **Abrir arquivo** carrega um `.json` salvo antes. Depois, já logado, use **Importar vários arquivos** na lista de pacientes (na ficha aberta o botão se chama **Importar arquivos**) para enviar vários `.json` de uma vez; reenviar um arquivo atualiza o mesmo paciente, sem duplicar.

## 6. Onde guardar os arquivos e as fichas

- **Arquivos `.json`:** coloque numa pasta que tenha **backup** (por exemplo, uma pasta sincronizada com a nuvem ou um HD externo copiado com frequência). Eles são a segunda cópia dos dados.
- **Fichas impressas e assinadas:** guardar por **20 anos** (Lei 13.787/2018). A folha assinada é o documento oficial.
- Não é possível apagar pacientes pelo sistema, de propósito.

## 7. Equipe: quando alguém entra ou sai

Isto é feito no site do Firebase (console), pela pessoa responsável da clínica, com a conta Google da clínica. Não existe cadastro pela página.

**Dar acesso a uma pessoa nova** (os dois passos são obrigatórios):

1. **Authentication → Users → Add user:** e-mail e senha da pessoa.
2. **Firestore Database → coleção `autorizados` → Add document:** em *Document ID* escreva o **e-mail em letras minúsculas** (ex.: `maria@clinica.com`) e crie os campos de texto `nome` (ex.: Maria Souza) e `cro` (número do CRO; deixe vazio para quem não é dentista).

Com só um dos dois passos a pessoa não consegue usar o sistema.

**Tirar o acesso de quem saiu:** em **Authentication → Users**, clique nos três pontinhos do usuário e escolha **Disable account** (ou **Delete account**). Apague também o documento dela em `autorizados`. A pessoa deixa de acessar os dados e o perfil dela pede para entrar de novo (essa mudança pode levar até cerca de 1 hora para valer em aparelhos já conectados; o documento em `autorizados` bloqueia o acesso na hora).

**Aparelho perdido ou roubado:** desative o usuário em **Authentication** e apague o documento em `autorizados` imediatamente. Depois crie uma senha nova para a pessoa. O que **fica no aparelho**, mesmo com o perfil removido ou o acesso cortado: os arquivos `.json` baixados (pasta Downloads), o rascunho não salvo (no navegador) e uma cópia temporária da lista e das fichas já abertas (cache do perfil). Por isso, num aparelho perdido: (1) troque as senhas e desative o usuário no Firebase; (2) apague o documento em `autorizados`; (3) se o aparelho for recuperado ou entregue a outra pessoa, remova o perfil (**Remover deste aparelho**) e apague os `.json` da pasta Downloads. Se possível, ative a senha/bloqueio de tela do aparelho.

**Segurança do cadastro:** o item **criação de contas pelo cliente** (cadastro público) tem que ficar **desativado** no Firebase. A segurança do sistema depende disso: o sistema não exige que o e-mail seja confirmado, então, com o cadastro público ligado, alguém poderia criar uma conta usando um e-mail que está em `autorizados` mas ainda não tem usuário, e entrar. Com o cadastro público desligado, só quem a clínica criou em **Authentication** consegue ter conta. Veja `docs/publicacao.md`.
