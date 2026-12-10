// ProsthoPlan — guia didático: para que serve cada fotografia do protocolo e cada critério analisado.
// Conteúdo em texto simples; os esquemas são SVG desenhados aqui (sem imagens de pacientes).

// ---------- fotografias ----------
export const GUIDE_PHOTOS = {
  rep: {
    goal: 'Ver a face inteira em repouso, com os dentes em contacto, para avaliar as proporções verticais (terços da face), a simetria e as linhas de referência horizontal (bipupilar) e vertical (linha média facial).',
    take: ['Paciente sentado, costas direitas, cabeça na posição natural e plano de Frankfort horizontal.',
      'Dentes em contacto (máxima intercuspidação) e lábios fechados sem esforço.',
      'Câmara à altura do nariz, perpendicular à face; enquadrar do topo da cabeça até abaixo do mento.',
      'As duas orelhas devem aparecer por igual — se uma aparece mais, a cabeça está rodada.'],
    uses: ['dvo'],
    app: 'A app deteta as pupilas e a linha média da face, nivela a foto pela bipupilar e compara o terço inferior com o terço médio para avaliar a DVO.',
    errors: ['Câmara acima ou abaixo da face: os terços ficam distorcidos.', 'Cabeça inclinada ou rodada: falseia a simetria e a bipupilar.', 'Lábios fechados com esforço (mento contraído): sinal de falta de suporte ou de DVO, convém registar.'],
    q: { q: 'Nesta foto, uma das orelhas aparece muito mais do que a outra. O que significa?', o: ['A cabeça está rodada — repetir a foto', 'O paciente tem assimetria facial', 'É normal, não afeta a análise'], a: 0,
      why: 'Uma rotação da cabeça faz aparecer mais uma orelha e altera a linha média facial e os corredores bucais. Repita com a face de frente para a câmara.' },
  },
  entre: {
    goal: 'Determinar a posição do bordo incisal do incisivo central em repouso — é o ponto de partida do planeamento estético: a partir daqui decide-se se os incisivos devem ser alongados ou encurtados.',
    take: ['Pedir ao paciente que humedeça os lábios, engula e relaxe; ou que diga «Emma» e deixe os lábios ficar.',
      'Mandíbula em posição de repouso: lábios ligeiramente entreabertos, sem sorrir.',
      'Câmara à altura da boca e perpendicular à face (de cima ou de baixo a exposição parece diferente).',
      'Fotografar a face inteira, com os olhos visíveis (servem de escala).'],
    uses: ['rest'],
    app: 'Marca o bordo incisal do 11 (ou 21) e a app mede quantos milímetros ficam abaixo do lábio superior, usando a íris como escala. Compara com o alvo para o sexo e a idade do paciente. Se o bordo estiver tapado pelo lábio, use «Bordo não visível»: a exposição conta como ≤ 0 mm e a proposta indica o mínimo a alongar.',
    errors: ['Esboço de sorriso: o lábio sobe e a exposição parece maior.', 'Lábios apertados: o bordo fica escondido.', 'Câmara de cima: o bordo parece mais curto.'],
    q: { q: 'Numa mulher de 25 anos, quanto do incisivo central se espera ver em repouso?', o: ['Cerca de 3 a 3,5 mm', 'Nada — o lábio deve tapar o bordo', 'Cerca de 8 mm'], a: 0,
      why: 'Vig & Brundo (1978): mulheres ≈ 3,4 mm e menos de 30 anos ≈ 3,4 mm. A exposição diminui com a idade — aos 60 anos é quase zero.' },
  },
  sorA: {
    goal: 'Avaliar o sorriso: quanto da gengiva aparece (linha do sorriso), a posição das margens cervicais, os corredores bucais e a relação da linha média e do plano oclusal com a face.',
    take: ['Provocar um sorriso espontâneo e largo (uma conversa ou uma piada funciona melhor do que «sorria»).',
      'Face inteira, de frente, cabeça direita, olhos visíveis.',
      'Câmara à altura da boca, perpendicular.',
      'Se o paciente não costuma mostrar os dentes, repetir até obter o sorriso máximo natural.'],
    uses: ['lm', 'pl', 'cb', 'smile'],
    app: 'Desenha a bipupilar e a linha média facial e mede: desvio e inclinação da linha média dentária, inclinação do plano oclusal, largura dos corredores bucais e exposição gengival.',
    errors: ['Sorriso contido: subestima a exposição gengival.', 'Cabeça rodada: um corredor bucal parece maior do que o outro.', 'Cabeça inclinada: o plano oclusal parece inclinado sem estar.'],
    q: { q: 'No sorriso máximo, o corredor bucal do lado esquerdo parece muito maior do que o do direito. O que verificar primeiro?', o: ['Se a cabeça está rodada', 'Se é preciso alargar o arco do lado esquerdo', 'Se o paciente é bruxómano'], a: 0,
      why: 'Uma ligeira rotação da cabeça aumenta o corredor de um lado e reduz o do outro. Antes de propor correções, confirme que a foto é verdadeiramente frontal.' },
  },
  afast: {
    goal: 'Ver os dentes sem os lábios mas com a face e os olhos visíveis, para relacionar os dentes com as referências faciais: linha média dentária, plano oclusal e proporções dentárias.',
    take: ['Afastadores colocados por igual dos dois lados, puxados para fora e ligeiramente para a frente.',
      'Dentes em oclusão (máxima intercuspidação).',
      'Face inteira, de frente, com os olhos visíveis (escala e bipupilar).',
      'Câmara à altura do plano incisal, perpendicular.'],
    uses: ['lm', 'pl', 'wh', 'lc', 'symW', 'symZ', 'symI'],
    app: 'Marca as cúspides caninas, a linha média, os contactos entre dentes e as margens e bordos dos centrais. A app calcula a linha média e o plano oclusal face à bipupilar e as proporções dos dentes anteriores.',
    errors: ['Afastadores puxados de forma desigual: deforma os lábios e a perceção da linha média.', 'Dentes separados: o plano oclusal deixa de ser o de oclusão.', 'Afastador a tapar a gengiva: impede ver as margens.'],
    q: { q: 'Porque é que esta foto mostra a face inteira e não só os dentes?', o: ['Para relacionar os dentes com as referências faciais (bipupilar e linha média facial)', 'Para avaliar a cor da pele', 'Não há razão — um close-up seria melhor'], a: 0,
      why: 'Sem os olhos e a face na foto não há bipupilar nem linha média facial: a linha média dentária e o plano oclusal só têm significado em relação à face.' },
  },
  cuRep: {
    goal: 'Ver em detalhe a relação do bordo incisal com o lábio superior em repouso — confirma o que se mediu na foto 2.',
    take: ['Mesma expressão da foto 2 (lábios relaxados, entreabertos).', 'Enquadrar da base do nariz ao mento.', 'Câmara à altura da boca, perpendicular ao plano incisal.'],
    uses: ['rest'],
    app: 'É orientada automaticamente pela foto 2 (repouso), para ficar com a mesma inclinação.',
    errors: ['Expressão diferente da foto 2.', 'Câmara inclinada para baixo: o bordo parece mais curto.'],
    q: { q: 'Qual a principal função deste close-up?', o: ['Confirmar em detalhe a posição do bordo incisal em repouso', 'Medir a DVO', 'Avaliar a classe molar'], a: 0,
      why: 'O close-up mostra melhor o bordo e o lábio do que a foto de face, onde a boca é pequena.' },
  },
  cuSor: {
    goal: 'Ver o sorriso de perto: curva incisal em relação ao lábio inferior, linha gengival, ameias incisais, forma, textura e cor dos dentes.',
    take: ['Mesmo sorriso da foto 3.', 'Enquadrar de comissura a comissura, sem cortar os cantos da boca.', 'Câmara à altura do plano incisal: vista de cima ou de baixo, a curva do sorriso muda.'],
    uses: ['smile', 'cb'],
    app: 'É orientada automaticamente pela foto 3 (sorriso máximo).',
    errors: ['Câmara acima do plano incisal: a curva incisal parece invertida.', 'Reflexos do flash: escondem a textura.'],
    q: { q: 'Num sorriso agradável, como deve ser a curva dos bordos incisais superiores?', o: ['Paralela ao lábio inferior', 'Reta', 'Invertida (côncava para baixo)'], a: 0,
      why: 'A curva incisal acompanha o lábio inferior ao sorrir; uma curva reta ou invertida torna o sorriso mais envelhecido.' },
  },
  ioF: {
    goal: 'Ver os dentes e a gengiva sem lábios: forma, proporções, alinhamento, zénites, papilas e cor.',
    take: ['Afastadores bem colocados; secar a saliva.', 'Dentes em oclusão (ou ligeiramente afastados para ver os bordos inferiores).', 'Câmara centrada na linha média, perpendicular, à altura do plano incisal; incluir até aos primeiros molares.'],
    uses: ['wh', 'lc', 'symZ'],
    app: 'É orientada automaticamente pela foto 4 (afastadores).',
    errors: ['Câmara rodada: os dentes de um lado parecem maiores.', 'Saliva e sombras dos afastadores.'],
    q: { q: 'Porque se fotografa à altura do plano incisal?', o: ['Para não distorcer o comprimento aparente dos dentes', 'Para incluir o nariz', 'Para ver o palato'], a: 0,
      why: 'Fotografar de cima encurta os incisivos; de baixo, alonga-os. À altura do plano incisal as proporções são reais.' },
  },
  ioE: {
    goal: 'Avaliar a oclusão do lado esquerdo: classe canina e molar, trespasse, curva de Spee, desgastes — base do esquema oclusal.',
    take: ['Afastador do lado fotografado bem puxado para trás (ou usar um espelho lateral).', 'Dentes em máxima intercuspidação.', 'Câmara perpendicular à zona canino/pré-molares; incluir do canino ao primeiro molar.'],
    uses: ['func'],
    app: 'Não é analisada automaticamente; segue para o técnico junto com as indicações funcionais.',
    errors: ['Fotografia oblíqua: altera a classe aparente.', 'Bochecha a tapar os molares.'],
    q: { q: 'Que informação principal se tira das fotos laterais?', o: ['A relação oclusal (classe canina e molar)', 'A linha média dentária', 'A exposição em repouso'], a: 0,
      why: 'De lado vê-se a relação entre arcadas, que de frente não se consegue avaliar.' },
  },
  ioD: {
    goal: 'Avaliar a oclusão do lado direito: classe canina e molar, trespasse, curva de Spee, desgastes.',
    take: ['Afastador do lado fotografado bem puxado para trás (ou espelho lateral).', 'Dentes em máxima intercuspidação.', 'Câmara perpendicular à zona canino/pré-molares; do canino ao primeiro molar.'],
    uses: ['func'],
    app: 'Não é analisada automaticamente; segue para o técnico.',
    errors: ['Fotografia oblíqua.', 'Bochecha a tapar os molares.'],
    q: { q: 'Para que a classe molar seja fiável na foto, a câmara deve estar…', o: ['Perpendicular à arcada, na zona dos pré-molares', 'De frente para o paciente', 'Por baixo do mento'], a: 0,
      why: 'Uma vista oblíqua desloca visualmente as cúspides e falseia a classe.' },
  },
  pRep: {
    goal: 'Avaliar o perfil e o suporte labial: ângulo nasolabial e posição dos lábios em relação à linha E — decide se é preciso dar mais ou menos volume vestibular.',
    take: ['Perfil verdadeiro: só se vê um olho e as sobrancelhas sobrepõem-se.', 'Plano de Frankfort horizontal, dentes em oclusão, lábios relaxados.', 'Câmara à altura da boca, perpendicular ao plano sagital; incluir a orelha.'],
    uses: ['prof'],
    app: 'Marca a ponta do nariz, columela, subnasal, lábios e mento; a app calcula o ângulo nasolabial e a distância dos lábios à linha E.',
    errors: ['Cabeça rodada (vê-se o outro olho): ângulos errados.', 'Cabeça inclinada para cima ou baixo: altera o ângulo nasolabial.'],
    q: { q: 'Um ângulo nasolabial muito aberto (> 110°) sugere…', o: ['Falta de suporte do lábio superior', 'Excesso de suporte labial', 'DVO aumentada'], a: 0,
      why: 'Quando o lábio superior está recuado, o ângulo entre a columela e o lábio abre; dar volume vestibular (dentes mais vestibulares ou flange) ajuda a fechá-lo.' },
  },
  pSorD: {
    goal: 'Ver de perfil, a sorrir, a inclinação e a projeção dos incisivos e a relação do bordo com o lábio inferior.',
    take: ['Perfil verdadeiro do lado direito.', 'Sorriso natural e largo.', 'Câmara à altura da boca.'],
    uses: ['prof'],
    app: 'Não é medida automaticamente; ajuda a validar a inclinação vestibular pretendida.',
    errors: ['Cabeça rodada ou inclinada.'],
    q: { q: 'O que se avalia melhor no perfil a sorrir do que de frente?', o: ['A inclinação vestibular dos incisivos', 'A linha média dentária', 'O corredor bucal'], a: 0,
      why: 'A vestibularização ou palatinização dos incisivos só se percebe de lado.' },
  },
  pSorE: {
    goal: 'Mesmo objetivo do perfil direito a sorrir, do lado esquerdo — permite comparar os dois lados.',
    take: ['Perfil verdadeiro do lado esquerdo.', 'Sorriso natural e largo.', 'Câmara à altura da boca.'],
    uses: ['prof'],
    app: 'Não é medida automaticamente.',
    errors: ['Cabeça rodada ou inclinada.'],
    q: { q: 'Porque se fotografam os dois perfis a sorrir?', o: ['Para comparar os dois lados (assimetrias de inclinação ou volume)', 'Por redundância, basta um', 'Para medir a DVO'], a: 0,
      why: 'Diferenças de inclinação ou volume entre lados só aparecem comparando os dois perfis.' },
  },
};

