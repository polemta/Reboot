// ===== Página inicial: vitrine de anúncios =====
class Vitrine {
  constructor() {
    this.anuncios = [];
    this.tipoAtual = '';
    this.lista = document.getElementById('lista-anuncios');
    this.modelo = document.getElementById('tpl-card');
    this.modeloMiniatura = document.getElementById('tpl-miniatura');
    this.aviso = document.getElementById('sem-resultados');
    this.contador = document.getElementById('contador');
    this.campoBusca = document.getElementById('busca');
    this.selectCategoria = document.getElementById('filtro-categoria');
    this.abas = document.querySelectorAll('.aba');
  }

  async iniciar() {
    await this.carregarCategorias();
    await this.carregarAnuncios();
    this.ligarEventos();
  }

  async carregarCategorias() {
    const categorias = await Api.get('/api/categorias');
    categorias.forEach(categoria => {
      const opcao = document.createElement('option');
      opcao.value = categoria.id;
      opcao.textContent = categoria.nome;
      this.selectCategoria.appendChild(opcao);
    });
  }

  async carregarAnuncios() {
    const parametros = new URLSearchParams();
    if (this.tipoAtual) parametros.set('tipo', this.tipoAtual);
    if (this.selectCategoria.value) parametros.set('categoria', this.selectCategoria.value);

    try {
      const dados = await Api.get('/api/anuncios?' + parametros.toString());
      this.anuncios = dados.map(item => new Anuncio(item));
      this.renderizar();
    } catch (erro) {
      this.contador.textContent = erro.message;
    }
  }

  anunciosFiltrados() {
    const termo = this.campoBusca.value.trim().toLowerCase();
    return this.anuncios.filter(anuncio =>
      anuncio.titulo.toLowerCase().includes(termo) ||
      anuncio.descricao.toLowerCase().includes(termo)
    );
  }

  renderizar() {
    const visiveis = this.anunciosFiltrados();
    Util.limparLista(this.lista);

    visiveis.forEach(anuncio => {
      const card = this.modelo.content.cloneNode(true);
      Util.preencher(card, {
        tipo: anuncio.rotuloTipo,
        categoria: anuncio.categoria,
        titulo: anuncio.titulo,
        descricao: anuncio.descricao,
        condicao: anuncio.rotuloCondicao,
        preco: anuncio.precoFormatado,
        vendedor: `${anuncio.vendedor} · ${anuncio.dataFormatada}`,
        contato: anuncio.contatoTexto
      });
      card.querySelector('[data-campo="tipo"]')
        .classList.add(anuncio.ehDoacao ? 'selo-doacao' : 'selo-venda');
      card.querySelector('[data-campo="preco"]')
        .classList.add(anuncio.ehDoacao ? 'preco-gratis' : 'preco-venda');
      this.montarGaleria(card, anuncio);
      this.lista.appendChild(card);
    });

    this.aviso.classList.toggle('oculto', visiveis.length > 0);
    this.contador.textContent = visiveis.length === 1
      ? '1 peça encontrada'
      : `${visiveis.length} peças encontradas`;
  }

  // Foto principal + miniaturas clicáveis (até 3 imagens)
  montarGaleria(card, anuncio) {
    const principal = card.querySelector('.foto-principal');
    const semFoto = card.querySelector('.sem-foto');
    const caixaMiniaturas = card.querySelector('.miniaturas');

    if (!anuncio.temImagens) {
      principal.classList.add('oculto');
      return;
    }

    semFoto.classList.add('oculto');
    principal.src = anuncio.imagemPrincipal;
    principal.alt = anuncio.titulo;

    if (anuncio.imagens.length < 2) return;

    anuncio.imagens.forEach((endereco, indice) => {
      const miniatura = this.modeloMiniatura.content.cloneNode(true);
      const botao = miniatura.querySelector('.miniatura');
      const imagem = miniatura.querySelector('img');
      imagem.src = endereco;
      imagem.alt = `Foto ${indice + 1} de ${anuncio.titulo}`;
      botao.addEventListener('click', () => { principal.src = endereco; });
      caixaMiniaturas.appendChild(miniatura);
    });
  }

  ligarEventos() {
    this.campoBusca.addEventListener('input', () => this.renderizar());
    this.selectCategoria.addEventListener('change', () => this.carregarAnuncios());
    this.abas.forEach(aba => {
      aba.addEventListener('click', () => {
        this.abas.forEach(outra => outra.classList.remove('ativa'));
        aba.classList.add('ativa');
        this.tipoAtual = aba.dataset.tipo;
        this.carregarAnuncios();
      });
    });
  }
}

Sessao.iniciar().then(() => new Vitrine().iniciar());
