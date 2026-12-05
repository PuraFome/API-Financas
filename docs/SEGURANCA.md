# Revisão de segurança e modelo de ameaças

Esta revisão descreve a superfície atual do MVP e orienta a priorização de controles. É uma análise de engenharia baseada no [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html) e no [OWASP ASVS 5.0.0](https://asvs.owasp.org/); não é pentest, auditoria independente, certificação ou garantia de ausência de vulnerabilidades.

## Escopo e limites de confiança

- **Cliente:** demonstração web estática em GitHub Pages; envia credenciais e JWT à API.
- **API:** Node.js/Express; autentica JWT e valida autorização por conta.
- **Banco:** MySQL, acessado apenas pela API com prepared statements.
- **Operação:** Docker Compose para execução simples; proxy, domínio, TLS, armazenamento de segredo, backups e monitoramento são definidos pelo deployment.
- **Dados de maior impacto:** credenciais, tokens e registros financeiros vinculados a contas.

As fronteiras principais são navegador ↔ API, API ↔ MySQL e deployment ↔ serviços externos. O modelo assume que dependências e hosts do deployment podem falhar ou ser comprometidos; não assume que uma origem CORS seja uma fronteira de autenticação.

## Ameaças, controles e risco residual

| Ameaça | Controles implementados | Risco residual / ação antes de produção |
|---|---|---|
| Acesso a dados de outra conta por IDOR | Consultas filtradas pelo usuário autenticado; respostas 404 para recursos alheios; testes de regressão | Expandir testes de autorização para toda nova rota e repetir revisão a cada mudança de modelo |
| Roubo ou adivinhação de senha | Argon2id com parâmetros OWASP mínimos; bcrypt legado migra após login válido; limite de senha e tentativas | Ativar armazenamento compartilhado para rate limit se houver múltiplas instâncias; avaliar MFA e recuperação segura de conta para produto público |
| Roubo/reutilização de JWT | HS256, segredo obrigatório com mínimo de 32 caracteres, expiração de uma hora e validação da existência da conta | Frontend de demonstração guarda JWT em `localStorage`; XSS pode exfiltrá-lo. Para produto real, adotar sessão em cookie `HttpOnly`, `Secure`, `SameSite` e proteção CSRF adequada |
| Injeção em consultas | `mysql2` com parâmetros em consultas; sem SQL construído a partir de valores recebidos | Continuar revisão de consultas e dependências; não concatenar dados de entrada em SQL |
| Injeção de fórmula em planilhas | Exportação de lançamentos é XLSX; campos textuais são células `inlineStr` escapadas como XML e não geram elementos de fórmula | O modelo CSV contém apenas cabeçalho e exemplo fixo; se uma exportação CSV de dados for criada, aplicar mitigação específica para planilhas e testar Excel/LibreOffice conforme a orientação [OWASP para CSV Injection](https://owasp.org/www-community/attacks/CSV_Injection) |
| Abuso de endpoints de autenticação ou consumo excessivo | Limites por IP, limite de corpo HTTP, limite de conexões do pool, fila limitada e importação limitada | Rate limit é por processo; definir metas de carga e ajustar capacidade após medições do deployment |
| Vazamento por logs ou cache | Logger não grava corpo, e-mail, token ou mensagem de exceção; respostas usam `no-store`; request ID opaco | Provedor pode registrar IP e metadados; definir retenção, acesso e política de logs no deployment |
| Exposição por transporte, segredo ou cópia de segurança | `.env.example` não contém chave JWT utilizável; produção rejeita o segredo de exemplo legado; API executa como usuário não-root no container | Configurar TLS ponta a ponta até o proxy, segredo aleatório fora da imagem, backups cifrados e teste de restauração antes de dados reais |
| Falha ou corrupção em operações multi-etapa | Transações para cadastro, importação, exclusão e operações parceladas; CI cobre fluxos e rollback | A suíte de integração ainda depende de execução com Docker/MySQL; aumentar testes de indisponibilidade e restauração no ambiente alvo |
| Dependência vulnerável ou alterada | Lockfile versionado, `npm ci`, `npm audit` na CI | Auditar regularmente e revisar atualizações; auditoria automática não substitui análise de origem e configuração |

## Verificações contínuas

- Cada pull request executa testes unitários, auditoria npm e testes de integração com MySQL em Docker.
- Alterações em autenticação, autorização, dados pessoais, importação ou consultas exigem revisão dos riscos desta matriz e testes de regressão correspondentes.
- Antes de produção, revisar a configuração efetiva do provedor, TLS, origens CORS, segredos, acesso ao banco, backup/restauração, retenção e resposta a incidentes.
- Após incidente, nova integração de terceiros ou mudança de topologia, atualizar este modelo e os documentos de [privacidade](PRIVACIDADE.md) e [qualidade](QUALIDADE.md).

## Referências

- [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)
- [OWASP ASVS 5.0.0](https://asvs.owasp.org/)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