// ---------- critérios ----------
export const GUIDE_CRIT = {
  lm: { t: 'Linha média dentária', art: 'M2', src: ['sorA', 'afast'],
    what: 'A linha entre os incisivos centrais superiores, comparada com a linha média facial.',
    why: 'Uma linha média desviada ou inclinada é das alterações mais visíveis do sorriso. A inclinação é menos tolerada do que um desvio paralelo.',
    normal: 'Leigos detetam desvios a partir de ≈ 2 mm e inclinações a partir de ≈ 5° (Silva et al. 2013; Kokich et al. 1999).',
    how: 'Marca o topo (papila) e a base (ameia incisal) da linha entre 11 e 21. A app mede o desvio em mm à linha média facial e o ângulo com a vertical.',
    fix: 'Desvio: deslocar o contacto 11/21 — um central fica mais largo e o outro mais estreito, ou reparte-se a diferença até aos caninos. Inclinação: endireitar o eixo, levando a ameia incisal para o lado indicado.',
    q: { q: 'O que é, em regra, menos tolerado esteticamente?', o: ['Uma linha média inclinada', 'Uma linha média desviada 1 mm mas paralela', 'São igualmente tolerados'], a: 0, why: 'Kokich et al. (1999): a inclinação é notada mais cedo do que um desvio paralelo da mesma ordem.' } },
  pl: { t: 'Plano oclusal', art: 'P1', src: ['sorA', 'afast'],
    what: 'A linha que une as cúspides dos caninos superiores, comparada com a bipupilar.',
    why: 'Um plano inclinado dá um sorriso «torto», mesmo com dentes bonitos.',
    normal: 'Até ≈ 2° costuma passar despercebido; a partir de ≈ 3° já é notado por leigos (Silva et al. 2013).',
    how: 'Marca as cúspides do 13 e do 23. A app mede o ângulo com a bipupilar e a altura de cada canino em relação ao nível incisal dos centrais, para indicar qual o lado a corrigir.',
    fix: 'O desenho parte dos centrais: com o bordo definido pelo repouso e a margem pelo sorriso máximo, as cúspides dos caninos ficam 0–1 mm acima do bordo dos centrais e as margens dos caninos ao nível das dos centrais; os laterais ficam 0,5–1,5 mm mais curtos e com a margem 0,5–1 mm mais coronal. Assim o plano fica paralelo à bipupilar sem comparar um canino com o outro.',
    q: { q: 'A bipupilar está horizontal e o 23 está 2 mm mais baixo que o 13. Que lado se corrige primeiro?', o: ['Depende de qual canino está fora da relação habitual com os incisivos centrais', 'Sempre o lado esquerdo', 'Sempre os dois por igual'], a: 0, why: 'Corrige-se o lado que está «errado» em relação ao nível incisal; se nenhum se destaca, divide-se.' } },
  cb: { t: 'Corredor bucal', art: 'D1', src: ['sorA'],
    what: 'O espaço escuro entre a face vestibular dos últimos dentes visíveis e a comissura labial, ao sorrir.',
    why: 'Corredores largos dão um sorriso «estreito» e envelhecido; corredores mínimos são preferidos por leigos.',
    normal: 'Corredores pequenos são os mais preferidos (Moore et al. 2005). A app usa como limite a soma dos dois lados em % da largura do sorriso (por defeito ≤ 25%).',
    how: 'Deteta as comissuras e marca o último dente visível de cada lado. Calcula cada corredor em % da largura do sorriso e converte em mm.',
    fix: 'Alargar o arco na zona de pré-molares e primeiro molar (vestibularizar ou dar mais volume vestibular) do lado indicado; se os dois lados excedem, equilibrar os dois.',
    q: { q: 'Um corredor bucal só de um lado, com a cabeça bem de frente, sugere…', o: ['Assimetria do arco ou do volume vestibular desse lado', 'Um problema de cor', 'DVO diminuída'], a: 0, why: 'Com a foto frontal, a diferença entre lados reflete a forma do arco ou o volume vestibular.' } },
  rest: { t: 'Exposição do IC em repouso', art: 'RI', src: ['entre'],
    what: 'Quantos milímetros do incisivo central aparecem abaixo do lábio superior em repouso.',
    why: 'Define o comprimento dos incisivos: é a primeira decisão do planeamento estético.',
    normal: 'Vig & Brundo (1978): homens ≈ 1,9 mm, mulheres ≈ 3,4 mm; diminui com a idade (< 30 anos ≈ 3,4 mm; ≥ 60 anos ≈ 0 mm).',
    how: 'Marca o bordo incisal na foto 2; a app mede a distância ao lábio superior, com a íris como escala, e compara com o alvo do sexo e da idade (indicados no passo Caso).',
    fix: 'Alongar ou encurtar os bordos de 11 e 21 pela diferença ao alvo.',
    q: { q: 'Um homem de 65 anos tem 4 mm de exposição em repouso. O que pensar?', o: ['Exposição acima do habitual para a idade — avaliar encurtar', 'É o ideal para a idade', 'Falta exposição'], a: 0, why: 'Aos 60+ anos a exposição média é quase nula; 4 mm é muito acima do esperado.' } },
  smile: { t: 'Exposição no sorriso', art: 'SZ', src: ['sorA'],
    what: 'Quanto da coroa e da gengiva aparecem no sorriso máximo.',
    why: 'Muita gengiva (sorriso gengival) ou pouca coroa visível alteram a estética e condicionam margens e transições.',
    normal: 'O sorriso médio mostra 75–100% da coroa do central (Tjan et al. 1984); ≈ 3 mm de gengiva é avaliado como pouco atrativo (Kokich et al. 2006).',
    how: 'Marca o bordo incisal e o zénite do 11 e a app mede a gengiva visível acima do zénite até ao lábio.',
    fix: 'Rever margem cervical e transição gengiva/prótese nos dentes anteriores (13 a 23).',
    q: { q: 'Num sorriso médio, quanto da coroa do central costuma ser visível?', o: ['75 a 100%', '25 a 50%', 'Nunca mais de 50%'], a: 0, why: 'Tjan et al. (1984).' } },
  wh: { t: 'Proporção largura/altura dos IC', art: 'I1', src: ['afast'],
    what: 'A largura do incisivo central dividida pela altura da coroa.',
    why: 'Define a forma do dente: proporções altas dão dentes «quadrados» e baixas dentes «compridos».',
    normal: 'Ideal ≈ 78–80% (Ward 2001); habitualmente aceite 75–85%.',
    how: 'Usa os contactos (largura) e a margem e o bordo (altura) de cada central, avaliados em separado.',
    fix: 'Dente largo/curto: alongar ou estreitar. Dente estreito/longo: encurtar ou alargar. A app indica os mm para chegar a 79%.',
    q: { q: 'Um central com 8 mm de largura e 9 mm de altura (89%) é…', o: ['Largo/curto — alongar ou estreitar', 'Estreito/longo', 'Ideal'], a: 0, why: '89% está acima de 85%: o dente é proporcionalmente largo.' } },
  lc: { t: 'Lateral/central', art: 'T1', src: ['afast'],
    what: 'Largura aparente (vista de frente) do incisivo lateral em relação ao central do mesmo lado.',
    why: 'Equilibra a progressão das larguras dos dentes anteriores vistos de frente.',
    normal: 'Proporção RED 70% (Ward 2001); 66% (Preston 1993); proporção áurea 62% (Levin 1978). A app usa por defeito 60–75%.',
    how: 'Usa os pontos de contacto entre dentes para medir as larguras aparentes.',
    fix: 'Alargar ou estreitar o lateral do lado indicado; a app dá os mm até ao limite.',
    q: { q: 'Qual a principal diferença entre a proporção áurea e a RED?', o: ['A áurea fixa 62%; a RED usa uma proporção constante escolhida (ex.: 70%)', 'São iguais', 'A RED aplica-se só aos caninos'], a: 0, why: 'A proporção áurea (Levin) dá dentes laterais muito estreitos em muitos casos; a RED (Ward) permite escolher a proporção.' } },
  symW: { t: 'Simetria de largura 11/21', art: 'T3', src: ['afast'],
    what: 'Diferença de largura entre os dois incisivos centrais.',
    why: 'Os centrais são o centro do sorriso; diferenças de largura são facilmente notadas.',
    normal: 'Uma diferença de 2 mm é detetada por dentistas e leigos (Kokich et al. 2006).',
    how: 'Compara as larguras de 11 e 21 medidas pelos contactos.',
    fix: 'Igualar: estreitar o mais largo ou alargar o mais estreito (a app escolhe automaticamente o que também corrige a linha média, se for o caso).',
    q: { q: 'Se o 11 é mais largo e a linha média está desviada para o 2Q, que correção resolve as duas coisas?', o: ['Estreitar o 11', 'Alargar o 21', 'Nenhuma'], a: 0, why: 'Estreitar o 11 traz o contacto 11/21 de volta para o 1Q, aproximando-o da linha média facial.' } },
  symZ: { t: 'Margens cervicais 11/21', art: 'Z1', src: ['afast'],
    what: 'Desnível entre as margens gengivais dos dois centrais.',
    why: 'Margens desniveladas fazem os centrais parecer de comprimentos diferentes.',
    normal: 'Assimetrias de comprimento coronário são detetadas primeiro por ortodontistas (Kokich et al. 2006). A app usa por defeito tolerância 0 mm (ajustável).',
    how: 'Compara a altura das margens de 11 e 21. Pode escolher-se o dente de referência; em automático usa o que tem melhor proporção largura/altura.',
    fix: 'Levar a margem do outro dente ao nível da referência, ou dividir a diferença pelos dois.',
    q: { q: 'Como escolhe a app, em automático, o central de referência?', o: ['O que tem a proporção largura/altura mais próxima de 79%', 'Sempre o 11', 'O mais comprido'], a: 0, why: 'Assim a correção aproxima ambos de uma forma ideal.' } },
  symI: { t: 'Bordos incisais 11/21', art: 'I1', src: ['afast'],
    what: 'Desnível entre os bordos incisais dos dois centrais.',
    why: 'Bordos desnivelados notam-se ao falar e sorrir.',
    normal: 'Critério clínico (por defeito 0 mm, ajustável); cf. Kokich et al. 2006.',
    how: 'Compara a altura dos bordos de 11 e 21; dente de referência escolhido ou automático.',
    fix: 'Alongar ou encurtar o bordo do outro dente até à referência, ou dividir.',
    q: { q: 'Com bordos desnivelados, o dente de referência deve ser…', o: ['O que está mais perto do comprimento pretendido (ex.: pelo alvo em repouso e pela proporção)', 'Sempre o mais curto', 'Sempre o mais comprido'], a: 0, why: 'A referência deve ser o dente que já está «certo»; o outro é que se corrige.' } },
  prof: { t: 'Suporte labial', art: 'SN', src: ['pRep'],
    what: 'Posição dos lábios no perfil: ângulo nasolabial e distância à linha E (ponta do nariz–mento).',
    why: 'Os dentes e a prótese dão suporte aos lábios; pouco suporte envelhece o perfil, excesso dá lábios protruídos.',
    normal: 'Ângulo nasolabial ≈ 102° (Legan & Burstone 1980), habitual 90–110°. Linha E de Ricketts: lábio superior ≈ 4 mm e inferior ≈ 2 mm atrás da linha.',
    how: 'Marca nariz, columela, subnasal, lábios e mento no perfil; a app calcula o ângulo e as distâncias.',
    fix: 'Aumentar suporte (dentes mais vestibulares, mais volume da flange) ou reduzi-lo, conforme o caso.',
    q: { q: 'O lábio superior está 7 mm atrás da linha E. O que pode estar em falta?', o: ['Suporte labial', 'Exposição gengival', 'Simetria dos centrais'], a: 0, why: 'Muito atrás da linha E (o habitual é ≈ 4 mm) sugere lábio sem suporte.' } },
  dvo: { t: 'DVO pelos terços da face', art: null, src: ['rep'],
    what: 'Comparação do terço inferior (subnasal–mento) com o terço médio (glabela–subnasal), com os dentes em contacto.',
    why: 'Ajuda a perceber se a dimensão vertical de oclusão está diminuída ou aumentada.',
    normal: 'Os terços tendem a ser semelhantes; a app assinala diferenças acima da tolerância (por defeito 10%). É uma orientação — a DVO decide-se clinicamente.',
    how: 'Usa os pontos da face detetados automaticamente na foto 1.',
    fix: 'Confirmar clinicamente (repouso, fonética, estética) antes de alterar a DVO.',
    q: { q: 'O terço inferior é 15% menor que o médio. O que fazer?', o: ['Confirmar clinicamente uma possível DVO diminuída', 'Aumentar logo 15% a DVO', 'Ignorar: os terços nunca são iguais'], a: 0, why: 'A análise facial é um indício; a decisão sobre a DVO exige avaliação clínica.' } },
  func: { t: 'Oclusão e indicações funcionais', art: null, src: ['ioE', 'ioD'],
    what: 'Esquema oclusal (proteção mútua, função de grupo…), inclinação condilar, ângulo de Bennett e bruxismo.',
    why: 'Determinam a montagem e as guias; num bruxómano convém valores que protejam a prótese.',
    normal: 'Sem medição automática. Paciente bruxómano: a app propõe inclinação condilar 25° e Bennett 20° (editáveis).',
    how: 'Preenchido no passo Proposta, em «Funcional».',
    fix: 'Seguir as indicações nas Guidelines exportadas.',
    q: { q: 'Num paciente bruxómano, que valores a app propõe por defeito?', o: ['Inclinação condilar 25° e Bennett 20°', '45° e 0°', 'Nenhuns'], a: 0, why: 'São os valores por defeito da app, editáveis conforme o caso.' } },
};

