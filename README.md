# Globo Sorteio — Signature 75 · V2.1.4

Simulador experimental de uma máquina pneumática de bingo, com renderização 3D real, 75 bolas numeradas e uma sequência de captura, transporte e conferência.

## V2.1.4 — Joelho contínuo, rack livre e aletas móveis
- Madeira, Atlas, Trevo, Órbita e Troféu: tubo de peça única com joelhos circulares tangentes, sem cruzar duas malhas independentes.
- Suportes da tubulação no lado traseiro e acima do rack, sem coluna na frente dos números.
- Gaiola: aletas finas de acrílico e opção de deslocamento angular e radial independente, com contatos físicos relativos à velocidade da aleta. Ative antes do sorteio; padrão desligado.
- Bolas brancas com números de grupo coloridos ou pretos, mantendo seis faces e as paletas anteriores. Configuração persistida e reproduzida na faixa de últimas bolas do modo TV.

## V2.1.3 — Saídas dos globos

Madeira e Atlas possuem piso perfurado e base vazada. Órbita, Troféu e Trevo têm bocais próprios coincidentes com a região de captura. As comportas acompanham a captura e a passagem da bola. A gaiola possui portinhola na estrutura giratória e pausa breve para sua abertura antes da descarga.

## Executar

- Hospedagem estática: publique a raiz do repositório em GitHub Pages ou outro servidor HTTP.
- Local: com Node.js 20+ instalado, execute `npm start` e abra http://localhost:8080. Alternativamente use qualquer servidor HTTP estático.
- Não abra o HTML diretamente via file://. A versão usa módulos ES e Three.js 0.160.1 via CDN, portanto precisa de conexão à internet e WebGL.

## Operar

1. Ligue o motor e aguarde a mistura inicial (1,5 s).
2. Acione **Sortear bola** ou **Automático**. A válvula abre; a primeira bola a cruzar a região de captura segue pelo tubo. Nenhum número é escolhido previamente.
3. A captura bloqueia imediatamente outra bola; a válvula fecha progressivamente. O número é confirmado somente quando a bola chega ao seu lugar no rack de conferência.
4. O modo automático aguarda a apresentação cinematográfica inteira e, depois, uma espera sorteada entre 0,5 s e o intervalo máximo configurado. A mistura mínima e a narração continuam respeitadas. Duas tentativas de reforço de sucção ocorrem aos 7 e 14 s; uma tentativa que não captura em 22 s interrompe o automático sem inventar um resultado.
5. Use as câmeras de estúdio, frontal, superior ou de acompanhamento; também é possível arrastar para orbitar e usar zoom.
6. Ajuste a física antes do primeiro sorteio. Importe/exporte configurações JSON e exporte o histórico. Reiniciar retorna as 75 bolas ao globo.

## Arquitetura

- `js/physics.js`: física de esferas 3D com passo fixo de 1/120 s, colisões por impulso, atrito, gravidade, rotação, contenção esférica, campo de ar e captura. Massa igual para todas as bolas. A semente inicial usa Web Crypto; o campo de força usa PRNG interno.
- `js/studio.js`: Three.js, câmera orbital, materiais de acrílico e metal, seis regiões de identificação por bola (geometria de cubo projetada sobre esfera), iluminação, tubo e rack com 75 posições. O transporte usa percurso guiado por curvas com velocidade influenciada pela inclinação; não é uma simulação de colisão livre dentro do tubo.
- `js/main.js`: estados da operação, interface, persistência de ajustes, locução opcional, sorteio automático e API de integração.
- `tests/physics.test.js`: testes do motor físico, independentes de navegador.

## Integração futura com o Bingo Online

O módulo expõe `window.GloboSorteio` no mesmo contexto da página:

```js
window.addEventListener('globo:draw', ({detail}) => {
  // detail: {type: 'draw', number: 54, letter: 'G', index: 1}
  console.log(detail);
});
window.GloboSorteio.startMotor();
window.GloboSorteio.snapshot(); // remaining, pending, drawn, motor, state
// draw() retorna false se a mistura ainda não estiver pronta ou houver sorteio ativo.
```

A API não é um protocolo de segurança nem possui integração de rede nesta versão. Para integrar via iframe ou backend, implementar uma camada autenticada de comunicação e definir a fonte de verdade.

## Testes e limites

```sh
npm test
```

Os cenários de regressão física cobrem: 75 identificadores únicos; correspondência B/I/N/G/O; válvula fechada; cinco sessões completas de 75 capturas sem repetição (375 capturas); recusa de captura concorrente; reset, timeout sem resultado fictício, aceleração e desaceleração, compensação da carga, sucção zero, contenção e rotação normalizada. A lógica foi executada em ambiente JavaScript durante o desenvolvimento. A renderização WebGL, desempenho no celular e áudio de locução dependem de homologação em navegador.

A física é uma aproximação pneumática, não CFD. O sorteio por captura física **não é certificado nem demonstrado estatisticamente uniforme**. Não utilizar para sorteios oficiais ou com apostas/prêmios sem auditoria adequada. A primeira versão usa motor de esferas próprio em vez de Rapier, para manter a física independente e testável. Diâmetros do globo e bolas são fixos nesta versão; os parâmetros físicos são configuráveis. A locução depende das vozes instaladas no navegador.

## Evolução

- Homologar qualidade visual, transparência, câmera, tempo de transporte e desempenho em desktop/celular.
- Acrescentar áudio pneumático e impactos, modelos adicionais de rampa, ajustes de dimensões e iluminação.
- Executar testes estatísticos de distribuição, calibrar a física e integrar ao Bingo Online.

## Novidades V1.1 — etapas 02 e 03

- Acrílico com transmissão, índice de refração 1,49 e espessura óptica aproximada; acabamento polido, iluminação de recorte e detalhes metálicos. A opção **Leve** substitui a refração por transparência simples, reduz a resolução e desliga sombras.
- Campo pneumático pulsante, intensidade de circulação lateral ajustável e compensação do fluxo (redução gradual de até 32% multiplicada pela regulagem de compensação quando o globo esvazia). Arranque e parada progressivos.
- Telemetria de fluxo efetivo e velocidade média virtual; partículas opcionais ilustram o fluxo, sem representar moléculas ou resolver dinâmica de fluidos.
- Configurações V1 anteriores continuam sendo importadas; os novos campos recebem valores padrão. O transporte guiado e a API de integração foram preservados.
- Homologação visual real em WebGL e desempenho móvel ainda pendentes; o motor é experimental e os testes de captura não certificam imparcialidade estatística.

## Novidades V1.2 — etapas 04 e 05

- Válvula e sucção com abertura progressiva; sensor visual de passagem e até dois reforços automáticos de sucção. Não há escolha prévia nem resultado fictício quando a captura falha.
- `js/transport.js`: controlador de cinco fases (entrada, elevação, rampa, exposição, armazenamento). Velocidade limitada pela curvatura, inclinação, atrito e desaceleração antes do destino. O movimento continua guiado por curvas, não colisão 3D livre no tubo.
- Expositor iluminado com duração de 0 a 8 segundos e painel de acompanhamento; a confirmação e o evento `globo:draw` acontecem somente no rack.
- Rack configurável por número/letra ou ordem de sorteio, com 75 posições únicas. Reiniciar limpa a sessão e anima o retorno das bolas que estavam fora do globo; a física e novos sorteios ficam bloqueados até terminar. O retorno é uma transição visual, não um mecanismo físico simulado.
- Configurações anteriores continuam compatíveis. 16 testes incluem cinco partidas completas (375 capturas), fases de transporte, exposição, falhas e organização do rack. Homologação visual em navegador e uniformidade estatística permanecem pendentes.

