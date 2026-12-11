# Galeria de Bolso: auditoria de curadoria do acervo

Revisão de conteúdo de `galeria/js/data.js` (períodos, artistas e obras), feita em 11 de dezembro de 2026. Nenhum arquivo do app foi alterado. As correções de alta confiança estão também em `curadoria-correcoes.json`, nesta pasta, prontas para aplicar por script.

**Método.** Cada obra foi conferida campo a campo (título, autoria, data, técnica, museu, cidade, proporção, textos "about", "look" e "facts") contra o conhecimento de referência da história da arte. Nos pontos duvidosos, a checagem foi feita por busca na web, priorizando as fichas dos próprios museus (Uffizi, Louvre, Orsay, Met, National Gallery, Van Gogh Museum, Hamburger Kunsthalle) e literatura especializada. Quando não houve confirmação, a confiança aparece como "média" ou "baixa". Nada foi corrigido "de ouvido".

**Como ler a tabela.** "Valor atual" é o trecho exato do arquivo que deve ser trocado (não necessariamente o campo inteiro). Gravidade: **alta** = fato errado visível para o usuário; **média** = impreciso, exagerado ou atribuição incerta contada como certa; **baixa** = estilo, padronização, português ou dado técnico. Confiança: alta, média ou baixa.

---

## 1. Resumo

| Item | Número |
|---|---|
| Obras revisadas | 187 (todas) |
| Artistas revisados | 110 (todos) |
| Períodos revisados | 11 |
| Linhas de correção na tabela | 114 (algumas agrupam várias obras com o mesmo problema) |
| Gravidade alta | 15 |
| Gravidade média | 29 |
| Gravidade baixa | 70 (inclui 14 proporções `ar` e 15 nomes de museu a padronizar) |
| Obras com pelo menos um ajuste | 99 (69 se excluirmos padronização de nome de museu e proporção) |
| Artistas com ajuste | 9 |
| `rights` errado | 1 (`duas-fridas`, marcada como protegida mas em domínio público no Brasil desde 2025) |
| Correções de confiança alta | 74 linhas da tabela, que viram 101 entradas no JSON (os grupos são expandidos por obra) |

**Avaliação geral.** O acervo está em bom estado. Datas, técnicas e museus estão corretos na grande maioria das obras, e muitos textos já seguem o manual da marca: "teria dito", "segundo a tradição", "ainda se discute". Alguns acertos merecem ficar como modelo: a lenda de Michelangelo pintando deitado, desfeita; o "último quadro" de Van Gogh tratado como mito; o significado incerto de Bosch e de Giorgione. Os problemas se concentram em três tipos:

1. **Erros de fato pontuais nos textos**: sala errada em Siena, sentido da escrita espelhada de Leonardo, profetas que não existem na Maestà do Louvre, o "recorde" de 1990 que não foi recorde.
2. **Contradições internas**: o `about` diz uma coisa e o `look` outra (o papa na Coroação de Napoleão, as mãos de Rembrandt, as flores da Primavera).
3. **Interpretações e anedotas contadas como fatos**: a encomenda de "O Balanço", a "declaração" de Friedrich, o vestido de Eleonora no túmulo.

### Os 10 erros mais graves

1. `duas-fridas`: `rights:true`, mas Frida Kahlo morreu em 1954 e a obra está em domínio público no Brasil desde 1º/1/2025 (com ressalva internacional, ver seção 3).
2. `guidoriccio`: afirma que o afresco está na mesma sala do "Bom e Mau Governo". Ele fica na Sala del Mappamondo; Lorenzetti está na sala vizinha.
3. `homem-vitruviano`: diz que Leonardo escrevia em espelho "da esquerda para a direita". É o contrário.
4. `sabinas`: o título original "L'Enlèvement des Sabines" é o *Rapto* das Sabinas, outro episódio. O quadro de David é "Les Sabines".
5. `coroacao-napoleao`: o `about` diz que o papa está "de mãos no colo"; na tela ele abençoa com a mão erguida, como o próprio `look` diz.
6. `maesta-cimabue-louvre`: descreve "oito profetas embaixo" que não existem. Os profetas estão nos 26 medalhões da moldura; a descrição é a da Maestà de Santa Trinita.
7. `baile-moulin`: a venda de 1990 "recorde na época" foi a segunda maior. O recorde, dois dias antes, foi o Retrato do Dr. Gachet.
8. `leonor-toledo`: repete o mito de que o vestido do retrato foi encontrado no túmulo.
9. `execucao-jane-grey`: quem guia Jane não é o carrasco, e sim o oficial da Torre. O carrasco está à direita, com o machado.
10. `menina-poltrona-azul`: a recusa foi do júri americano da Exposição Universal de 1878, não do Salão de Paris.

Também de gravidade alta: os camponeses de Van Gogh bebem café, não chá (`comedores-batatas`); a camisa do rapaz dos "Barqueiros do Volga" é rosa, não azul; as mãos do "Autorretrato com Dois Círculos" não estão cruzadas; "A Boba" está provavelmente no MAC USP, não no IEB.

---

## 2. Tabela de correções

Ordem: gravidade alta, média e baixa; dentro de cada faixa, primeiro as obras (textos antes de proporções e nomes de museu), depois os artistas.

