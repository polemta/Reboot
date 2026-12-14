// ===== Página para publicar um anúncio =====
class FormularioAnuncio {
  static MAX_IMAGENS = 3;
  static TAMANHO_MAXIMO = 3 * 1024 * 1024; // 3 MB
  static FORMATOS = ['image/jpeg', 'image/png', 'image/webp'];

  constructor() {
    this.formulario = document.getElementById('form-anuncio');
    this.mensagem = document.getElementById('mensagem');
    this.selectCategoria = document.getElementById('categoria');
    this.blocoPreco = document.getElementById('bloco-preco');
    this.campoPreco = document.getElementById('preco');
    this.opcoesTipo = document.querySelectorAll('input[name="tipo"]');

    this.arquivos = []; // array de objetos File escolhidos pelo usuário
    this.campoImagens = document.getElementById('imagens');
    this.areaPrevias = document.getElementById('previas');
    this.modeloPrevia = document.getElementById('tpl-previa');
    this.contadorImagens = document.getElementById('contador-imagens');
    this.avisoImagens = document.getElementById('aviso-imagens');
  }

  async iniciar() {
    await this.carregarCategorias();
    this.opcoesTipo.forEach(opcao => opcao.addEventListener('change', () => this.atualizarPreco()));
    this.campoImagens.addEventListener('change', () => this.adicionarArquivos());
    this.formulario.addEventListener('submit', evento => this.enviar(evento));
    this.atualizarPreco();
    this.renderizarPrevias();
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

  tipoEscolhido() {
    return document.querySelector('input[name="tipo"]:checked').value;
  }

  atualizarPreco() {
    const ehVenda = this.tipoEscolhido() === 'venda';
    this.blocoPreco.classList.toggle('oculto', !ehVenda);
    this.campoPreco.required = ehVenda;
    if (!ehVenda) this.campoPreco.value = '';
  }

  // ----- Imagens -----
  adicionarArquivos() {
    let problema = '';
    const escolhidos = Array.from(this.campoImagens.files);

    escolhidos.forEach(arquivo => {
      if (this.arquivos.length >= FormularioAnuncio.MAX_IMAGENS) {
        problema = 'Você pode enviar no máximo 3 imagens.';
      } else if (!FormularioAnuncio.FORMATOS.includes(arquivo.type)) {
        problema = 'Use imagens JPG, PNG ou WEBP.';
      } else if (arquivo.size > FormularioAnuncio.TAMANHO_MAXIMO) {
        problema = `"${arquivo.name}" passa de 3 MB.`;
      } else {
        this.arquivos.push(arquivo);
      }
    });

    this.campoImagens.value = ''; // permite escolher o mesmo arquivo de novo
    this.avisoImagens.className = 'mensagem';
    this.avisoImagens.textContent = '';
    if (problema) Util.mostrarMensagem(this.avisoImagens, problema);
    this.renderizarPrevias();
  }

  removerArquivo(indice) {
    this.arquivos.splice(indice, 1);
    this.avisoImagens.className = 'mensagem';
    this.avisoImagens.textContent = '';
    this.renderizarPrevias();
  }

  renderizarPrevias() {
    Util.limparLista(this.areaPrevias);

    this.arquivos.forEach((arquivo, indice) => {
      const previa = this.modeloPrevia.content.cloneNode(true);
      const imagem = previa.querySelector('img');
      imagem.src = URL.createObjectURL(arquivo);
      imagem.addEventListener('load', () => URL.revokeObjectURL(imagem.src));
      previa.querySelector('.btn-remover-previa')
        .addEventListener('click', () => this.removerArquivo(indice));
      this.areaPrevias.appendChild(previa);
    });

    const total = this.arquivos.length;
    this.contadorImagens.textContent = total === 0
      ? 'Nenhuma imagem selecionada. JPG, PNG ou WEBP, até 3 MB cada.'
      : `${total} de ${FormularioAnuncio.MAX_IMAGENS} imagens selecionadas.`;
    this.campoImagens.disabled = total >= FormularioAnuncio.MAX_IMAGENS;
  }

  // ----- Envio -----
  async enviar(evento) {
    evento.preventDefault();

    const dados = new FormData();
    dados.append('titulo', document.getElementById('titulo').value);
    dados.append('categoria_id', this.selectCategoria.value);
    dados.append('condicao', document.getElementById('condicao').value);
    dados.append('tipo', this.tipoEscolhido());
    dados.append('preco', this.campoPreco.value);
    dados.append('descricao', document.getElementById('descricao').value);
    this.arquivos.forEach(arquivo => dados.append('imagens', arquivo));

    try {
      const resposta = await Api.post('/api/anuncios', dados);
      Util.mostrarMensagem(this.mensagem, resposta.mensagem, false);
      setTimeout(() => { window.location.href = 'meus-anuncios.html'; }, 1000);
    } catch (erro) {
      Util.mostrarMensagem(this.mensagem, erro.message);
    }
  }
}

Sessao.iniciar().then(() => {
  if (Sessao.exigirLogin()) new FormularioAnuncio().iniciar();
});
