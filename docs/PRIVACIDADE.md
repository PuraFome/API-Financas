# Privacidade e dados pessoais

Este documento descreve os controles implementados neste projeto. Ele não substitui a definição das responsabilidades, finalidades, bases legais, prazos de retenção e avisos que cabem ao controlador antes de uma implantação real.

## Dados tratados

| Dados | Uso no produto | Armazenamento |
|---|---|---|
| Nome e e-mail | Identificação e acesso à conta | `usuarios` |
| Senha | Autenticação | Hash Argon2id em `usuarios.senha_hash`; hashes bcrypt legados são atualizados após login válido. Entradas limitadas a 1.024 bytes |
| Categorias e fontes/destinos | Organização dos registros financeiros | Tabelas por usuário |
| Lançamentos | Funcionalidades de controle financeiro e relatórios | Tabela por usuário |
| IP de conexão | Contagem temporária de tentativas de autenticação | Memória do processo; não é gravado pela aplicação |

O CPF não é necessário às funções da API. O cadastro deixou de coletá-lo e a migração `002_remover_cpf.sql` apaga a coluna e seus valores existentes antes da API começar a aceitar requisições. A decisão aplica a minimização/necessidade prevista no [art. 6º, III, da LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) e no [art. 5º(1)(c) do RGPD](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/). Isso reduz dados sem finalidade no produto, mas não determina, por si só, a base legal nem substitui a avaliação do controlador.

## Controles implementados

- Consultas de recursos financeiros são limitadas ao identificador da conta autenticada.
- Hashes de senha e tokens não são escritos nos logs da aplicação.
- Respostas da API incluem `Cache-Control: no-store`.
- Respostas autenticadas verificam se a conta ainda existe, invalidando tokens após exclusão da conta.
- `GET /auth/exportacao` permite baixar um JSON com os dados da conta, categorias, fontes/destinos e lançamentos.
- `PATCH /auth/me` permite corrigir nome e e-mail da conta.
- `DELETE /auth/me` exige senha novamente e exclui, em transação, os dados associados à conta no banco da aplicação.
- Tentativas de login e cadastro têm limites temporários por endereço de conexão.

## Retenção, backups e incidentes

O projeto não implementa uma política de expiração automática de contas ou lançamentos. A exclusão pela API não elimina cópias de segurança mantidas pela infraestrutura. Um responsável pela implantação deve definir e divulgar prazos de retenção dos backups e um procedimento de restauração e eliminação compatível.

O seed com contas e registros demonstrativos é montado apenas pelo override de desenvolvimento. A composição base de produção não carrega esse seed.

Antes de usar dados reais, o responsável deve designar quem avalia incidentes, mantém os registros e faz comunicações às pessoas afetadas e às autoridades quando exigido. Prazos e critérios dependem da jurisdição e das circunstâncias. Consulte a [orientação da ANPD sobre comunicação de incidentes](https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis).

## Pontos que dependem do deployment

Antes de operação com usuários reais, documentar pelo menos:

- controlador, contato de privacidade e canais para solicitações;
- finalidade e base legal de cada dado pessoal tratado;
- provedores que hospedam a API, o banco, os logs e os backups, e eventuais transferências internacionais;
- prazos de retenção por tipo de dado, incluindo backups;
- procedimento e prazos internos para pedidos de acesso, correção, exportação e exclusão;
- plano de resposta a incidentes, responsáveis e critérios de comunicação;
- proteção TLS, cópias de segurança cifradas, gestão de segredos e monitoramento do ambiente escolhido.

O rate limit atual mantém contadores apenas em memória e é adequado somente a uma instância da API. Em deployment com múltiplas instâncias, trocar por armazenamento compartilhado antes de expor o serviço.
