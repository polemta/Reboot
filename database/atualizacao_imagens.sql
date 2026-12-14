-- Para quem JÁ criou o banco: execute só este arquivo no MySQL Workbench.
USE troca_pecas;

CREATE TABLE IF NOT EXISTS imagens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  anuncio_id INT NOT NULL,
  arquivo VARCHAR(100) NOT NULL,
  ordem TINYINT NOT NULL DEFAULT 1,
  CONSTRAINT fk_imagem_anuncio FOREIGN KEY (anuncio_id)
    REFERENCES anuncios(id) ON DELETE CASCADE
);