## Novidades V1.2.1 — apresentação cinematográfica

- Identificação das seis faces com números de 126 px (50% maiores que os 84 px anteriores), letras ampliadas e círculo de impressão maior.
- `js/cinema.js`: controlador independente de transporte e apresentação, com transições, exposição da bola (5 s) e do rack (5 s), confirmação única após acomodação e retorno da câmera. O modo automático aguarda toda a apresentação e o intervalo; o modo manual e a API bloqueiam nova captura enquanto a apresentação está ativa.
- Rack aberto com trilhos traseiros, direcionador e tubo transparente ativo para a coluna/casa selecionada. Percurso guiado com velocidades dependentes da inclinação, curvatura e atrito, não física livre de colisão em tubos. As etapas motorizadas têm velocidade mínima para evitar travamento.
- Câmera com aproximação, acompanhamento traseiro e enquadramento frontal adaptado à proporção da tela. Passagem elevada entre frente e traseira reduz risco de interseção; não há detector de colisão da câmera. Opções cinematográficas persistidas e exportáveis em JSON; arquivos antigos adotam os novos padrões de 5 s (o antigo hold isolado é substituído). Desativar acompanhamento mantém os tempos de apresentação.
- 23 cenários automatizados, incluindo 75 capturas com o controlador novo, cinco sessões de regressão física, tempos, bloqueios, reset e enquadramento matemático. Testes de lógica não constituem homologação visual. O ambiente de execução não conseguiu resolver DNS para obter os módulos WebGL externos; confirmar aparência, encaixe, desempenho e câmera no navegador real.

## V1.2.2 — Legibilidade das bolas e câmera

- Seis discos brancos separados pela cor do grupo, com dois acabamentos (intenso e suave); configurações antigas são preservadas, mas o antigo estilo branco agora usa cores suaves.
- Material menos especular, iluminação do expositor reduzida e retirada do aro frontal da saída da rampa.
- Texturas de 512 px no Premium, 256 px no Leve e 1024 px apenas na bola em trânsito; resolução de renderização adaptativa até DPR 2 no Premium.
- Campo de visão de 24 graus no expositor e 30 graus no rack, com enquadramento adaptado ao formato da tela e transições suaves.
- Física, captura, histórico, integração e tempos cinematográficos preservados. 27 testes de lógica; homologação visual WebGL em dispositivos reais ainda necessária.

## V1.2.3 — Correção de cores no globo

- Preserva a cor do pigmento na iluminação das bolas; o shader limita a luminosidade sem misturar os canais RGB com reflexos brancos.
- Acrílico com transparência simples e reflexos discretos em ambos os modos, substituindo a refração que pode causar aparência leitosa. A física permanece inalterada.
- Os módulos locais e CSS recebem a versão na URL para reduzir problemas de cache misto no GitHub Pages. Os dois acabamentos permanecem coloridos, inclusive para configurações antigas.
- 29 testes de lógica, incluindo pintura das 75 bolas em ambos os acabamentos com contexto Canvas simulado. A compilação do shader e a aparência WebGL ainda dependem de homologação em navegador real. A causa exata da imagem anterior não foi reproduzida no ambiente de desenvolvimento.

## V1.4.0 — Estúdio premium (rack, direção visual e modelos)

- Aros frontais com diâmetro externo de 0,33 e passo de 0,35, alinhados no mesmo plano; as 75 posições e o percurso físico permanecem iguais. Na conferência cinematográfica, a estrutura traseira é temporariamente ocultada e um fundo discreto facilita a leitura. A estrutura volta a aparecer após o close.
- Câmera frontal de 26 graus com distância calculada conforme a proporção da tela; etiquetas quadradas de maior legibilidade e destaque moderado da última bola.
- Expositor com suporte refinado, aro mais fino e iluminação de destaque discreta; sem alterações na captura ou nos tempos de exposição.
- Quatro acabamentos selecionáveis do equipamento: Classic, Neon, Gold e Broadcast. São variações de materiais, iluminação e interface, não quatro geometrias diferentes. Preferência salva e importável/exportável em JSON; configurações anteriores adotam Classic.
- Modo TV responsivo, com palco maior, número em destaque e controles essenciais; saída por botão ou Escape. A locução existente foi preservada; a etapa de novos efeitos sonoros foi pulada por solicitação do proprietário. A integração externa continua pendente.
- 34 testes automatizados de lógica e geometria aprovados localmente; homologação visual WebGL, FPS e publicação no GitHub Pages ainda não verificados.

## V1.4.1 — Percursos e plataformas selecionáveis

- A barra horizontal e o carro de distribuição foram deslocados para trás do equipamento, longe do centro da bola no expositor. Guias traseiros foram recuados e os apoios da plataforma passaram a ter aberturas para entrada e saída.
- Cinco saídas: direta, curva suave, trilho aberto, premium em S e espiral curta. O tubo/trilho é construído sobre a mesma trajetória que conduz a bola. Quatro plataformas: aro simples, berço acrílico, copo circular e premium iluminado; 20 combinações possíveis.
- Seleção no Laboratório, grupo Saída e plataforma de visualização, com prévia textual. Opções salvas no navegador e em JSON, compatíveis com configurações anteriores. Alterações geométricas são bloqueadas durante uma sessão de sorteio para não reposicionar bolas armazenadas.
- Organização por letra e número ou ordem sequencial de confirmação, com título correspondente no rack e indicação da próxima casa no laboratório. O painel eletrônico de conferência por número continua disponível.
- 39 cenários de lógica executados durante o desenvolvimento, incluindo 20 combinações simuladas, folga da barra nos pontos de controle e ocupação sequencial das 75 casas. O transporte permanece guiado; os testes não substituem homologação visual WebGL nem validação de todas as colisões das curvas renderizadas.

## V1.5.0 — Dimensões e laboratório estatístico

- Dimensões configuráveis: raio virtual da bola 0,145–0,17 e do globo 2,15–2,35; raio do tubo de saída 0,215–0,255 e opacidade dos tubos 0,08–0,35. As unidades são virtuais. As dimensões do globo e das bolas afetam o motor de colisões e a renderização; os limites preservam a estrutura existente. A tubulação central e o rack não são redimensionáveis nesta versão.
- Ajustes dimensionais persistem no navegador e no JSON. Mudanças nas dimensões físicas reiniciam a mistura antes de qualquer captura e ficam bloqueadas durante uma sessão iniciada.
- Laboratório em Web Worker: até 5.000 sessões de primeira captura, 1.000 sessões de cinco capturas ou 100 partidas completas por execução. Semente reproduzível, progresso, cancelamento e exportação JSON. Usa uma cópia dos parâmetros atuais, sem alterar o jogo aberto.
- Relatório com frequência de primeira captura, contagem nas primeiras cinco posições observadas, falhas, duplicidades, tempo virtual médio de captura e qui-quadrado descritivo para amostras de pelo menos 375 primeiras capturas. A simulação usa 2 segundos de mistura entre tentativas e não reproduz o tempo cinematográfico; falhas são contabilizadas, não substituídas por números fictícios. O resultado não certifica aleatoriedade ou imparcialidade e não é adequado para sorteios oficiais sem auditoria.
- 45 testes de lógica aprovados na execução de desenvolvimento, incluindo dimensões extremas, reprodutibilidade, isolamento e uma partida completa com bolas menores. Homologação visual WebGL, execução do Worker em navegador real e publicação no GitHub Pages ainda não verificadas. Sonorização e integração externa permanecem adiadas.