| # | id | campo | valor atual (trecho) | valor sugerido | gravidade | confiança | nota |
|---|---|---|---|---|---|---|---|
| 1 | `homem-vitruviano` | facts[0] | da esquerda para a direita, em espelho, como em todos os seus cadernos | da direita para a esquerda, em escrita espelhada, como na maior parte de seus cadernos | alta | alta | A escrita espelhada de Leonardo corre da direita para a esquerda; e nem todos os seus escritos são espelhados (cartas a terceiros não eram). |
| 2 | `guidoriccio` | facts[0] | Está na mesma sala do Palazzo Pubblico onde mais tarde Lorenzetti pintaria o Bom e o Mau Governo. | Fica na Sala del Mappamondo do Palazzo Pubblico, diante da Maestà de Simone Martini; o Bom e o Mau Governo, de Lorenzetti, está na sala vizinha, a Sala dei Nove. | alta | alta | Guidoriccio está na Sala del Mappamondo; os afrescos de Lorenzetti, na Sala dei Nove (ou della Pace). |
| 3 | `sabinas` | o | L’Enlèvement des Sabines | Les Sabines (L’Intervention des Sabines) | alta | alta | “L’Enlèvement des Sabines” é o Rapto das Sabinas (outro episódio, pintado por Poussin, entre outros). O título do Louvre para o quadro de David é “Les Sabines”. |
| 4 | `coroacao-napoleao` | about | O papa assiste, sentado e de mãos no colo. | O papa Pio VII, sentado atrás, ergue a mão em bênção. | alta | alta | Contradiz o próprio campo look[2]. Na versão final o papa abençoa com a mão direita erguida; segundo relatos, Napoleão pediu a David que mudasse o gesto. |
| 5 | `baile-moulin` | facts[1] | recorde na época. | o segundo maior preço pago por uma pintura em leilão até então; dois dias antes, o “Retrato do Dr. Gachet”, de Van Gogh, tinha alcançado 82,5 milhões. | alta | alta | Leilão Sotheby’s, 17/5/1990 (US$ 78,1 mi com taxa). O recorde da semana foi o Gachet (Christie’s, 15/5/1990). |
| 6 | `maesta-cimabue-louvre` | about | cercada por seis anjos, e embaixo oito profetas. | cercada por seis anjos. A moldura original traz 26 medalhões pintados, com Cristo, anjos, profetas e santos. | alta | alta | Não há profetas sob o trono nesta Maestà (isso é da Maestà de Santa Trinita, nos Uffizi). Os profetas estão nos medalhões da moldura. |
| 7 | `maesta-cimabue-louvre` | look[2] | Os profetas na base, em pequenos medalhões. | Os 26 medalhões da moldura, com Cristo, anjos, profetas e santos. | alta | alta | Mesmo erro do about. |
| 8 | `leonor-toledo` | facts[0] | A roupa de Eleonora foi encontrada em seu túmulo, e as cores e os padrões foram estudados e reconstruídos. | Por muito tempo se disse que ela foi enterrada com este vestido. Não é verdade: o traje achado em seu túmulo é outro, hoje estudado e conservado no Palácio Pitti, em Florença. | alta | alta | Mito desfeito pela análise do traje funerário (Galleria del Costume, Palazzo Pitti; S. R. Hall, revista Costume, 2025). |
| 9 | `execucao-jane-grey` | about | guiada por um carrasco de roupa preta. | guiada por um oficial da Torre de Londres; o carrasco espera à direita, com o machado. | alta | alta | Quem a conduz é o tenente da Torre (Sir John Brydges, segundo a National Gallery); o carrasco está de pé à direita. |
| 10 | `comedores-batatas` | about | e bebem chá | e bebem café | alta | alta | Van Gogh Museum e literatura: batatas e café (de chicória), servido pela mulher à direita. |
| 11 | `menina-poltrona-azul` | facts[1] | O Salão de Paris recusou esta obra, que ela exibiu com os impressionistas. | O júri da seção americana da Exposição Universal de 1878 recusou a obra; Cassatt a mostrou no ano seguinte, na quarta exposição impressionista. | alta | alta | A recusa foi da seção dos EUA na Exposição Universal de 1878, não do Salão (relato da própria Cassatt, carta de c. 1903). |
| 12 | `duas-fridas` | rights | true | false (no critério brasileiro) | alta | alta | Frida Kahlo morreu em 1954: domínio público no Brasil desde 1º/1/2025 (Lei 9.610/98, art. 41). Atenção: no México a proteção vai até 2054 e a imagem pode não estar em fontes como o Wikimedia Commons. Ver seção de direitos. |
| 13 | `barqueiros-volga` | look[0] | O jovem de camisa azul-clara, que ajeita a corda. | O jovem de camisa rosa, no centro, que ajeita a corda. | alta | alta | A camisa do rapaz (Larka) é rosa; Stasov (1873) já a destacava como o ponto que atrai o olhar. |
| 14 | `autorretrato-dois-circulos` | look[2] | As mãos cruzadas, mal desenhadas. | Uma mão na cintura e a outra com paleta e pincéis, apenas esboçadas. | alta | média | As mãos não estão cruzadas; contradiz o próprio about (“com paleta e pincéis na mão”). |
| 15 | `a-boba` | mus | Instituto de Estudos Brasileiros (USP) | Museu de Arte Contemporânea da USP (MAC USP) | alta | média | Fontes apontam o MAC USP (61 × 50,6 cm); uma fonte cita o IEB. O IEB guarda “O Homem Amarelo”. Confirmar no acervo on-line do MAC USP. |
| 16 | `maesta-santa-trinita` | y / yr | c. 1280–1290 / 1285 | c. 1290–1300 / 1295 | média | alta | Datação adotada pela Galleria degli Uffizi (por estilo, sem documento). |
| 17 | `venus-urbino` | y / yr | 1534 / 1534 | 1538 / 1538 | média | alta | Data dos Uffizi; carta de Guidobaldo della Rovere de março de 1538 sobre “la donna nuda”. |
| 18 | `assuncao-ticiano` | facts[0] | com mais de sete metros de altura. | com quase sete metros de altura (6,90 m). | média | alta | Dimensões: 690 × 360 cm. |
| 19 | `menina-chocolate` | facts[1] | Foi comprada na Itália por Francesco Algarotti para a coleção do rei da Saxônia, em Dresden. | Foi comprada em Veneza, em 1745, por Francesco Algarotti para Augusto III, eleitor da Saxônia e rei da Polônia; está em Dresden desde então. | média | alta | Em 1745 a Saxônia era um eleitorado; o Reino da Saxônia só surge em 1806. |
| 20 | `o-pesadelo` | facts[0] | A palavra inglesa “nightmare” inclui “mare”, égua, um termo que já foi usado para espíritos do pesadelo. | Em inglês, “nightmare” vem de “mare”, nome antigo de um espírito que sufocava quem dormia; a cabeça de égua (“mare”) brinca com a coincidência das palavras. | média | alta | Etimologia: o “mare” de nightmare (inglês antigo mære) não tem relação com “mare”, égua. Fuseli explora o trocadilho. |
| 21 | `pastores-arcadia` | about | “Et in Arcadia ego”: “Eu também estive na Arcádia”. A morte também vive nos lugares mais felizes. | “Et in Arcadia ego”, em geral lida como a voz da Morte: “Também na Arcádia eu estou”. A morte alcança até os lugares mais felizes. | média | alta | A tradução atual contradiz a frase seguinte. Leitura consagrada (Panofsky): quem fala é a Morte. “Eu também vivi na Arcádia” é a leitura alternativa, que pode ser citada como tal. |
| 22 | `ninfeias-chicago` | facts[1] | Ele mandou construir o jardim, com a ponte japonesa, justamente para ter o que pintar. | Ele mandou construir o lago, com a ponte japonesa, e mais tarde contou que plantou as ninfeias por prazer, sem pensar em pintá-las. | média | alta | Contraria declaração atribuída ao próprio Monet (1924): “plantei-as por prazer… sem pensar em pintá-las”. |
| 23 | `mar-gelo` | facts[0] | Segundo o artista, a paisagem mostra como a natureza é indiferente aos esforços humanos. | Friedrich não deixou explicação; a cena costuma ser lida como imagem da indiferença da natureza aos esforços humanos. | média | média | Não se conhece declaração de Friedrich com esse teor: interpretação apresentada como fala do artista. |
| 24 | `corrente-golfo` | facts[0] | Homer deixou o final da história em aberto, em resposta às perguntas do público. | Quando lhe pediram que explicasse a cena, Homer respondeu com ironia, numa carta de 1902 ao seu marchand, que o homem seria resgatado e viveria feliz para sempre. | média | alta | Carta a M. Knoedler & Co., 19/2/1902. Homer respondeu, com sarcasmo; o texto atual diz o contrário. |
| 25 | `catedral-rouen` | o | Cathédrale de Rouen, le portail, plein soleil | La Cathédrale de Rouen. Le Portail et la Tour Saint-Romain, plein soleil | média | alta | Título do Musée d’Orsay (subtítulo: “Harmonie bleue et or”). Legado Camondo, 1911. |
| 26 | `catedral-rouen` | y / yr | 1894 / 1894 | 1893 / 1893 | média | alta | O Orsay data a tela de 1893. |
| 27 | `altar-merode` | about | Cada detalhe doméstico carrega um significado religioso. | Cada detalhe doméstico carrega um significado religioso. O Met atribui a obra ao ateliê de Robert Campin. | média | alta | Ficha do Met: “Workshop of Robert Campin”, c. 1427–32. A atribuição só a Campin é apresentada como certa. |
| 28 | `tondo-doni` | facts[0] | É a única pintura de cavalete de Michelangelo que sobreviveu e que é considerada com segurança sua. | É a única pintura de cavalete terminada de Michelangelo que se conhece com segurança. | média | alta | Há outras pinturas de cavalete inacabadas ou atribuídas (Sepultamento e Madona de Manchester, na National Gallery; Tormento de Santo Antônio, no Kimbell). |
| 29 | `doge-loredan` | facts[0] | Loredan governou Veneza por mais de vinte anos | Loredan governou Veneza por quase vinte anos (1501–1521) | média | alta | Dogado de outubro de 1501 a junho de 1521. |
| 30 | `doge-loredan` | facts[1] | Bellini foi o pintor mais importante de Veneza na geração de Giorgione e Ticiano. | Bellini foi o pintor mais importante de Veneza na virada para o século XVI e é tido como mestre de Giorgione e Ticiano. | média | alta | Bellini é da geração anterior: foi mestre dos dois. |
| 31 | `bodas-cana` | about | No centro, quase escondido, Cristo transforma a água em vinho. | No centro, Cristo, em quem quase ninguém na festa repara, transforma a água em vinho. | média | alta | Cristo está no eixo central, de frente e com auréola; não está escondido. |
| 32 | `primavera-botticelli` | look[0] / facts[0] | Mais de cem espécies de flores e plantas… / mais de 500 flores e plantas diferentes… segundo estudos. | Centenas de flores e plantas pintadas com precisão. / Estudos botânicos contam cerca de 500 plantas representadas, de quase 200 espécies diferentes. | média | média | Os dois campos se contradizem e confundem “plantas pintadas” com “espécies”. Citar o estudo (Levi D’Ancona, 1983) se possível. |
| 33 | `liberdade-povo` | facts[1] | A figura da Liberdade com barrete frígio virou a Marianne, símbolo da República Francesa. | A Liberdade de barrete frígio, chamada de Marianne desde a Revolução de 1789, ganhou aqui uma de suas imagens mais famosas. | média | alta | Marianne é anterior ao quadro (anos 1790); o quadro não a criou. |
| 34 | `o-balanco` | facts[0] | A encomenda veio de um barão que queria ver a amante no balanço; outro pintor recusou o trabalho antes de Fragonard aceitar. | Segundo um relato da época, do dramaturgo Charles Collé, um nobre pediu ao pintor Gabriel-François Doyen um quadro da amante no balanço; Doyen recusou e indicou Fragonard. | média | alta | Anedota de fonte única (diário de Collé, 1767) contada como fato; o comprador é só identificado como provável (barão de Saint-Julien). |
| 35 | `autorretrato-durer-1500` | facts[0] | Nenhum artista da época tinha feito algo parecido: um autorretrato monumental, de frente. | Não se conhece autorretrato anterior com essa pose frontal e solene, até então reservada a imagens de Cristo. | média | média | O painel tem 67 × 49 cm: “monumental” é exagero; a novidade é a pose. |
| 36 | `marriage-a-la-mode` | look[2] | O espelho quebrado e as cartas pelo chão. | A espada quebrada aos pés do marido e as cartas pelo chão. | média | média | A National Gallery e as descrições da gravura destacam a espada partida; não localizei espelho quebrado. |
| 37 | `marriage-a-la-mode` | look[1] | O mordomo, de costas e cansado, ao fundo. | O administrador da casa saindo com as contas não pagas, de olhos para o céu. | média | média | Descrição da National Gallery: o administrador sai com um maço de contas, revirando os olhos. |
| 38 | `marriage-a-la-mode` | about | os dois estão exaustos de manhã, depois de uma noite fora de casa. | perto do meio-dia, ele volta exausto de uma noite fora, e ela passou a noite jogando cartas em casa. | média | média | Só o marido passou a noite fora (a touca no bolso); as cartas e o livro de uíste são da festa da esposa. |
| 39 | `eu-e-a-aldeia` | facts[0] | com saudade da aldeia russa em que nasceu. | com saudade de Vitebsk, onde nasceu, então no Império Russo e hoje em Belarus. | média | alta | Chagall nasceu em Liozna/Vitebsk (Belarus atual), cidade e não aldeia. |
| 40 | `rendicao-breda` | about | ao general espanhol, | ao general genovês Ambrogio Spinola, que comandava o exército espanhol, | média | alta | Spinola era genovês, a serviço da Espanha. |
| 41 | `cesto-frutas` | facts[0] | É considerada a primeira natureza-morta italiana a ser pintada como um quadro por si só. | Costuma ser apontada como uma das primeiras naturezas-mortas independentes da pintura italiana. | média | média | Primazia discutida; suavizar. |
| 42 | `composicao-mondrian` | facts[1] | Ele nunca usou linhas diagonais nessas composições, e rompeu com um colega por causa disso. | Ele não usava diagonais nessas composições. A ruptura com Theo van Doesburg, que as defendia, costuma ser explicada por isso, mas havia outras divergências. | média | média | Historiadores (ex.: Carel Blotkamp) relativizam a “briga da diagonal”. |
| 43 | `ancião-dos-dias` | facts[0] | Blake fez o desenho para a capa do livro “Europe: A Prophecy”. | A imagem é o frontispício do livro “Europe: A Prophecy” (1794). | média | alta | Frontispício (página de abertura), não capa. |
| 44 | `rousseau (artista)` | bio | Funcionário da alfândega que pintava por conta própria | Funcionário do posto de cobrança de taxas (octroi) de Paris, daí o apelido “Douanier”, que pintava por conta própria | média | alta | Rousseau trabalhava no octroi municipal, não na alfândega; o apelido vem daí. |
| 45 | `mar-gelo` | facts[1] | A pintura foi vista por muito tempo como uma imagem do fracasso. | A tela não foi vendida em vida do artista e só entrou para a Hamburger Kunsthalle em 1905. | baixa | alta | Fato verificável no lugar de uma generalização vaga. |
| 46 | `catedral-rouen` | t | Catedral de Rouen, Fachada Oeste ao Sol | A Catedral de Rouen: o Portal e a Torre Saint-Romain em Pleno Sol | baixa | alta | Alinha o título ao do museu. |
| 47 | `vertumno` | city | Suécia | Skokloster (Suécia) | baixa | alta | O campo é de cidade; Skokloster fica no município de Håbo. |
| 48 | `blue-boy` | city | San Marino | San Marino (Califórnia, EUA) | baixa | alta | Evita confusão com a República de San Marino. |
| 49 | `venus-espelho` | facts[1] | Em 1914, uma sufragista a atacou com uma faca, em protesto. | Em 1914, a sufragista Mary Richardson a atacou com um cutelo, em protesto. | baixa | alta | Arma: cutelo de carne. |
| 50 | `terraco-cafe` | facts[0] | O café ainda existe, na Place du Forum, em Arles. | O lugar ainda pode ser visto: é a Place du Forum, em Arles, onde um café foi pintado de amarelo para lembrar o quadro. | baixa | média | Há relatos de que o café (Café la Nuit / Café Van Gogh) está fechado desde 2023; evitar afirmar que funciona. |
| 51 | `sono-endimiao` | look[2] | Cupido, afastando a folhagem. | Zéfiro, com ar de Cupido, afastando a folhagem. | baixa | média | A figura costuma ser identificada como Zéfiro. |
| 52 | `licao-anatomia` | facts[0] | quando tinha apenas 26 anos | quando tinha 25 anos | baixa | média | Rembrandt nasceu em julho de 1606; a dissecação foi em janeiro de 1632. |
| 53 | `retrato-castiglione` | facts[0] | Rembrandt fez um desenho a partir dela e copiou a pose no seu autorretrato de 1640. | Rembrandt a desenhou num leilão em Amsterdã, em 1639, e se inspirou na pose para o seu autorretrato de 1640. | baixa | média | “Copiou” é forte; o autorretrato de 1640 também deriva de Ticiano. |
| 54 | `familia-carlos-iv` | facts[0] | Goya foi a esse retrato inspirado por “As Meninas”, de Velázquez, que também mostra o pintor no quadro. | Goya teria se inspirado em “As Meninas”, de Velázquez, que também mostra o pintor dentro do quadro. | baixa | alta | Frase truncada (português) e interpretação apresentada como fato. |
| 55 | `laocoonte-greco` | facts[1] | Os corpos de El Greco foram pintados à luz de um céu de tempestade, e não de ouro. | Os corpos aparecem sob um céu de tempestade, e não sobre um fundo de ouro como nos ícones que El Greco aprendeu a pintar em Creta. | baixa | alta | Frase confusa. |
| 56 | `maquina-gorjeadora` | facts[0] | Klee fez a obra num pequeno formato, e o lado desenhado parece uma criação de criança, porém muito calculada. | A obra é pequena, com cerca de 41 × 30 cm, e tem um traço que parece infantil, mas é muito calculado. | baixa | alta | Frase confusa (“o lado desenhado”). |
| 57 | `maquina-gorjeadora` | tech | Aquarela e tinta sobre papel | Aquarela e tinta sobre desenho de transferência a óleo, em papel montado em cartão | baixa | alta | Técnica segundo o MoMA. |
| 58 | `saturno` | tech | Pintura mural transferida para tela | Óleo sobre reboco, transferido para tela | baixa | alta | Mais preciso. |
| 59 | `navio-negreiro` | facts[0] | Turner se inspirou num caso real de 1781 | Acredita-se que Turner tenha se inspirado num caso real de 1781, o massacre do navio Zong, | baixa | alta | A ligação é aceita, mas não declarada por Turner. |
| 60 | `jogadores-cartas` | facts[0] | uma delas foi vendida em 2011 para o Catar, por cerca de 250 milhões de dólares. | uma delas teria sido vendida em 2011 à família real do Catar por cerca de 250 milhões de dólares, segundo a imprensa. | baixa | alta | Venda privada; valor nunca confirmado oficialmente. |
| 61 | `baco-caravaggio` | facts[0] | Dizem que o modelo era um jovem amigo do artista. | O modelo costuma ser identificado com Mario Minniti, pintor siciliano amigo de Caravaggio, mas não há certeza. | baixa | média | Trocar o “dizem” por uma atribuição com o grau de incerteza. |
| 62 | `pierrot-gilles` | facts[1] | Acredita-se que tenha sido pintada para a tabuleta de um café ligado ao teatro. | Uma hipótese é que tenha servido de tabuleta para o café de um ex-ator de comédia italiana. | baixa | média | Hipótese, não consenso. |
| 63 | `penhascos-rugen` | facts[0] | Foi pintada na viagem de lua de mel de Friedrich, em 1818. | Foi inspirada pela viagem de lua de mel de Friedrich à ilha, em 1818. | baixa | média | Pintada no ateliê, depois da viagem. |
| 64 | `vigee-chapeu-palha` | facts[1] | Ela pintou mais de 20 autorretratos ao longo da vida. | Ela pintou cerca de 40 autorretratos ao longo da vida. | baixa | média | Estimativa mais citada: c. 40. Vale notar ainda que a tela de Londres é uma réplica da própria artista; a primeira versão (1782) está em coleção particular. |
| 65 | `absinto-degas` | about | ao lado dele, um copo de álcool. | diante dele, um mazagran, café servido em copo. | baixa | média | A bebida do homem costuma ser descrita como mazagran. |
| 66 | `amarelo-vermelho-azul` | facts[1] | como a trombeta, o violino e o órgão. | como a trombeta, o violino e, no azul mais profundo, o órgão. | baixa | média | Harmoniza com composicao-vii, que liga o azul ao violoncelo: em Kandinsky o som do azul muda com o tom. |
| 67 | `tres-riches-heures` | facts[1] | O manuscrito é tão frágil que quase nunca é exposto ao público. | O manuscrito é tão frágil que raramente é exposto; voltou a ser mostrado em 2025, depois de uma restauração. | baixa | média | Exposição no Musée Condé, junho–outubro de 2025. |
| 68 | `madona-ognissanti` | look[1] | Os anjos de primeiro plano, de costas e ajoelhados. | Os dois anjos ajoelhados em primeiro plano, oferecendo vasos de flores. | baixa | baixa | Os anjos ajoelhados aparecem de perfil; conferir na imagem antes de mudar. |
| 69 | `ancião-dos-dias` | id | ancião-dos-dias | anciao-dos-dias | baixa | alta | Único id com caractere não ASCII (vai para links compartilhados). Se mudar, migrar favoritas e links antigos. |
| 70 | `angelus-millet` | t | O Angelus | O Ângelus | baixa | alta | Grafia dicionarizada em português. |
| 71 | `tres-riches-heures` | t | As Riquíssimas Horas do Duque de Berry | As Mui Ricas Horas do Duque de Berry | baixa | média | Forma mais usada em português; “Les Très Riches Heures” também é comum. |
| 72 | `leonor-toledo` | t | Eleonora de Toledo com seu filho Giovanni | Leonor de Toledo com o Filho Giovanni | baixa | média | Ela era espanhola (Leonor Álvarez de Toledo); o id já usa “leonor”. |
| 73 | `nighthawks` | t | Falcões da Noite | Nighthawks (Falcões da Noite) | baixa | média | No Brasil, o título original é o mais reconhecido. |
| 74 | `grande-odalisca, olympia, banhista-valpincon, maja-desnuda` | th | retrato | nu (novo tema) ou “figura” | baixa | média | Não são retratos; o tema afeta filtros e o quiz. |
| 75 | `criacao-adao, juizo-final, escola-atenas` | city | Vaticano | Cidade do Vaticano | baixa | alta | Nome oficial do Estado. |
| 76 | `primeira-missa` | facts (novo) | — | Foi a primeira obra de um pintor brasileiro aceita no Salão de Paris, em 1861. | baixa | média | Sugestão de fato; vale também dizer no about que é uma reconstrução idealizada, feita 360 anos depois. |
| 77 | `execucao-jane-grey` | facts (novo) | — | Delaroche imaginou a cena num interior escuro; a execução real foi ao ar livre, dentro da Torre de Londres. | baixa | alta | Distingue fato de encenação, como pede o manual. |
| 78 | `clinica-gross` | mus | Philadelphia Museum of Art | Philadelphia Museum of Art (em copropriedade com a Pennsylvania Academy of the Fine Arts) | baixa | alta | Obra comprada em conjunto em 2007. O museu usou o nome “Philadelphia Art Museum” entre out./2025 e fev./2026 e voltou ao nome antigo: manter. |
| 79 | `visao-apos-sermao` | mus | National Galleries of Scotland | Scottish National Gallery (Galeria Nacional da Escócia) | baixa | alta | National Galleries of Scotland é a instituição; a obra fica na Scottish National Gallery. |
| 80 | `guidoriccio` | ar | 1.55 | 2.85 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 340 × 968 cm. |
| 81 | `madona-chanceler-rolin` | ar | 1.06 | 0.94 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 66 × 62 cm (vertical). |
| 82 | `eu-e-a-aldeia` | ar | 1.0 | 0.79 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 192 × 151 cm. |
| 83 | `corrente-golfo` | ar | 1.4 | 1.75 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 71,4 × 124,8 cm. |
| 84 | `altar-merode` | ar | 1.6 | 1.83 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 64,5 × c. 118 cm aberto. |
| 85 | `navio-negreiro` | ar | 1.52 | 1.35 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 90,8 × 122,6 cm. |
| 86 | `banquete-cleopatra` | ar | 1.2 | 1.43 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 250 × 357 cm. |
| 87 | `pastores-arcadia` | ar | 1.3 | 1.42 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 85 × 121 cm. |
| 88 | `trapaceiro-ouros` | ar | 1.3 | 1.38 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 106 × 146 cm. |
| 89 | `laocoonte-greco` | ar | 1.36 | 1.25 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 137,5 × 172,5 cm. |
| 90 | `ponte-villeneuve` | ar | 1.24 | 1.32 | baixa | alta | Técnico (layout do estudo de cor). Dimensões: 49,5 × 65,4 cm. |
| 91 | `leonor-toledo` | ar | 0.78 | 0.83 | baixa | média | Técnico (layout do estudo de cor). Dimensões: 115 × 96 cm. |
| 92 | `cesto-frutas` | ar | 1.5 | 1.40 | baixa | média | Técnico (layout do estudo de cor). Dimensões: 46 × 64,5 cm. |
| 93 | `judite-holofernes` | ar | 0.81 | 0.74 | baixa | média | Técnico (layout do estudo de cor). Dimensões: 146,5 × 108 cm (versão dos Uffizi). |
| 94 | `jardim-delicias, as-meninas, tres-de-maio, saturno` | mus | Museo del Prado | Museu do Prado | baixa | alta | Outras 5 obras já usam “Museu do Prado”; o manual da marca dá este exemplo. |
| 95 | `enterro-ornans, respigadeiras, almoco-relva, olympia, mae-whistler, baile-moulin, aula-danca, o-berco` | mus | Musée d’Orsay | Museu d’Orsay | baixa | alta | Outras 7 obras já usam “Museu d’Orsay”. |
| 96 | `maesta-santa-trinita, anunciacao-martini, nascimento-venus, venus-urbino, madona-pescoco, judite-holofernes, madona-ognissanti, adoracao-magos-gentile, primavera-botticelli, tondo-doni, leonor-toledo, baco-caravaggio` | mus | Galleria degli Uffizi | Galeria Uffizi | baixa | alta | Forma pedida no manual da marca. |
| 97 | `vista-toledo, vagao-terceira-classe, corrente-golfo, ponte-villeneuve` | mus | The Metropolitan Museum of Art | Metropolitan Museum of Art | baixa | média | Unificar com bolhas-sabao, toalete-venus e feira-cavalos (decisão editorial). |
| 98 | `noite-estrelada` | mus | MoMA | Museum of Modern Art (MoMA) | baixa | média | As outras 6 obras do MoMA usam o nome por extenso; unificar (decisão editorial). |
| 99 | `de-onde-viemos, navio-negreiro` | mus | Museum of Fine Arts | Museum of Fine Arts, Boston | baixa | alta | Há vários “Museum of Fine Arts” (Houston, Boston...). |
| 100 | `tres-riches-heures` | mus | Musée Condé | Museu Condé | baixa | média | Padronizar em português, como Louvre e Orsay. |
| 101 | `impressao-nascer-sol` | mus | Musée Marmottan Monet | Museu Marmottan Monet | baixa | média | Idem. |
| 102 | `homem-vitruviano, a-tempestade` | mus | Gallerie dell’Accademia | Galeria da Academia de Veneza | baixa | média | Forma usual em português; evita confusão com a Galleria dell’Accademia de Florença. |
| 103 | `lamentacao-mantegna` | mus | Pinacoteca di Brera | Pinacoteca de Brera | baixa | média | Forma usual em português. |
| 104 | `o-beijo, morte-donzela` | mus | Belvedere | Museu Belvedere | baixa | média | Só “Belvedere” é ambíguo (há o Belvedere do Vaticano). |
| 105 | `blue-boy` | mus | Huntington Library | The Huntington (Biblioteca, Museu de Arte e Jardins Botânicos) | baixa | média | Nome completo da instituição; a obra está na galeria de arte, não na biblioteca. |
| 106 | `caipira-fumo` | mus | Pinacoteca do Estado de São Paulo | Pinacoteca de São Paulo | baixa | média | Nome que a instituição usa hoje; o nome antigo também é aceito. |
| 107 | `wilton (artista)` | nat | anônimo | desconhecida | baixa | alta | “Anônimo” não é nacionalidade. |
| 108 | `malevich (artista)` | nat | russo, nascido em Kiev | nascido em Kiev (hoje Ucrânia), de família polonesa; atuou na Rússia e na URSS | baixa | alta | Nacionalidade disputada; descrever em vez de rotular. |
| 109 | `kandinsky (artista)` | nat | russo | russo, naturalizado alemão (1928) e francês (1939) | baixa | alta |  |
| 110 | `sisley (artista)` | nat | anglo-francês | britânico, nascido em Paris | baixa | alta | Teve a cidadania francesa recusada duas vezes. |
| 111 | `chagall (artista)` | nat | russo-francês | nascido no Império Russo (hoje Belarus), naturalizado francês | baixa | alta |  |
| 112 | `pedroamerico (artista)` | bio | Pintor paraibano formado na Europa | Pintor paraibano formado na Academia Imperial de Belas Artes, no Rio, e depois em Paris | baixa | alta | Começou a formação no Brasil. |
| 113 | `portinari (artista)` | bio | o mais conhecido do Brasil no século XX | um dos mais conhecidos do Brasil no século XX | baixa | média | Juízo de valor apresentado como fato. |
| 114 | `giotto (artista)` | bio | Considerado o pai da pintura ocidental moderna. | Muitas vezes chamado de pai da pintura ocidental moderna. | baixa | alta | Atribuir o juízo. |

