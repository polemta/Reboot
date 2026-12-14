require('dotenv').config();
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const db = require('./db');

const app = express();
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'segredo-de-desenvolvimento',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 8 }
}));
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---------- Upload de imagens ----------
const PASTA_UPLOADS = path.join(__dirname, 'uploads');
fs.mkdirSync(PASTA_UPLOADS, { recursive: true });
app.use('/uploads', express.static(PASTA_UPLOADS));

const EXTENSOES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: PASTA_UPLOADS,
    filename: (req, arquivo, cb) =>
      cb(null, crypto.randomBytes(16).toString('hex') + EXTENSOES[arquivo.mimetype])
  }),
  limits: { fileSize: 3 * 1024 * 1024, files: 3 },
  fileFilter: (req, arquivo, cb) => {
    if (EXTENSOES[arquivo.mimetype]) cb(null, true);
    else cb(new Error('FORMATO_INVALIDO'));
  }
}).array('imagens', 3);

// Recebe até 3 imagens e devolve erros em JSON, no mesmo padrão do resto da API
function receberImagens(req, res, next) {
  upload(req, res, erro => {
    if (!erro) return next();
    let texto = 'Erro ao enviar as imagens.';
    if (erro.code === 'LIMIT_FILE_SIZE') texto = 'Cada imagem pode ter no máximo 3 MB.';
    else if (erro.code === 'LIMIT_UNEXPECTED_FILE' || erro.code === 'LIMIT_FILE_COUNT') texto = 'Envie no máximo 3 imagens.';
    else if (erro.message === 'FORMATO_INVALIDO') texto = 'Use imagens JPG, PNG ou WEBP.';
    res.status(400).json({ erro: texto });
  });
}

function apagarArquivos(nomes) {
  nomes.forEach(nome => fs.unlink(path.join(PASTA_UPLOADS, nome), () => {}));
}

// Adiciona em cada anúncio a lista de endereços das suas imagens
async function anexarImagens(anuncios) {
  if (anuncios.length === 0) return anuncios;
  const ids = anuncios.map(anuncio => anuncio.id);
  const [imagens] = await db.query(
    'SELECT anuncio_id, arquivo FROM imagens WHERE anuncio_id IN (?) ORDER BY ordem',
    [ids]
  );
  anuncios.forEach(anuncio => {
    anuncio.imagens = imagens
      .filter(imagem => imagem.anuncio_id === anuncio.id)
      .map(imagem => '/uploads/' + imagem.arquivo);
  });
  return anuncios;
}

// ---------- Middlewares ----------
function exigirLogin(req, res, next) {
  if (!req.session.usuario) return res.status(401).json({ erro: 'Faça login para continuar.' });
  next();
}

function exigirAdmin(req, res, next) {
  if (!req.session.usuario || req.session.usuario.tipo !== 'admin') {
    return res.status(403).json({ erro: 'Acesso restrito ao administrador.' });
  }
  next();
}

// ---------- Autenticação ----------
app.post('/api/cadastro', async (req, res) => {
  try {
    const { nome, email, senha, telefone } = req.body;
    if (!nome || !email || !senha || senha.length < 6) {
      return res.status(400).json({ erro: 'Preencha nome, e-mail e uma senha com 6+ caracteres.' });
    }
    const hash = await bcrypt.hash(senha, 10);
    await db.query(
      'INSERT INTO usuarios (nome, email, senha_hash, telefone) VALUES (?, ?, ?, ?)',
      [nome.trim(), email.trim().toLowerCase(), hash, telefone || null]
    );
    res.status(201).json({ mensagem: 'Conta criada! Agora é só entrar.' });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao criar a conta.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, senha } = req.body;
    const [linhas] = await db.query('SELECT * FROM usuarios WHERE email = ?', [(email || '').trim().toLowerCase()]);
    const usuario = linhas[0];
    if (!usuario || !(await bcrypt.compare(senha || '', usuario.senha_hash))) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }
    req.session.usuario = { id: usuario.id, nome: usuario.nome, email: usuario.email, tipo: usuario.tipo };
    res.json({ usuario: req.session.usuario });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao entrar.' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ mensagem: 'Sessão encerrada.' }));
});