// ---------- esquemas ----------
const O = '#ff4f12', W = '#ffffff', SK = '#e6b896', LIP = '#c96f7d', TH = '#f3efe6', DK = '#1b1b20', MU = '#8b8b95';
const face = (inner, extra = '') => `<ellipse cx="120" cy="104" rx="62" ry="82" fill="${SK}"/>
  <path d="M58 92 Q60 20 120 18 Q180 20 182 92 Q170 46 120 42 Q70 46 58 92Z" fill="#6b4a33"/>
  <circle cx="96" cy="92" r="5" fill="${DK}"/><circle cx="144" cy="92" r="5" fill="${DK}"/>
  <path d="M120 96 L114 124 Q120 128 126 124" fill="none" stroke="#b98d70" stroke-width="2"/>${inner}${extra}`;
const svgWrap = (b, vb = '0 0 240 200') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${b}</svg>`;
const lips = { closed: `<path d="M96 146 Q120 140 144 146 Q120 156 96 146Z" fill="${LIP}"/>`,
  rest: `<path d="M94 144 Q120 136 146 144 L146 146 Q120 141 94 146Z" fill="${LIP}"/><rect x="108" y="146" width="24" height="4" fill="${TH}"/><path d="M94 151 Q120 147 146 151 Q120 162 94 151Z" fill="${LIP}"/>`,
  smile: `<path d="M88 140 Q120 132 152 140 Q148 168 120 170 Q92 168 88 140Z" fill="${LIP}"/><path d="M94 142 Q120 137 146 142 L144 152 Q120 158 96 152Z" fill="${TH}"/><path d="M96 152 Q120 162 144 152" fill="none" stroke="#d8cdb9" stroke-width="1"/>`,
  retr: `<path d="M80 134 Q120 124 160 134 Q160 172 120 176 Q80 172 80 134Z" fill="#7a2f3a"/><path d="M88 138 Q120 132 152 138 L150 154 Q120 160 90 154Z" fill="${TH}"/><path d="M90 156 Q120 162 150 156 L148 168 Q120 172 92 168Z" fill="#e9e2d4"/><rect x="70" y="128" width="12" height="44" rx="4" fill="none" stroke="#b8c4d0" stroke-width="3"/><rect x="158" y="128" width="12" height="44" rx="4" fill="none" stroke="#b8c4d0" stroke-width="3"/>` };
const bip = `<line x1="30" y1="92" x2="210" y2="92" stroke="${W}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
const midF = `<line x1="120" y1="10" x2="120" y2="194" stroke="${W}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
const tag = (x, y, t, a = 'start') => `<text x="${x}" y="${y}" fill="${O}" font-size="10" font-weight="700" text-anchor="${a}" font-family="system-ui,sans-serif" stroke="#16161b" stroke-width="3" paint-order="stroke">${t}</text>`;
// lupa: mostra ampliado o pormenor que se mede (lábio superior e bordo incisal)
const zoomRest = `<line x1="132" y1="148" x2="176" y2="132" stroke="${O}" stroke-width="1.2"/><circle cx="200" cy="120" r="34" fill="${SK}" stroke="${O}" stroke-width="2"/>
  <clipPath id="zc"><circle cx="200" cy="120" r="33"/></clipPath><g clip-path="url(#zc)"><path d="M160 104 Q200 96 240 104 L240 112 Q200 106 160 112Z" fill="${LIP}"/><rect x="186" y="110" width="28" height="14" fill="${TH}"/><line x1="200" y1="110" x2="200" y2="124" stroke="#cfc6b5"/><path d="M160 128 Q200 124 240 128 Q200 160 160 128Z" fill="${LIP}"/>
  <line x1="170" y1="110" x2="230" y2="110" stroke="${W}" stroke-dasharray="3 2"/>${'' }</g>${''}`;
const arrowV = (x, y1, y2) => `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${O}" stroke-width="2"/><path d="M${x - 3} ${y1 + 4} L${x} ${y1} L${x + 3} ${y1 + 4} M${x - 3} ${y2 - 4} L${x} ${y2} L${x + 3} ${y2 - 4}" fill="none" stroke="${O}" stroke-width="2"/>`;
const mouthCU = (kind) => {
  const base = `<rect width="240" height="160" fill="#d8a787"/><path d="M80 34 Q120 20 160 34" fill="none" stroke="#b98d70" stroke-width="2"/>`;
  if (kind === 'rest') return base + `<path d="M30 76 Q120 52 210 76 L210 84 Q120 66 30 84Z" fill="${LIP}"/><rect x="88" y="82" width="64" height="12" fill="${TH}"/><line x1="120" y1="82" x2="120" y2="94" stroke="#cfc6b5"/><path d="M30 92 Q120 86 210 92 Q120 132 30 92Z" fill="${LIP}"/>` + `<line x1="70" y1="82" x2="170" y2="82" stroke="${W}" stroke-dasharray="3 3"/>` + arrowV(176, 82, 94) + tag(182, 92, 'bordo');
  if (kind === 'smile') return base + `<path d="M24 70 Q120 44 216 70 Q200 132 120 138 Q40 132 24 70Z" fill="${LIP}"/><path d="M40 72 Q120 54 200 72 L194 96 Q120 112 46 96Z" fill="${TH}"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<line x1="${62 + i * 20}" y1="${60 - Math.abs(i - 3) * -2}" x2="${62 + i * 20}" y2="${100 + (3 - Math.abs(i - 3)) * 2}" stroke="#d8cdb9"/>`).join('')}<path d="M46 98 Q120 118 194 98" fill="none" stroke="${O}" stroke-width="2" stroke-dasharray="4 3"/>` + tag(120, 154, 'curva incisal paralela ao lábio inferior', 'middle');
  if (kind === 'ioF') return `<rect width="240" height="160" fill="#7a2f3a"/><path d="M10 40 Q120 10 230 40 L230 60 Q120 34 10 60Z" fill="#e58f97"/>${[-3, -2, -1, 0, 1, 2].map(i => { const w = [16, 20, 26, 26, 20, 16][i + 3], x = 120 + [-62, -46, -26, 0, 26, 46][i + 3]; return `<rect x="${x}" y="48" width="${w}" height="${i === -1 || i === 0 ? 46 : 40}" rx="5" fill="${TH}" stroke="#cfc6b5"/>`; }).join('')}<rect x="30" y="98" width="180" height="36" rx="6" fill="#e9e2d4"/><line x1="120" y1="40" x2="120" y2="140" stroke="${W}" stroke-dasharray="3 3"/>` + tag(124, 152, 'centrada na linha média');
  return '';
};
const prof = (smile) => `<rect width="240" height="200" fill="#2a2f38"/><path d="M60 0 C70 30 80 50 96 62 L134 84 L120 100 L112 106 C116 114 124 120 122 130 C120 136 ${smile ? '112 140 112 142 C118 146 122 150 120 156' : '110 140 110 142 C116 146 120 150 118 156'} C116 166 106 170 104 176 C110 184 116 190 112 200 L0 200 L0 0Z" fill="${SK}"/><circle cx="74" cy="56" r="4" fill="${DK}"/>${smile ? `<path d="M110 134 L122 136 L120 144 L110 142Z" fill="${TH}"/>` : ''}`;
export function guideArt(id) {
  switch (id) {
    case 'rep': return svgWrap(`<rect width="240" height="200" fill="#2a2f38"/>` + face(lips.closed, bip + midF + `<line x1="40" y1="70" x2="200" y2="70" stroke="${O}" stroke-width="1"/><line x1="40" y1="124" x2="200" y2="124" stroke="${O}" stroke-width="1"/><line x1="40" y1="184" x2="200" y2="184" stroke="${O}" stroke-width="1"/>` + tag(236, 100, 'médio', 'end') + tag(236, 158, 'inferior', 'end')));
    case 'entre': return svgWrap(`<rect width="240" height="200" fill="#2a2f38"/>` + face(lips.rest, bip) + zoomRest + arrowV(222, 110, 124) + tag(120, 194, 'mm de bordo visível abaixo do lábio', 'middle'));
    case 'sorA': return svgWrap(`<rect width="240" height="200" fill="#2a2f38"/>` + face(lips.smile, bip + midF) + tag(120, 194, 'gengiva · corredores · linha média', 'middle'));
    case 'afast': return svgWrap(`<rect width="240" height="200" fill="#2a2f38"/>` + face(lips.retr, bip + midF + `<line x1="86" y1="150" x2="154" y2="150" stroke="${O}" stroke-width="2"/>` + '') + tag(120, 194, 'linha média e plano oclusal', 'middle'));
    case 'cuRep': return svgWrap(mouthCU('rest'), '0 0 240 160');
    case 'cuSor': return svgWrap(mouthCU('smile'), '0 0 240 160');
    case 'ioF': return svgWrap(mouthCU('ioF'), '0 0 240 160');
    case 'ioE': case 'ioD': { const f = id === 'ioD' ? ' transform="translate(240 0) scale(-1 1)"' : '';
      return svgWrap(`<rect width="240" height="160" fill="#7a2f3a"/><g${f}><path d="M0 40 L240 30 L240 52 L0 60Z" fill="#e58f97"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${20 + i * 44}" y="${44 - i * 2}" width="${i < 1 ? 28 : 40}" height="34" rx="6" fill="${TH}" stroke="#cfc6b5"/>`).join('')}${[0, 1, 2, 3, 4].map(i => `<rect x="${30 + i * 44}" y="${80 - i * 2}" width="40" height="30" rx="6" fill="#e9e2d4" stroke="#cfc6b5"/>`).join('')}<line x1="46" y1="30" x2="46" y2="120" stroke="${O}" stroke-width="2" stroke-dasharray="4 3"/><line x1="190" y1="22" x2="190" y2="120" stroke="${O}" stroke-width="2" stroke-dasharray="4 3"/></g>` + tag(120, 148, 'classe canina e molar', 'middle'), '0 0 240 160'); }
    case 'pRep': return svgWrap(prof(false) + `<line x1="134" y1="84" x2="112" y2="194" stroke="${W}" stroke-dasharray="4 3"/><path d="M120 100 L112 106 L122 130" fill="none" stroke="${O}" stroke-width="2"/>` + tag(140, 112, 'nasolabial') + tag(140, 150, 'linha E'));
    case 'pSorD': return svgWrap(prof(true) + tag(132, 140, 'inclinação incisal'));
    case 'pSorE': return svgWrap(`<g transform="translate(240 0) scale(-1 1)">${prof(true)}</g>` + tag(30, 140, 'inclinação incisal'));
    default: return '';
  }
}
