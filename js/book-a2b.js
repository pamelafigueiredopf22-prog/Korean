/* Chapters 16–20: plans, connectors, requests & rules, describing, everyday topics + TOPIK I */
(function () {
const K = window.KIT;

window.BOOK.push(
// =============================================================================
{
  id: 'c16', n: 16, title: 'Wants, plans and suggestions', ko: '-고 싶어요 · -(으)ㄹ 거예요',
  blurb: 'I want to…, I’m going to…, shall we…?, let’s…, I’ll….',
  verbs: K.verbs([
    ['가다','to go'],['먹다','to eat'],['보다','to see'],['사다','to buy'],['만나다','to meet'],['배우다','to learn'],['읽다','to read'],['하다','to do'],
    ['여행하다','to travel'],['만들다','to make'],['놀다','to play, hang out'],['듣다','to listen','ㄷ'],['쉬다','to rest'],['찍다','to take (photos)'],['기다리다','to wait'],
  ]),
  drills: ['want', 'future', 'intend', 'purpose', 'shall', 'lets', 'will'],
  lessons: [
    { id: 'c16l1', title: 'I want to…', ko: '-고 싶어요', pages: [
      { title: 'Stem + 고 싶어요', blocks: [
        { t: 'p', html: 'Wanting to <b>do</b> something: stem + <b>-고 싶어요</b>. (Wanting a <b>thing</b>: noun + 을/를 원해요 or simply ~ 주세요 / ~ 있으면 좋겠어요.)' },
        K.ex([['한국에 가고 싶어요.', 'I want to go to Korea.'], ['비빔밥을 먹고 싶어요.', 'I want to eat bibimbap.'], ['뭐 하고 싶어요?', 'What do you want to do?'], ['오늘은 아무것도 안 하고 싶어요.', 'Today I don’t want to do anything.']]),
        { t: 'tip', html: 'For <b>someone else</b> (he/she wants), use [[-고 싶어해요]]: [[동생이 강아지를 키우고 싶어해요.]] My little sister wants to have a dog.' },
      ] },
    ] },
    { id: 'c16l2', title: 'Future and plans', ko: '-(으)ㄹ 거예요 · -(으)려고 해요', pages: [
      { title: 'Will / going to: -(으)ㄹ 거예요', blocks: [
        { t: 'conjtable', forms: ['future'], verbs: ['가다', '먹다', '만들다', '듣다', '하다'] },
        K.ex([['내일 뭐 할 거예요?', 'What are you going to do tomorrow?'], ['친구를 만날 거예요.', 'I’m going to meet a friend.'], ['내일은 비가 올 거예요.', 'It will probably rain tomorrow.']]),
        { t: 'tip', html: 'With he/she/it, -(으)ㄹ 거예요 can also mean a guess: “it’ll probably…”.' },
      ] },
      { title: 'Plan to / go to do', blocks: [
        { t: 'p', html: '<b>-(으)려고 해요</b> = I plan to / I’m thinking of: [[주말에 등산하려고 해요.]] I’m planning to go hiking at the weekend.' },
        { t: 'p', html: '<b>-(으)러 가다/오다</b> = go/come <i>in order to</i> do something: [[밥 먹으러 가요.]] I’m going (out) to eat. [[책을 사러 서점에 갔어요.]] I went to the bookshop to buy a book.' },
        { t: 'conjtable', forms: ['intend', 'purpose'], verbs: ['사다', '먹다', '놀다', '배우다'] },
      ] },
    ] },
    { id: 'c16l3', title: 'Shall we? Let’s! I’ll…', ko: '-(으)ㄹ까요? · -(으)ㅂ시다 · -(으)ㄹ게요', pages: [
      { title: 'Suggestions', blocks: [
        { t: 'table', head: ['Form', 'meaning', 'example'], rows: [
          ['-(으)ㄹ까요?', 'Shall we…? / Shall I…?', '[[같이 갈까요?]] Shall we go together?'],
          ['-(으)ㅂ시다', 'Let’s… (formal, to a group)', '[[같이 갑시다.]] Let’s go together.'],
          ['-아요/어요', 'Let’s… (polite, everyday)', '[[같이 가요!]] Let’s go!'],
        ] },
        K.ex([['뭐 먹을까요?', 'What shall we eat?'], ['김밥 먹을까요?', 'Shall we have kimbap?'], ['좋아요, 그렇게 해요!', 'Sounds good, let’s do that!'], ['창문을 열까요?', 'Shall I open the window?']]),
        { t: 'tip', html: 'Don’t use -(으)ㅂ시다 to someone older or senior — it sounds bossy. Use [[같이 가요]] or [[같이 가실까요?]].' },
      ] },
      { title: 'I’ll do it: -(으)ㄹ게요', blocks: [
        { t: 'p', html: '<b>-(으)ㄹ게요</b> is a promise or decision <b>to the listener</b>: “I’ll…”. Only for yourself (I/we).' },
        K.ex([['제가 할게요.', 'I’ll do it.'], ['내일 전화할게요.', 'I’ll call you tomorrow.'], ['이걸로 할게요.', 'I’ll take this one.'], ['먼저 갈게요.', 'I’ll head off first.']]),
        { t: 'check', q: 'A friend asks who will pay. You say “I’ll pay”:', options: ['제가 낼게요.', '제가 낼까요?', '제가 냅시다.'], answer: 0, explain: '-(으)ㄹ게요 = I’ll (a promise to the listener). 내다 = to pay.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c16', [['비빔밥','bibimbap'],['김밥','kimbap'],['등산','hiking'],['아무것도','nothing (with a negative)'],['먼저','first, before (others)'],['창문','window'],['내다','to pay'],['키우다','to raise (a pet), to grow'],['계획','plan'],['방학','school holidays'],['휴가','holiday, vacation (from work)']]),
    ...K.phrases('c16', [['한국에 가고 싶어요.','I want to go to Korea.'],['내일 뭐 할 거예요?','What are you going to do tomorrow?'],['같이 갈까요?','Shall we go together?'],['제가 할게요.','I’ll do it.'],['밥 먹으러 가요.','I’m going (out) to eat.'],['주말에 등산하려고 해요.','I’m planning to go hiking at the weekend.'],['이걸로 할게요.','I’ll take this one.']]),
    ...K.fills('c16', [
      ['한국에 가__ 싶어요.', '고', ['서', '지'], 'I want to go to Korea.', 'Stem + 고 싶어요.'],
      ['내일 친구를 __ 거예요. (만나다)', '만날', ['만나', '만난'], 'I’m going to meet a friend tomorrow.', 'Vowel stem + ㄹ 거예요.'],
      ['주말에 책을 __ 거예요. (읽다)', '읽을', ['읽', '읽는'], 'I’m going to read a book at the weekend.', 'Consonant stem + 을 거예요.'],
      ['같이 영화 __? (보다)', '볼까요', ['봅시까요', '볼게요'], 'Shall we watch a movie together?', 'Suggestion → -(으)ㄹ까요?'],
      ['내일 다시 __. (전화하다, I’ll)', '전화할게요', ['전화할까요', '전화합시다'], 'I’ll call again tomorrow.', 'Promise → -(으)ㄹ게요.'],
      ['빵을 사__ 빵집에 가요.', '러', ['려고', '고'], 'I go to the bakery to buy bread.', 'Go in order to → -(으)러 가다.'],
      ['방학에 일본어를 __ 해요. (배우다)', '배우려고', ['배우러', '배울게'], 'I’m planning to learn Japanese in the holidays.', 'Plan to → -(으)려고 해요.'],
      ['자, 시작__! (하다, let’s — to a group)', '합시다', ['할게요', '하세요'], 'Right, let’s begin!', '-(으)ㅂ시다 = let’s (formal).'],
      ['음악을 __ 거예요. (듣다)', '들을', ['듣을', '들'], 'I’m going to listen to music.', 'ㄷ → ㄹ: 들을 거예요.'],
    ]),
  ],
  quizzes: [
    { id: 'q16-1', q: '“I want to rest.”', options: ['쉬고 싶어요.', '쉬어 싶어요.', '쉴 싶어요.'], answer: 0, explain: 'Stem + 고 싶어요.' },
    { id: 'q16-2', q: '-(으)ㄹ게요 is used for…', options: ['your own promise/decision to the listener', 'asking someone’s opinion', 'other people’s plans'], answer: 0, explain: '제가 할게요 = I’ll do it.' },
    { id: 'q16-3', q: '같이 먹을까요? means…', options: ['Shall we eat together?', 'Let’s not eat together.', 'I will eat together.'], answer: 0, explain: '-(으)ㄹ까요? = shall we?' },
    { id: 'q16-4', q: '“My friend wants to go to Japan.”', options: ['친구가 일본에 가고 싶어해요.', '친구가 일본에 가고 싶어요.', '친구가 일본에 갈게요.'], answer: 0, explain: 'For someone else, -고 싶어하다.' },
  ],
},
// =============================================================================
{
  id: 'c17', n: 17, title: 'Linking sentences', ko: '연결 어미',
  blurb: 'and, but, so, because, if, and setting the scene.',
  verbs: K.verbs([
    ['가다','to go'],['먹다','to eat'],['보다','to see'],['비싸다','to be expensive','reg',{adj:1}],['피곤하다','to be tired','reg',{adj:1}],['바쁘다','to be busy','reg',{adj:1}],
    ['춥다','to be cold','ㅂ',{adj:1}],['맛있다','to be tasty','reg',{adj:1}],['시간이 있다','to have time'],['아프다','to be sick','reg',{adj:1}],['오다','to come'],['좋다','to be good','reg',{adj:1}],
  ]),
  drills: ['and', 'but', 'so', 'since', 'if'],
  lessons: [
    { id: 'c17l1', title: 'And, but: -고, -지만', ko: '-고 · -지만', pages: [
      { title: '-고 (and, and then)', blocks: [
        { t: 'p', html: 'Join two sentences with stem + <b>-고</b>. The tense goes on the last verb only.' },
        K.ex([['이 식당은 싸고 맛있어요.', 'This restaurant is cheap and tasty.'], ['밥을 먹고 커피를 마셨어요.', 'I ate and then had coffee.'], ['형은 회사원이고 누나는 학생이에요.', 'My older brother is an office worker and my older sister is a student.']]),
      ] },
      { title: '-지만 (but)', blocks: [
        K.ex([['한국어는 어렵지만 재미있어요.', 'Korean is difficult but fun.'], ['비싸지만 사고 싶어요.', 'It’s expensive, but I want to buy it.'], ['어제는 추웠지만 오늘은 따뜻해요.', 'It was cold yesterday, but today it’s warm.']]),
        { t: 'tip', html: 'At the start of a sentence: [[그리고]] (and), [[그런데]] / [[하지만]] (but), [[그래서]] (so).' },
      ] },
    ] },
    { id: 'c17l2', title: 'Because: -아서/어서, -(으)니까', ko: '-아서 · -(으)니까', pages: [
      { title: '-아서/어서', blocks: [
        { t: 'p', html: 'Built from the -아/어 form + 서. It means <b>because / so</b>, and also <b>and then</b> (for linked actions like “go there and…”).' },
        K.ex([['바빠서 못 갔어요.', 'I was busy, so I couldn’t go.'], ['배가 아파서 병원에 가요.', 'My stomach hurts, so I’m going to the doctor.'], ['만나서 반가워요.', 'Nice to meet you. (lit. “Because I met you, I’m glad.”)'], ['학교에 가서 공부해요.', 'I go to school and study (there).']]),
        { t: 'tip', html: 'Two rules: no past tense before -아서/어서 (say [[바빠서]], never 바빴어서), and you can’t use it before a request or suggestion.' },
      ] },
      { title: '-(으)니까', blocks: [
        { t: 'p', html: '<b>-(으)니까</b> also means because — use it when the second half is a <b>request or suggestion</b>:' },
        K.ex([['비가 오니까 우산을 가져가세요.', 'It’s raining, so take an umbrella.'], ['추우니까 들어갑시다.', 'It’s cold, so let’s go inside.'], ['시간이 없으니까 택시를 탈까요?', 'We don’t have time, so shall we take a taxi?']]),
        { t: 'check', q: '“It’s late, so let’s go home.”', options: ['늦었으니까 집에 갑시다.', '늦어서 집에 갑시다.', '늦었어서 집에 갑시다.'], answer: 0, explain: 'A suggestion (let’s) needs -(으)니까.' },
      ] },
    ] },
    { id: 'c17l3', title: 'If, and setting the scene', ko: '-(으)면 · -는데', pages: [
      { title: '-(으)면 (if, when)', blocks: [
        { t: 'conjtable', forms: ['if'], verbs: ['가다', '먹다', '춥다', '시간이 있다', '피곤하다'] },
        K.ex([['시간이 있으면 같이 가요.', 'If you have time, let’s go together.'], ['피곤하면 쉬세요.', 'If you’re tired, have a rest.'], ['봄이 되면 꽃이 펴요.', 'When spring comes, the flowers bloom.']]),
      ] },
      { title: '-는데 / -(으)ㄴ데', blocks: [
        { t: 'p', html: 'This ending gives <b>background</b> before the main point — often translated “and”, “but”, or “so” depending on context.' },
        { t: 'table', head: ['After', 'use', 'example'], rows: [
          ['verbs, 있다/없다', '-는데', '[[지금 가는데 같이 갈래요?]]'], ['adjectives', '-(으)ㄴ데', '[[좀 비싼데 괜찮아요?]]'], ['nouns (이다)', '-인데', '[[학생인데 할인돼요?]]'],
        ] },
        K.ex([['배가 고픈데 뭐 먹을까요?', 'I’m hungry — shall we eat something?'], ['이 옷 예쁜데 좀 작아요.', 'These clothes are pretty, but a bit small.'], ['어제 그 영화를 봤는데 정말 재미있었어요.', 'I saw that movie yesterday, and it was really fun.']]),
        { t: 'tip', html: 'Past: [[-았는데/었는데]] for everything: 봤는데, 비쌌는데.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c17', [['그리고','and (start of sentence)'],['그런데','but, by the way'],['하지만','but, however'],['그래서','so, therefore'],['그러니까','so, that’s why'],['따뜻하다','to be warm'],['배','stomach; pear; boat'],['비','rain'],['우산','umbrella'],['늦다','to be late'],['봄','spring'],['할인','discount'],['배고프다','to be hungry'],['가져가다','to take (with you)']]),
    ...K.phrases('c17', [['이 식당은 싸고 맛있어요.','This restaurant is cheap and tasty.'],['한국어는 어렵지만 재미있어요.','Korean is difficult but fun.'],['바빠서 못 갔어요.','I was busy, so I couldn’t go.'],['비가 오니까 우산을 가져가세요.','It’s raining, so take an umbrella.'],['시간이 있으면 같이 가요.','If you have time, let’s go together.'],['배가 고픈데 뭐 먹을까요?','I’m hungry — shall we eat something?']]),
    ...K.fills('c17', [
      ['이 식당은 싸__ 맛있어요.', '고', ['지만', '서'], 'This restaurant is cheap and tasty.', '-고 = and.'],
      ['한국어는 어렵__ 재미있어요.', '지만', ['고', '면'], 'Korean is difficult but fun.', '-지만 = but.'],
      ['__ 못 갔어요. (바쁘다)', '바빠서', ['바빴어서', '바쁘면'], 'I was busy, so I couldn’t go.', 'No past tense before -아서/어서.'],
      ['비가 __ 우산을 가져가세요. (오다)', '오니까', ['와서', '오고'], 'It’s raining, so take an umbrella.', 'Request → -(으)니까.'],
      ['시간이 __ 같이 가요. (있다)', '있으면', ['있면', '있어서'], 'If you have time, let’s go together.', 'Consonant stem → 으면.'],
      ['__ 들어갑시다. (춥다)', '추우니까', ['추워서', '춥니까'], 'It’s cold, so let’s go in.', 'Suggestion → -(으)니까; ㅂ → 우.'],
      ['배가 __ 뭐 먹을까요? (고프다)', '고픈데', ['고프는데', '고파서'], 'I’m hungry — shall we eat something?', 'Adjective → -(으)ㄴ데.'],
      ['지금 도서관에 __ 같이 갈래요? (가다)', '가는데', ['간데', '가서'], 'I’m going to the library now — want to come?', 'Verb → -는데.'],
      ['__ 반가워요. (만나다)', '만나서', ['만나고', '만나면'], 'Nice to meet you.', 'Set phrase: 만나서 반가워요.'],
    ]),
  ],
  quizzes: [
    { id: 'q17-1', q: 'Which can NOT be used before “let’s…”?', options: ['-아서/어서', '-(으)니까', '-지만'], answer: 0, explain: '-아서/어서 can’t come before a request or suggestion.' },
    { id: 'q17-2', q: '추우면 means…', options: ['if it’s cold', 'because it’s cold', 'it was cold but'], answer: 0, explain: '-(으)면 = if/when.' },
    { id: 'q17-3', q: 'Which is correct?', options: ['어제 바빠서 못 갔어요.', '어제 바빴어서 못 갔어요.', '어제 바쁘서 못 갔어요.'], answer: 0, explain: 'No past tense before -아서/어서; 바쁘 → 바빠.' },
    { id: 'q17-4', q: '그래서 means…', options: ['so, therefore', 'but', 'and then, also'], answer: 0, explain: '그래서 = so; 하지만 = but; 그리고 = and.' },
  ],
},
// =============================================================================
{
  id: 'c18', n: 18, title: 'Requests, ability and rules', ko: '-아/어 주세요 · -(으)ㄹ 수 있어요',
  blurb: 'Please do…, can / can’t, have to, may, must not, don’t, try.',
  verbs: K.verbs([
    ['가다','to go'],['오다','to come'],['먹다','to eat'],['보다','to see'],['하다','to do'],['쓰다','to write, to use'],['읽다','to read'],['찍다','to take (a photo)'],
    ['앉다','to sit'],['기다리다','to wait'],['만들다','to make'],['수영하다','to swim'],['운전하다','to drive'],['열다','to open'],['닫다','to close'],['돕다','to help','ㅂ'],['말하다','to speak'],
  ]),
  drills: ['please', 'can', 'must', 'may', 'mustNot', 'dont', 'try'],
  lessons: [
    { id: 'c18l1', title: 'Please do it (for me)', ko: '-아/어 주세요', pages: [
      { title: '-아/어 주세요', blocks: [
        { t: 'p', html: 'The -아/어 form + <b>주세요</b> = “please do … for me”. It’s softer and more common than -(으)세요 when you ask for a favour.' },
        K.ex([['천천히 말해 주세요.', 'Please speak slowly.'], ['사진 좀 찍어 주세요.', 'Could you take a photo (for me)?'], ['창문을 닫아 주세요.', 'Please close the window.'], ['잠깐만 기다려 주세요.', 'Please wait a moment.']]),
        { t: 'tip', html: '[[좀]] (a little) makes requests softer. To offer help politely: [[도와 드릴까요?]] Shall I help you?' },
      ] },
    ] },
    { id: 'c18l2', title: 'Can, know how to', ko: '-(으)ㄹ 수 있어요', pages: [
      { title: '-(으)ㄹ 수 있어요 / 없어요', blocks: [
        { t: 'conjtable', forms: ['can'], verbs: ['가다', '먹다', '만들다', '읽다', '수영하다'] },
        K.ex([['한국어를 읽을 수 있어요.', 'I can read Korean.'], ['내일은 갈 수 없어요.', 'I can’t go tomorrow.'], ['여기에서 사진을 찍을 수 있어요?', 'Can I take photos here?']]),
        { t: 'p', html: '<b>-(으)ㄹ 줄 알아요 / 몰라요</b> = know (don’t know) how to: [[운전할 줄 알아요?]] Do you know how to drive? [[김치를 만들 줄 몰라요.]] I don’t know how to make kimchi.' },
      ] },
    ] },
    { id: 'c18l3', title: 'Rules: have to, may, must not', ko: '-아야 해요 · -아도 돼요 · -(으)면 안 돼요', pages: [
      { title: 'Have to / may', blocks: [
        { t: 'table', head: ['Form', 'meaning', 'example'], rows: [
          ['-아야/어야 해요 (돼요)', 'have to, must', '[[내일 일찍 일어나야 해요.]] I have to get up early tomorrow.'],
          ['-아도/어도 돼요', 'may, it’s okay to', '[[여기 앉아도 돼요?]] May I sit here?'],
          ['-(으)면 안 돼요', 'must not', '[[여기에서 담배를 피우면 안 돼요.]] You must not smoke here.'],
          ['-지 마세요', 'please don’t', '[[사진을 찍지 마세요.]] Please don’t take photos.'],
          ['-지 않아도 돼요', 'don’t have to', '[[오늘은 가지 않아도 돼요.]] You don’t have to go today.'],
        ] },
        { t: 'tip', html: 'You’ll see these on signs everywhere — and in the TOPIK reading section: [[들어가지 마세요]] (do not enter), [[만지지 마세요]] (do not touch).' },
      ] },
      { title: 'Try it: -아/어 보세요', blocks: [
        { t: 'p', html: 'The -아/어 form + <b>보다</b> = to try (doing): [[한번 먹어 보세요.]] Give it a try (eat it). [[입어 봐도 돼요?]] Can I try it on? Past: [[-아/어 봤어요]] = I have tried.' },
        { t: 'check', q: 'In a shop: “May I try this on?”', options: ['이거 입어 봐도 돼요?', '이거 입으면 안 돼요?', '이거 입어야 해요?'], answer: 0, explain: '입어 보다 (try on) + -아도 돼요? (may I).' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c18', [['좀','a little; please (softener)'],['천천히','slowly'],['담배','cigarette'],['피우다','to smoke'],['만지다','to touch'],['들어가다','to go in, to enter'],['한번','once; (give it) a try'],['운전','driving'],['창문','window'],['일찍','early'],['조용히','quietly'],['떠들다','to make noise, chatter']]),
    ...K.phrases('c18', [['천천히 말해 주세요.','Please speak slowly.'],['사진 좀 찍어 주세요.','Could you take a photo for me?'],['한국어를 읽을 수 있어요.','I can read Korean.'],['여기 앉아도 돼요?','May I sit here?'],['사진을 찍지 마세요.','Please don’t take photos.'],['내일 일찍 일어나야 해요.','I have to get up early tomorrow.'],['한번 먹어 보세요.','Give it a try.'],['도와 드릴까요?','Shall I help you?']]),
    ...K.fills('c18', [
      ['천천히 __ 주세요. (말하다)', '말해', ['말하', '말할'], 'Please speak slowly.', '말하다 → 말해 + 주세요.'],
      ['창문 좀 __ 주세요. (열다)', '열어', ['열', '여러'], 'Please open the window.', '열다 → 열어 주세요.'],
      ['저는 수영__ 수 있어요.', '할', ['하는', '해'], 'I can swim.', '-(으)ㄹ 수 있어요.'],
      ['한국 음식을 만들 __ 알아요.', '줄', ['수', '때'], 'I know how to make Korean food.', '-(으)ㄹ 줄 알다 = know how to.'],
      ['내일 일찍 __ 해요. (일어나다)', '일어나야', ['일어나도', '일어나면'], 'I have to get up early tomorrow.', '-아야 해요 = have to.'],
      ['여기 __ 돼요? (앉다)', '앉아도', ['앉아야', '앉으면'], 'May I sit here?', '-아도 돼요? = may I?'],
      ['여기에서 사진을 __ 안 돼요. (찍다)', '찍으면', ['찍어도', '찍어서'], 'You must not take photos here.', '-(으)면 안 돼요 = must not.'],
      ['도서관에서 떠들__ 마세요.', '지', ['고', '면'], 'Don’t make noise in the library.', 'Stem + 지 마세요.'],
      ['이 옷 한번 입어 __. (try)', '보세요', ['주세요', '마세요'], 'Try these clothes on.', '-아/어 보세요 = try.'],
      ['제가 __ 드릴까요? (돕다)', '도와', ['돕아', '도워'], 'Shall I help you?', '돕다 → 도와.'],
    ]),
  ],
  quizzes: [
    { id: 'q18-1', q: 'A sign says 들어가지 마세요. It means…', options: ['Do not enter', 'Please come in', 'Entrance'], answer: 0, explain: '들어가다 (enter) + 지 마세요 (please don’t).' },
    { id: 'q18-2', q: '“You don’t have to come.”', options: ['오지 않아도 돼요.', '오면 안 돼요.', '오지 마세요.'], answer: 0, explain: '-지 않아도 돼요 = don’t have to. 오면 안 돼요 = must not come.' },
    { id: 'q18-3', q: '운전할 줄 알아요? asks…', options: ['Do you know how to drive?', 'Are you going to drive?', 'Did you drive?'], answer: 0, explain: '-(으)ㄹ 줄 알다 = know how to.' },
    { id: 'q18-4', q: 'The politest way to ask a favour:', options: ['사진 좀 찍어 주세요.', '사진 찍어.', '사진 찍읍시다.'], answer: 0, explain: '좀 + -아/어 주세요.' },
  ],
},
// =============================================================================
{
  id: 'c19', n: 19, title: 'Describing people and things', ko: '관형형 · -고 있어요',
  blurb: 'big bag, the movie I saw, doing now, have you ever…, before/after/when.',
  verbs: K.verbs([
    ['크다','to be big','reg',{adj:1}],['작다','to be small','reg',{adj:1}],['예쁘다','to be pretty','reg',{adj:1}],['좋다','to be good','reg',{adj:1}],['춥다','to be cold','ㅂ',{adj:1}],['길다','to be long','reg',{adj:1}],['조용하다','to be quiet','reg',{adj:1}],
    ['먹다','to eat'],['가다','to go'],['보다','to see'],['읽다','to read'],['살다','to live'],['만들다','to make'],['듣다','to listen','ㄷ'],['하다','to do'],['자다','to sleep'],
  ]),
  drills: ['modAdj', 'modPresent', 'modPast', 'ing', 'ever', 'before', 'after', 'when'],
  lessons: [
    { id: 'c19l1', title: 'Adjective + noun', ko: '-(으)ㄴ', pages: [
      { title: 'A big bag, a quiet café', blocks: [
        { t: 'p', html: 'To put an adjective <b>before a noun</b>, add <b>-(으)ㄴ</b> to the stem. 있다/없다 words take <b>-는</b>.' },
        { t: 'conjtable', forms: ['modAdj'], verbs: ['크다', '작다', '예쁘다', '좋다', '춥다', '길다', '조용하다'] },
        K.ex([['큰 가방', 'a big bag'], ['조용한 카페', 'a quiet café'], ['추운 날씨', 'cold weather'], ['맛있는 음식', 'delicious food'], ['재미있는 영화', 'a fun movie']]),
      ] },
    ] },
    { id: 'c19l2', title: 'Verb + noun', ko: '-는 · -(으)ㄴ · -(으)ㄹ', pages: [
      { title: 'The movie I saw', blocks: [
        { t: 'p', html: 'Verbs can describe nouns too. The ending shows the time:' },
        { t: 'table', head: ['Time', 'ending', 'example'], rows: [
          ['now / habit', '-는', '[[지금 먹는 빵]] the bread I’m eating now'],
          ['past', '-(으)ㄴ', '[[어제 본 영화]] the movie I saw yesterday'],
          ['future', '-(으)ㄹ', '[[내일 할 일]] the things I’ll do tomorrow'],
        ] },
        K.ex([['한국어를 가르치는 선생님', 'a teacher who teaches Korean'], ['제가 좋아하는 음식은 불고기예요.', 'The food I like is bulgogi.'], ['어제 산 옷이에요.', 'These are the clothes I bought yesterday.'], ['먹을 거 있어요?', 'Is there anything to eat?']]),
        { t: 'conjtable', forms: ['modPresent', 'modPast', 'modFuture'], verbs: ['먹다', '가다', '살다', '듣다'] },
      ] },
    ] },
    { id: 'c19l3', title: 'Doing now, ever done', ko: '-고 있어요 · -(으)ㄴ 적이 있어요', pages: [
      { title: 'In progress: -고 있어요', blocks: [
        K.ex([['지금 뭐 하고 있어요?', 'What are you doing right now?'], ['밥을 먹고 있어요.', 'I’m eating.'], ['요즘 한국어를 배우고 있어요.', 'These days I’m learning Korean.']]),
        { t: 'tip', html: 'For respected people: [[-고 계세요]]: [[할머니는 주무시고 계세요.]] Grandma is sleeping.' },
      ] },
      { title: 'Have you ever…?', blocks: [
        { t: 'p', html: 'Past modifier + <b>적이 있어요 / 없어요</b> = have (never) done before:' },
        K.ex([['한국에 가 본 적이 있어요?', 'Have you ever been to Korea?'], ['아니요, 아직 없어요.', 'No, not yet.'], ['김치를 먹은 적이 있어요.', 'I have eaten kimchi before.']]),
        { t: 'tip', html: '[[-아/어 본 적이 있어요]] (have tried doing) is very common: 가 본 적, 먹어 본 적.' },
      ] },
    ] },
    { id: 'c19l4', title: 'Before, after, when', ko: '-기 전에 · -(으)ㄴ 후에 · -(으)ㄹ 때', pages: [
      { title: 'Time clauses', blocks: [
        { t: 'table', head: ['Form', 'meaning', 'example'], rows: [
          ['-기 전에', 'before …ing', '[[자기 전에 책을 읽어요.]] I read before going to sleep.'],
          ['-(으)ㄴ 후에 / 다음에', 'after …ing', '[[밥을 먹은 후에 커피를 마셔요.]] After eating, I drink coffee.'],
          ['-(으)ㄹ 때', 'when …', '[[한국에 살 때 김치를 많이 먹었어요.]] When I lived in Korea I ate a lot of kimchi.'],
          ['noun + 전에 / 후에 / 때', 'before / after / during', '[[수업 전에]], [[식사 후에]], [[방학 때]]'],
        ] },
      ] },
      { title: 'Oh, …!: -네요', blocks: [
        { t: 'p', html: '<b>-네요</b> reacts to something you’ve just noticed: [[와, 맛있네요!]] Wow, it’s delicious! [[한국어를 잘하시네요.]] You speak Korean well! (ㄹ drops: 멀다 → [[머네요]])' },
        { t: 'p', html: '<b>-지요 (-죠)</b> checks something you think the listener agrees with: [[날씨가 좋지요?]] The weather’s nice, isn’t it?' },
        { t: 'p', html: '<b>-게</b> turns an adjective into an adverb: [[맛있게 드세요]] (eat deliciously → enjoy), [[크게 말해 주세요]] (speak loudly, please).' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c19', [['불고기','bulgogi'],['일','work; a matter, thing to do'],['요즘','these days'],['아직','yet, still'],['수업','class, lesson'],['식사','meal'],['잘하다','to be good at'],['조용하다','to be quiet'],['시끄럽다','to be noisy'],['깨끗하다','to be clean'],['더럽다','to be dirty'],['친절하다','to be kind'],['유명하다','to be famous']]),
    ...K.phrases('c19', [['지금 뭐 하고 있어요?','What are you doing right now?'],['제가 좋아하는 음식은 불고기예요.','The food I like is bulgogi.'],['한국에 가 본 적이 있어요?','Have you ever been to Korea?'],['자기 전에 책을 읽어요.','I read before going to sleep.'],['와, 맛있네요!','Wow, it’s delicious!'],['날씨가 좋지요?','The weather’s nice, isn’t it?'],['어제 산 옷이에요.','These are the clothes I bought yesterday.']]),
    ...K.fills('c19', [
      ['__ 가방을 샀어요. (크다)', '큰', ['크는', '클'], 'I bought a big bag.', 'Adjective + ㄴ: 큰.'],
      ['__ 카페에서 공부해요. (조용하다)', '조용한', ['조용하는', '조용할'], 'I study in a quiet café.', 'Adjective → -(으)ㄴ.'],
      ['__ 음식을 좋아해요. (맛있다)', '맛있는', ['맛있은', '맛있을'], 'I like delicious food.', '있다/없다 words → 는.'],
      ['어제 __ 영화가 재미있었어요. (보다)', '본', ['보는', '볼'], 'The movie I saw yesterday was fun.', 'Past verb modifier → -(으)ㄴ.'],
      ['지금 __ 노래가 뭐예요? (듣다)', '듣는', ['들은', '들을'], 'What’s the song you’re listening to now?', 'Present verb modifier → -는.'],
      ['내일 __ 일이 많아요. (하다)', '할', ['한', '하는'], 'I have a lot to do tomorrow.', 'Future → -(으)ㄹ.'],
      ['지금 밥을 먹__ 있어요.', '고', ['어', '는'], 'I’m eating now.', '-고 있어요 = -ing.'],
      ['한국에 가 본 __ 있어요?', '적이', ['수가', '때가'], 'Have you ever been to Korea?', '-(으)ㄴ 적이 있다.'],
      ['자__ 전에 이를 닦아요.', '기', ['는', '고'], 'I brush my teeth before going to sleep.', 'Stem + 기 전에.'],
      ['밥을 __ 후에 산책해요. (먹다)', '먹은', ['먹는', '먹을'], 'I go for a walk after eating.', '-(으)ㄴ 후에.'],
      ['어렸을 __ 서울에 살았어요.', '때', ['전에', '후에'], 'When I was young, I lived in Seoul.', '-(으)ㄹ 때 / -았을 때.'],
    ]),
  ],
  quizzes: [
    { id: 'q19-1', q: '어제 산 옷 means…', options: ['the clothes I bought yesterday', 'the clothes I’ll buy', 'the clothes I’m buying'], answer: 0, explain: '산 = past modifier of 사다.' },
    { id: 'q19-2', q: '“a fun movie”', options: ['재미있는 영화', '재미있은 영화', '재미있을 영화'], answer: 0, explain: '있다-words take -는.' },
    { id: 'q19-3', q: '먹은 적이 없어요 means…', options: ['I’ve never eaten it', 'I’m not eating it', 'I can’t eat it'], answer: 0, explain: '-(으)ㄴ 적이 없다 = have never.' },
    { id: 'q19-4', q: '맛있네요! expresses…', options: ['surprise at something just noticed', 'a plan', 'a question'], answer: 0, explain: '-네요 = oh, …!' },
    { id: 'q19-5', q: '“before eating”', options: ['먹기 전에', '먹은 전에', '먹을 전에'], answer: 0, explain: 'Stem + 기 전에.' },
  ],
},
// =============================================================================
{
  id: 'c20', n: 20, title: 'Everyday topics and the TOPIK I exam', ko: '생활 · 토픽',
  blurb: 'Weather, food, transport, shopping, health, hobbies, set phrases — and exam tips.',
  lessons: [
    { id: 'c20l1', title: 'Weather and seasons', ko: '날씨와 계절', pages: [
      { title: 'How’s the weather?', blocks: [
        { t: 'words', items: [
          { ko: '봄', en: 'spring' }, { ko: '여름', en: 'summer' }, { ko: '가을', en: 'autumn' }, { ko: '겨울', en: 'winter' },
          { ko: '맑다', en: 'to be clear, sunny' }, { ko: '흐리다', en: 'to be cloudy' }, { ko: '덥다', en: 'to be hot' }, { ko: '춥다', en: 'to be cold' },
          { ko: '따뜻하다', en: 'to be warm' }, { ko: '시원하다', en: 'to be cool, refreshing' }, { ko: '눈', en: 'snow; eye' }, { ko: '바람', en: 'wind' },
        ] },
        K.ex([['오늘 날씨가 어때요?', 'How’s the weather today?'], ['비가 와요.', 'It’s raining.'], ['눈이 와요.', 'It’s snowing.'], ['바람이 많이 불어요.', 'It’s very windy.'], ['어떤 계절을 좋아해요?', 'Which season do you like?']]),
      ] },
    ] },
    { id: 'c20l2', title: 'Food and restaurants', ko: '음식', pages: [
      { title: 'At a restaurant', blocks: [
        { t: 'words', items: [
          { ko: '김치찌개', en: 'kimchi stew' }, { ko: '된장찌개', en: 'soybean paste stew' }, { ko: '불고기', en: 'bulgogi (marinated beef)' }, { ko: '라면', en: 'ramyeon (instant noodles)' },
          { ko: '냉면', en: 'cold noodles' }, { ko: '생선', en: 'fish (food)' }, { ko: '계란', en: 'egg' }, { ko: '채소', en: 'vegetables' },
          { ko: '딸기', en: 'strawberry' }, { ko: '수박', en: 'watermelon' }, { ko: '달다', en: 'to be sweet' }, { ko: '짜다', en: 'to be salty' },
          { ko: '메뉴', en: 'menu' }, { ko: '주문', en: 'order' }, { ko: '숟가락', en: 'spoon' }, { ko: '젓가락', en: 'chopsticks' },
        ] },
        K.ex([['여기요! 메뉴 좀 주세요.', 'Excuse me! Could we have a menu?'], ['김치찌개 하나하고 불고기 하나 주세요.', 'One kimchi stew and one bulgogi, please.'], ['너무 맵지 않게 해 주세요.', 'Please don’t make it too spicy.'], ['잘 먹겠습니다!', 'Thank you for the food! (before eating)'], ['잘 먹었습니다!', 'Thank you, that was delicious! (after eating)'], ['계산해 주세요.', 'The bill, please.']]),
      ] },
    ] },
    { id: 'c20l3', title: 'Getting around and shopping', ko: '교통 · 쇼핑', pages: [
      { title: 'Transport', blocks: [
        { t: 'words', items: [
          { ko: '타다', en: 'to get on, to take' }, { ko: '내리다', en: 'to get off' }, { ko: '갈아타다', en: 'to transfer, change (lines)' }, { ko: '정류장', en: 'bus stop' },
          { ko: '길', en: 'road, way' }, { ko: '건너다', en: 'to cross' }, { ko: '똑바로', en: 'straight ahead' }, { ko: '횡단보도', en: 'pedestrian crossing' },
        ] },
        K.ex([['명동역에서 내리세요.', 'Get off at Myeongdong Station.'], ['2호선으로 갈아타세요.', 'Change to Line 2.'], ['똑바로 가서 오른쪽으로 가세요.', 'Go straight, then turn right.'], ['여기서 얼마나 걸려요?', 'How long does it take from here?']]),
      ] },
      { title: 'Shopping', blocks: [
        { t: 'words', items: [
          { ko: '신발', en: 'shoes' }, { ko: '모자', en: 'hat, cap' }, { ko: '치마', en: 'skirt' }, { ko: '바지', en: 'trousers' },
          { ko: '빨간색', en: 'red (colour)' }, { ko: '파란색', en: 'blue (colour)' }, { ko: '검은색', en: 'black (colour)' }, { ko: '흰색', en: 'white (colour)' },
          { ko: '사이즈', en: 'size' }, { ko: '교환', en: 'exchange' }, { ko: '환불', en: 'refund' }, { ko: '깎다', en: 'to cut; to give a discount' },
        ] },
        K.ex([['다른 색깔 있어요?', 'Do you have another colour?'], ['좀 깎아 주세요.', 'Could you give me a discount?'], ['이거 교환할 수 있어요?', 'Can I exchange this?'], ['카드로 계산할게요.', 'I’ll pay by card.']]),
      ] },
    ] },
    { id: 'c20l4', title: 'Health, hobbies, feelings', ko: '건강 · 취미 · 기분', pages: [
      { title: 'At the doctor’s', blocks: [
        { t: 'words', items: [
          { ko: '머리', en: 'head' }, { ko: '목', en: 'throat, neck' }, { ko: '다리', en: 'leg' }, { ko: '감기', en: 'a cold' },
          { ko: '약', en: 'medicine' }, { ko: '열', en: 'fever; ten' }, { ko: '기침', en: 'cough' }, { ko: '건강', en: 'health' },
        ] },
        K.ex([['어디가 아프세요?', 'Where does it hurt?'], ['머리가 아파요.', 'I have a headache.'], ['감기에 걸렸어요.', 'I’ve caught a cold.'], ['열이 나요.', 'I have a fever.'], ['이 약을 하루에 세 번 드세요.', 'Take this medicine three times a day.']]),
      ] },
      { title: 'Hobbies and feelings', blocks: [
        { t: 'words', items: [
          { ko: '취미', en: 'hobby' }, { ko: '축구', en: 'football' }, { ko: '노래하다', en: 'to sing' }, { ko: '춤', en: 'dance' },
          { ko: '그림', en: 'picture, painting' }, { ko: '사진', en: 'photo' }, { ko: '기분', en: 'mood, feeling' }, { ko: '행복하다', en: 'to be happy' },
          { ko: '심심하다', en: 'to be bored' }, { ko: '걱정', en: 'worry' }, { ko: '기쁘다', en: 'to be glad' }, { ko: '슬프다', en: 'to be sad' },
        ] },
        K.ex([['취미가 뭐예요?', 'What’s your hobby?'], ['제 취미는 사진을 찍는 거예요.', 'My hobby is taking photos.'], ['기분이 좋아요.', 'I’m in a good mood.'], ['걱정하지 마세요.', 'Don’t worry.']]),
        { t: 'tip', html: 'Verb + [[는 거]] turns an action into a noun (“…ing”): [[요리하는 거]] cooking, [[책 읽는 거]] reading books.' },
      ] },
    ] },
    { id: 'c20l5', title: 'Set phrases', ko: '인사말', pages: [
      { title: 'Phrases for every occasion', blocks: [
        K.ex([['오랜만이에요.', 'Long time no see.'], ['잘 지냈어요?', 'How have you been?'], ['실례합니다.', 'Excuse me (interrupting, passing).'], ['축하합니다!', 'Congratulations!'], ['생일 축하해요!', 'Happy birthday!'], ['새해 복 많이 받으세요!', 'Happy New Year! (lit. “receive lots of luck in the new year”)'], ['수고하셨습니다.', 'Thank you for your hard work.'], ['아니에요.', 'Not at all. / You’re welcome.'], ['주말 잘 보내세요.', 'Have a nice weekend.'], ['다음에 또 오세요.', 'Please come again.']]),
      ] },
    ] },
    { id: 'c20l6', title: 'The TOPIK I exam', ko: '한국어능력시험 I', pages: [
      { title: 'What’s in the exam', blocks: [
        { t: 'table', head: ['Section', 'questions', 'time', 'points'], rows: [
          ['듣기 Listening', '30 (1–30)', '40 minutes', '100'], ['읽기 Reading', '40 (31–70)', '60 minutes', '100'], ['Total', '70', '100 minutes', '200'],
        ] },
        { t: 'table', head: ['Score', 'result'], rows: [ ['80–139', 'Level 1 (1급)'], ['140–200', 'Level 2 (2급) ≈ A2'], ['below 80', 'no level'] ] },
        { t: 'p', html: 'All questions are multiple choice with four answers (①②③④). There is no writing or speaking in TOPIK I.' },
      ] },
      { title: 'Typical question types', blocks: [
        { t: 'table', head: ['Type', 'what to do'], rows: [
          ['Listening: pick the reply', 'Choose the natural answer to a question (e.g. 네/아니요 + correct form).'],
          ['Listening: where are they?', 'Decide the place (bank, hospital, post office…).'],
          ['Topic questions', '“What are they talking about?” — family, weather, hobby, shopping, time, plans…'],
          ['Picture questions', 'Pick the picture that matches the conversation.'],
          ['Reading: fill the blank', 'Choose the right word or particle.'],
          ['Notices and signs', 'Read a sign, ad, invitation or text message and pick what’s true.'],
          ['Sentence order', 'Put sentences (가)(나)(다)(라) in the right order.'],
          ['Main idea', 'Choose the writer’s main point.'],
        ] },
        { t: 'tip', html: 'Practise with real past papers in <b>Exam → TOPIK I practice</b> in this app. The vocabulary in chapters 6–20 covers the main topics of TOPIK I. Keep adding words from the Daily review!' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c20', [['봄','spring'],['여름','summer'],['가을','autumn'],['겨울','winter'],['계절','season'],['맑다','to be clear, sunny'],['흐리다','to be cloudy'],['시원하다','to be cool'],['눈','snow; eye'],['바람','wind'],['불다','to blow'],
      ['김치찌개','kimchi stew'],['된장찌개','soybean paste stew'],['라면','ramyeon'],['냉면','cold noodles'],['생선','fish (food)'],['계란','egg'],['채소','vegetables'],['딸기','strawberry'],['수박','watermelon'],['달다','to be sweet'],['짜다','to be salty'],['메뉴','menu'],['숟가락','spoon'],['젓가락','chopsticks'],['계산','paying the bill'],
      ['타다','to get on, take (transport)'],['내리다','to get off'],['갈아타다','to change (lines)'],['정류장','bus stop'],['길','road, way'],['건너다','to cross'],['똑바로','straight ahead'],['횡단보도','pedestrian crossing'],
      ['신발','shoes'],['빨간색','red'],['파란색','blue'],['검은색','black'],['흰색','white'],['교환','exchange'],['환불','refund'],['깎다','to give a discount'],
      ['목','throat, neck'],['다리','leg'],['감기','a cold'],['약','medicine'],['기침','cough'],['건강','health'],['취미','hobby'],['축구','football'],['춤','dance'],['그림','picture, painting'],['기분','mood'],['행복하다','to be happy'],['심심하다','to be bored'],['걱정','worry'],['기쁘다','to be glad'],['슬프다','to be sad']]),
    ...K.phrases('c20', [['오늘 날씨가 어때요?','How’s the weather today?'],['비가 와요.','It’s raining.'],['잘 먹겠습니다!','Thank you for the food! (before eating)'],['계산해 주세요.','The bill, please.'],['2호선으로 갈아타세요.','Change to Line 2.'],['다른 색깔 있어요?','Do you have another colour?'],['감기에 걸렸어요.','I’ve caught a cold.'],['머리가 아파요.','I have a headache.'],['취미가 뭐예요?','What’s your hobby?'],['오랜만이에요.','Long time no see.'],['생일 축하해요!','Happy birthday!'],['새해 복 많이 받으세요!','Happy New Year!'],['실례합니다.','Excuse me.'],['걱정하지 마세요.','Don’t worry.']]),
    ...K.fills('c20', [
      ['비가 __.', '와요', ['해요', '불어요'], 'It’s raining.', 'Rain and snow “come”: 비가 와요, 눈이 와요.'],
      ['바람이 많이 __.', '불어요', ['와요', '내려요'], 'It’s very windy.', 'Wind “blows”: 바람이 불다.'],
      ['감기에 __.', '걸렸어요', ['먹었어요', '했어요'], 'I’ve caught a cold.', '감기에 걸리다 = catch a cold.'],
      ['열이 __.', '나요', ['와요', '걸려요'], 'I have a fever.', '열이 나다.'],
      ['다음 역에서 __. (get off)', '내리세요', ['타세요', '갈아타세요'], 'Get off at the next station.', '내리다 = get off.'],
      ['이 약을 하루에 세 번 __. (honorific: take)', '드세요', ['주무세요', '계세요'], 'Take this medicine three times a day.', 'Taking medicine uses 먹다 → 드시다.'],
      ['제 취미는 요리하는 __예요.', '거', ['것이', '게'], 'My hobby is cooking.', 'Verb + 는 거 = …ing.'],
      ['생일 __!', '축하해요', ['감사해요', '미안해요'], 'Happy birthday!', '축하하다 = congratulate.'],
    ]),
  ],
  quizzes: [
    { id: 'q20-1', q: 'You say this BEFORE eating:', options: ['잘 먹겠습니다', '잘 먹었습니다', '맛있게 드세요'], answer: 0, explain: '잘 먹겠습니다 before, 잘 먹었습니다 after. 맛있게 드세요 is what the host/staff says.' },
    { id: 'q20-2', q: 'TOPIK I level 2 needs at least…', options: ['140 / 200', '80 / 200', '100 / 200'], answer: 0, explain: '80 = level 1, 140 = level 2.' },
    { id: 'q20-3', q: '갈아타다 means…', options: ['to change (trains, lines)', 'to get off', 'to cross'], answer: 0, explain: '갈아타다 = transfer.' },
    { id: 'q20-4', q: 'How long is the TOPIK I reading section?', options: ['60 minutes', '40 minutes', '100 minutes'], answer: 0, explain: 'Listening 40 min, reading 60 min.' },
    { id: 'q20-5', q: '오랜만이에요 means…', options: ['Long time no see', 'See you later', 'Nice to meet you'], answer: 0, explain: '오랜만 = after a long time.' },
  ],
},
);
})();
