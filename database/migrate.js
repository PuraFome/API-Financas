const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('./connection');

const migrationsPath = path.join(__dirname, 'migrations');
const baselineColumns = {
  usuarios: ['id', 'nome', 'email', 'cpf', 'senha_hash', 'criado_em'],
  categorias: ['id', 'usuario_id', 'nome', 'tipo', 'classificacao'],
  fontes_destinos: ['id', 'usuario_id', 'nome', 'tipo', 'dia_fechamento', 'dia_vencimento', 'limite', 'reserva'],
  lancamentos: ['id', 'usuario_id', 'tipo', 'descricao', 'valor', 'data', 'categoria_id', 'fonte_destino_id', 'parcela_atual', 'total_parcelas', 'grupo_parcelamento', 'criado_em']
};
const baselineTables = Object.keys(baselineColumns);

async function listarTabelasDaAplicacao() {
  const [rows] = await pool.query(
    `SELECT TABLE_NAME AS tabela, COLUMN_NAME AS coluna FROM information_schema.columns
     WHERE table_schema = DATABASE() AND TABLE_NAME IN (?)`,
    [baselineTables]
  );
  const tabelas = new Map(baselineTables.map(table => [table, new Set()]));
  for (const row of rows) tabelas.get(row.tabela)?.add(row.coluna);
  return tabelas;
}

async function executarSql(sql) {
  // As migrações devem separar instruções por ponto e vírgula fora de strings.
  // O baseline atual contém somente DDL sem ponto e vírgula em literais.
  for (const statement of sql.split(';').map(item => item.trim()).filter(Boolean)) {
    await pool.query(statement);
  }
}

async function migrar() {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version VARCHAR(191) PRIMARY KEY,
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  const files = (await fs.readdir(migrationsPath))
    .filter(file => /^\d{3}_[a-z0-9_-]+\.sql$/i.test(file))
    .sort();
  const [appliedRows] = await pool.query('SELECT version FROM schema_migrations');
  const applied = new Set(appliedRows.map(row => row.version));

  if (!applied.size) {
    if (!files.length) throw new Error('Nenhum arquivo de migração foi encontrado.');
    const tables = await listarTabelasDaAplicacao();
    const existente = baselineTables.filter(table => tables.get(table).size > 0);
    const inicial = files[0];

    const baselineCompleto = baselineTables.every(table =>
      baselineColumns[table].every(column => tables.get(table).has(column))
    );
    if (baselineCompleto) {
      await pool.execute('INSERT INTO schema_migrations (version) VALUES (?)', [inicial]);
      applied.add(inicial);
      process.stdout.write(JSON.stringify({ level: 'info', event: 'migration_baseline_adopted', version: inicial }) + '\n');
    } else if (existente.length > 0) {
      throw new Error(`Banco parcialmente inicializado ou incompatível (${existente.join(', ')}). Faça backup e restaure o schema antes de migrar.`);
    }
  }

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await fs.readFile(path.join(migrationsPath, file), 'utf8');
    await executarSql(sql);
    await pool.execute('INSERT INTO schema_migrations (version) VALUES (?)', [file]);
    process.stdout.write(JSON.stringify({ level: 'info', event: 'migration_applied', version: file }) + '\n');
  }
}

if (require.main === module) {
  migrar()
    .catch(error => {
      process.stderr.write(JSON.stringify({ level: 'error', event: 'migration_failed', message: error.message }) + '\n');
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}

module.exports = { migrar };
