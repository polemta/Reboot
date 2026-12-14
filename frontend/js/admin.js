// ===== Painel do administrador =====
class Painel {
  constructor() {
    this.anuncios = [];
    this.usuarios = [];
    this.categorias = [];
    this.mensagem = document.getElementById('mensagem');

    this.tabelaAnuncios = document.getElementById('tabela-anuncios');
    this.tabelaUsuarios = document.getElementById('tabela-usuarios');
    this.listaCategorias = document.getElementById('lista-categorias');
    this.modeloAnuncio = document.getElementById('tpl-anuncio');
    this.modeloUsuario = document.getElementById('tpl-usuario');
    this.modeloCategoria = document.getElementById('tpl-categoria');
    this.formCategoria = document.getElementById('form-categoria');
  }

  async iniciar() {
    this.formCategoria.addEventListener('submit', evento => this.criarCategoria(evento));
    await this.carregarTudo();
  }

  async carregarTudo() {
    const [anuncios, usuarios, categorias] = await Promise.all([
      Api.get('/api/admin/anuncios'),
      Api.get('/api/admin/usuarios'),
      Api.get('/api/categorias')
    ]);
    this.anuncios = anuncios.map(item => new Anuncio(item));
    this.usuarios = usuarios.map(item => new Usuario(item));
    this.categorias = categorias;
    this.renderizarAnuncios();
    this.renderizarUsuarios();
    this.renderizarCategorias();
  }

  renderizarAnuncios() {
    Util.limparLista(this.tabelaAnuncios);
    this.anuncios.forEach(anuncio => {
      const linha = this.modeloAnuncio.content.cloneNode(true);
      Util.preencher(linha, {
        titulo: anuncio.titulo,
        tipo: anuncio.rotuloTipo,
        categoria: anuncio.categoria,
        vendedor: anuncio.vendedor,
        status: anuncio.estaDisponivel ? 'Disponível' : 'Finalizado'
      });
      linha.querySelector('.btn-excluir')
        .addEventListener('click', () => this.excluirAnuncio(anuncio));
      this.tabelaAnuncios.appendChild(linha);
    });
  }

  renderizarUsuarios() {
    Util.limparLista(this.tabelaUsuarios);
    this.usuarios.forEach(usuario => {
      const linha = this.modeloUsuario.content.cloneNode(true);
      Util.preencher(linha, {
        nome: usuario.nome,
        email: usuario.email,
        tipo: usuario.ehAdmin ? 'Admin' : 'Usuário'
      });
      const botao = linha.querySelector('.btn-excluir');
      botao.disabled = usuario.id === Sessao.usuario.id;
      botao.addEventListener('click', () => this.excluirUsuario(usuario));
      this.tabelaUsuarios.appendChild(linha);
    });
  }

  renderizarCategorias() {
    Util.limparLista(this.listaCategorias);
    this.categorias.forEach(categoria => {
      const item = this.modeloCategoria.content.cloneNode(true);
      Util.preencher(item, { nome: categoria.nome });
      item.querySelector('.btn-excluir')
        .addEventListener('click', () => this.excluirCategoria(categoria));
      this.listaCategorias.appendChild(item);
    });
  }

  async executar(acao, textoSucesso) {
    try {
      await acao();
      Util.mostrarMensagem(this.mensagem, textoSucesso, false);
      await this.carregarTudo();
    } catch (erro) {
      Util.mostrarMensagem(this.mensagem, erro.message);
    }
  }

  excluirAnuncio(anuncio) {
    if (!confirm(`Excluir o anúncio "${anuncio.titulo}"?`)) return;
    this.executar(() => Api.delete(`/api/anuncios/${anuncio.id}`), 'Anúncio excluído.');
  }

  excluirUsuario(usuario) {
    if (!confirm(`Excluir ${usuario.nome} e todos os anúncios dele?`)) return;
    this.executar(() => Api.delete(`/api/admin/usuarios/${usuario.id}`), 'Usuário removido.');
  }

  excluirCategoria(categoria) {
    if (!confirm(`Remover a categoria "${categoria.nome}"?`)) return;
    this.executar(() => Api.delete(`/api/categorias/${categoria.id}`), 'Categoria removida.');
  }

  criarCategoria(evento) {
    evento.preventDefault();
    const campo = document.getElementById('nova-categoria');
    this.executar(() => Api.post('/api/categorias', { nome: campo.value }), 'Categoria criada.');
    campo.value = '';
  }
}

Sessao.iniciar().then(() => {
  if (Sessao.exigirAdmin()) new Painel().iniciar();
});