---

## 3. Direito autoral (`rights`)

Critério: Lei 9.610/98, art. 41. Os direitos patrimoniais duram 70 anos contados de 1º de janeiro do ano seguinte à morte do autor. Em 2026, está em domínio público no Brasil quem morreu até 1955. Obras anônimas seguem o art. 43 (70 anos da primeira publicação), e todas as do acervo são medievais.

### 3.1 A corrigir

| id | atual | sugerido | motivo |
|---|---|---|---|
| `duas-fridas` | `rights:true` | `rights:false` | Frida Kahlo (m. 13/7/1954): domínio público no Brasil desde 1º/1/2025. |

**Ressalva importante.** O app é web e pode ir para lojas internacionais. No México a obra de Frida é protegida até o fim de 2054 (vida + 100 anos), e há uma entidade que administra esses direitos. Uma obra de 1939 também pode estar protegida nos EUA. Por isso a imagem pode não existir no Wikimedia Commons, que só aceita obras livres nos EUA e no país de origem, e a busca automática (`wiki`) pode falhar. Opções:

- (a) `rights:false` e uma fonte de imagem própria, com crédito;
- (b) manter o modo texto, trocando o aviso por "Em domínio público no Brasil desde 2025; imagem indisponível na fonte";
- (c) restringir por país.

