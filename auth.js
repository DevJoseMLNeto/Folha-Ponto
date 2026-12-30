// =====================================================================
// auth.js
// Módulo de acesso ao banco de dados (Supabase / PostgreSQL).
//
// Feito só com JavaScript puro, sem Node e sem Express.
// O navegador não conversa direto com o PostgreSQL, então a conexão
// passa pela API REST que o Supabase já coloca na frente do banco.
// Essa API se chama PostgREST, e a gente chama ela com o fetch().
//
// Estrutura do arquivo:
//   1. Configuração (URL e chave do projeto)
//   2. Classe SupabaseClient  -> cuida da conexão com a API
//   3. Classe UserRepository  -> busca usuário por nome e senha
// =====================================================================


// ---------------------------------------------------------------------
// 1. CONFIGURAÇÃO
// Pegue os dois valores no painel do Supabase:
// Project Settings > API
// ---------------------------------------------------------------------

// Endereço do seu projeto no Supabase
const SUPABASE_URL = 'https://btivepjstmskpobpmuwf.supabase.co';

// Chave pública (anon public). Ela fica visível no código do navegador.
// Por isso, qualquer pessoa que abrir o código consegue ler a tabela.
const SUPABASE_KEY = 'sb_publishable_ubN2FX9wjv0KXEUArfcjMQ_f1hqp1o_';


// ---------------------------------------------------------------------
// 2. CLASSE SupabaseClient
// Responsabilidade: falar com a API REST do Supabase.
// Ela não sabe nada sobre usuário ou senha, só sabe consultar tabelas.
// Assim dá pra reaproveitar em outras buscas depois.
// ---------------------------------------------------------------------
class SupabaseClient {
  // Recebe a URL e a chave do projeto e guarda dentro do objeto
  constructor(url, key) {
    this.url = url;
    this.key = key;
  }

  // Cabeçalhos que o Supabase exige em toda chamada:
  //   apikey         -> identifica o projeto
  //   Authorization  -> mesma chave, no formato Bearer
  //   Content-Type   -> avisa que os dados são JSON
  get headers() {
    return {
      apikey: this.key,
      Authorization: `Bearer ${this.key}`,
      'Content-Type': 'application/json'
    };
  }

  // select(tabela, filtros): faz um GET na tabela e devolve as linhas.
  //
  // API usada (REST do Supabase / PostgREST):
  //   GET {SUPABASE_URL}/rest/v1/{tabela}?select=*&coluna=eq.valor
  //
  // Exemplo: select('usuarios', { nome: 'jose' }) chama
  //   /rest/v1/usuarios?select=*&nome=eq.jose
  // O "eq." significa "igual a". É o filtro de igualdade do PostgREST.
  async select(table, filters = {}) {
    // select=* pede todas as colunas da tabela
    const params = new URLSearchParams({ select: '*' });

    // Monta um filtro "coluna=eq.valor" para cada item recebido.
    // O URLSearchParams já cuida de caracteres especiais no valor.
    for (const [column, value] of Object.entries(filters)) {
      params.append(column, `eq.${value}`);
    }

    // Chamada HTTP de verdade para o banco de dados
    const response = await fetch(`${this.url}/rest/v1/${table}?${params}`, {
      method: 'GET',
      headers: this.headers
    });

    // DEPURAÇÃO: mostra o que foi pedido e o status que o banco devolveu
    console.log('Supabase pedido:', `${this.url}/rest/v1/${table}?${params}`);
    console.log('Supabase status:', response.status);

    // Se o Supabase devolveu erro (chave errada, tabela que não existe...)
    if (!response.ok) {
      // Mostra o texto do erro que o Supabase mandou
      const detalhe = await response.text();
      console.error('Supabase erro:', response.status, detalhe);
      throw new Error(`Erro ${response.status} ao consultar a tabela ${table}`);
    }

    // O corpo da resposta é uma lista de linhas em JSON
    const rows = await response.json();

    // DEPURAÇÃO: lista vazia = nenhuma linha bateu com nome e senha (ou RLS ligado)
    console.log('Supabase linhas devolvidas:', rows);
    return rows;
  }
}


// ---------------------------------------------------------------------
// 3. CLASSE UserRepository   <-- é a classe do usuário e senha
// Responsabilidade: buscar usuário na tabela "usuarios".
// Ela usa o SupabaseClient para falar com o banco.
//
// Tabela esperada no Supabase: usuarios (colunas: nome, senha)
// ---------------------------------------------------------------------
class UserRepository {
  // Recebe um SupabaseClient pronto (injeção de dependência)
  constructor(client) {
    this.client = client;
    this.table = 'usuarios'; // nome da tabela no banco
  }

  // findByNameAndPassword(nome, senha)
  // É a busca pedida: procura pelo nome do usuário e pela senha.
  // Retorna o primeiro usuário encontrado, ou null se não achar.
  // Obs.: a senha é comparada em texto simples, como combinado.
  async findByNameAndPassword(nome, senha) {
    const rows = await this.client.select(this.table, { nome, senha });
    return rows.length > 0 ? rows[0] : null;
  }
}


// ---------------------------------------------------------------------
// CRIAÇÃO DOS OBJETOS
// Cria o cliente com a configuração e entrega ele ao repositório.
// Os outros arquivos podem usar a variável userRepository.
// ---------------------------------------------------------------------
const client = new SupabaseClient(SUPABASE_URL, SUPABASE_KEY);
const userRepository = new UserRepository(client);

// Exemplo de uso (descomente para testar no console do navegador):
// userRepository.findByNameAndPassword('jose', '1234').then(usuario => {
//   console.log(usuario ? 'Login ok' : 'Usuário ou senha inválidos');
// });