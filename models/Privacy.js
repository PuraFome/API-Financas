const pool = require('../database/connection');

class Privacy {
  async exportarUsuario(usuarioId) {
    const [usuario] = await pool.query(
      'SELECT id, nome, email, cpf, criado_em FROM usuarios WHERE id = ?',
      [usuarioId]
    );
    if (!usuario[0]) return null;

    const [categorias] = await pool.query(
      'SELECT id, nome, tipo, classificacao FROM categorias WHERE usuario_id = ? ORDER BY id',
      [usuarioId]
    );
    const [fontesDestinos] = await pool.query(
      'SELECT id, nome, tipo, dia_fechamento, dia_vencimento, limite, reserva FROM fontes_destinos WHERE usuario_id = ? ORDER BY id',
      [usuarioId]
    );
    const [lancamentos] = await pool.query(
      `SELECT id, tipo, descricao, valor, data, categoria_id, fonte_destino_id,
              parcela_atual, total_parcelas, grupo_parcelamento, criado_em
       FROM lancamentos WHERE usuario_id = ? ORDER BY data, id`,
      [usuarioId]
    );

    return {
      exportadoEm: new Date().toISOString(),
      usuario: usuario[0],
      categorias,
      fontesDestinos,
      lancamentos
    };
  }

  async excluirUsuario(usuarioId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM lancamentos WHERE usuario_id = ?', [usuarioId]);
      await conn.query('DELETE FROM categorias WHERE usuario_id = ?', [usuarioId]);
      await conn.query('DELETE FROM fontes_destinos WHERE usuario_id = ?', [usuarioId]);
      const [result] = await conn.query('DELETE FROM usuarios WHERE id = ?', [usuarioId]);
      await conn.commit();
      return result.affectedRows === 1;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }
}

module.exports = new Privacy();