A decisão é jurídica e de produto. Pelo critério brasileiro pedido, o valor correto é `false`.

### 3.2 Conferidas e corretas

| id | artista (morte) | `rights` | entra em domínio público no Brasil |
|---|---|---|---|
| `cafe-portinari` | Portinari (1962) | true ✔ | 1º/1/2033 |
| `a-boba` | Malfatti (1964) | true ✔ | 1º/1/2035 |
| `nighthawks` | Hopper (1967) | true ✔ | 1º/1/2038 |
| `traicao-imagens` | Magritte (1967) | true ✔ | 1º/1/2038 |
| `guernica` | Picasso (1973) | true ✔ | 1º/1/2044 |
| `abaporu` | Tarsila (1973) | true ✔ | 1º/1/2044 |
| `eu-e-a-aldeia` | Chagall (1985) | true ✔ | 1º/1/2056 |
| `persistencia-memoria` | Dalí (1989) | true ✔ | 1º/1/2060 |

Sem `rights` e corretamente livres, entre as mais recentes: `danca-matisse` (Matisse, m. 1954, livre desde 2025); Kandinsky, Mondrian e Munch (m. 1944); Klee (1940); Malevich (1935); Repin (1930). As obras anônimas ou coletivas medievais (`diptico-wilton`, `tres-riches-heures`) também estão livres.

