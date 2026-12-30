# HomeOS

Central residencial local em português brasileiro. A aplicação é uma PWA estática. Não requer conta, servidor de dados, assinatura, domínio próprio, App Store ou chave de API. O primeiro acesso online baixa a interface, fontes e fotos de exemplo. Os registros ficam no navegador ou aplicativo instalado, sem envio automático para o GitHub.

## Primeiro uso

1. A abertura inicial mostra **Casa Horizonte**, um imóvel de demonstração separado. Use **Cadastrar meu imóvel** para começar com uma base vazia. Só o nome é necessário. Escolha perfil, módulos, visual, tema e nome de usuário se desejar.
2. Troque de imóvel pelo seletor na capa. Depois de criar o seu, o seletor permite remover a demonstração com confirmação. Um cadastro feito dentro da demonstração pertence a ela e também será excluído se ela for removida.
3. Em Ambientes, cadastre um cômodo. Em Inventário ou Equipamentos, registre o nome e escolha o ambiente. Edite para anexar fotos, manuais ou notas. A primeira foto compatível vira capa. Em **Histórico e vínculos**, consulte registros associados. Para mover um bem a outro imóvel real, altere Imóvel, salve e selecione o ambiente no destino. Vínculos antigos ficam desvinculados, sem apagar os registros de origem.
4. Em Manutenções ou Tarefas, escolha uma data. Em **Mais detalhes**, informe intervalo, unidade de repetição e antecedência em dias. Concluir oferece criar a próxima ocorrência a partir da data anterior. Sem unidade, o intervalo usa dias. O sino usa sete dias de antecedência se não houver valor informado. Não há alertas em segundo plano. Exporte ICS na Agenda para importar eventos de dia inteiro no calendário.
5. Para uma reforma, grave o projeto antes de criar etapas, materiais, propostas e imagens de evolução. Indique o projeto diretamente nos lançamentos. O percentual representa etapas concluídas, ponderadas pelo peso positivo ou 1. O saldo usa o orçamento atualizado ou inicial menos gastos informados e compromissos ainda não pagos. Atualize esses compromissos manualmente. O progresso não é medição física.
6. O custo informado prevalece sobre a soma de mão de obra e materiais. Um material comprado usa quantidade × valor unitário. O financeiro reúne custos habilitados. Vincule pagamentos ao registro de origem para substituir seu custo no somatório. Uma entrada independente com o mesmo nome não será conciliada. A compra parcial deve ser acompanhada separadamente. Em patrimônio, declare quais bens estão fora do valor do imóvel e informe a estimativa do lote.
7. Em **Mais** no celular ou **Todos os módulos** no computador, acesse os outros recursos. Há cadastros de instalações, piscina, jardim, segurança, rede, prestadores, contas, problemas, documentos, garantias, estoque e compras. Os formulários compartilham campos, arquivos, busca, favoritos, vínculos e o comando **Usar como modelo**. Instalações e piscina são registros informativos. Consulte profissionais para avaliações técnicas. Não registre senhas ou segredos nos campos livres.

## Personalização

Abra Configurações pelo menu ou pelos controles da capa. Em **Módulos e perfis**, desmarcar retira o módulo das rotinas e alertas. Ocultar remove os atalhos e cartões, mantendo alertas ativos. Registros continuam disponíveis na busca do imóvel. Reative para voltar à lista normal. Use as setas ou arraste para mudar a ordem. Os primeiros módulos formam a lateral. O atalho inferior pode ser escolhido separadamente.

Os modelos de seleção de módulos ficam disponíveis para outros imóveis no mesmo dispositivo. Duplicar configurações cria um cadastro novo sem copiar os bens. Em **Painel e atalhos**, escolha os indicadores e sua ordem. Por padrão são exibidos até quatro, além das atividades e ambientes. O modo minimalista limita indicadores a dois e usa listas neutras. Global aplica o padrão aos imóveis que usam essa opção. A aparência não altera os dados.

## Instalar e executar

Use Node.js 24 com npm. Na raiz que contém package.json, execute os comandos desejados.

