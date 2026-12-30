// =====================================================================
// login.js
// Lógica da tela de login.
//
// Fluxo:
//   1. O usuário digita nome e senha e clica em Entrar.
//   2. Chamamos userRepository.findByNameAndPassword (do auth.js).
//   3. Se a API devolver o usuário (retorno OK), gravamos o aviso
//      "logado" na sessionStorage e mandamos para o index.html.
//   4. Se devolver null ou der erro, mostramos a mensagem e ficamos aqui.
// =====================================================================

// Nome do aviso guardado na sessão. O index.html confere esse mesmo nome.
const SESSION_KEY = 'agenda_logado';

const loginForm = document.getElementById('loginForm');
const loginBtn = document.getElementById('loginBtn');
const loginMsg = document.getElementById('loginMsg');

// Ao abrir a tela de login, apaga o aviso de logado.
// Assim, para voltar ao index, é preciso digitar usuário e senha de novo.
sessionStorage.removeItem(SESSION_KEY);

loginForm.addEventListener('submit', async (event) => {
  // Impede a página de recarregar quando o formulário é enviado
  event.preventDefault();

  const nome = document.getElementById('nome').value.trim();
  const senha = document.getElementById('senha').value;

  // DEPURAÇÃO: mostra no console o que foi digitado nos campos.
  // Os colchetes deixam ver espaços sobrando no começo ou no fim.
  // Remova este log quando terminar os testes.
  console.log('Usuário digitado: [' + nome + ']');
  console.log('Senha digitada: [' + senha + ']');

  loginMsg.textContent = '';
  loginBtn.disabled = true;
  loginBtn.textContent = 'Entrando...';

  try {
    // Chamada ao banco: usa a classe UserRepository do auth.js
    const usuario = await userRepository.findByNameAndPassword(nome, senha);

    if (usuario) {
      // Retorno OK: libera o index
      sessionStorage.setItem(SESSION_KEY, 'true');
      window.location.replace('index.html');
    } else {
      loginMsg.textContent = 'Usuário ou senha inválidos.';
    }
  } catch (erro) {
    // Erro de conexão, chave errada, tabela que não existe...
    console.error(erro);
    loginMsg.textContent = 'Não foi possível conectar. Tente de novo.';
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Entrar';
  }
});