# Metas de qualidade do MVP

Este projeto usa a **ISO/IEC 25010:2023** como modelo para organizar critérios de qualidade do produto. Esta matriz é uma referência de engenharia e não declara certificação nem conformidade auditada.

| Característica | Evidência atual | Critério de aceite para a próxima entrega |
|---|---|---|
| Adequação funcional | CRUD, relatórios, importação/exportação e indicadores | As operações estão listadas no [OpenAPI](openapi.yaml), mas vários parâmetros e schemas de request/response ainda não estão descritos; exemplos e regras estão no README e na referência HTML. Operações de cada conta permanecem isoladas |
| Confiabilidade | Transações em cadastro, importação (recursos e lançamentos), parcelas e exclusão de conta; encaminhamento comum de erros assíncronos; pool com fila limitada | Testes de integração executados pela CI cobrem fluxos HTTP, banco e rollback; ampliar cenários de falha antes de release |
| Segurança | JWT HS256, verificação da conta por requisição, Argon2id para senhas novas, migração transparente de bcrypt legado, limites de autenticação, cabeçalhos, execução Docker sem root e `npm audit` na CI; modelo de ameaças em [`SEGURANCA.md`](SEGURANCA.md) | Gestão de segredo/TLS no deployment e armazenamento compartilhado do rate limit se houver múltiplas instâncias |
| Eficiência de desempenho | Paginação, limites de corpo e limite configurável do pool | Definir metas de latência e carga e medir com ambiente e dados representativos antes de expor a usuários reais |
| Compatibilidade | Node.js 20+, MySQL 8+, OpenAPI 3.1, execução Docker | CI instala pelo lockfile e executa testes unitários e integração com MySQL |
| Capacidade de interação | Respostas JSON de erro consistentes, documentação e demonstração; smoke automatizado valida a configuração de base URL e fluxos principais; abas seguem navegação por teclado do WAI-ARIA APG | Validar com leitores de tela e oferecer linguagem clara nos fluxos de exportação/exclusão |
| Manutenibilidade | Cada endpoint tem módulo próprio com dependências focadas; autenticação, categorias, fontes/destinos, lançamentos, importação e saúde financeira em serviços; validação de cartão compartilhada; esquema acompanhado por migrações; `app.js` separado do bootstrap | Manter testes de regressão nas regras de domínio |
| Flexibilidade | Configuração validada por ambiente e Compose separado para desenvolvimento | Documentar configuração suportada por provedor e evitar segredo ou dado de demonstração em produção |
| Segurança operacional | Healthcheck, encerramento gracioso e logs sem corpo ou mensagem de erro potencialmente sensível | Definir backup/restauração, retenção, monitoramento e resposta a incidentes para o ambiente escolhido |

## Limites atuais

- Validação local registrada em 2026-12-05: `npm test` aprovou 273 testes; a integração contra MySQL/API no Docker aprovou 18 testes; `npm run test:front-smoke` concluiu com `SMOKE OK`; `npm audit --audit-level=moderate` encontrou 0 vulnerabilidades. Esses resultados descrevem esta revisão e não substituem a execução da CI em cada mudança posterior.
- A CI executa os testes de integração com MySQL e dados demonstrativos, reinicia a API para zerar o rate limit em memória e depois executa o smoke do frontend; cobertura de falhas do banco ainda é limitada.
- O rate limit é local ao processo; não deve ser usado atrás de múltiplas instâncias sem um armazenamento compartilhado.
- O token continua no `localStorage` da demonstração estática; a documentação registra o risco de XSS.
- A migração `002_remover_cpf.sql` elimina o CPF legado ao iniciar a nova versão; faça backup conforme a política do ambiente antes de atualizar bancos existentes.
- Bases legais, controlador/operador, fornecedores, transferências internacionais, prazos de retenção e procedimento de incidentes precisam ser definidos para cada deployment. Consulte [`PRIVACIDADE.md`](PRIVACIDADE.md).

Referência: [ISO/IEC 25010:2023 — Product quality model](https://www.iso.org/standard/78176.html).

Para armazenamento de senhas, Argon2id usa os parâmetros mínimos recomendados pela [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) (19 MiB, 2 iterações, paralelismo 1). Hashes bcrypt são aceitos somente como legado e atualizados ao autenticar com sucesso.

A navegação de teclado das abas segue o [WAI-ARIA APG Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/); leitores de tela ainda precisam de validação manual antes de uma alegação de acessibilidade mais ampla.
