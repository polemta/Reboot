-- Execute este arquivo no MySQL Workbench (File > Open SQL Script > Executar com o raio)
CREATE DATABASE IF NOT EXISTS troca_pecas
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE troca_pecas;

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  telefone VARCHAR(20) NULL,
  tipo ENUM('usuario','admin') NOT NULL DEFAULT 'usuario',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categorias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS anuncios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  categoria_id INT NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  descricao TEXT NOT NULL,
  condicao ENUM('excelente','bom','regular','para_reparo') NOT NULL DEFAULT 'bom',
  tipo ENUM('doacao','venda') NOT NULL,
  preco DECIMAL(10,2) NULL,
  status ENUM('disponivel','finalizado') NOT NULL DEFAULT 'disponivel',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_anuncio_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_anuncio_categoria FOREIGN KEY (categoria_id)
    REFERENCES categorias(id) ON DELETE RESTRICT
);

INSERT IGNORE INTO categorias (nome) VALUES
  ('Processador'), ('Placa-mãe'), ('Memória RAM'), ('Placa de vídeo'),
  ('HD / SSD'), ('Fonte'), ('Gabinete'), ('Cooler / Refrigeração'),
  ('Monitor'), ('Teclado / Mouse'), ('Notebook (peças)'), ('Outros');

-- O usuário admin é criado automaticamente pelo servidor na primeira execução
-- (usa ADMIN_EMAIL e ADMIN_SENHA do arquivo .env).

-- Imagens dos anúncios (até 3 por anúncio; o arquivo fica em backend/uploads)
CREATE TABLE IF NOT EXISTS imagens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  anuncio_id INT NOT NULL,
  arquivo VARCHAR(100) NOT NULL,
  ordem TINYINT NOT NULL DEFAULT 1,
  CONSTRAINT fk_imagem_anuncio FOREIGN KEY (anuncio_id)
    REFERENCES anuncios(id) ON DELETE CASCADE
);
