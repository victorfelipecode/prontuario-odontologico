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
- Os botões **Salvar** e **Imprimir/PDF** aparecem no topo e também **no fim da ficha**, para não precisar subir a página.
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
- **Pasta própria (Chrome ou Edge no computador):** no primeiro **Salvar**, o sistema pergunta se você quer escolher uma pasta. Clique em **OK**, crie uma pasta (ex.: `Prontuários`, de preferência dentro do OneDrive ou Google Drive, para ter backup) e confirme. Daí em diante os arquivos vão direto para ela, sem passar por Downloads. Ao abrir o navegador de novo, ele pode pedir para **Permitir** o uso da pasta: clique em Permitir.
  - Para trocar de pasta, use o botão **Pasta: …** no topo da ficha.
  - Salvar o mesmo paciente no mesmo dia substitui o arquivo daquele dia. Dois pacientes com o mesmo nome ganham arquivos separados (`-2`, `-3`…).
  - A permissão vale só para o prontuário: downloads de outros sites continuam indo para Downloads.
  - No celular, no Safari e no Firefox essa opção não existe: os arquivos continuam indo para Downloads.
- **Fichas impressas e assinadas:** guardar por **20 anos** (Lei 13.787/2018). A folha assinada é o documento oficial.
- Não é possível apagar pacientes pelo sistema, de propósito.

## 7. Equipe: quando alguém entra ou sai

Quem é **administrador** vê o botão **Equipe** na tela de pacientes (canto superior direito). Ali aparece a lista de quem tem acesso.

**Dar acesso a uma pessoa nova:**

1. Clique em **Equipe**.
2. Em **Cadastrar pessoa**, preencha nome, e-mail, CRO (só para dentistas) e uma **senha inicial** (mínimo 6 caracteres).
3. Marque **Administrador** só se a pessoa também puder cadastrar e desativar outras.
4. Clique em **Cadastrar**. Passe o e-mail e a senha inicial para a pessoa, de preferência pessoalmente.
5. A pessoa entra pela tela **Entrar** (ou **+ Adicionar perfil**). Para trocar a senha, ela usa **Esqueci minha senha** na tela de entrada e segue o link que chega por e-mail.

Se aparecer "Já existe uma conta com este e-mail", aquele e-mail já tem conta no Firebase. Use outro e-mail, ou peça ao responsável técnico para apagar a conta antiga em **Authentication → Users** e tente de novo.

**Afastamento temporário** (férias, licença): em **Equipe**, clique em **Desativar**. O acesso aos pacientes é cortado na hora e a pessoa continua na lista. Para devolver o acesso, clique em **Reativar**.

**Quem saiu da clínica:** clique em **Remover**. A pessoa perde o acesso na hora e sai da lista. No aparelho dela, o sistema avisa que o acesso foi desativado na próxima vez que ela entrar. O histórico dos prontuários continua mostrando o que ela salvou. Se ela voltar um dia, cadastre de novo com o mesmo e-mail: o sistema restaura a conta antiga (a pessoa entra com a senha que já tinha ou usa **Esqueci minha senha**).

- Um administrador não consegue desativar nem rebaixar a si mesmo (evita que a clínica fique sem administrador). Outro administrador pode fazer isso.
- Tenha sempre **pelo menos dois administradores**, para um cobrir o outro.

**Aparelho perdido ou roubado:** desative a pessoa em **Equipe** imediatamente e peça para ela trocar a senha (**Esqueci minha senha**). O que **fica no aparelho**, mesmo com o acesso cortado: os arquivos `.json` baixados (pasta Downloads), o rascunho não salvo (no navegador) e uma cópia temporária da lista e das fichas já abertas (cache do perfil). Por isso, se o aparelho for recuperado ou entregue a outra pessoa, remova o perfil (**Remover deste aparelho**) e apague os `.json` da pasta Downloads. Se possível, ative a senha/bloqueio de tela do aparelho.

**Segurança do cadastro:** qualquer pessoa pode criar uma conta no Firebase, mas uma conta só vê pacientes se um administrador a cadastrou na tela **Equipe**. O sistema confere o e-mail e a identificação única da conta, então uma conta criada por fora com o e-mail de alguém da equipe não tem acesso. Veja `docs/publicacao.md`.