app.get('/api/me', (req, res) => {
  res.json({ usuario: req.session.usuario || null });
});

// ---------- Categorias ----------
app.get('/api/categorias', async (req, res) => {
  const [linhas] = await db.query('SELECT id, nome FROM categorias ORDER BY nome');
  res.json(linhas);
});

app.post('/api/categorias', exigirAdmin, async (req, res) => {
  try {
    const nome = (req.body.nome || '').trim();
    if (!nome) return res.status(400).json({ erro: 'Informe o nome da categoria.' });
    await db.query('INSERT INTO categorias (nome) VALUES (?)', [nome]);
    res.status(201).json({ mensagem: 'Categoria criada.' });
  } catch (erro) {
    if (erro.code === 'ER_DUP_ENTRY') return res.status(409).json({ erro: 'Essa categoria já existe.' });
    res.status(500).json({ erro: 'Erro ao criar categoria.' });
  }
});

app.delete('/api/categorias/:id', exigirAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM categorias WHERE id = ?', [req.params.id]);
    res.json({ mensagem: 'Categoria removida.' });
  } catch (erro) {
    if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ erro: 'Existem anúncios nesta categoria.' });
    }
    res.status(500).json({ erro: 'Erro ao remover categoria.' });
  }
});

// ---------- Anúncios ----------
const CONSULTA_ANUNCIOS = `
  SELECT a.id, a.titulo, a.descricao, a.condicao, a.tipo, a.preco, a.status, a.criado_em,
         c.nome AS categoria, u.nome AS vendedor,
         u.email AS contato_email, u.telefone AS contato_telefone
  FROM anuncios a
  JOIN categorias c ON c.id = a.categoria_id
  JOIN usuarios u ON u.id = a.usuario_id
`;

app.get('/api/anuncios', async (req, res) => {
  try {
    const { tipo, categoria } = req.query;
    const condicoes = ["a.status = 'disponivel'"];
    const valores = [];
    if (tipo === 'doacao' || tipo === 'venda') { condicoes.push('a.tipo = ?'); valores.push(tipo); }
    if (categoria) { condicoes.push('a.categoria_id = ?'); valores.push(categoria); }

    const [linhas] = await db.query(
      CONSULTA_ANUNCIOS + ' WHERE ' + condicoes.join(' AND ') + ' ORDER BY a.criado_em DESC',
      valores
    );
    // O contato só aparece para quem está logado
    if (!req.session.usuario) {
      linhas.forEach(l => { l.contato_email = null; l.contato_telefone = null; });
    }
    res.json(await anexarImagens(linhas));
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao buscar anúncios.' });
  }
});

app.get('/api/meus-anuncios', exigirLogin, async (req, res) => {
  const [linhas] = await db.query(
    CONSULTA_ANUNCIOS + ' WHERE a.usuario_id = ? ORDER BY a.criado_em DESC',
    [req.session.usuario.id]
  );
  res.json(await anexarImagens(linhas));
});