## V1.6.0 — Operação avançada

- Seleção de 75 bolas (BINGO) ou 90 bolas numéricas, com cinco grupos de cor e rack de 18 colunas no modo 90. O modo 90 usa raio 0,145 para preservar a folga física. Trocar a capacidade antes do sorteio recarrega o estúdio com a configuração escolhida. O laboratório estatístico usa a capacidade selecionada.
- Quatro presets físicos (suave, moderado, intenso e realista), ajustáveis após aplicação. Paleta personalizada de cinco grupos e editor do campo de visão e ângulo do expositor/rack; preferências salvas e exportáveis em JSON.
- Demonstração automática de uma rodada, identificada na interface, sem emissão de eventos de integração nem gravação do checkpoint oficial. Pode ser encerrada entre apresentações. Não há repetição infinita automática.
- Recuperação de partida: checkpoint local dos números confirmados e configuração, restaurado por botão. O motor reinicia desligado; bolas não confirmadas voltam ao globo. Não é uma gravação exata do estado físico ou da animação. Não reemite eventos antigos. O histórico recuperado não tem replay das capturas anteriores.
- Repetição cinematográfica da última captura da sessão corrente; utiliza o percurso e posição inicial registrados, sem novo sorteio, confirmação ou alteração de contagem. Modo TV exibe últimas cinco bolas e total confirmado.
- 50 cenários de lógica aprovados na execução de desenvolvimento, incluindo uma sessão integral de 90 capturas únicas, posições do rack, recuperação e frequência estatística. A execução WebGL, interação real dos novos controles, desempenho e publicação pelo GitHub Pages ainda precisam de homologação. A simulação não certifica sorteios oficiais.

## V1.7.0 — Teste contínuo, encerramento e auditoria

- Botão Teste contínuo: inicia mistura e mantém a válvula/sucção ativas enquanto houver bolas disponíveis. Captura física, até duas bolas em trânsito (uma no percurso frontal e outra na distribuição traseira); controle de entrada evita disputa pelo distribuidor. As bolas percorrem as rampas sem parada de exposição, close do rack ou intervalo automático. Câmera livre. A posição de armazenamento respeita o modo numérico ou sequencial.
- Parar sucção impede novas capturas e deixa as bolas em trânsito chegar ao rack. O teste termina ao preencher o rack ou em caso de falha de captura. Testes não emitem globo:draw nem substituem a partida recuperável; resultados são identificados como teste. Reiniciar restaura operação normal.
- Limite de bolas por partida normal/demonstração (1 até a capacidade), encerramento manual após concluir a apresentação e exportação JSON de auditoria atual e histórico das últimas 20 sessões encerradas no navegador. O teste contínuo ignora o limite normal. Histórico contém modo, configuração inicial, eventos, números e motivo de encerramento. Sessões recuperadas registram os números anteriores como checkpoint, não reconstituem seus tempos. Registro local não inviolável nem certificado.
- 55 testes de lógica aprovados durante o desenvolvimento: ciclos contínuos de 75 e 90 bolas, sem repetição e com duas em trânsito, parada segura e regressões. Transporte por curvas guiadas; colisões entre bolas em trânsito não são simuladas fisicamente. Homologação visual em WebGL e publicação Pages não verificadas.

## V1.7.1 — Teste pulsado e HUD do modo TV

- Corrige o teste que mantinha a sucção ativa mesmo quando não havia capacidade de transporte. Agora a válvula abre apenas quando a passagem frontal está disponível, por no máximo 2 segundos por tentativa; fecha imediatamente após capturar ou perder a disponibilidade e aguarda pelo menos 1,2 segundo de mistura antes de reabrir. Motor permanece ligado entre pulsos. O limite de duas bolas em trânsito, os bloqueios de distribuição e a parada com escoamento são preservados. O timeout soma tempo ativo de sucção sem captura, não o tempo fechado.
- O teste rápido continua sem closes ou intervalo cinematográfico. A interface indica captura ou remistura, e a barra de progresso acompanha o transporte em teste.
- Modo TV exibe últimas cinco confirmações como mini bolas coloridas (paleta e acabamento atuais, com letra apenas em 75 bolas), com a mais recente ligeiramente maior. O cartão superior é uma indicação compacta e o botão inferior de saída foi removido; botão superior e Escape permanecem, inclusive em orientação horizontal.
- 58 cenários de lógica aprovados na execução de desenvolvimento, incluindo ciclos integrais 75/90, limite do pulso, pausa de mistura, fechamento imediato e ausência de sucção quando o transporte está bloqueado. Sintaxe e IDs conferidos. Homologação visual no navegador e publicação Pages ainda não verificadas.

## V1.8.0 — Calibração automática experimental

Abra a seção recolhível **Calibração automática**, escolha a profundidade, deixe a semente vazia para gerar uma automaticamente (ou use Nova semente) e clique em Calibrar automaticamente. Rápida: 6 configurações × 150 sessões de primeira bola; Equilibrada: 12 × 450; Completa: 20 × 900. A validação usa respectivamente 500, 1.000 ou 2.000 sessões de cinco bolas por finalista (vencedor da triagem e configuração atual, uma só se coincidirem). O processamento ocorre em um Web Worker, pode consumir bastante CPU e deve manter a página aberta. Cancelar não gera recomendação parcial.

A busca compara a configuração atual com amostras de potência, turbulência, sucção e massa; demais parâmetros e dimensões permanecem fixos. Usa as mesmas sementes de triagem entre candidatos e sementes de validação distintas. Índice de triagem = qui-quadrado da primeira bola dividido pelos graus de liberdade + 25 × taxa de falha (+ penalidade por duplicidade); menor é preferível apenas para ordenar a amostra exploratória, inclusive quando pequena. O tempo médio desempata. Não é probabilidade de aleatoriedade. Apenas o vencedor pré-selecionado pode ser recomendado após validação; a configuração original é também validada para comparação.

Critérios da validação: frequência esperada >= 5 por categoria, falhas <= 1%, zero duplicidades, qui-quadrado da primeira bola e das cinco primeiras abaixo do limite superior aproximado de 95% (Wilson-Hilferty). O segundo usa sessões completas de cinco e correção de variância para inclusão sem reposição. São dois diagnósticos, não um teste conjunto de nível 5% nem certificação; podem rejeitar uma configuração uniforme por acaso e não detectam todos os vieses. A simulação usa 2 s de mistura entre capturas, não os tempos cinematográficos reais. Não otimiza a distribuição de toda a sequência nem prova independência de sorteios. O gerador físico de partidas já se inicia com crypto.getRandomValues e usa PRNG interno; não é seleção uniforme criptográfica de bolas.

