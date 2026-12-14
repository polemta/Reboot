// ===== Classes compartilhadas por todas as páginas =====

// Comunicação com o servidor
class Api {
  static async requisicao(url, metodo = 'GET', corpo = null) {
    const opcoes = { method: metodo, headers: {} };
    if (corpo instanceof FormData) {
      opcoes.body = corpo; // envio de arquivos: o navegador define o Content-Type sozinho
    } else if (corpo) {
      opcoes.headers['Content-Type'] = 'application/json';
      opcoes.body = JSON.stringify(corpo);
    }
    const resposta = await fetch(url, opcoes);
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) throw new Error(dados.erro || 'Erro na requisição.');
    return dados;
  }

  static get(url) { return Api.requisicao(url); }
  static post(url, corpo) { return Api.requisicao(url, 'POST', corpo); }
  static put(url, corpo) { return Api.requisicao(url, 'PUT', corpo); }
  static delete(url) { return Api.requisicao(url, 'DELETE'); }
}

class Usuario {
  constructor(dados) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.email = dados.email;
    this.telefone = dados.telefone || '';
    this.tipo = dados.tipo;
    this.criadoEm = dados.criado_em || null;
  }

  get ehAdmin() {
    return this.tipo === 'admin';
  }

  get primeiroNome() {
    return this.nome.split(' ')[0];
  }
}

class Anuncio {
  constructor(dados) {
    this.id = dados.id;
    this.titulo = dados.titulo;
    this.descricao = dados.descricao;
    this.condicao = dados.condicao;
    this.tipo = dados.tipo;
    this.preco = dados.preco === null ? null : Number(dados.preco);
    this.status = dados.status;
    this.categoria = dados.categoria;
    this.vendedor = dados.vendedor;
    this.contatoEmail = dados.contato_email;
    this.contatoTelefone = dados.contato_telefone;
    this.criadoEm = new Date(dados.criado_em);
    this.imagens = dados.imagens || [];
  }

  get ehDoacao() {
    return this.tipo === 'doacao';
  }

  get rotuloTipo() {
    return this.ehDoacao ? 'Doação' : 'Venda';
  }

  get precoFormatado() {
    if (this.ehDoacao) return 'Grátis';
    return this.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  get rotuloCondicao() {
    const rotulos = {
      excelente: 'Excelente',
      bom: 'Bom',
      regular: 'Regular',
      para_reparo: 'Para reparo'
    };
    return rotulos[this.condicao];
  }

  get dataFormatada() {
    return this.criadoEm.toLocaleDateString('pt-BR');
  }

  get contatoTexto() {
    if (!this.contatoEmail) return 'Entre na sua conta para ver o contato.';
    return this.contatoTelefone ? `${this.contatoEmail} · ${this.contatoTelefone}` : this.contatoEmail;
  }

  get estaDisponivel() {
    return this.status === 'disponivel';
  }

  get temImagens() {
    return this.imagens.length > 0;
  }

  get imagemPrincipal() {
    return this.temImagens ? this.imagens[0] : null;
  }
}

// Funções de apoio para mexer na página
class Util {
  // Preenche os elementos com data-campo="nome" usando um objeto { nome: valor }
  static preencher(no, campos) {
    Object.keys(campos).forEach(chave => {
      const alvo = no.querySelector(`[data-campo="${chave}"]`);
      if (alvo) alvo.textContent = campos[chave];
    });
  }

  static mostrarMensagem(elemento, texto, ehErro = true) {
    elemento.textContent = texto;
    elemento.classList.toggle('erro', ehErro);
    elemento.classList.toggle('sucesso', !ehErro);
  }

  static limparLista(elemento) {
    while (elemento.firstChild) elemento.removeChild(elemento.firstChild);
  }
}