**Sugestão técnica.** Guardar o ano de morte em `ARTISTS` (ex.: `death:1954`) e calcular `rights` (`anoAtual <= death + 70`), em vez de marcar à mão. Assim a obra "se liberta" sozinha no dia 1º de janeiro. Em 2033 a primeira a sair será `cafe-portinari`.

**Atenção às fotografias.** Mesmo com a obra livre, a *fotografia* pode ter direitos: no Brasil, a fotografia é obra protegida (art. 7º, VII), e a reprodução fiel de obra bidimensional não tem jurisprudência firme. Prefira imagens que o próprio acervo declara em domínio público ou CC0 (ver seção 6).

---

## 4. Sensibilidade de conteúdo

Classificação para idade nas lojas, política de anúncios e filtro opcional. As obras que não aparecem abaixo são "nenhum".

### 4.1 Nudez artística (30)

| id | tipo | nota |
|---|---|---|
| `jardim-delicias` | nudez artística + violência | Muitos nus; torturas no painel do inferno. |
| `nascimento-venus` | nudez artística | |
| `criacao-adao` | nudez artística | Adão nu. |
| `venus-urbino` | nudez artística | Nu feminino reclinado. |
| `alegoria-bronzino` | nudez artística | Conotação erótica explícita (beijo entre Vênus e Cupido). |
| `juizo-final` | nudez artística + violência leve | Condenados arrastados ao inferno. |
| `homem-vitruviano` | nudez artística | Nu masculino frontal (desenho). |
| `tondo-doni` | nudez artística | Nus masculinos pequenos, ao fundo. |
| `a-tempestade` | nudez artística | Mulher nua amamentando. |
| `origem-via-lactea` | nudez artística | |
| `laocoonte-greco` | nudez artística + violência | Ataque das serpentes, um filho morto. |
| `venus-espelho` | nudez artística | Nu de costas. |
| `tres-gracas-rubens` | nudez artística | |
| `toalete-venus` | nudez artística | |
| `grande-odalisca` | nudez artística | |
| `sabinas` | nudez artística + violência | Guerreiros nus, cena de batalha. |
| `banhista-valpincon` | nudez artística | Nu de costas. |
| `sono-endimiao` | nudez artística | Nu masculino. |
| `maja-desnuda` | nudez artística | Nu frontal, com pelos pubianos: o mais explícito do acervo. |
| `liberdade-povo` | nudez artística + violência | Seios à mostra; mortos na barricada, um deles seminu. |
| `morte-sardanapalo` | nudez artística + violência | Mulheres nuas sendo apunhaladas: violência explícita. |
| `saturno` | nudez artística + violência | Canibalismo e corpo mutilado: violência explícita. |
| `jangada-medusa` | nudez artística + violência | Mortos e moribundos. |
| `napoleao-jaffa` | nudez artística + violência | Doentes de peste, mortos. |
| `almoco-relva` | nudez artística | |
| `olympia` | nudez artística | |
| `atelie-courbet` | nudez artística | Modelo nua. |
| `de-onde-viemos` | nudez artística | Figuras taitianas nuas. |
| `ciclope-redon` | nudez artística | Ninfa nua (pequena). |
| `danca-matisse` | nudez artística | Nus estilizados. |

