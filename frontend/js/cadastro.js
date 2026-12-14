// ===== Página de cadastro =====
class FormularioCadastro {
  constructor() {
    this.formulario = document.getElementById('form-cadastro');
    this.mensagem = document.getElementById('mensagem');
  }

  iniciar() {
    this.formulario.addEventListener('submit', evento => this.enviar(evento));
  }

  async enviar(evento) {
    evento.preventDefault();
    const senha = document.getElementById('senha').value;
    const confirmacao = document.getElementById('confirmacao').value;

    if (senha !== confirmacao) {
      Util.mostrarMensagem(this.mensagem, 'As senhas não são iguais.');
      return;
    }

    const corpo = {
      nome: document.getElementById('nome').value,
      email: document.getElementById('email').value,
      telefone: document.getElementById('telefone').value,
      senha: senha
    };
    try {
      const dados = await Api.post('/api/cadastro', corpo);
      Util.mostrarMensagem(this.mensagem, dados.mensagem, false);
      setTimeout(() => { window.location.href = 'login.html'; }, 1200);
    } catch (erro) {
      Util.mostrarMensagem(this.mensagem, erro.message);
    }
  }
}

Sessao.iniciar().then(() => new FormularioCadastro().iniciar());
