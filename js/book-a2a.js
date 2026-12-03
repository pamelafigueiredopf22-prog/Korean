/* Chapters 11–15: past, negation, formal & honorific speech, irregulars, particles */
(function () {
const K = window.KIT;

window.BOOK.push(
// =============================================================================
{
  id: 'c11', n: 11, title: 'The past tense', ko: '-았어요/었어요',
  blurb: 'Talking about yesterday, last week and last year.',
  verbs: K.verbs([
    ['가다','to go'],['오다','to come'],['먹다','to eat'],['마시다','to drink'],['보다','to see, to watch'],['읽다','to read'],['자다','to sleep'],
    ['일어나다','to get up'],['만나다','to meet'],['사다','to buy'],['배우다','to learn'],['하다','to do'],['공부하다','to study'],['일하다','to work'],
    ['청소하다','to clean'],['요리하다','to cook'],['전화하다','to phone'],['여행하다','to travel'],['받다','to receive'],['찍다','to take (a photo)'],
    ['좋다','to be good','reg',{adj:1}],['재미있다','to be fun','reg',{adj:1}],['맛있다','to be tasty','reg',{adj:1}],['피곤하다','to be tired','reg',{adj:1}],
  ]),
  drills: ['past'],
  lessons: [
    { id: 'c11l1', title: 'Making the past', ko: '과거', pages: [
      { title: 'From 아요/어요 to 았어요/었어요', blocks: [
        { t: 'p', html: 'If you can make the present, you can make the past: take the <b>-아/어</b> form and add <b>ㅆ어요</b>.' },
        { t: 'table', head: ['Present', 'Past', 'meaning'], rows: [
          ['[[가요]]', '[[갔어요]]', 'went'], ['[[먹어요]]', '[[먹었어요]]', 'ate'], ['[[해요]]', '[[했어요]]', 'did'],
          ['[[마셔요]]', '[[마셨어요]]', 'drank'], ['[[봐요]]', '[[봤어요]]', 'saw'], ['[[배워요]]', '[[배웠어요]]', 'learned'],
        ] },
        { t: 'conjtable', forms: ['present', 'past'], verbs: ['만나다', '읽다', '일어나다', '공부하다', '오다', '좋다'] },
      ] },
      { title: 'When? Past time words', blocks: [
        { t: 'words', items: [
          { ko: '어제', en: 'yesterday' }, { ko: '그저께', en: 'the day before yesterday' }, { ko: '지난주', en: 'last week' }, { ko: '지난달', en: 'last month' },
          { ko: '작년', en: 'last year' }, { ko: '아까', en: 'a little while ago' }, { ko: '전에', en: 'before, previously' }, { ko: '방금', en: 'just now' },
        ] },
        K.ex([['어제 뭐 했어요?', 'What did you do yesterday?'], ['친구를 만났어요.', 'I met a friend.'], ['영화가 정말 재미있었어요.', 'The movie was really fun.']]),
      ] },
    ] },
    { id: 'c11l2', title: 'Was / wasn’t', ko: '이었어요 · 였어요', pages: [
      { title: 'The past of 이에요/예요', blocks: [
        { t: 'table', head: ['Noun ends in…', 'past', 'example'], rows: [
          ['a consonant', '이었어요', '[[학생이었어요]] I was a student'],
          ['a vowel', '였어요', '[[가수였어요]] she was a singer'],
          ['(negative)', '이/가 아니었어요', '[[의사가 아니었어요]] he wasn’t a doctor'],
        ] },
        K.ex([['작년에 저는 대학생이었어요.', 'Last year I was a university student.'], ['어제는 제 생일이었어요.', 'Yesterday was my birthday.']]),
      ] },
      { title: 'My weekend', blocks: [
        { t: 'p', html: 'Read this short diary entry. Tap any sentence to hear it.' },
        K.ex([['토요일에 늦게 일어났어요.', 'On Saturday I got up late.'], ['오후에 친구하고 시장에 갔어요.', 'In the afternoon I went to the market with a friend.'], ['떡볶이를 먹었어요. 맛있었어요!', 'We ate tteokbokki. It was delicious!'], ['저녁에는 집에서 쉬었어요.', 'In the evening I rested at home.']]),
        { t: 'check', q: '쉬었어요 means…', options: ['I rested', 'I will rest', 'I am resting'], answer: 0, explain: '쉬다 (to rest) → 쉬어요 → 쉬었어요.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c11', [['그저께','the day before yesterday'],['지난달','last month'],['아까','a little while ago'],['방금','just now'],['늦게','late'],['일찍','early'],['정말','really'],['대학생','university student'],['떡볶이','tteokbokki (spicy rice cakes)'],['청소','cleaning'],['요리','cooking'],['여행','travel, trip'],['전화','phone call'],['선물','present, gift']]),
    ...K.phrases('c11', [['어제 뭐 했어요?','What did you do yesterday?'],['친구를 만났어요.','I met a friend.'],['영화가 정말 재미있었어요.','The movie was really fun.'],['토요일에 늦게 일어났어요.','On Saturday I got up late.'],['작년에 저는 대학생이었어요.','Last year I was a university student.'],['어제는 제 생일이었어요.','Yesterday was my birthday.']]),
    ...K.fills('c11', [
      ['어제 친구를 __. (만나다)', '만났어요', ['만나었어요', '만나요'], 'I met a friend yesterday.', '만나 + ㅆ어요 → 만났어요.'],
      ['지난주에 영화를 __. (보다)', '봤어요', ['보었어요', '봐요'], 'I watched a movie last week.', '봐 + ㅆ어요 → 봤어요.'],
      ['작년에 저는 학생__.', '이었어요', ['였어요', '이에요'], 'Last year I was a student.', '학생 ends in a consonant → 이었어요.'],
      ['그분은 전에 가수__.', '였어요', ['이었어요', '예요'], 'She used to be a singer.', '가수 ends in a vowel → 였어요.'],
      ['아까 커피를 __. (마시다)', '마셨어요', ['마샀어요', '마셔요'], 'I drank coffee a little while ago.', '마셔 + ㅆ어요 → 마셨어요.'],
      ['어제 뭐 __? (하다)', '했어요', ['하었어요', '해요'], 'What did you do yesterday?', '해 + ㅆ어요 → 했어요.'],
      ['어제 날씨가 __. (좋다)', '좋았어요', ['좋었어요', '좋아요'], 'The weather was good yesterday.', '좋 has ㅗ → 았어요.'],
      ['어제는 제 생일__.', '이었어요', ['였어요', '이에요'], 'Yesterday was my birthday.', '생일 ends in a consonant → 이었어요.'],
      ['일곱 시에 __. (일어나다)', '일어났어요', ['일어나었어요', '일어났아요'], 'I got up at 7.', '일어나 + ㅆ어요.'],
    ]),
  ],
  quizzes: [
    { id: 'q11-1', q: 'Past of 공부하다…', options: ['공부했어요', '공부하었어요', '공부해었어요'], answer: 0, explain: '하다 → 했어요.' },
    { id: 'q11-2', q: '“I wasn’t a doctor.”', options: ['의사가 아니었어요.', '의사였어요.', '의사가 없었어요.'], answer: 0, explain: '아니에요 → 아니었어요.' },
    { id: 'q11-3', q: '아까 means…', options: ['a little while ago', 'later', 'always'], answer: 0, explain: '아까 = earlier today, a short time ago.' },
    { id: 'q11-4', q: 'Past of 배우다 (to learn)…', options: ['배웠어요', '배우었어요요', '배았어요'], answer: 0, explain: '배워요 → 배웠어요.' },
  ],
},
// =============================================================================
{
  id: 'c12', n: 12, title: 'Saying “not” and “can’t”', ko: '안 · 못',
  blurb: '안, -지 않다, 못, -지 못하다 — and when to use 아니다, 없다, 모르다.',
  verbs: K.verbs([
    ['가다','to go'],['먹다','to eat'],['마시다','to drink'],['보다','to see'],['자다','to sleep'],['읽다','to read'],['만나다','to meet'],['좋아하다','to like'],
    ['비싸다','to be expensive','reg',{adj:1}],['크다','to be big','reg',{adj:1}],['멀다','to be far','reg',{adj:1}],['좋다','to be good','reg',{adj:1}],
  ]),
  drills: ['neg'],
  lessons: [
    { id: 'c12l1', title: 'Don’t / doesn’t: 안 and -지 않다', ko: '안 · -지 않다', pages: [
      { title: 'Two ways to say “not”', blocks: [
        { t: 'p', html: 'Put [[안]] <b>before</b> the verb, or add <b>-지 않아요</b> to the stem. They mean the same; 안 is more common in speech.' },
        { t: 'table', head: ['Verb', '안 …', '-지 않아요'], rows: [
          ['가다', '[[안 가요]]', '[[가지 않아요]]'], ['먹다', '[[안 먹어요]]', '[[먹지 않아요]]'], ['비싸다', '[[안 비싸요]]', '[[비싸지 않아요]]'],
        ] },
        { t: 'tip', html: 'With noun + 하다 verbs, 안 goes <b>before 하다</b>: [[공부 안 해요]] (not 안 공부해요). But plain 하다 adjectives take 안 in front: [[안 피곤해요]] (I’m not tired).' },
        K.ex([['저는 고기를 안 먹어요.', 'I don’t eat meat.'], ['오늘은 운동 안 해요.', 'I’m not exercising today.'], ['이 옷은 비싸지 않아요.', 'These clothes aren’t expensive.'], ['어제 학교에 안 갔어요.', 'I didn’t go to school yesterday.']]),
      ] },
    ] },
    { id: 'c12l2', title: 'Can’t: 못 and -지 못하다', ko: '못', pages: [
      { title: 'Not able to', blocks: [
        { t: 'p', html: '[[못]] means you <b>can’t</b> (you want to, or should, but are unable). Again two forms: 못 before the verb, or <b>-지 못해요</b>.' },
        K.ex([['저는 수영을 못 해요.', 'I can’t swim.'], ['바빠서 못 가요.', 'I’m busy, so I can’t go.'], ['매워서 못 먹어요.', 'It’s spicy, so I can’t eat it.'], ['어제 잠을 못 잤어요.', 'I couldn’t sleep last night.']]),
        { t: 'tip', html: '안 = don’t (choice), 못 = can’t (ability or circumstances). [[안 가요]] “I’m not going” vs [[못 가요]] “I can’t go”. 못 is used with verbs, not adjectives.' },
        { t: 'check', q: '“I can’t speak Japanese.”', options: ['일본어를 못 해요.', '일본어를 안 해요.', '일본어를 없어요.'], answer: 0, explain: 'Inability → 못.' },
      ] },
    ] },
    { id: 'c12l3', title: 'Special negatives', ko: '아니다 · 없다 · 모르다', pages: [
      { title: 'Use the right word', blocks: [
        { t: 'table', head: ['Positive', 'Negative', 'meaning'], rows: [
          ['[[학생이에요]]', '[[학생이 아니에요]]', 'is / is not (a noun)'],
          ['[[있어요]]', '[[없어요]]', 'there is / there isn’t, have / don’t have'],
          ['[[알아요]]', '[[몰라요]]', 'know / don’t know'],
          ['[[재미있어요]]', '[[재미없어요]]', 'fun / boring'],
          ['[[맛있어요]]', '[[맛없어요]]', 'tasty / not tasty'],
        ] },
        { t: 'tip', html: 'Don’t say 안 알아요 for “I don’t know” — say [[몰라요]].' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c12', [['고기','meat'],['수영','swimming'],['잠','sleep'],['일본어','Japanese (language)'],['중국어','Chinese (language)'],['바쁘다','to be busy'],['맵다','to be spicy'],['옷','clothes']]),
    ...K.phrases('c12', [['저는 고기를 안 먹어요.','I don’t eat meat.'],['저는 수영을 못 해요.','I can’t swim.'],['어제 학교에 안 갔어요.','I didn’t go to school yesterday.'],['이 옷은 비싸지 않아요.','These clothes aren’t expensive.'],['어제 잠을 못 잤어요.','I couldn’t sleep last night.'],['그 사람을 몰라요.','I don’t know that person.']]),
    ...K.fills('c12', [
      ['저는 고기를 __ 먹어요. (by choice)', '안', ['못', '않'], 'I don’t eat meat (I choose not to).', '안 = don’t (choice).'],
      ['저는 수영을 __ 해요. (unable)', '못', ['안', '않'], 'I can’t swim.', '못 = can’t.'],
      ['내일은 학교에 가지 __.', '않아요', ['안 해요', '없어요'], 'I’m not going to school tomorrow.', 'Stem + 지 않아요.'],
      ['저는 한국 사람이 __.', '아니에요', ['없어요', '안 해요'], 'I’m not Korean.', 'Noun + 이/가 아니에요.'],
      ['그 사람을 __.', '몰라요', ['안 알아요', '없어요'], 'I don’t know that person.', '“Don’t know” is 몰라요.'],
      ['오늘은 숙제가 __.', '없어요', ['아니에요', '안 있어요'], 'I have no homework today.', 'The opposite of 있어요 is 없어요.'],
      ['오늘은 운동 __ 해요.', '안', ['못해', '않'], 'I’m not exercising today.', 'Noun + 안 + 하다.'],
      ['이 가방은 비싸지 __.', '않아요', ['못해요', '없어요'], 'This bag isn’t expensive.', 'Adjectives take 안 / -지 않다, not 못.'],
    ]),
  ],
  quizzes: [
    { id: 'q12-1', q: '“I’m not studying.”', options: ['공부 안 해요.', '안 공부해요.', '공부해요 안.'], answer: 0, explain: 'With noun + 하다, 안 goes before 하다.' },
    { id: 'q12-2', q: '못 가요 means…', options: ['I can’t go', 'I don’t go', 'Don’t go!'], answer: 0, explain: '못 = can’t.' },
    { id: 'q12-3', q: '“I don’t know.”', options: ['몰라요.', '안 알아요.', '알지 못 있어요.'], answer: 0, explain: '모르다 is the negative of 알다.' },
    { id: 'q12-4', q: '먹지 않아요 = …', options: ['안 먹어요', '못 먹어요', '먹었어요'], answer: 0, explain: '-지 않다 = 안.' },
  ],
},
// =============================================================================
{
  id: 'c13', n: 13, title: 'Formal and honorific speech', ko: '-습니다 · -(으)세요',
  blurb: 'The formal style used in news and announcements, plus showing respect.',
  verbs: K.verbs([
    ['가다','to go'],['오다','to come'],['먹다','to eat','reg',{hon:'드세요'}],['읽다','to read'],['앉다','to sit'],['보다','to see'],['기다리다','to wait'],
    ['자다','to sleep','reg',{hon:'주무세요'}],['하다','to do'],['공부하다','to study'],['일하다','to work'],['찾다','to look for'],['주다','to give'],['있다','to be (somewhere)','reg',{hon:'계세요'}],
    ['살다','to live'],['만들다','to make'],['알다','to know'],
  ]),
  drills: ['formal', 'hon'],
  lessons: [
    { id: 'c13l1', title: 'The formal style -ㅂ니다/습니다', ko: '-ㅂ니다/습니다', pages: [
      { title: 'Formal statements', blocks: [
        { t: 'p', html: 'You hear the formal style in news, announcements, presentations, at work, and from staff. It’s also everywhere in TOPIK. The rule:' },
        { t: 'table', head: ['Stem ends in…', 'statement', 'question'], rows: [
          ['a vowel', '-ㅂ니다 ([[갑니다]])', '-ㅂ니까? ([[갑니까?]])'],
          ['a consonant', '-습니다 ([[먹습니다]])', '-습니까? ([[먹습니까?]])'],
          ['ㄹ (drops)', '[[삽니다]] (살다)', '[[삽니까?]]'],
          ['noun + 이다', '[[학생입니다]]', '[[학생입니까?]]'],
        ] },
        { t: 'p', html: 'Past: <b>-았습니다/었습니다</b>: [[갔습니다]], [[먹었습니다]], [[했습니다]].' },
        K.ex([['안녕하십니까?', 'Hello (very formal)'], ['저는 마리아입니다.', 'I am Maria.'], ['이것은 무엇입니까?', 'What is this?'], ['다음 역은 서울역입니다.', 'The next station is Seoul Station.'], ['감사합니다.', 'Thank you.']]),
        { t: 'tip', html: '[[무엇]] is the full, formal form of [[뭐]] (what).' },
      ] },
    ] },
    { id: 'c13l2', title: 'Showing respect: -(으)시-', ko: '-(으)세요', pages: [
      { title: 'Honorific -(으)세요', blocks: [
        { t: 'p', html: 'When the <b>subject</b> is someone you respect (a teacher, a customer, an older person, the listener), add <b>-(으)시-</b> to the verb. In the polite style this becomes <b>-(으)세요</b>:' },
        { t: 'table', head: ['Stem ends in…', 'add', 'example'], rows: [
          ['a vowel', '-세요', '[[가세요]], [[보세요]]'], ['a consonant', '-으세요', '[[읽으세요]], [[앉으세요]]'], ['ㄹ (drops)', '-세요', '[[사세요]] (살다), [[만드세요]]'],
        ] },
        K.ex([['어디 가세요?', 'Where are you going? (polite, respectful)'], ['선생님이 책을 읽으세요.', 'The teacher is reading a book.'], ['어디에 사세요?', 'Where do you live?']]),
        { t: 'p', html: 'The same form is also a polite <b>request</b>: [[여기 앉으세요]] (please sit here), [[잠깐만 기다리세요]] (please wait a moment), [[안녕히 가세요]] (go in peace).' },
        { t: 'p', html: 'Past honorific: <b>-(으)셨어요</b>: [[어제 뭐 하셨어요?]] What did you do yesterday?' },
      ] },
      { title: 'Special honorific words', blocks: [
        { t: 'p', html: 'A few common verbs and nouns have their own honorific word instead:' },
        { t: 'table', head: ['Normal', 'Honorific', 'example'], rows: [
          ['먹다, 마시다', '드시다', '[[맛있게 드세요]] Enjoy your meal'], ['자다', '주무시다', '[[안녕히 주무세요]] Good night'],
          ['있다 (be somewhere)', '계시다', '[[선생님은 교실에 계세요]] The teacher is in the classroom'], ['말하다', '말씀하시다', '[[말씀하세요]] Please go ahead (and speak)'],
          ['이름', '성함', '[[성함이 어떻게 되세요?]] May I have your name?'], ['나이', '연세', '[[연세가 어떻게 되세요?]] How old are you? (to an elder)'],
          ['집', '댁', '[[댁이 어디세요?]] Where is your home?'], ['생일', '생신', '[[할머니 생신]] grandmother’s birthday'], ['사람', '분', '[[이분은 누구세요?]] Who is this person?'],
        ] },
        { t: 'p', html: 'Particles too: [[께서]] (honorific subject marker), [[께]] (to someone respected). And [[주다]] (give) becomes [[드리다]] when you give to someone respected: [[할머니께 선물을 드렸어요]] I gave a present to my grandmother.' },
        { t: 'check', q: '“Grandfather is sleeping.”', options: ['할아버지께서 주무세요.', '할아버지가 자요.', '할아버지께서 자세요.'], answer: 0, explain: '자다 has a special honorific: 주무시다 → 주무세요.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c13', [['무엇','what (formal)'],['성함','name (honorific)'],['연세','age (honorific)'],['댁','home (honorific)'],['생신','birthday (honorific)'],['분','person (honorific)'],['드시다','to eat/drink (honorific)'],['주무시다','to sleep (honorific)'],['계시다','to be (somewhere) (honorific)'],['말씀','words, speech (honorific)'],['드리다','to give (to someone respected)'],['손님','guest, customer'],['회의','meeting'],['다음','next']]),
    ...K.phrases('c13', [['저는 마리아입니다.','I am Maria. (formal)'],['이것은 무엇입니까?','What is this? (formal)'],['어디 가세요?','Where are you going? (respectful)'],['여기 앉으세요.','Please sit here.'],['안녕히 주무세요.','Good night. (to someone respected)'],['성함이 어떻게 되세요?','May I have your name?'],['잠깐만 기다리세요.','Please wait a moment.']]),
    ...K.fills('c13', [
      ['저는 학생__.', '입니다', ['습니다', '합니다'], 'I am a student. (formal)', 'Noun + 입니다.'],
      ['여기에 __. (앉다)', '앉으세요', ['앉세요', '앉아세요'], 'Please sit here.', 'Consonant stem → 으세요.'],
      ['할머니께서 __. (자다)', '주무세요', ['자세요', '잡니다'], 'Grandma is sleeping.', '자다 → 주무시다 (honorific).'],
      ['아버지__ 신문을 읽으세요.', '께서', ['께', '에게'], 'Father is reading the newspaper.', '께서 = honorific subject marker.'],
      ['이것은 무엇__?', '입니까', ['습니까', '합니까'], 'What is this? (formal)', 'Noun + 입니까?'],
      ['내일 회의가 __? (있다)', '있습니까', ['있니까', '입니까'], 'Is there a meeting tomorrow? (formal)', 'Consonant stem → 습니까?'],
      ['어디에 __? (살다)', '사세요', ['살으세요', '살세요'], 'Where do you live? (respectful)', 'ㄹ drops before 세요: 사세요.'],
      ['선생님은 지금 교실에 __. (있다)', '계세요', ['있으세요', '계시세요'], 'The teacher is in the classroom now.', '있다 (be somewhere) → 계시다.'],
      ['할머니께 선물을 __.', '드렸어요', ['줬어요', '주셨어요'], 'I gave Grandma a present.', 'Giving to someone respected → 드리다.'],
      ['어제 뭐 하__?', '셨어요', ['었어요', '세요'], 'What did you do yesterday? (respectful)', 'Past honorific: -(으)셨어요.'],
    ]),
  ],
  quizzes: [
    { id: 'q13-1', q: 'Formal form of 가다…', options: ['갑니다', '가습니다', '갔니다'], answer: 0, explain: 'Vowel stem + ㅂ니다.' },
    { id: 'q13-2', q: 'Formal form of 먹다…', options: ['먹습니다', '먹ㅂ니다', '먹읍니다'], answer: 0, explain: 'Consonant stem + 습니다.' },
    { id: 'q13-3', q: 'Formal form of 살다 (to live)…', options: ['삽니다', '살습니다', '살ㅂ니다'], answer: 0, explain: 'ㄹ drops before ㅂ: 삽니다.' },
    { id: 'q13-4', q: 'Honorific of 먹다 in “Enjoy your meal”…', options: ['맛있게 드세요', '맛있게 먹으세요요', '맛있게 먹어요'], answer: 0, explain: '먹다 → 드시다.' },
    { id: 'q13-5', q: '성함이 어떻게 되세요? asks…', options: ['your name (politely)', 'your age', 'where you live'], answer: 0, explain: '성함 = honorific word for name.' },
    { id: 'q13-6', q: 'When do you use -(으)시-?', options: ['When the subject is someone you respect', 'When talking about yourself', 'Only in the past'], answer: 0, explain: 'Never use it about yourself: 저는 가요, not 저는 가세요.' },
  ],
},
// =============================================================================
{
  id: 'c14', n: 14, title: 'Irregular verbs', ko: '불규칙 동사',
  blurb: 'ㅡ, ㄹ, ㅂ, ㄷ, 르, ㅅ, ㅎ — the verbs that change shape.',
  verbs: K.verbs([
    ['쓰다','to write; to use'],['바쁘다','to be busy','reg',{adj:1}],['아프다','to be sick, to hurt','reg',{adj:1}],['예쁘다','to be pretty','reg',{adj:1}],['크다','to be big','reg',{adj:1}],['배고프다','to be hungry','reg',{adj:1}],['슬프다','to be sad','reg',{adj:1}],
    ['살다','to live'],['만들다','to make'],['놀다','to play, hang out'],['열다','to open'],['팔다','to sell'],['길다','to be long','reg',{adj:1}],['멀다','to be far','reg',{adj:1}],
    ['덥다','to be hot (weather)','ㅂ',{adj:1}],['춥다','to be cold (weather)','ㅂ',{adj:1}],['맵다','to be spicy','ㅂ',{adj:1}],['쉽다','to be easy','ㅂ',{adj:1}],['어렵다','to be difficult','ㅂ',{adj:1}],['가깝다','to be near','ㅂ',{adj:1}],['무겁다','to be heavy','ㅂ',{adj:1}],['가볍다','to be light','ㅂ',{adj:1}],['귀엽다','to be cute','ㅂ',{adj:1}],['돕다','to help','ㅂ'],
    ['듣다','to listen, to hear','ㄷ'],['걷다','to walk','ㄷ'],['묻다','to ask','ㄷ'],
    ['모르다','to not know','르'],['부르다','to sing; to call','르'],['빠르다','to be fast','르',{adj:1}],['다르다','to be different','르',{adj:1}],['고르다','to choose','르'],
    ['낫다','to get better (illness)','ㅅ'],['짓다','to build','ㅅ'],
    ['그렇다','to be so, like that','ㅎ',{adj:1}],['어떻다','to be how','ㅎ',{adj:1}],['빨갛다','to be red','ㅎ',{adj:1}],['하얗다','to be white','ㅎ',{adj:1}],
  ]),
  drills: ['present', 'past', 'if'],
  lessons: [
    { id: 'c14l1', title: 'ㅡ and ㄹ', ko: 'ㅡ · ㄹ', pages: [
      { title: 'ㅡ disappears', blocks: [
        { t: 'p', html: 'If the stem ends in <b>ㅡ</b>, the ㅡ drops before -아/어. Choose 아 or 어 by looking at the vowel <b>before</b> it (one-syllable stems take 어):' },
        { t: 'conjtable', forms: ['present', 'past'], verbs: ['쓰다', '크다', '바쁘다', '아프다', '예쁘다', '배고프다'] },
      ] },
      { title: 'ㄹ drops before ㄴ, ㅂ, ㅅ', blocks: [
        { t: 'p', html: 'Stems ending in <b>ㄹ</b> are regular with -아/어, but the ㄹ <b>drops</b> before ㄴ, ㅂ, ㅅ:' },
        { t: 'conjtable', forms: ['present', 'formal', 'hon', 'modPresent'], verbs: ['살다', '만들다', '알다', '놀다', '열다'] },
        { t: 'tip', html: 'So [[사세요]] can mean “please buy” (사다) or “you live” (살다)! Context tells you which.' },
      ] },
    ] },
    { id: 'c14l2', title: 'ㅂ and ㄷ', ko: 'ㅂ · ㄷ', pages: [
      { title: 'ㅂ becomes 우', blocks: [
        { t: 'p', html: 'Most adjectives ending in <b>ㅂ</b> change ㅂ to <b>우</b> before a vowel (then 우 + 어 → 워). [[돕다]] (to help) and [[곱다]] become 와 instead.' },
        { t: 'conjtable', forms: ['present', 'past', 'if'], verbs: ['덥다', '춥다', '맵다', '어렵다', '쉽다', '가깝다', '돕다'] },
        { t: 'tip', html: 'Not all ㅂ verbs are irregular: [[입다]] (to wear) → 입어요, [[좁다]] (narrow) → 좁아요, [[잡다]] (to catch) → 잡아요.' },
      ] },
      { title: 'ㄷ becomes ㄹ', blocks: [
        { t: 'p', html: 'A few verbs ending in <b>ㄷ</b> change it to <b>ㄹ</b> before a vowel:' },
        { t: 'conjtable', forms: ['present', 'past', 'hon'], verbs: ['듣다', '걷다', '묻다'] },
        { t: 'tip', html: 'Regular ㄷ verbs: [[받다]] → 받아요, [[닫다]] (to close) → 닫아요.' },
      ] },
    ] },
    { id: 'c14l3', title: '르, ㅅ and ㅎ', ko: '르 · ㅅ · ㅎ', pages: [
      { title: '르 → ㄹㄹ', blocks: [
        { t: 'p', html: 'Stems ending in <b>르</b>: the ㅡ drops and an extra ㄹ appears: 모르 + 아요 → [[몰라요]].' },
        { t: 'conjtable', forms: ['present', 'past'], verbs: ['모르다', '부르다', '빠르다', '다르다', '고르다'] },
      ] },
      { title: 'ㅅ drops, ㅎ changes', blocks: [
        { t: 'p', html: '<b>ㅅ irregular</b>: ㅅ drops before a vowel (and no merging): [[나아요]], [[지어요]]. Regular: [[씻어요]], [[웃어요]].' },
        { t: 'p', html: '<b>ㅎ irregular</b> (colour and “how/so” words): ㅎ drops, and before 아/어 the vowel becomes ㅐ:' },
        { t: 'conjtable', forms: ['present', 'past', 'modAdj'], verbs: ['그렇다', '어떻다', '빨갛다', '하얗다'] },
        { t: 'tip', html: '[[좋다]] is regular: 좋아요. [[어때요?]] (how is it?) is one of the most useful words in Korean.' },
        { t: 'check', q: '“The weather is cold.”', options: ['날씨가 추워요.', '날씨가 춥어요.', '날씨가 추어요.'], answer: 0, explain: 'ㅂ → 우: 추 + 워요.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c14', [['날씨','weather'],['노래','song'],['문','door'],['음식','food'],['가방','bag'],['색깔','colour'],['노랗다','to be yellow'],['파랗다','to be blue'],['까맣다','to be black'],['닫다','to close'],['웃다','to laugh, to smile'],['입다','to wear'],['어때요?','How is it?']]),
    ...K.fills('c14', [
      ['날씨가 __. (춥다)', '추워요', ['춥어요', '추어요'], 'The weather is cold.', 'ㅂ → 우: 추워요.'],
      ['요즘 정말 __. (바쁘다)', '바빠요', ['바뻐요', '바쁘어요'], 'I’m really busy these days.', 'ㅡ drops; 바 has ㅏ → 바빠요.'],
      ['음악을 __. (듣다)', '들어요', ['듣어요', '드어요'], 'I listen to music.', 'ㄷ → ㄹ: 들어요.'],
      ['그 사람 이름을 __. (모르다)', '몰라요', ['모라요', '모르어요'], 'I don’t know that person’s name.', '르 → ㄹ라: 몰라요.'],
      ['김치가 __. (맵다)', '매워요', ['맵어요', '매와요'], 'The kimchi is spicy.', 'ㅂ → 우: 매워요.'],
      ['이 옷 __? (어떻다)', '어때요', ['어떻어요', '어떠요'], 'How are these clothes?', 'ㅎ irregular: 어때요.'],
      ['친구를 __. (돕다)', '도와요', ['돕아요', '도워요'], 'I help my friend.', '돕다 → 도와요 (special: 와, not 워).'],
      ['서울에 __. (살다, honorific)', '사세요', ['살으세요', '살세요'], 'You live in Seoul.', 'ㄹ drops before 세: 사세요.'],
      ['감기가 다 __. (낫다)', '나았어요', ['낫았어요', '났어요'], 'My cold has completely gone.', 'ㅅ drops: 나 + 았어요.'],
      ['편지를 __. (쓰다)', '써요', ['쓰어요', '싸요'], 'I write a letter.', 'ㅡ drops; one syllable → 써요.'],
    ]),
  ],
  quizzes: [
    { id: 'q14-1', q: 'Which ㅂ verb is REGULAR?', options: ['입다 → 입어요', '덥다 → 더워요', '쉽다 → 쉬워요'], answer: 0, explain: '입다, 좁다, 잡다 are regular.' },
    { id: 'q14-2', q: '듣다 + 어요 →', options: ['들어요', '듣어요', '드러요요'], answer: 0, explain: 'ㄷ → ㄹ before a vowel.' },
    { id: 'q14-3', q: '빨갛다 (red) + 아요 →', options: ['빨개요', '빨갛아요', '빨가요'], answer: 0, explain: 'ㅎ irregular → 빨개요.' },
    { id: 'q14-4', q: '만들다 + (으)세요 →', options: ['만드세요', '만들으세요', '만들세요'], answer: 0, explain: 'ㄹ drops before ㅅ.' },
    { id: 'q14-5', q: '아프다 + 아요 →', options: ['아파요', '아퍼요', '아프어요'], answer: 0, explain: 'ㅡ drops; the vowel before is ㅏ → 아파요.' },
  ],
},
// =============================================================================
{
  id: 'c15', n: 15, title: 'More particles', ko: '조사',
  blurb: 'Also, only, and, with, to, by, from, than, or.',
  lessons: [
    { id: 'c15l1', title: 'Also and only: 도, 만', ko: '도 · 만', pages: [
      { title: '도 (also) and 만 (only)', blocks: [
        { t: 'p', html: '[[도]] = also, too. [[만]] = only. Both <b>replace</b> 은/는, 이/가 and 을/를:' },
        K.ex([['저도 학생이에요.', 'I’m a student too.'], ['커피도 마셔요.', 'I drink coffee too.'], ['저는 물만 마셔요.', 'I only drink water.'], ['주말에만 운동해요.', 'I only exercise at weekends.']]),
        { t: 'tip', html: '도 and 만 can follow other particles like 에 and 에서: [[주말에만]], [[학교에서도]].' },
      ] },
    ] },
    { id: 'c15l2', title: 'Of, and, with: 의, 하고, 와/과, (이)랑', ko: '의 · 하고', pages: [
      { title: '의 (’s, of)', blocks: [
        { t: 'p', html: '[[의]] marks possession, like ’s: [[친구의 가방]] my friend’s bag. In speech it’s often dropped ([[친구 가방]]) and is usually pronounced [에]. 저의 → [[제]], 나의 → [[내]].' },
      ] },
      { title: 'And / with', blocks: [
        { t: 'table', head: ['Particle', 'style', 'example'], rows: [
          ['하고', 'spoken, all nouns', '[[빵하고 우유]] bread and milk'],
          ['와 / 과', 'written: 와 after a vowel, 과 after a consonant', '[[커피와 빵]], [[빵과 커피]]'],
          ['랑 / 이랑', 'casual: 랑 after a vowel, 이랑 after a consonant', '[[친구랑]], [[동생이랑]]'],
        ] },
        { t: 'p', html: 'Add [[같이]] (together) for “with someone”: [[친구하고 같이 영화를 봤어요.]] I watched a movie with a friend.' },
      ] },
    ] },
    { id: 'c15l3', title: 'To, from, by: 에게, (으)로, 에서…까지', ko: '에게 · (으)로', pages: [
      { title: 'To a person', blocks: [
        { t: 'p', html: 'For <b>people</b> (not places), “to” is [[에게]] (written) or [[한테]] (spoken), and [[께]] for someone respected. “From a person” is [[에게서]] / [[한테서]].' },
        K.ex([['친구에게 편지를 써요.', 'I write a letter to my friend.'], ['동생한테 전화했어요.', 'I called my younger sibling.'], ['어머니께 꽃을 드렸어요.', 'I gave flowers to my mother.'], ['친구한테서 선물을 받았어요.', 'I got a present from a friend.']]),
      ] },
      { title: '(으)로: by, towards', blocks: [
        { t: 'p', html: '[[(으)로]] marks <b>means</b> (by bus, with a pen) and <b>direction</b> (towards). After a vowel or ㄹ → 로; after other consonants → 으로.' },
        K.ex([['버스로 가요.', 'I go by bus.'], ['지하철로 와요.', 'I come by subway.'], ['연필로 써요.', 'I write with a pencil.'], ['오른쪽으로 가세요.', 'Go to the right.'], ['손으로 먹어요.', 'I eat with my hands.']]),
        { t: 'check', q: '“By subway”', options: ['지하철로', '지하철으로', '지하철에'], answer: 0, explain: '지하철 ends in ㄹ → 로.' },
      ] },
      { title: 'From … to … (places)', blocks: [
        { t: 'p', html: 'For places: [[에서]] (from) … [[까지]] (to). For times: [[부터]] … 까지.' },
        K.ex([['집에서 학교까지 멀어요?', 'Is it far from home to school?'], ['서울에서 부산까지 기차로 세 시간 걸려요.', 'It takes three hours by train from Seoul to Busan.']]),
        { t: 'tip', html: '[[걸리다]] = to take (time): [[얼마나 걸려요?]] How long does it take?' },
      ] },
    ] },
    { id: 'c15l4', title: 'Than, or: 보다, (이)나', ko: '보다 · (이)나', pages: [
      { title: 'Comparisons', blocks: [
        { t: 'p', html: '[[보다]] = than. Often with [[더]] (more): [[버스보다 지하철이 더 빨라요.]] The subway is faster than the bus. [[제일]] / [[가장]] = the most: [[제일 좋아요]] (I like it best / it’s the best).' },
      ] },
      { title: 'Or', blocks: [
        { t: 'p', html: 'Between nouns, “or” is [[나]] (after a vowel) / [[이나]] (after a consonant): [[커피나 차]] coffee or tea; [[빵이나 과자]] bread or snacks. Between sentences, use [[아니면]] (or else).' },
        K.ex([['주말에 영화를 보거나 책을 읽어요.', 'At weekends I watch movies or read books.']]),
        { t: 'tip', html: '-거나 links two verbs with “or”: stem + 거나.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c15', [['같이','together'],['편지','letter'],['꽃','flower'],['선물','present, gift'],['버스','bus'],['지하철','subway, metro'],['택시','taxi'],['기차','train'],['비행기','aeroplane'],['자전거','bicycle'],['손','hand'],['걸리다','to take (time)'],['더','more'],['제일','the most'],['아니면','or else'],['과일','fruit'],['과자','snack']]),
    ...K.phrases('c15', [['저도 학생이에요.','I’m a student too.'],['저는 물만 마셔요.','I only drink water.'],['친구하고 같이 영화를 봤어요.','I watched a movie with a friend.'],['버스로 가요.','I go by bus.'],['친구한테서 선물을 받았어요.','I got a present from a friend.'],['버스보다 지하철이 더 빨라요.','The subway is faster than the bus.'],['집에서 학교까지 멀어요?','Is it far from home to school?'],['얼마나 걸려요?','How long does it take?']]),
    ...K.fills('c15', [
      ['저__ 학생이에요. (too)', '도', ['만', '를'], 'I’m a student too.', '도 = also.'],
      ['저는 물__ 마셔요. (only)', '만', ['도', '과'], 'I only drink water.', '만 = only.'],
      ['빵__ 우유를 샀어요.', '하고', ['에게', '으로'], 'I bought bread and milk.', '하고 = and (between nouns).'],
      ['커피__ 빵', '와', ['과', '이랑'], 'coffee and bread', '커피 ends in a vowel → 와.'],
      ['빵__ 커피', '과', ['와', '랑'], 'bread and coffee', '빵 ends in a consonant → 과.'],
      ['친구__ 편지를 써요.', '에게', ['에', '에서'], 'I write a letter to my friend.', 'To a PERSON → 에게.'],
      ['버스__ 가요.', '로', ['으로', '에'], 'I go by bus.', '버스 ends in a vowel → 로.'],
      ['연필__ 써요.', '로', ['으로', '에서'], 'I write with a pencil.', 'ㄹ-final → 로.'],
      ['손__ 먹어요.', '으로', ['로', '에'], 'I eat with my hands.', '손 ends in ㄴ → 으로.'],
      ['집__ 회사까지 지하철로 가요.', '에서', ['으로', '에'], 'I go from home to work by subway.', 'From a PLACE → 에서.'],
      ['버스__ 지하철이 더 빨라요.', '보다', ['처럼', '까지'], 'The subway is faster than the bus.', '보다 = than.'],
      ['커피__ 차를 마셔요.', '나', ['이나', '과'], 'I drink coffee or tea.', '커피 ends in a vowel → 나.'],
      ['동생__ 선물을 받았어요.', '한테서', ['에서', '으로'], 'I got a present from my younger sibling.', 'From a PERSON → 한테서.'],
    ]),
  ],
  quizzes: [
    { id: 'q15-1', q: '“To a friend” (giving, writing) is…', options: ['친구에게 / 친구한테', '친구에', '친구에서'], answer: 0, explain: '에 is for places; for people use 에게/한테.' },
    { id: 'q15-2', q: '“By taxi”', options: ['택시로', '택시으로', '택시에서'], answer: 0, explain: 'Vowel → 로.' },
    { id: 'q15-3', q: '도 replaces…', options: ['은/는, 이/가, 을/를', '에 and 에서 only', 'nothing — it’s added after them'], answer: 0, explain: '저도 (not 저는도). But it can follow 에/에서: 학교에서도.' },
    { id: 'q15-4', q: '“Coffee is more expensive than tea.”', options: ['차보다 커피가 더 비싸요.', '커피보다 차가 더 비싸요.', '차가 커피보다 더 비싸요.'], answer: 0, explain: 'X보다 = than X. 차보다 → than tea.' },
    { id: 'q15-5', q: '“From 9 o’clock” vs “from home”…', options: ['아홉 시부터 / 집에서', '아홉 시에서 / 집부터', '아홉 시부터 / 집부터'], answer: 0, explain: 'As a rule: from a time → 부터, from a place → 에서.' },
  ],
},
);
})();