### 4.2 Violência sem nudez (9)

| id | tipo | nota |
|---|---|---|
| `judite-holofernes` | violência | Decapitação com sangue: a cena mais explícita do acervo. |
| `tres-de-maio` | violência | Fuzilamento, mortos com sangue. |
| `morte-marat` | violência | Assassinado, ferimento e sangue. |
| `navio-negreiro` | violência | Pessoas escravizadas lançadas ao mar. |
| `batalha-avai` | violência | Batalha, mortos e feridos. |
| `guernica` | violência | Guerra (estilizada). |
| `clinica-gross` | violência | Cirurgia com sangue. |
| `licao-anatomia` | violência | Cadáver dissecado (choque leve). |
| `execucao-jane-grey` | violência | Execução iminente. |

### 4.3 Limítrofes (não classificar, mas conhecer)

- `primavera-botticelli`: véus transparentes.
- `abaporu`: figura nua muito estilizada.
- `baco-caravaggio`: ombro e peito à mostra.
- `raspadores-piso`: torsos masculinos nus.
- `o-balanco`: conotação erótica, sem nudez.
- `duas-fridas`: corações expostos e sangue.
- `elevacao-cruz` e `lamentacao-mantegna`: crucificação e chagas.
- `o-pesadelo`: imagem perturbadora.
- `corrente-golfo`: perigo, tubarões.

