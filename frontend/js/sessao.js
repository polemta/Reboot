// ===== Controle de login e menu (usado em todas as páginas) =====
class Sessao {
  static usuario = null;

  static async iniciar() {
    try {
      const dados = await Api.get('/api/me');
      Sessao.usuario = dados.usuario ? new Usuario(dados.usuario) : null;
    } catch (erro) {
      Sessao.usuario = null;
    }
    Sessao.atualizarMenu();
    const botaoSair = document.getElementById('btn-sair');
    if (botaoSair) botaoSair.addEventListener('click', Sessao.sair);
    return Sessao.usuario;
  }

  static atualizarMenu() {
    const logado = Sessao.usuario !== null;
    const admin = logado && Sessao.usuario.ehAdmin;

    document.querySelectorAll('[data-visivel]').forEach(elemento => {
      const regra = elemento.dataset.visivel;
      const mostrar =
        (regra === 'visitante' && !logado) ||
        (regra === 'logado' && logado) ||
        (regra === 'admin' && admin);
      elemento.classList.toggle('mostrar', mostrar);
    });

    const saudacao = document.getElementById('saudacao');
    if (saudacao && logado) saudacao.textContent = `Olá, ${Sessao.usuario.primeiroNome}`;
  }

  // Páginas protegidas: devolve false e redireciona se não tiver permissão
  static exigirLogin() {
    if (!Sessao.usuario) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  }

  static exigirAdmin() {
    if (!Sessao.usuario || !Sessao.usuario.ehAdmin) {
      window.location.href = 'index.html';
      return false;
    }
    return true;
  }

  static async sair() {
    await Api.post('/api/logout');
    window.location.href = 'index.html';
  }
}