O resultado mostra parâmetros, falhas, tempo e extremos de frequência. **Aplicar parâmetros recomendados** exige o mesmo estado de parâmetros físicos/dimensões/capacidade da amostra e sessão reiniciada, motor desligado; salva no navegador. Exportar configuração JSON gera arquivo importável, exportar relatório inclui sementes, candidatos, métricas e contagens. Sem recomendação, não há aplicação automática; investigar e validar com novas sementes em vez de repetir até passar. Nenhuma alteração no algoritmo de captura ou na partida ativa. Se usar em eventos de valor, considerar sorteio uniforme criptográfico independente da animação e auditoria apropriada.

Seis testes novos de lógica: sementes, candidatos, critérios, falhas, seleção pré-validação, isolamento e reprodução. Homologação real do Web Worker, tempo de execução em dispositivos e publicação Pages ainda pendentes.

## V1.9.0 — Imparcialidade física e calibração adaptativa

**Motor:** as etiquetas numéricas são permutadas antes da mistura, separadamente das coordenadas iniciais. Em partidas reais, a permutação usa Web Crypto e amostragem por rejeição; o laboratório usa uma permutação pseudoaleatória reproduzível, com fluxo de sementes separado da dinâmica. A ordem de processamento das esferas é embaralhada a cada passo físico; a rotação decorre da fase da esfera, não do número impresso. Quando várias esferas satisfazem a condição de entrada no mesmo passo, usa-se a estimativa da primeira entrada na região de captura e desempate aleatório. A bola continua a ser capturada pela física, não é escolhida previamente. A ordem das bolas no armazenamento e as regras de confirmação permanecem inalteradas.

As novas partidas reinicializadas pelo operador recebem nova entropia criptográfica. A mistura mínima normal é configurável de 1,5 a 12 s, aplicada antes da primeira captura e após cada confirmação. O teste contínuo preserva seu fluxo pulsado próprio. O laboratório usa o mínimo configurado e dispensa a animação; tempos adicionais de mistura durante uma partida visual podem alterar a trajetória.

**Calibração:** triagem ampla de configurações incluindo a atual, refinamento dos três melhores e de novas combinações locais, e validação independente dos dois melhores do refinamento mais a configuração de referência (deduplicados). Os parâmetros explorados são motor (0–100%), turbulência (0–100%), sucção (1–100%, a referência pode ser zero), massa (1–10 g) e mistura (1,5–12 s). Os demais parâmetros/dimensões permanecem fixos. A semente do usuário gera três conjuntos disjuntos de sementes; o vencedor é fixado antes da validação e não é trocado por outro após observar o holdout. Falhas ou amostras insuficientes podem impedir recomendação.

| Perfil | Triagem | Refinamento | Validação |
| --- | --- | --- | --- |
| Rápida | 6 × 150 | 6 × 150 | até 3 × 500 |
| Equilibrada | 12 × 450 | 9 × 300 | até 3 × 1.000 |
| Completa | 20 × 900 | 12 × 600 | até 3 × 2.000 |

A triagem usa a primeira bola; as etapas seguintes usam cinco. A classificação combina qui-quadrado normalizado, falhas e desempate por tempo de captura. Os critérios principais anteriores (limite aproximado de 95%, falhas até 1%, sem duplicidade, tamanho mínimo de amostra) não foram afrouxados. Adicionalmente há diagnóstico por posição das cinco primeiras com limite individual aproximado de 99%, usando correção conservadora para cinco posições (Bonferroni), e bloqueio por alerta. Não é um teste conjunto de nível exato de 5% para todos os indicadores. O laboratório convencional também registra frequências por posição para as amostras selecionadas. Nenhuma bateria finita prova imparcialidade universal.

A calibração pode ser pausada e retomada no mesmo navegador. Checkpoint local salvo a cada 25 sessões e ao concluir cada candidata; no pior caso é necessário refazer até 24 sessões, se o armazenamento estiver disponível. O relatório exportado inclui os três conjuntos de sementes, configurações e contagens por posição. A aplicação exige motor desligado, sessão reiniciada e a mesma configuração física/capacidade/dimensões da calibração. Não se aplica configuração reprovada.

**Comparação exploratória de desenvolvimento:** 450 sessões de primeira captura, 75 bolas, dimensões padrão, motor 70%, turbulência 100%, sucção 5%, massa 4 g, mistura 2 s, mesmo conjunto de sementes gerado com seedPlan(9142026,450,1). V1.8: qui-quadrado 164,00; V1.9: 69,00; limite aproximado de 95% para 74 graus de liberdade: 95,08. Ambas sem falhas, tempo médio virtual 0,4093 s e 0,3812 s respectivamente. Este resultado é específico à amostra e não equivale a validação das cinco primeiras nem certificação. A comparação maior de 500 sessões de cinco capturas não terminou no ambiente de desenvolvimento (limite de execução).

Testes novos verificam independência da dinâmica quanto à etiqueta, permutações, tempo de mistura, amostras disjuntas, refinamento, retomada determinística, finalistas fixados antes da validação e diagnóstico por posição. A homologação visual no navegador, a duração real de uma calibração completa e publicação Pages requerem verificação. Para uso com prêmios/valor, ainda é recomendável um mecanismo de seleção uniforme auditável e controles operacionais independentes; a simulação física não é certificada.

## V1.9.1 — Serpentina longa com queda vertical
Em Equipamento, escolha **Serpentina longa — queda vertical** no seletor de saída. Os cinco modelos anteriores permanecem disponíveis; as configurações antigas não são alteradas. A nova saída usa quatro passagens paralelas sobre a máquina, conectadas por trechos retos e cotovelos arredondados, com centro do tubo e percurso da bola compartilhados. A extensão aproximada do caminho arredondado é 16,97 unidades, contra 5,91 unidades da poligonal de controle da saída direta. A parte final contém 1,30 unidade de descida vertical alinhada ao centro do conferidor e o tubo termina 0,37 unidade acima desse centro, deixando a bola visível para a conferência. A bola recebe transporte assistido nas passagens e aceleração gravitacional na descida, com desaceleração final. A câmera de acompanhamento usa visão mais elevada no percurso e se aproxima na descida. O tempo de conferência, o rack, a confirmação, o modo teste contínuo e o motor de sorteio/calibração V1.9 permanecem preservados. O novo modelo é salvo/exportado junto com as configurações.

Oito testes de equipamento passaram na execução de desenvolvimento (três novos): geometria, alinhamento, continuidade tangencial, folga em relação ao globo fora da união existente do elevador, queda central e confirmação única em modo normal/rápido. A aparência e o desempenho real no navegador WebGL ainda requerem homologação visual.

## V1.10.0 — Motores pneumáticos experimentais