**Sugestão.** Criar um campo `sens:["nudez","violencia"]` em cada obra e usá-lo para: (1) não escolher essas obras como "obra do dia" no lembrete com prévia de imagem, se for o caso; (2) oferecer o filtro nos Ajustes; (3) desligar anúncios nas páginas dessas obras, se houver anúncios. A faixa etária final depende do questionário de cada loja: nudez artística não sexual costuma ser declarada como "nudez leve/infrequente". `maja-desnuda`, `judite-holofernes`, `saturno` e `morte-sardanapalo` são os casos mais fortes.

---

## 5. Observações gerais (fora da tabela)

- **Períodos.** As obras brasileiras do século XIX (`primeira-missa`, 1860; `batalha-avai`, 1877; `independencia-morte`, 1888) estão em "Romantismo" (c. 1800–1850), e Homer (1899), Breton (1884) e Whistler (1871–75) em "Realismo" (c. 1840–1880). O `about` de `independencia-morte` já explica isso bem. Para evitar dúvidas no filtro por época, vale criar um período "Academismo e arte do século XIX" ou alargar as datas dos rótulos.
- **Intro do Gótico.** "A pintura nasce nas igrejas" é exagero: havia pintura antes. Sugestão: "A pintura europeia se renova nas igrejas".
- **Contexto que falta, sem sensacionalismo.** Algumas obras pedem uma frase de contexto:
  - `primeira-missa` e `independencia-morte`: são construções nacionais idealizadas, feitas décadas ou séculos depois dos fatos;
  - `mulheres-argel`: o olhar orientalista europeu;
  - `de-onde-viemos` e a biografia de Gauguin: as relações dele com adolescentes taitianas costumam ser mencionadas hoje pelos museus, como na mostra de retratos da National Gallery de Londres em 2019;
  - `cornelia-gracos` e `blue-boy` já estão bem como estão.
- **Representatividade.** O acervo tem 9 mulheres em 110 artistas (Artemisia, Kauffman, Vigée Le Brun, Bonheur, Morisot, Cassatt, Kahlo, Tarsila, Malfatti). Tem 6 artistas brasileiros (7 obras) e nenhuma obra fora da Europa e das Américas. Ver a seção 6.
- **Fontes nos textos.** O manual pede "informar fontes e datas aproximadas". Hoje nenhuma curiosidade cita fonte. Sugestão: um campo `src` por obra, com a página do museu (ver seção 7), mesmo que não apareça na tela.

---

## 6. Lacunas de curadoria (10 sugestões, todas em domínio público no Brasil)

| # | Artista (vida) | Obra sugerida | Onde está | Por que entra |
|---|---|---|---|---|
| 1 | Mestre Ataíde (Manuel da Costa Ataíde, 1762–1830) | Forro da nave da Igreja de São Francisco de Assis, c. 1801–1812 | Ouro Preto (MG) | O Barroco mineiro está ausente; a Virgem do forro é frequentemente lida como mestiça. Par natural: os Profetas de Aleijadinho em Congonhas (1800–1805), Patrimônio Mundial. |
| 2 | Estêvão Silva (1844–1891) | Uma natureza-morta de frutas (conferir título e data na ficha do museu) | Museu Nacional de Belas Artes, Rio | Pintor negro formado na Academia Imperial, mestre da natureza-morta brasileira. Alternativa: Arthur Timótheo da Costa (1882–1922). |
| 3 | Rodolfo Amoedo (1857–1941) | O Último Tamoio, 1883 | MNBA, Rio | Indianismo romântico; conversa com "A Primeira Missa". Tem nudez parcial (marcar `sens`). |
| 4 | Eliseu Visconti (1866–1944) | Gioventù, 1898 | MNBA, Rio | A ponte entre Academia e modernidade no Brasil. Alternativa: Belmiro de Almeida, "Arrufos", 1887 (MNBA). |
| 5 | Abigail de Andrade (1864–1890) | Um Canto do Meu Ateliê, 1884 (conferir acervo e imagem) | Coleção a confirmar | Apontada como a primeira mulher premiada com medalha de ouro na Exposição Geral de Belas Artes, em 1884 (conferir): preenche a falta de mulheres brasileiras antes do modernismo. |
| 6 | Frans Post (1612–1680) | Vista da Ilha de Itamaracá, 1637 | Mauritshuis, Haia (exposta no Rijksmuseum) | Primeiras paisagens europeias pintadas nas Américas, no Brasil holandês. Alternativa: Albert Eckhout (retratos de povos do Brasil, Copenhague), com contexto colonial. |
| 7 | Sofonisba Anguissola (c. 1532–1625) | A Partida de Xadrez, 1555 | Museu Nacional de Poznań | Mulher artista do Renascimento, antes de Artemisia. Alternativas: Judith Leyster, Autorretrato (c. 1630, NGA Washington); Clara Peeters (Prado). |
| 8 | Hilma af Klint (1862–1944) | Os Dez Maiores, nº 7, Idade Adulta, 1907 | Fundação Hilma af Klint, Estocolmo | Abstração anterior a Kandinsky, feita por uma mulher: muda a história contada no período Modernismo. |
| 9 | Katsushika Hokusai (1760–1849) | A Grande Onda de Kanagawa, c. 1830–1832 | Várias impressões (Met, British Museum, entre outros) | Primeira obra fora da Europa e das Américas; liga-se ao japonismo de Cassatt, Van Gogh e Whistler, que já estão no acervo. |
| 10 | Joaquín Torres García (1874–1949) | América Invertida, 1943 | Museo Torres García, Montevidéu | Arte latino-americana de vanguarda; o mapa do "Sul como Norte" conversa diretamente com o público brasileiro. Alternativa: José María Velasco (México). |

