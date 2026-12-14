# Reboot — marketplace de peças usadas de computador

Doe ou venda peças usadas. Usuários comuns publicam anúncios; o admin modera tudo.

## Estrutura
- `database/schema.sql` — tabelas e categorias iniciais (rodar no MySQL Workbench)
- `backend/` — servidor Node.js (Express) que conecta o site ao MySQL
- `frontend/` — HTML, CSS e JS puros (um arquivo por linguagem)

## Como rodar
1. Instale o Node.js (nodejs.org).
2. No MySQL Workbench: abra `database/schema.sql` e execute (raio ⚡).
3. No terminal:
   ```
   cd backend
   copy .env.example .env      (Linux/Mac: cp .env.example .env)
   ```
   Edite o `.env` com a senha do seu MySQL.
4. Instale e inicie:
   ```
   npm install
   npm start
   ```
5. Abra http://localhost:3000

## Admin
Criado automaticamente na primeira execução com os dados do `.env`
(padrão: `admin@trocapecas.com` / `admin123`). Troque a senha no `.env` antes de começar.

## Regras do site
- Visitantes veem os anúncios, mas o contato só aparece para quem está logado.
- Usuários logados: anunciar (doação ou venda), finalizar e excluir os próprios anúncios.
- Admin: excluir qualquer anúncio ou usuário e criar/remover categorias.
