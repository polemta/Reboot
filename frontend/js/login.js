// ===== Página de login =====
class FormularioLogin {
  constructor() {
    this.formulario = document.getElementById('form-login');
    this.mensagem = document.getElementById('mensagem');
  }

  iniciar() {
    this.formulario.addEventListener('submit', evento => this.enviar(evento));
  }

  async enviar(evento) {
    evento.preventDefault();
    const corpo = {
      email: document.getElementById('email').value,
      senha: document.getElementById('senha').value
    };
    try {
      const dados = await Api.post('/api/login', corpo);
      const usuario = new Usuario(dados.usuario);
      window.location.href = usuario.ehAdmin ? 'admin.html' : 'index.html';
    } catch (erro) {
      Util.mostrarMensagem(this.mensagem, erro.message);
    }
  }
}

Sessao.iniciar().then(() => new FormularioLogin().iniciar());
