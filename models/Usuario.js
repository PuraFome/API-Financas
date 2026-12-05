const pool = require('../database/connection');

const CATEGORIAS_PADRAO = [
  ['Salário', 'entrada', null],
  ['Outras entradas', 'entrada', null],
  ['Alimentação', 'saida', 'necessidade'],
  ['Moradia', 'saida', 'necessidade'],
  ['Saúde', 'saida', 'necessidade'],
  ['Mobilidade', 'saida', 'necessidade'],
  ['Lazer', 'saida', 'desejo'],
  ['Educação', 'saida', 'necessidade'],
  ['Outras saídas', 'saida', 'desejo']
];

class Usuario {
  async cadastrar({ nome, email, senhaHash }) {
    const conn = await pool.getConnection();
    try {
      // [Critério 1] Transação: cria o usuário + categorias padrão + fonte "Conta corrente" atomicamente.
      await conn.beginTransaction();

      // Inserir usuário
      const [result] = await conn.query(
        'INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)',
        [nome, email, senhaHash]
      );
      const usuarioId = result.insertId;

      // Inserir 9 categorias padrão
      const categoriasValues = CATEGORIAS_PADRAO.map(([nomeCat, tipo, classificacao]) => [
        usuarioId,
        nomeCat,
        tipo,
        classificacao
      ]);
      await conn.query(
        'INSERT INTO categorias (usuario_id, nome, tipo, classificacao) VALUES ?',
        [categoriasValues]
      );

      // Inserir fonte padrão "Conta corrente"
      await conn.query(
        'INSERT INTO fontes_destinos (usuario_id, nome, tipo) VALUES (?, ?, ?)',
        [usuarioId, 'Conta corrente', 'conta']
      );

      await conn.commit();
      return { id: usuarioId, nome, email };
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  async buscarPorEmail(email) {
    const [rows] = await pool.query(
      'SELECT id, nome, email, senha_hash FROM usuarios WHERE email = ?',
      [email]
    );
    return rows[0];
  }

  async buscarPorId(id) {
    const [rows] = await pool.query(
      'SELECT id, nome, email, criado_em FROM usuarios WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  async buscarPorIdComSenha(id) {
    const [rows] = await pool.query(
      'SELECT id, senha_hash FROM usuarios WHERE id = ?',
      [id]
    );
    return rows[0];
  }

  async atualizarSenhaHash(id, hashAnterior, novoHash) {
    const [result] = await pool.query(
      'UPDATE usuarios SET senha_hash = ? WHERE id = ? AND senha_hash = ?',
      [novoHash, id, hashAnterior]
    );
    return result.affectedRows === 1;
  }

  async existe(id) {
    const [rows] = await pool.query('SELECT 1 FROM usuarios WHERE id = ? LIMIT 1', [id]);
    return rows.length === 1;
  }

  async actualizarPerfil(id, { nome, email }) {
    const camposPermitidos = { nome: 'nome', email: 'email' };
    const entradas = Object.entries({ nome, email }).filter(([campo, valor]) =>
      camposPermitidos[campo] && valor !== undefined
    );
    if (!entradas.length) return null;
    const setClause = entradas.map(([campo]) => `${camposPermitidos[campo]} = ?`).join(', ');
    await pool.query(`UPDATE usuarios SET ${setClause} WHERE id = ?`, [...entradas.map(([, valor]) => valor), id]);
    return this.buscarPorId(id);
  }
}

module.exports = new Usuario();