O motor Original V1.9 continua padrão e preserva a dinâmica e a sequência determinística anterior (sem aletas). Em Física, selecione um modelo com motor desligado e sessão reiniciada. Plus: seis jatos independentes; Rotativo: jatos em distribuidor de direção variável com inversões suaves; Turbulento: pulsos e correntes secundárias; Válvula variável: pressão modulada e espera adicional de até 1,25 s; Adaptativo: ganho de fluxo limitado usando sensores físicos; Advanced: combinação dos recursos. Aletas internas são uma opção independente em todos os modelos, inclusive no original, com quatro defletores arredondados e colisões físicas. A geometria/forças são uma aproximação, não CFD. Nenhum mecanismo usa o número impresso para decidir a captura. O embaralhamento criptográfico da V1.9 permanece.

**Comparar motores pneumáticos:** selecione Referência homologação V1.9 (75 bolas, motor 26%, turbulência 55%, sucção 24%, massa 1,5 g, circulação .32, mistura 1,5 s e demais parâmetros/dimensões dos relatórios) ou Configuração atual. Escolha primeira bola, cinco primeiras ou partidas completas, sessões por combinação e semente; marque comparação com e sem aletas para 14 combinações, ou desmarque para 7 sem aletas. Todas usam as mesmas sementes e os mesmos parâmetros, exceto o modelo e aletas. Não altera nem aplica configuração à partida. Cancelar permite exportar combinações concluídas. Os testes convencionais e a calibração funcionam com o motor selecionado.

Comece com 500 sessões de primeira bola por combinação (7.000 sessões com aletas), depois use cinco primeiras e partidas completas com novas sementes. Amostras abaixo de 5 ocorrências esperadas por categoria não recebem interpretação de qui-quadrado. O comparador exibe falhas, duplicidades, tempo médio virtual, qui-quadrado da primeira e inclusão nas cinco primeiras (ajustado sem reposição), valores-p aproximados, diagnósticos por posição com Bonferroni, mapa de calor, blocos de posições nas partidas completas e contagens descritivas de pares, grupos e distâncias entre números. Exportação JSON inclui sequências individuais, matrizes de pares e posições. O laboratório comum também exporta as sequências e diagnósticos avançados ao terminar. Os pares não são independentes; as medidas de sequência são descritivas, não uma certificação nem teste inferencial de independência. Não selecionar uma combinação simplesmente pelo menor qui-quadrado; validar em sementes independentes.

Verificações de desenvolvimento: 7 novos testes aprovados, incluindo 14 combinações em 75 e 90 bolas, reprodutibilidade, colisões, independência das etiquetas e métricas. Comparação determinística direta do original antigo e novo em quatro sementes foi idêntica. A aparência WebGL e o desempenho de comparações extensas precisam de homologação no navegador. Não foi demonstrado ganho estatístico dos dispositivos experimentais; eles foram adicionados justamente para possibilitar essa avaliação.

## V1.11.0 — Dispositivos V2 e calibração progressiva

**Dispositivos pneumáticos V2** (configuração da física): aletas 2/4/6/8, formatos arredondado/reto fino/curvo segmentado, raio, meio comprimento, inclinação, altura e afastamento; jatos 3/4/6/8, intensidade, frequência, direção, alternância e pulsação; correntes multidirecionais e assistência final de 0 a 100%. Os dispositivos são aproximados por campos de força e cápsulas de colisão compartilhadas com a representação 3D; não representam CFD. Jatos novos só atuam nos motores com jatos. Parâmetros adicionais padrão preservam a física anterior; assistência e fluxo multidirecional são desativados por padrão. Ajuste com motor desligado e sessão reiniciada.

A assistência reduz a influência dos jatos laterais conforme a quantidade restante diminui e aumenta a centralização/elevação e pressão de sucção durante uma captura demorada, sem consultar a numeração. Telemetria registra amostras de velocidade, baixa movimentação, proximidade da sucção, cobertura das regiões, ocupação agregada dos octantes, impactos e colisões. Ocupação amostrada representa permanência agregada, não trajetórias individuais.

**Comparar motores:** escolha motores específicos e teste com/sem aletas. Importação de relatório comparativo V1.10/V1.11 (até 30 MB) permite visualizar indicadores anteriores por motor/aletas nos detalhes. Diferenças de parâmetros, sementes, modo e amostra não constituem comparação causal. Exportação inclui telemetria e sequências.

**Calibrar motores e dispositivos V2:** selecione os motores (Original sempre incluído), base e perfil. Piloto: 3 variantes por motor + referência original, 2 partidas completas de pré-qualificação, 100 sessões de cinco na triagem, 150 no refinamento, 500 na validação, 10 partidas finais. Completo: 5 variantes por motor + referência, 10 partidas de pré-qualificação, 100 sessões de cinco na triagem, 500 no refinamento, 2000 na validação, 100 partidas finais. Pré-qualificação elimina candidatas com falhas ou duplicidades; os dois melhores por motor avançam ao refinamento, um finalista por motor é fixado antes da validação. A referência sem aletas é sempre validada. Todos usam conjuntos de sementes comuns dentro de cada fase, distintos entre fases. O refinamento aumenta a amostra das variantes pré-definidas; não é uma busca contínua de todos os parâmetros. O perfil completo também varia potência, sucção e mistura. Resultados parciais podem ser exportados ao cancelar; não há retomada automática neste painel. Exportar parâmetros do finalista não modifica a partida; importar manualmente apenas após avaliação. Amostras menores não certificam aleatoriedade. A calibração anterior permanece disponível para ajustes dos cinco parâmetros tradicionais em cada motor.

Verificações funcionais: na semente 2026, referência de 75 bolas com aletas e assistência .8, Plus, Rotativo, Turbulento, Adaptativo e Advanced completaram a partida sem duplicidades. Não é evidência de taxa de falhas zero geral nem de ganho estatístico. Homologação visual WebGL pendente.

## V1.11.1 — Original-2 como padrão de fábrica

Novas instalações e Restaurar padrão Original-2 carregam a configuração física exata do finalista original-2 do piloto V1.11.0 (75 bolas, motor 26%, sucção 24%, turbulência 55%, massa 1,5 g, circulação .32, mistura 1,5 s, quatro aletas arredondadas, fluxo multidirecional .25, assistência final .8). Dimensões de fábrica também correspondem ao piloto. Configurações previamente salvas e arquivos importados continuam respeitados. O seletor de preset Original-2 aplica apenas a física, preservando capacidade, dimensões e aparência atuais; para reproduzir a amostra de 75 bolas use Restaurar padrão Original-2. O motor interno e a referência estatística antiga permanecem inalterados. A validação disponível não certifica o modo de 90 bolas nem demonstra superioridade estatística.

## V1.11.2 — APS antissuspensão

Em Laboratório → APS, ative o controle com motor desligado e sessão reiniciada. O padrão Original-2 mantém APS desligado. Oito setores azimutais independentes detectam esferas lentas acima de 70% da altura útil por 0,8 s; reduzem a aceleração pneumática vertical positiva em até 70% em 0,3 s e recuperam em 0,8 s após a retenção. A força horizontal, gravidade e sucção permanecem intactas. A proteção da região próxima à boca de sucção é ativada por padrão. O campo é uma aproximação virtual, não oito motores físicos reais. Controles de altura, velocidade, permanência, intensidade e tempos são ajustáveis. Indicadores exibem ganhos e intervenções; laboratório registra estatísticas APS quando habilitado. Não há comprovação de ganho estatístico ou eliminação universal de suspensão; homologação visual necessária.