```sh
npm ci
npm run dev
npm test
npm run build
npx playwright install --with-deps chromium webkit
npm run e2e
npm run preview
```

O desenvolvimento usa Vite. Para testar o cache offline, use o build e a prévia em localhost. O Playwright inicia a prévia se necessário. Para navegadores já instalados, CHROMIUM e WEBKIT podem apontar aos executáveis compatíveis. Não abra index.html diretamente como arquivo. 127.0.0.1 e localhost são origens distintas e não compartilham dados.

## GitHub Pages gratuito

A [documentação de disponibilidade](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) consultada durante o desenvolvimento indica suporte a repositórios públicos no GitHub Free. Consulte também os [limites de uso](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). O plano pode mudar. Não há domínio personalizado obrigatório.

1. Use uma conta GitHub e crie um repositório público vazio, por exemplo homeos. O código, arquivos estáticos, testes e histórico de commits serão públicos. Antes de enviar, revise tudo, inclusive metadados de autor. Nunca adicione registros reais, fotos pessoais, backups, credenciais ou arquivos de teste particulares.
2. No repositório, abra Settings → Pages → Build and deployment e escolha GitHub Actions. Autorize Actions se estiver desabilitado.
3. No projeto local com Git configurado, ajuste o endereço abaixo. Se obteve o ZIP sem histórico, primeiro execute git init -b main, git add . e git commit -m "HomeOS". Inspecione git status antes de confirmar.

```sh
git remote add origin https://github.com/SEU-USUARIO/homeos.git
git push -u origin main
```

4. Em Actions, acompanhe **Publicar HomeOS**. O workflow instala, testa e publica apenas dist. Também pode ser iniciado manualmente. Confirme Enforce HTTPS em Pages e abra https://SEU-USUARIO.github.io/homeos/ com a barra final. A base relativa e a navegação interna dispensam redirecionamento.
5. Use uma origem confiável. Projetos em caminhos diferentes do mesmo domínio GitHub Pages podem compartilhar IndexedDB e localStorage. Prefira uma conta dedicada se outros sites da conta executarem código de terceiros. O provedor recebe requisições HTTP dos arquivos públicos e pode registrar IP. O app não inclui telemetria.

## iPhone e modo offline

No Safari, abra o endereço HTTPS e use Compartilhar → Adicionar à Tela de Início. Se aparecer, habilite Abrir como App da Web. Abra pelo ícone ainda conectado, aguarde o carregamento e reabra uma vez. Teste em modo avião com um cadastro descartável antes de depender do app. Faça o primeiro cadastro real no app instalado. Safari e o modo instalado podem ter armazenamento separado. Use o backup para transferir dados.

No Android use a opção de instalação do navegador. No computador use o navegador ou sua opção de instalação. Câmera exige HTTPS e consentimento. Em Etiquetas, escolha módulo e registro, gere etiquetas e imprima. O QR contém somente o UUID. A pesquisa por código, câmera ou imagem usa o imóvel aberto. Uma etiqueta impressa também mostra o nome, portanto mantenha-a em local privado.

Para atualizar, faça backup, envie a nova versão ao Pages e abra conectado. Aceite a atualização quando não houver edição em andamento. Se adiar, feche as janelas do app e abra novamente. Não apague dados do site para atualizar. Mudança de origem exige exportar e restaurar.

## Recuperação e privacidade