**Novidades de 2026.** Em 1º/1/2026 entraram em domínio público no Brasil Victor Brecheret, Fernand Léger, Maurice Utrillo e Yves Tanguy (mortos em 1955). Brecheret, ligado à Semana de 22, é um bom gancho editorial para janeiro.

---

## 7. Processo editorial contínuo

**Papéis.**

- *Curador responsável* (historiador da arte): aprova toda obra nova e toda mudança em `about`, `look` e `facts`.
- *Revisor de texto* (pt-BR): tom do manual, grafia e nomes em português.
- *Responsável por direitos*: confere `rights`, licença e crédito de cada imagem.

Nenhuma obra entra no acervo sem as três assinaturas.

**Fontes de referência, em ordem de prioridade.**

1. Ficha do museu que guarda a obra: Uffizi, Louvre (collections.louvre.fr), Musée d'Orsay, Prado, National Gallery, Met, Rijksmuseum, Mauritshuis, Van Gogh Museum, MoMA, Art Institute of Chicago; no Brasil, MNBA, Pinacoteca, Museu Paulista, MAC USP e IEB-USP. A ficha define título, data, técnica, dimensões e atribuição.
2. Bases de autoridade: RKD (artistas do norte da Europa) e Getty ULAN (datas e nacionalidade); Enciclopédia Itaú Cultural para artistas brasileiros.
3. Catálogos raisonnés e literatura especializada, para atribuições e interpretações.
4. Wikipedia e Wikidata só como ponto de partida, nunca como fonte final.

**Checklist por obra.**

1. Título em português consagrado, com o original.
2. Data no formato do museu ("c." quando aproximada).
3. Técnica, museu e cidade iguais aos da ficha oficial.
4. `ar` calculado das dimensões oficiais.
5. Cada curiosidade com uma fonte registrada.
6. Verbos de incerteza ("segundo", "teria", "atribuída a", "costuma ser lida como") quando não houver documento.
7. `look` conferido contra a imagem: nada que não se veja.
8. `about` e `look` sem contradição.
9. `sens` preenchido.
10. `rights` calculado.

**Campos sugeridos no `data.js`.**

- `src` (URL da ficha do museu);
- `img` com `{url, fonte, licenca, credito}`;
- `rev` com `{data, por}`;
- `conf` (atribuição segura ou incerta);
- `sens`;
- em `ARTISTS`, `born` e `death` numéricos.

Um teste simples (script em `node`) pode rodar a cada alteração e falhar se faltar `src`, se `rights` não bater com `death`, se houver id com acento ou se `look` estiver vazio.

**Imagens: créditos e licenças.**

- Prefira acervos com acesso aberto declarado (CC0 ou domínio público):
  - Met Open Access, National Gallery of Art (Washington), Art Institute of Chicago, Rijksmuseum, Mauritshuis, Statens Museum for Kunst, Nationalmuseum (Estocolmo), Paris Musées;
  - no Brasil, o acervo digital da Brasiliana Museus e as fichas do MNBA e da Pinacoteca, conferindo a licença de cada uma.
- Louvre, Orsay, Uffizi e Prado têm termos próprios: ler antes de usar.
- Registre em cada obra a linha de crédito: "Nome da obra, artista, data. Museu, cidade. Imagem: fonte, licença".
- Mostre essa linha na ficha da obra ("Créditos da imagem").
- Guarde as imagens no próprio app (cache) em vez de depender de busca automática, que pode trazer foto errada ou sem licença clara.

**Ritmo.**

- *Toda obra nova*: checklist completo.
- *Trimestral*: amostra de 10% do acervo reconferida (museus mudam nomes, datas e atribuições; exemplo recente: o Philadelphia Museum of Art trocou de nome em 2025 e voltou atrás em 2026).
- *Todo 1º de janeiro*: revisar `rights`, ou deixar o cálculo automático, e anunciar as obras que entram em domínio público, o que também é uma boa pauta de conteúdo.
- *Canal de erros*: um botão "Sugerir correção" na ficha, com fila de triagem pelo curador, e um registro de mudanças (data, campo, antes, depois, fonte).

---

## 8. Fontes consultadas na verificação (amostra)

- Uffizi, fichas da Maestà de Santa Trinita (c. 1290–1300) e da Vênus de Urbino (1538).
- Musée du Louvre e literatura sobre a Maestà de Cimabue (26 medalhões na moldura; exposição "Revoir Cimabue", 2025).
- Wikipedia (via busca) e bancos de imagem (Bridgeman): Guidoriccio na Sala del Mappamondo, 340 × 968 cm.
- Musée d'Orsay, ficha 1285: "La Cathédrale de Rouen. Le Portail et la Tour Saint-Romain, plein soleil", 1893.
- The Met, ficha 56.70: Merode Altarpiece, "Workshop of Robert Campin".
- National Gallery: "Marriage A-la-Mode: 2, The Tête à Tête" e "Self Portrait in a Straw Hat".
- Van Gogh Museum e Smithsonian: "Os Comedores de Batatas", com café.
- Guinness World Records e UPI (1990): vendas do "Bal du moulin de la Galette" e do "Retrato do Dr. Gachet".
- S. R. Hall, "Tales from the Crypt", revista *Costume* (2025): o vestido funerário de Eleonora de Toledo.
- NGA, Cooper Hewitt e Clark Art Institute: a recusa de Cassatt em 1878; a carta de Homer de 1902.
- Stasov (1873): a camisa rosa nos "Barqueiros do Volga".
- Hamburger Kunsthalle: "Das Eismeer", adquirido em 1905.
- Belvedere: compra de "O Beijo" em 1908, antes da conclusão.
- Imprensa (6abc, WHYY, Artnet): nome do Philadelphia Museum of Art (2025–2026).
- Lei 9.610/98, arts. 7º, 41 e 43.