## V1.11.3 — Ajuda contextual

Ícones i nos controles estáticos e dinâmicos, títulos de seções e colunas estatísticas. Passe o mouse, clique ou toque para abrir explicações em português; Escape, clique externo ou botão de fechar encerram a janela. Faixas, passos e valores atuais são obtidos dos controles. Os textos explicam efeitos práticos, diferenças entre motores e limitações da interpretação estatística. A ajuda é independente da física, não modifica valores e é ocultada no modo TV. Testes de cobertura verificam os controles mapeados. A apresentação em navegadores e telas reais requer homologação visual.

## V1.12.0 — Globo Remote

A página principal continua sendo a única responsável pelo sorteio. Abra **Controle remoto** no painel de operação. A pausa local funciona sem Firebase. Quando pausado, o transporte, os tempos cinematográficos e a próxima captura automática aguardam; a mistura física continua e uma captura já iniciada pode terminar. No modo TV há um botão local de retomada enquanto pausado. Pausa programada no expositor, rack ou ambos ocorre uma vez por fase de cada bola; continuar não reinicia a fase. O tempo de exposição e de rack pode ser ajustado entre 0 e 60 segundos, inclusive na fase atual. Velocidade de transporte de 0,25× a 3× é independente do relógio de mistura e dos tempos de exposição. Tempos de câmera e intervalo são ajustáveis; os tempos são salvos na configuração local, enquanto velocidade e pausa programada são controles da sessão. As alterações de tempo mudam a duração da mistura real, portanto não se afirma que produzam a mesma sequência física. O motor e o embaralhamento não são modificados.

### Preparar Firebase (uma única vez)

1. Crie um projeto em https://console.firebase.google.com/ e registre um aplicativo Web.
2. Em Authentication → Sign-in method, habilite **Anônimo**. Autorize o domínio do GitHub Pages se necessário.
3. Crie um Realtime Database. Não deixe em modo de teste. Na aba Regras, publique o conteúdo de `database.rules.json`. As regras negam acesso geral, só permitem leitura da sala ao anfitrião/celular autorizado e validam comandos, expiração e faixa. Se usar um banco que já hospeda outros sistemas, integre as regras sem substituir as deles; preferencialmente use projeto dedicado.
4. Copie os campos da configuração Web pública para `js/firebase-config.js`: apiKey, authDomain, databaseURL, projectId, appId. Não use contas de serviço, tokens privados nem chaves administrativas. O endereço deve ser do Realtime Database criado, incluindo a região se aplicável.
5. Publique o commit no GitHub Pages. Abra a exibição e clique Conectar celular; leia o QR Code (ou use o link/código de 32 caracteres), pressione Conectar no celular e autorize a solicitação na exibição. Um único celular por sala. A sala expira em até oito horas. Encerrar conexão revoga a sala no banco quando conectado.

O SDK Firebase 10.14.1 é carregado sob demanda. QR gerado localmente no navegador por biblioteca qrcode-generator 1.4.4; se ela não carregar, o link/código continua disponível. Não compartilhe o link de pareamento com terceiros. A interface usa heartbeat, comandos com identificador aleatório, validade curta e confirmação do anfitrião. Se desconectar, nenhum comando novo deve ser enviado; o anfitrião continua operando localmente. A retomada local não depende de rede. Reconexão ao mesmo anfitrião é possível enquanto a sala não expirar. Recarregar a exibição cria uma nova sessão de pareamento. O Firebase não está configurado neste commit; testes com dois dispositivos e regras em emulador/servidor são necessários antes de usar em evento. Não habilite regras abertas para contornar erros.


## V1.12.1 — Menu de configurações

O painel do operador foi dividido em sete categorias: Sorteio, Motor e física, Equipamento e armazenamento, Aparência e acabamento, Visualização e apresentação, Controle remoto e Arquivos e padrões. Somente uma categoria principal fica aberta por vez; a primeira inicia aberta e os botões de operação continuam fora do menu. Recolher um grupo não altera valores, não interrompe a apresentação e não encerra o pareamento. Os laboratórios de análise e auditoria continuam independentes abaixo do painel de bolas. A configuração do Firebase continua sendo necessária para o pareamento entre dispositivos.

## V1.12.2 — Indicador superior do modo TV

O cartão superior não exibe mais a última bola confirmada. A indicação da bola em exposição continua disponível durante o percurso no expositor; as últimas cinco confirmações permanecem no histórico inferior. Nenhuma alteração na física, captura, rack ou controle remoto.

## V1.13.0 — Narração inteligente gratuita

Nova categoria **Áudio e narração** no menu. Ative a narração, informe o total de cartelas ativas, o tipo de premiação e use "Testar voz" com o motor desligado. A voz anterior continua desativada quando o JSON antigo não a habilitava. Configurações adicionais são exportadas/importadas junto com o JSON, sem exigir alterações nos arquivos antigos.

- 75 bolas: linha (horizontal, vertical ou diagonal), duas linhas distintas, cartela cheia (24 números e centro livre) ou padrão fixo informado em quantidade de números. A estimativa atual, quando os números confirmados são conhecidos, considera quantos foram extraídos em cada grupo de 15. A referência da bola mediana é uma aproximação baseada no total de bolas extraídas.
- 90 bolas: modelo aproximado de cartela de 15 números distintos distribuídos em três linhas de cinco; não representa todas as restrições reais de distribuição por coluna. Padrão fixo usa a probabilidade correspondente à quantidade de números informada, sem geometria. Em ambos os modos, a probabilidade de pelo menos uma cartela completar o padrão supõe cartelas aleatórias independentes; não condiciona a ausência de reivindicações anteriores, não verifica cartelas impressas e não é garantia de resultado. Não há intervenção no motor, RNG ou seleção física.
- Quatro perfis de voz, repertório de mais de 350 variações, comentários espaçados, memória de frases usadas e intensidade ajustada para a estimativa. O número é anunciado por extenso na exposição da bola capturada, sem repetição na confirmação ou replay. Se a voz exceder o tempo configurado de exposição, apenas essa apresentação espera até o término, com limite de segurança (até 14 segundos por fala); falhas da voz liberam a bola e não tentam novamente a cada número até o operador habilitar/testar a voz. Tempos maiores de apresentação podem mudar a mistura física entre capturas, embora as regras da física sejam as mesmas.
- Voz por síntese do próprio navegador, preferindo português brasileiro local. Não existe chave de API, API paga ou arquivos de locução neste commit. Disponibilidade, timbre e pronúncia dependem do navegador/dispositivo. O teste de voz é um gesto de ativação útil antes de conectar o telefone. Efeitos originais simples por Web Audio (motor, captura, confirmação, abertura e encerramento) são opcionais, com volume independente. Música, gravação neural e efeitos realistas de colisões ficam para a próxima etapa.
- Conferência manual local e remota: "Conferir bingo" pausa a apresentação; "Bingo confirmado" só funciona depois de solicitar conferência e anuncia a confirmação feita pelo operador, não pela estimativa. "Continuar sorteio" retoma/reabre a rodada; não há encerramento, sorteio ou escolha de bola por esses comandos. Para encerrar a sessão, use o botão de encerramento já existente após concluir a apresentação. O controle remoto exige publicar a nova versão de `database.rules.json` no projeto Firebase dedicado, além de completar o pareamento. As permissões de aprovação e expiração continuam valendo.
- Os testes verificam estimativas, repertório, prioridades, espera limitada, pausas, erros da voz e comandos autorizados. A reprodução real em TV, computador e celular ainda depende de homologação nos dispositivos.

