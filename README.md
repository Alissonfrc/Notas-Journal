# Notas & Journal

O **Notas & Journal** é uma aplicação de organização pessoal inspirada no [HelloHabit](https://play.google.com/store/apps/details?id=com.studio.hellohabit) e no conceito de **Bullet Journal**. Seu objetivo é ajudar o usuário a organizar tarefas, escrever notas e acompanhar hábitos e metas diárias.

O projeto é desenvolvido para a disciplina de **Programação B — 2026.2**. A solução inclui uma API com banco de dados e dois clientes:

- **Web:** para organizar e visualizar tarefas, notas e hábitos.
- **Mobile:** para registrar atividades e acompanhar o progresso no dia a dia.

## Escopo atual

A API oferece cadastro, login JWT, CRUD das cinco entidades, imagens em notas e progresso diário de hábitos. Os clientes web e mobile usam a mesma API e compartilham o contrato de dados e os formulários em shared/.

## Executar os clientes

Use Node.js 24 LTS e npm. Abra um terminal na raiz do projeto para cada serviço. As pastas web, mobile e shared devem permanecer lado a lado. Para configurar um banco novo, veja a seção [Como executar a API](#como-executar-a-api). Se a API já estiver rodando, mantenha o terminal aberto.

### Terminal 1 · API

~~~powershell
cd backend
npm run migrate
npm run dev
~~~

O servidor usa a porta 3000 e a documentação fica em [Swagger](http://localhost:3000/api-docs). O seed é opcional. Para testar a integração entre dispositivos use uma conta própria, sem dados reais.

### Terminal 2 · Web

~~~powershell
cd web
npm install
npm run dev
~~~

Abra [http://localhost:5173](http://localhost:5173) ou a porta indicada pelo Vite. O proxy encaminha /api para localhost:3000. O cliente usa React, TypeScript, componentes controlados e a API History do navegador. Cada lista, detalhe e edição tem URL própria. Para hospedar a pasta dist, configure o servidor para retornar index.html em rotas da aplicação e encaminhar /api ao Express. Se as origens forem diferentes, defina VITE_API_URL em web/.env antes do build e inclua a origem do site em CORS_ORIGINS do backend.

~~~powershell
npm run typecheck
npm run build
~~~

### Terminal 3 · Android ou iOS

O app usa React Native com Expo SDK 58, React Navigation, SafeAreaProvider e FlatList. A sessão fica no SecureStore. Use Expo Go compatível com esse SDK e conecte celular e computador à mesma rede.

~~~powershell
cd mobile
npm install
npx expo install --fix
npm run typecheck
npm start
~~~

Leia o QR Code com o Expo Go no Android ou com a câmera no iOS. Em desenvolvimento o app tenta usar o host informado pelo Expo e a porta 3000. Se precisar definir outro endereço, use o PowerShell na pasta mobile antes de iniciar o Expo.

~~~powershell
ipconfig
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.20:3000"
npx expo start --clear
~~~

Troque o IP pelo IPv4 do computador. No emulador Android use http://10.0.2.2:3000. No celular, localhost é o próprio aparelho. Teste o endereço com /api-docs no navegador do celular. Se necessário, permita o Node na rede privada do Windows. Use HTTP apenas em desenvolvimento em rede confiável com dados de teste.

Também é possível definir EXPO_PUBLIC_API_URL em mobile/.env. Use só a origem, sem /api. Para Codespaces, use a origem HTTPS encaminhada da porta 3000, acessível ao dispositivo. Uma porta pública expõe a API enquanto permanecer aberta. Encerre o compartilhamento ao terminar e não exponha o banco de dados. O túnel do Expo por si só não publica o Express.

### APK de teste com EAS

Use uma API HTTPS acessível fora do computador. Em produção, configure DATABASE_URL, DATABASE_SSL e JWT_SECRET apenas no servidor de backend, execute as migrations e use npm run build e npm start. Se o serviço fornecer PORT automaticamente, mantenha esse valor. Não inclua credenciais do banco na aplicação móvel.

Na pasta mobile, com sua conta Expo e a URL real da API, execute:

~~~powershell
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_API_URL --value https://seu-servidor.example.org --visibility plaintext
npm run apk
~~~

O perfil preview em mobile/eas.json gera um APK para instalação interna. A URL é pública e incorporada ao build. Ao trocar de servidor, atualize essa variável no EAS e gere um novo APK. Inclua shared/ no envio do monorepo.

## Modelo conceitual

O diagrama editável está em [modelagem-conceitual.drawio](modelagem-conceitual.drawio). Para visualizá-lo ou alterá-lo, abra o arquivo no [diagrams.net](https://app.diagrams.net/).

O modelo contém cinco entidades:

| Entidade | Responsabilidade |
| --- | --- |
| `Usuario` | Representar o usuário, seu nome, e-mail e credencial de acesso. |
| `Habito` | Definir o hábito, sua meta diária, unidade de medida, período e lembrete opcional. |
| `RegistroHabito` | Registrar a data, a quantidade realizada e uma observação opcional sobre um hábito. |
| `Nota` | Guardar título, conteúdo, data de criação e uma imagem opcional. |
| `Tarefa` | Representar uma atividade, seu status, prazo, conclusão e lembrete opcional. |

### Associações

- Um usuário pode ter zero ou vários hábitos, notas e tarefas. Cada um desses itens pertence a exatamente um usuário.
- Um hábito pode ter zero ou vários registros. Cada registro pertence a exatamente um hábito.
- Uma nota pode estar associada a zero ou um hábito. Um hábito pode ter zero ou várias notas. Quando houver essa associação, ambos devem pertencer ao mesmo usuário.

O **hábito** define o objetivo; o **registro do hábito** guarda cada realização. Por exemplo: o hábito “Beber água” pode ter uma meta diária de 2.000 ml e dois registros no mesmo dia, de 500 ml e 300 ml.

A imagem opcional de `Nota` é armazenada como dados binários no PostgreSQL. A senha de `Usuario` é armazenada como hash bcrypt.

## Tecnologias

- **Node.js e TypeScript:** execução com `tsx` durante o desenvolvimento e compilação com `tsc`.
- **Express.js:** rotas e middlewares da API.
- **PostgreSQL e `pg`:** persistência e consultas SQL parametrizadas, sem ORM.
- **`dotenv`:** configuração por variáveis de ambiente.
- **`bcrypt` e `jsonwebtoken`:** hash de senha e autenticação JWT.
- **`swagger-jsdoc` e `swagger-ui-express`:** documentação OpenAPI gerada dos comentários do código.
- **Modelagem:** UML no diagrams.net, em formato `.drawio`.

## Como executar a API

Requisitos: **Node.js 20 ou superior**, npm e **PostgreSQL com a extensão `pgcrypto` disponível** para os dados de demonstração. Execute os comandos de npm dentro da pasta `backend`.

1. Crie um banco vazio no PostgreSQL, usando o pgAdmin ou `psql`:

   ```sql
   CREATE DATABASE notas_journal;
   ```

2. Instale as dependências e copie a configuração de exemplo:

   ```powershell
   cd backend
   npm ci
   Copy-Item .env.example .env
   ```

3. Edite `backend/.env`, informando a conexão do seu banco em `DATABASE_URL`. Gere uma chave para `JWT_SECRET`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Copie o resultado para `JWT_SECRET` no `.env`. Mantenha `DATABASE_SSL=false` para um PostgreSQL local sem SSL. Para um servidor que exige TLS, use `true` e um certificado confiável. O `.env` não deve ser versionado.

4. Crie as tabelas, carregue os exemplos opcionais e inicie a API:

   ```powershell
   npm run migrate
   npm run seed
   npm run dev
   ```

   As migrations são registradas em `schema_migrations`: executar novamente não recria tabelas. O seed usa `pgcrypto`, como no material do professor, e pode ser repetido sem apagar os dados. A conta usada no seed precisa de permissão para habilitar essa extensão; alternativamente, um administrador pode habilitá-la antes. O seed é opcional, pois também é possível cadastrar usuários pela API.

5. Abra [Swagger](http://localhost:3000/api-docs). A especificação também está disponível em [OpenAPI JSON](http://localhost:3000/api-docs.json).

Para executar o código compilado:

```powershell
npm run build
npm start
```

Mantenha a pasta `src` junto da distribuição, pois o Swagger lê seus comentários JSDoc. Todos os comandos acima devem ser executados na pasta `backend`.

## Rotas da API

| Método | Rota | Autenticação | Finalidade |
| --- | --- | --- | --- |
| POST | `/api/usuarios` | Pública | Cadastrar usuário com `nome`, `email` e `senha`. |
| POST | `/api/login` | Pública | Receber token usando `email` e `senha`. |
| GET | `/api/notas` | JWT | Listar as notas do usuário autenticado. |
| GET | `/api/notas/:id` | JWT | Consultar uma nota do usuário autenticado. |
| POST | `/api/notas` | JWT | Criar nota. |
| PUT | `/api/notas/:id` | JWT | Substituir os campos editáveis de uma nota. |
| DELETE | `/api/notas/:id` | JWT | Excluir nota, retornando `204` sem corpo. |
| GET, PUT, DELETE | /api/usuarios/me | JWT | Consultar, editar ou excluir a própria conta e seus dados. |
| GET, POST | /api/tarefas | JWT | Listar ou criar tarefas. |
| GET, PUT, DELETE | /api/tarefas/:id | JWT | Consultar, substituir ou excluir uma tarefa. |
| GET, POST | /api/habitos | JWT | Listar ou criar hábitos. |
| GET, PUT, DELETE | /api/habitos/:id | JWT | Consultar, substituir ou excluir um hábito. |
| GET, POST | /api/habitos/:habitoId/registros | JWT | Histórico e registro de quantidades. |
| GET, PUT, DELETE | /api/habitos/:habitoId/registros/:id | JWT | Consultar, substituir ou excluir um registro. |
| GET | /api/habitos/:id/progresso?data=2026-12-16 | JWT | Total e percentual da meta no dia. |

### Integração dos clientes

Configure CORS_ORIGINS no .env com as origens web separadas por vírgula. O token dura duas horas. PUT substitui os campos editáveis. Ao editar o perfil, envie nome e email e omita senha para mantê-la.

- Em tarefas, o status concluida preenche dataConclusao automaticamente. Voltar a pendente ou em_andamento limpa essa data.
- Envie instantes com fuso, por exemplo 2026-12-16T08:00:00-03:00. O horário de lembrete é armazenado para uso pelos clientes. O aviso é exibido pelos clientes em Meu dia.
- O progresso usa o dia civil em America/Sao_Paulo, por padrão hoje. Divide a soma das quantidades pela meta atual e multiplica por 100, com duas casas decimais e sem limite de 100%. Para abandonar, o percentual indica consumo do limite.
- Excluir um hábito remove seus registros. Se houver notas vinculadas, a API retorna 409. Desvincule as notas antes de repetir a operação.

### Testes

Na pasta backend, execute npm test para validar entradas e autenticação. Para incluir a integração, use um banco de testes separado com as migrations aplicadas. Em uma sessão PowerShell dedicada, defina DATABASE_URL para esse banco, execute npm run migrate, depois execute:

~~~powershell
$env:TEST_DATABASE_URL = $env:DATABASE_URL
npm test
~~~

### Como testar manualmente no Swagger

1. Cadastre um usuário ou use uma conta do seed: `ana@email.com` / `Ana12345!` ou `bruno@email.com` / `Bruno12345!`.
2. Execute `POST /api/login` e copie o campo `token`.
3. Clique em **Authorize** e cole somente o token.
4. Execute as rotas de notas. No Postman, envie o cabeçalho `Authorization: Bearer SEU_TOKEN`.

Crie uma nota com `POST /api/notas` e copie o `id` retornado. Confira o fluxo:

| Operação | Resultado esperado |
| --- | --- |
| Criar uma nota | `201`, com os dados e o identificador da nota. |
| Listar as notas | `200`, com a nota criada na lista. |
| Consultar a nota pelo ID | `200`, com os dados da nota. |
| Atualizar a nota com `PUT` | `200`, com os campos atualizados. |
| Excluir a nota | `204`, sem corpo de resposta. |
| Consultar o ID após excluir | `404`, nota não encontrada. |
| Acessar notas sem autorização | `401`, autenticação necessária. |

Para conferir o acesso por proprietário, faça login com outro usuário e tente consultar, atualizar ou excluir o ID de uma nota que ainda existe na primeira conta: a resposta deve ser `404`.

Exemplo de corpo para criar ou atualizar uma nota:

```json
{
  "titulo": "Resumo do dia",
  "conteudo": "Estudei TypeScript e organizei minhas tarefas.",
  "habitoId": null,
  "imagem": null
}
```

`titulo` e `conteudo` são obrigatórios; o conteúdo pode ser vazio. `habitoId` e `imagem` são opcionais. Em `PUT`, omitir os campos opcionais remove seus valores. O proprietário é obtido do token, e a data de criação é preservada nas atualizações.

Para associar uma imagem, envie `imagem` como `data:image/png;base64,...`, `data:image/jpeg;base64,...` ou `data:image/webp;base64,...`, com no máximo 2 MB de dados decodificados. Uma nota pode se vincular a um hábito já presente no banco, como o criado pelo seed; o cadastro de hábitos pela API fica para outra entrega.

Erros retornam o formato `{ "error": { "code": "...", "message": "..." } }`, com códigos HTTP `400` para entrada inválida, `401` para falha de autenticação, `404` para nota indisponível, `409` para e-mail duplicado e `413` para corpo acima de 4 MB. Falhas internas retornam `500` sem expor detalhes do banco.

## Organização do repositório

Cada entidade tem cinco arquivos. As rotas associam o caminho HTTP ao controller e documentam as operações no Swagger. O controller descreve os schemas, valida a entrada e envia a resposta. O service trata regras de negócio e erros. O repository executa SQL parametrizado e instancia a classe definida em entity.

Por exemplo, GET /api/tarefas passa por tarefas.routes.ts, getAll no controller, listAll no service e findAll no repository. Cada linha vira uma instância de Tarefa e o Express usa toJSON ao enviar a lista.

```text
backend/
  migrations/       Scripts das cinco entidades
  scripts/          Execução do seed
  src/
    auth/           Login e middleware JWT
    docs/           Configuração do Swagger
    errors/         AppError e tratamento de erros
    notas/          Notas com imagem opcional
    usuarios/       Cadastro e gestão da própria conta
    tarefas/        Tarefas e conclusão
    habitos/        Hábitos e progresso diário
    registros/      Histórico de realizações dos hábitos
    agenda.ts       Validação de tarefas, hábitos e registros
    app.ts          Configuração do Express
    server.ts       Inicialização do servidor
  migrate.ts        Script de execução das migrations
  seed.sql          Dados iniciais do banco
ativ1.md            Registro da atividade inicial, anterior à revisão do modelo
modelagem-conceitual.drawio   Modelo conceitual atual
```
