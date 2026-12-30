# Progresso do HomeOS

## Entregue e verificado localmente

- Aplicação instalável com manifesto pt-BR, ícones, build relativo, recursos locais, cache offline e consulta de atualização. Fluxo de publicação Pages pronto no branch main. Nenhum envio externo do projeto.
- Banco com migração aditiva, consulta por imóvel, cadastros, filtros, relacionamentos, anexos, histórico de alterações, favoritos, transferência, proteção contra exclusão de vínculos e desfazer para registros elegíveis.
- Perfil por imóvel, seleção de módulos reutilizável, visibilidade separada de ativação, painel reordenável, temas, destaque, modos e atalho móvel.
- Cadastro de imóveis, ambientes, inventário, equipamentos, manutenções, projetos, etapas, insumos, propostas, fotos, problemas, prestadores, tarefas, documentos, garantias, contas, estoque, compras e módulos técnicos opcionais. Agenda mensal, semanal e lista, lembretes no app e ICS.
- Progresso ponderado, saldos de obra, materiais, custos, preços normalizados, agrupamento financeiro, cálculos auxiliares e registros de avaliação. Comparação de imagens e propostas.
- Backup ZIP v1, senha opcional via Web Crypto, validação, prévia, mesclagem transacional e substituição explícita. JSON, CSV de resumo, impressão local para PDF, QR por ID, câmera e leitura de imagem. Bloqueio local e privacidade visual.

## Decisões e problemas corrigidos

- Uma tabela tipada e indexada atende vários módulos por discriminador. A tabela e o arquivo possuem versões independentes. CSS responsivo e gráficos HTML evitam dependências extras. Arquivos são parte do registro para manter a gravação atômica.
- O ambiente estava vazio. O WebKit precisou de bibliotecas Linux locais. O build inicial usava uma entrada de fonte indisponível. Corrigidas importação, CSP da fonte, contraste de botões escuros, comportamento do bloqueio com formulário aberto, consulta transitória durante troca de imóvel e sincronização dos testes com a montagem da interface.
- A demonstração inicial aparece automaticamente em imóvel próprio, removível após cadastrar um imóvel real. Há uma etapa opcional de configuração pelo botão da capa. Sem cadastro remoto.

## Verificações

- TypeScript estrito, build de produção, 27 entradas no cache e revisão de telas claras e escuras, incluindo 390 e 1440 px. Verificado manualmente o escopo /homeos/ em servidor estático local no Chromium e no WebKit, com recarga e abertura da calculadora sob rede desativada.
- Vitest com fake-indexeddb, 12 testes aprovados. Inclui orçamento, materiais, centavos, energia, volume, patrimônio, contas, estoque, recorrência, integridade de vínculos, perfis de visibilidade, transferência, persistência de 3.000 registros com 500 equipamentos, restauração com anexo, senha errada, versão inválida e migração v1 → v2.
- Playwright, 6 cenários em cada um dos dois motores, 12 aprovações. Cadastro real e de itens offline, ocultação, modo minimalista, backup criptografado com mesclagem, leitura de QR gerado, consulta de atualização sem nova versão, estoque, anexo, recorrência e bloqueio na reabertura. Não foi usado iPhone físico.

## Pendências e próximos passos

1. Homologar a instalação pelo Safari, câmera ao vivo, teclado, impressão, download pelo Arquivos, quotas reais e atualização entre duas versões publicadas. Confirmar o workflow em repositório escolhido pelo usuário. O teste de atualização atual cobre a consulta sem mudança de versão.
2. Ampliar testes de interface para todos os formulários, filtros, importações, ordenação, exclusões, mudanças concorrentes, comparação de propostas e cálculo anual. Simular acervos grandes com mídia em iOS. Migrar anexos para armazenamento incremental com miniaturas persistentes e processamento fora da thread de interface se necessário.
3. Aprofundar painéis especializados de consumo anual, avaliação histórica e comparação entre imóveis. Os gráficos atuais usam barras de consumo, médias e progresso. O financeiro depende dos vínculos manuais para conciliar pagamentos. Os relatórios usam impressão genérica com seleção de campos, sem diagramação dedicada por tipo. A galeria compara duas imagens, sem montagem automática de álbum.
4. Evoluir campos textuais para relações múltiplas de ambientes, serviços por visita, componentes e dependências de etapas. O mapa lógico atual é uma lista de conexões. A reutilização de registros usa cópia como modelo. O modelo salvo de perfil contém a seleção de módulos, sem paisagem visual completa. O histórico é uma trilha textual por registro, sem auditoria imutável ou restauração de revisões. A busca de conteúdo é limitada ao imóvel selecionado.
5. Ampliar as conversões de unidades, formatos de CSV, seleção de conflitos de backup por campo e regras de recorrência. O agendamento parte da última data e exige confirmação. O alerta de backup é mensal no aplicativo. Não há notificações com o app fechado, proteção criptográfica do IndexedDB, sincronização automática, monitoramento de rede ou integrações externas.