- Em Backup, escolha todos os imóveis ou somente o atual. Por padrão o ZIP inclui anexos. O modo reduzido os omite. Uma senha gera .homeos com Web Crypto, PBKDF2-SHA-256 com 600 mil iterações, sal aleatório e AES-GCM de 256 bits com IV aleatório. Não há recuperação de senha. JSON, CSV, PDF, ICS e ZIP sem senha são legíveis por quem tiver o arquivo.
- No iPhone, salve o download em Arquivos. Escolha iCloud Drive manualmente se desejar. Verifique se o arquivo foi realmente salvo e valide sua prévia em outro navegador. O lembrete se baseia na solicitação de exportação, sem confirmação do sistema operacional. O sistema pode apagar o banco local por falta de espaço ou limpeza. Não existe sincronização automática.
- Para restaurar, informe a senha se necessária e selecione o arquivo. Confira a prévia. **Mesclar** preserva IDs existentes. **Substituir** troca os registros desses IDs, inclusive anexos, sem remover registros ausentes. Nunca substitua uma cópia completa pela reduzida sem avaliar a perda de arquivos. Preferências globais e modelos têm confirmação separada. A senha de bloqueio não é exportada. A operação funciona entre instalações deste formato v1.
- O CSV de resumo usa Nome, Módulo, Data, Categoria e Notas. A data de intercâmbio é AAAA-MM-DD. Corrija o texto e valide antes de importar. CSV gera novos IDs e pode repetir nomes. Use ZIP para preservar vínculos.
- Relatórios usam a impressão local do navegador. Selecione módulo, ambiente e campos. Confira nomes, fotos e conteúdo privado antes de imprimir. No iOS, amplie a prévia de impressão e use Compartilhar → Salvar em Arquivos quando disponível. Não há criptografia de PDF.
- Bloqueio opcional em Configurações protege a interface. O banco permanece legível por quem controla o dispositivo ou executa código na mesma origem. Use bloqueio do sistema. O botão de privacidade oculta a tela temporariamente. Não há Face ID.

## Estrutura técnica

React, TypeScript estrito, Vite, CSS responsivo, Manrope e Lucide locais, IndexedDB com Dexie, Zod, Decimal.js, fflate, Papa Parse, qrcode, jsQR, Workbox via vite-plugin-pwa, Vitest e Playwright. CSS e elementos HTML nativos para os gráficos simples reduzem dependências.

- src/catalog.ts define campos, módulos, ícones e perfis.
- src/domain.ts e calculations.ts concentram tipos, validações, preços, recorrência, orçamento e estimativas. Valores monetários ficam como strings de centavos inteiros validados. Datas civis usam São Paulo.
- src/db.ts define o banco HomeOS, tabela records por UUID com índices home, m, [home+m] e updated. A versão 2 acrescenta índices sem excluir a versão anterior. Registros de imóvel contêm preferências, ordem e visibilidade. As transações validam referências antes de gravar.
- src/main.tsx contém navegação, painel e consultas reativas. Editor, Settings, Analysis, Calendar, Lock, Scanner e Tools separam os demais fluxos. src/io.ts concentra arquivos e criptografia. Integrações futuras podem consumir exportações versionadas mediante autorização explícita.
- public contém apenas recursos de distribuição. tests contém testes de domínio, integração e interface. .github/workflows/pages.yml automatiza a publicação.

## Limitações desta versão

Consulte PROGRESS.md para escopo e validações. A demonstração é carregada inicialmente em um imóvel isolado. A pesquisa de registros é por imóvel, com busca de nomes de outros imóveis. O catálogo usa formulários compartilhados. Alguns dados técnicos, serviços, dependências e listas permanecem textuais. A rede é uma relação manual entre dispositivos. Não há monitoramento automático, motor de dependências de obra, conciliação bancária ou laudos.

Anexos de até 25 MB cada ficam em base64 no registro. A compressão opcional é para JPEG grande. A visualização de outros formatos depende do sistema. ZIP até cerca de 119 MB e conteúdo JSON abaixo de 200 MB. O processamento em memória pode falhar antes desses limites em celulares. O app carrega registros do imóvel em memória e pagina a apresentação. O teste de milhares de registros usou dados sem mídia pesada. A instalação, câmera, impressão e gravação no Arquivos de um iPhone físico ainda requerem validação.

Fotos públicas ilustrativas do Unsplash, incorporadas localmente sob a [licença Unsplash](https://unsplash.com/license). Identificadores das imagens na CDN são 1600585154340-be6161a56a0c, 1600210492486-724fe5c67fb0, 1556912172-45b7abe8b7e1 e 1616486338812-3dadae4b4ace. As dependências têm licenças próprias indicadas no package-lock.json.
