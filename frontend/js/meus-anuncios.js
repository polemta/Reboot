// ===== Página "Meus anúncios" =====
class MeusAnuncios {
  constructor() {
    this.anuncios = [];
    this.tabela = document.getElementById('tabela-anuncios');
    this.modelo = document.getElementById('tpl-linha');
    this.aviso = document.getElementById('sem-anuncios');
    this.mensagem = document.getElementById('mensagem');
  }

  async iniciar() {
    await this.carregar();
  }

  async carregar() {
    const dados = await Api.get('/api/meus-anuncios');
    this.anuncios = dados.map(item => new Anuncio(item));
    this.renderizar();
  }

  renderizar() {
    Util.limparLista(this.tabela);

    this.anuncios.forEach(anuncio => {
      const linha = this.modelo.content.cloneNode(true);
      Util.preencher(linha, {
        titulo: anuncio.titulo,
        categoria: anuncio.categoria,
        tipo: anuncio.rotuloTipo,
        preco: anuncio.precoFormatado,
        status: anuncio.estaDisponivel ? 'Disponível' : 'Finalizado'
      });

      const foto = linha.querySelector('.miniatura-tabela');
      if (anuncio.temImagens) {
        foto.src = anuncio.imagemPrincipal;
        foto.alt = anuncio.titulo;
      } else {
        foto.classList.add('oculto');
      }

      const botaoFinalizar = linha.querySelector('.btn-finalizar');
      const botaoExcluir = linha.querySelector('.btn-excluir');
      botaoFinalizar.disabled = !anuncio.estaDisponivel;
      botaoFinalizar.addEventListener('click', () => this.finalizar(anuncio));
      botaoExcluir.addEventListener('click', () => this.excluir(anuncio));

      this.tabela.appendChild(linha);
    });

    this.aviso.classList.toggle('oculto', this.anuncios.length > 0);
  }

  async finalizar(anuncio) {
    try {
      await Api.put(`/api/anuncios/${anuncio.id}/finalizar`);
      await this.carregar();
    } catch (erro) {
      Util.mostrarMensagem(this.mensagem, erro.message);
    }
  }

  async excluir(anuncio) {
    if (!confirm(`Excluir o anúncio "${anuncio.titulo}"?`)) return;
    try {
      await Api.delete(`/api/anuncios/${anuncio.id}`);
      await this.carregar();
    } catch (erro) {
      Util.mostrarMensagem(this.mensagem, erro.message);
    }
  }
}

Sessao.iniciar().then(() => {
  if (Sessao.exigirLogin()) new MeusAnuncios().iniciar();
});