## V1.13.1 — Premiação e geometria das cartelas na narração

Em **Áudio e narração → Premiação**, escolha cartela cheia ou parcial. Para 75 bolas, a caixa **Centro livre (já marcado)** alterna entre 24 e 25 números na cartela 5×5. O centro livre reduz para quatro números a linha horizontal central, a coluna central e as duas diagonais; as outras linhas e colunas continuam com cinco.

A premiação parcial geométrica permite habilitar linhas horizontais, colunas verticais, as duas diagonais principais, quatro cantos externos (extremos da cartela 5×5) e quatro cantos internos (vértices do quadrado 3×3 ao redor do centro). Ambos os cantos exigem quatro números, independentemente do centro. Todos os cinco tipos ficam disponíveis e vêm selecionados para novas configurações; o operador pode combinar somente os tipos aceitos no evento e exigir qualquer um ou dois padrões distintos na mesma cartela. O cálculo usa inclusão-exclusão da união/interseção das posições, não trata os padrões da mesma cartela como eventos independentes. O painel informa quantos padrões individuais têm quatro ou cinco números e atualiza o ponto estimado de 50% e a chance atual.

A opção avançada de quantidade fixa permanece disponível como modalidade de parcial, sem geometria. As opções anteriores de uma linha, duas linhas e padrão fixo são migradas preservando seu significado. Configurações JSON antigas mantêm centro livre por padrão. No modo 90 bolas, o modelo aproximado de 3 linhas de 5 números e cartela cheia de 15 é preservado; as opções exclusivas de uma cartela quadrada ficam ocultas.

A probabilidade condicionada aos números chamados em 75 bolas considera as cinco colunas de 15 números. A referência mediana baseada apenas no número de sorteios e a hipótese de cartelas aleatórias independentes continuam sendo aproximações: sem acesso às cartelas reais não há confirmação automática do ganhador. As opções influenciam apenas a intensidade da voz, não a física nem o RNG.

## V1.14.0 — Globo Bingo Studio

Abra **Cartelas** no cabeçalho do painel de sorteio (uma nova aba mantém a sessão atual intacta), ou acesse `cartelas.html` diretamente pelo mesmo servidor HTTP.

- **Cartelas:** gere lotes únicos de 75 bolas (centro livre ou marcado, colunas ordenadas ou aleatórias) ou faixas de 90 bolas (seis cartelas por faixa, 15 números por cartela, cinco em cada linha, cobertura de todos os 90 números por faixa). Cópias intencionais mantêm a identificação da cartela. A geração usa Web Crypto, sem depender da física do sorteador.
- **Aparência:** doze modelos iniciais, fontes, tamanhos em milímetros, cor/forma de números e cabeçalhos, imagem de fundo e logomarca na cartela, centro livre, margens, bordas e cores específicas de células. Ajustes padrão não substituem personalizações individuais; a opção "Limpar estilos individuais" volta a utilizar o padrão.
- **Folha e composição:** papel A4, A3, A5, Carta, Ofício e tamanho personalizado, orientação, margens, quantidades configuráveis e modo livre. Arraste ou redimensione as cartelas, ou ajuste posição e dimensões em milímetros no inspetor. Uma composição de cinco cartelas livres está disponível. Imagens, textos e formas podem ficar sobre ou sob as cartelas; a composição se repete em todas as folhas. Setas do teclado movem o elemento selecionado; Shift incrementa 5 mm. Desfazer/refazer e guias de recorte são suportados.
- **Projetos:** biblioteca de projetos e modelos visuais salvos em IndexedDB, exportação/importação de projeto (`globo-bingo.project`), modelo visual (`globo-bingo.design`) e lote (`globo-bingo.batch`), mais CSV dos números. O projeto preserva imagens, estilos, posições, números e identificação; o modelo é reutilizável com outro lote da mesma modalidade. Faça backup em JSON: o armazenamento é específico do navegador e da origem. O lote é um intercâmbio de dados, ainda não é uma integração automática com o cálculo de premiação/locução do painel de sorteio.
- **Impressão:** selecione um intervalo de folhas, use escala 100%, margens nenhuma e gráficos de fundo; para PDF, selecione "Salvar como PDF" no diálogo nativo. A página utiliza dimensões físicas e CSS de impressão sem os controles. Verifique a legibilidade e as margens físicas da impressora. Para proteger a memória do navegador, lotes de até 10.000 cartelas únicas e impressão em intervalos de até 3.000 posições por vez; a grade permite até 30 × 30 posições quando há área física suficiente. A interface indica risco de números pequenos ou cartelas fora da folha.

O módulo é independente do motor 3D, não altera a configuração, histórico, sorteio ou locução em andamento.

### V1.14.1 — acabamento do Studio

A distribuição sugerida considera a proporção das cartelas (16 posições em A4 retrato: 4 × 4). No modo de 90 bolas as posições automáticas são preenchidas de cima para baixo por coluna para preservar a sequência de faixas. Ajustados o tamanho automático do título e texto do centro livre após inspeção visual em navegador.

### V1.15.0 — centro personalizável, QR e conferência integrada

- Studio: trevo de quatro folhas no centro livre por padrão, trevo de três folhas, texto, imagem ou sem símbolo. Tamanho, cor, anel e grade central independentes, inclusive configurações por posição. A regra do centro livre continua a mesma; a arte nunca é sorteada.
- QR Code opcional com identificação da cartela, tamanho ajustável e redução automática quando necessário para caber na folha. Módulo local sem serviço externo. Verifique a legibilidade no tamanho de impressão real; layouts muito densos podem exigir QR maior. O QR identifica a cartela, não autentica a posse.
- Em Lote → Enviar lote ao sorteador, envia os números originais por armazenamento local, sem substituir uma partida em andamento. No globo, clique em Carregar lote do Studio, ou importe o JSON do lote/projeto. Ambos devem estar na mesma modalidade. O envio direto funciona no mesmo navegador/origem; para outro dispositivo, exporte e importe JSON.
- O lote vinculado persiste no navegador, bloqueia troca após início e estabelece a quantidade de cartelas únicas e a regra de centro. Cópias impressas mantêm a mesma identificação. A recuperação de partida valida a identidade SHA-256 do lote.
- A conferência usa somente bolas confirmadas: cheia, parcial, padrões geométricos, cantos, dois padrões sobrepostos, quantidade fixa e linhas de 90 bolas. Mostra cartelas elegíveis e próximas; a chance da próxima bola pressupõe sorteio uniforme. A narração usa proximidade real e pode informar contagens. Sem lote, a estimativa anterior permanece.
- Pausa opcional ao detectar novo bingo (habilitada por padrão), sem confirmar automaticamente. Digite o identificador/número sequencial ou cole o texto do QR. Leitura de imagem depende do suporte a BarcodeDetector no navegador. Confira a cartela antes de confirmar o prêmio; a confirmação do operador é registrada na auditoria. Testes/demonstrações não validam cartelas reais. A física e distribuição das bolas permanecem inalteradas.