app.post('/api/anuncios', exigirLogin, receberImagens, async (req, res) => {
  const arquivos = req.files || [];
  const recusar = texto => {
    apagarArquivos(arquivos.map(arquivo => arquivo.filename));
    return res.status(400).json({ erro: texto });
  };

  try {
    const { titulo, descricao, categoria_id, condicao, tipo, preco } = req.body;
    if (!titulo || !descricao || !categoria_id) return recusar('Preencha título, categoria e descrição.');
    if (!['doacao', 'venda'].includes(tipo)) return recusar('Escolha entre doação e venda.');
    if (!['excelente', 'bom', 'regular', 'para_reparo'].includes(condicao)) return recusar('Condição inválida.');

    let precoFinal = null;
    if (tipo === 'venda') {
      precoFinal = Number(preco);
      if (!(precoFinal > 0)) return recusar('Informe um preço maior que zero.');
    }

    const [resultado] = await db.query(
      `INSERT INTO anuncios (usuario_id, categoria_id, titulo, descricao, condicao, tipo, preco)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.session.usuario.id, categoria_id, titulo.trim(), descricao.trim(), condicao, tipo, precoFinal]
    );

    if (arquivos.length > 0) {
      const valores = arquivos.map((arquivo, indice) => [resultado.insertId, arquivo.filename, indice + 1]);
      await db.query('INSERT INTO imagens (anuncio_id, arquivo, ordem) VALUES ?', [valores]);
    }
    res.status(201).json({ mensagem: 'Anúncio publicado!' });
  } catch (erro) {
    apagarArquivos(arquivos.map(arquivo => arquivo.filename));
    console.error(erro);
    res.status(500).json({ erro: 'Erro ao publicar o anúncio.' });
  }
});

app.put('/api/anuncios/:id/finalizar', exigirLogin, async (req, res) => {
  const ehAdmin = req.session.usuario.tipo === 'admin';
  const [resultado] = await db.query(
    "UPDATE anuncios SET status = 'finalizado' WHERE id = ? AND (usuario_id = ? OR ?)",
    [req.params.id, req.session.usuario.id, ehAdmin]
  );
  if (resultado.affectedRows === 0) return res.status(404).json({ erro: 'Anúncio não encontrado.' });
  res.json({ mensagem: 'Anúncio finalizado.' });
});

app.delete('/api/anuncios/:id', exigirLogin, async (req, res) => {
  const ehAdmin = req.session.usuario.tipo === 'admin';
  const [imagens] = await db.query(
    `SELECT i.arquivo FROM imagens i
     JOIN anuncios a ON a.id = i.anuncio_id
     WHERE a.id = ? AND (a.usuario_id = ? OR ?)`,
    [req.params.id, req.session.usuario.id, ehAdmin]
  );
  const [resultado] = await db.query(
    'DELETE FROM anuncios WHERE id = ? AND (usuario_id = ? OR ?)',
    [req.params.id, req.session.usuario.id, ehAdmin]
  );
  if (resultado.affectedRows === 0) return res.status(404).json({ erro: 'Anúncio não encontrado.' });
  apagarArquivos(imagens.map(imagem => imagem.arquivo));
  res.json({ mensagem: 'Anúncio excluído.' });
});

// ---------- Administração ----------
app.get('/api/admin/anuncios', exigirAdmin, async (req, res) => {
  const [linhas] = await db.query(CONSULTA_ANUNCIOS + ' ORDER BY a.criado_em DESC');
  res.json(await anexarImagens(linhas));
});

app.get('/api/admin/usuarios', exigirAdmin, async (req, res) => {
  const [linhas] = await db.query('SELECT id, nome, email, telefone, tipo, criado_em FROM usuarios ORDER BY criado_em DESC');
  res.json(linhas);
});

app.delete('/api/admin/usuarios/:id', exigirAdmin, async (req, res) => {
  if (Number(req.params.id) === req.session.usuario.id) {
    return res.status(400).json({ erro: 'Você não pode excluir a própria conta.' });
  }
  const [imagens] = await db.query(
    `SELECT i.arquivo FROM imagens i
     JOIN anuncios a ON a.id = i.anuncio_id
     WHERE a.usuario_id = ?`,
    [req.params.id]
  );
  await db.query('DELETE FROM usuarios WHERE id = ?', [req.params.id]);
  apagarArquivos(imagens.map(imagem => imagem.arquivo));
  res.json({ mensagem: 'Usuário removido.' });
});

// ---------- Início ----------
async function garantirAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@trocapecas.com').toLowerCase();
  const [linhas] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
  if (linhas.length === 0) {
    const hash = await bcrypt.hash(process.env.ADMIN_SENHA || 'admin123', 10);
    await db.query(
      "INSERT INTO usuarios (nome, email, senha_hash, tipo) VALUES (?, ?, ?, 'admin')",
      [process.env.ADMIN_NOME || 'Administrador', email, hash]
    );
    console.log('Usuário admin criado:', email);
  }
}

const porta = process.env.PORTA || 3000;
garantirAdmin()
  .then(() => app.listen(porta, () => console.log(`Site no ar: http://localhost:${porta}`)))
  .catch(erro => {
    console.error('Não foi possível conectar ao MySQL. Verifique o arquivo .env.', erro.message);
    process.exit(1);
  });