### V1.16.0 — globo físico, paleta compartilhada e cadastro local

- Os modelos coloridos do Studio utilizam os pigmentos reais do globo (azul, vermelho, verde, amarelo e violeta). As cartelas de 90 bolas aplicam a cor pelo número da bola (cinco grupos de 18), ou por coluna quando escolhido. Modelos temáticos e cores personalizadas continuam disponíveis. Modelos salvos anteriormente são preservados; use Restaurar cores do globo para atualizá-los.
- No centro livre de 75 bolas, selecione QR Code da cartela, ajuste o tamanho e a grade. O QR fica quadrado e mantém margem branca para leitura. O conteúdo pode ser somente o ID ou o link do cadastro local. QR antigos continuam válidos. Os novos links são para cadastro.html#ID e não incluem dados pessoais. Verifique a leitura física, especialmente em folhas densas.
- Cadastro experimental de comprador: após enviar/vincular o lote, o operador abre o formulário pelo QR ou pelo painel, localiza a cartela e registra nome e telefone opcional. Na conferência, o cadastro correspondente aparece para o operador. O armazenamento é IndexedDB local e não é publicado no Firebase. Cópias de uma mesma cartela têm a mesma identidade. Não existe sincronização entre dispositivos nesta versão; a etapa futura exige autenticação, autorização de acesso e armazenamento seguro. É possível editar/excluir o cadastro no mesmo navegador.
- Configurações → Sorteio → Modalidade de sorteio: Globo virtual (3D) ou Globo físico · registro manual. O modo manual não necessita de WebGL nem carrega a biblioteca 3D. Se o WebGL falhar, o painel passa para registro manual (sem restaurar automaticamente uma sessão virtual). Clique numa bola para registrar e novamente para remover; permite correção durante a pausa de conferência. A contagem, o histórico, a narração, as estatísticas do lote, a recuperação e a auditoria usam as mesmas bolas confirmadas. A correção invalida confirmações anteriores afetadas e exige reconferência. No limite, não aceita novas bolas, mas permite desmarcar até o encerramento explícito. A modalidade só muda antes da partida. O modo TV físico mostra o painel sem edição.
- O algoritmo de sorteio e o motor pneumático permanecem inalterados. O modo físico não emite comandos de captura/auto; o controle remoto de pausa e conferência permanece disponível, sem controles de apresentação inaplicáveis ao modo físico.

## V1.17.0 — Layouts do painel de bolas

Em **Configurações → Painel de bolas → Layout visual**, escolha Original, Globo Premium, Neon Arena, Signature Clean, Placar Digital ou Bingo Profissional TV.
O modelo Original mantém os ajustes anteriores por padrão. A prévia ilustrativa mostra casas sorteadas, não sorteadas e a última bola, usando a paleta atual. Ajuste tamanho, espaçamento, brilho e opacidade; as alterações são imediatas e persistem no navegador e no JSON de configuração. O botão Restaurar painel original repõe os valores de fábrica do painel sem alterar a partida. Compatível com 75 e 90 bolas, registro manual e globo virtual; no modo TV manual o painel continua visível e somente para leitura.

### V1.17.1 — Personalização detalhada

A personalização do painel inclui tamanho das bolas e dos números, espaçamentos horizontal e vertical independentes, opacidade das não sorteadas, brilho, sombras, letras (75 bolas), animação e destaque da última bola. Os ajustes antigos de espaçamento único são migrados para os dois eixos.

### V2.0.0 — Studio de cartelas
- Mantém os 12 modelos anteriores e inclui dez novos visuais (seis profissionais e quatro temáticos), sem regenerar números.
- Seleção múltipla com Shift/Ctrl, agrupamento, alinhamento/distribuição, copiar/colar e estilos de elementos, gradientes e biblioteca local de imagens.
- Abas de lotes e desenhos de premiação (75 bolas); vendidos/disponíveis/cancelados; filtro de elegibilidade e conferência real no sorteador. O centro livre é descontado automaticamente. Carregue novamente o lote antes de iniciar o jogo para aplicar alterações.
- Rascunho automático, cinco versões explícitas por projeto, backup/importação local de projetos, modelos, versões e imagens. Dados pessoais de compradores não são incluídos no backup nem no QR.
- Impressão por intervalo, reimpressão por código, numeração, verso e conferência de legibilidade/contraste/área. PDF direto rasterizado em até 20 folhas por operação; diferenças de fontes, efeitos ou símbolos podem ocorrer. A impressão nativa continua disponível e é recomendada para fidelidade visual. Verifique a impressão física e a leitura dos QR Codes.
- Ao enviar, exportar o lote ou preparar impressão, o lote é marcado como distribuído no projeto e a geração fica bloqueada. Crie um projeto novo para gerar números novos.
- Dados permanecem no navegador (IndexedDB); sincronização online e autenticação não fazem parte desta versão.


### V2.0.1 — Atalhos de posição do Studio
- Cadeado na barra da folha alterna o bloqueio de todas as cartelas, evitando movimento acidental por toque, arraste, teclado ou edição geométrica.
- Restaurar posições reorganiza as cartelas na grade atual (ou no modelo de cinco cartelas), incluindo tamanho e rotação originais. Mantém lote, estilos, camadas, bloqueios e permite desfazer/refazer.


### V2.0.2 — Tipografia proporcional e ajuda contextual
- Os quatro campos de tipografia do Studio aceitam zero (automático), negativos de −90 a −0,1 (redução percentual do tamanho automático) e positivos até 25 (tamanho fixo em mm). Ex.: −20 mantém 80% do tamanho automático. Preserva os projetos anteriores; o cálculo também é usado na impressão nativa e no PDF direto.
- Ajuda contextual em ferramentas, campos, modelos, propriedades e diálogos do Studio; os comandos repetidos do desenho de premiação têm instrução na seção.
- A opção **Exibir balões de ajuda** fica nas duas páginas e utiliza a mesma preferência local. Desmarcar oculta ícones e fecha o balão aberto; reativar restaura as explicações. A mudança não altera o lote nem as configurações do sorteio.

### V2.0.4 — Configuração Firebase pelo navegador

Em **Controle remoto > Configuração Firebase**, cole o objeto `firebaseConfig` público copiado do console do projeto Globo (incluindo `databaseURL`), salve e clique em **Conectar celular**. Os cinco campos ficam no armazenamento local do operador; o link/QR carrega a configuração Web pública e o código aleatório da sala no fragmento da URL para que o celular não precise configurá-la novamente. Links antigos de 32 caracteres continuam funcionando quando a configuração já existe no aplicativo/navegador. Não compartilhe links de pareamento; autorize somente o seu celular. Erros de autenticação, regras e rede recebem orientações específicas. A configuração só está comprovada depois do teste em dois dispositivos com o Firebase real.

### V2.0.5 — Firebase do Globo pré-configurado

O projeto Web padrão está configurado. Basta conectar o celular; uma configuração local personalizada continua tendo prioridade.

