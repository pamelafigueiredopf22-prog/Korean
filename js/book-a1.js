/* Chapters 6–10: the core of A1 / TOPIK I level 1 */
(function () {
const K = window.KIT;

window.BOOK.push(
// =============================================================================
{
  id: 'c6', n: 6, title: 'Basic sentences', ko: '기본 문장',
  blurb: 'This is…, I am…, I’m not… — and the markers 은/는 and 이/가.',
  lessons: [
    { id: 'c6l1', title: 'This, that, what?', ko: '이거 뭐예요?', pages: [
      { title: 'This, that, that over there', blocks: [
        { t: 'p', html: 'Korean points at things in three ways:' },
        { t: 'table', head: ['', 'meaning', 'example'], rows: [
          ['이', 'this (near me)', '[[이 책]] this book'],
          ['그', 'that (near you, or something already mentioned)', '[[그 책]] that book'],
          ['저', 'that over there (far from both of us)', '[[저 책]] that book over there'],
        ] },
        { t: 'p', html: 'Add [[것]] (thing) to get “this one / that one”: [[이것]], [[그것]], [[저것]]. In speech these are shortened to [[이거]], [[그거]], [[저거]].' },
      ] },
      { title: 'What is this?', blocks: [
        K.ex([['이게 뭐예요?', 'What is this?'], ['그게 뭐예요?', 'What is that (near you)?'], ['저게 뭐예요?', 'What is that over there?'], ['이거 책이에요.', 'This is a book.'], ['저 사람은 누구예요?', 'Who is that person over there?'], ['제 친구예요.', 'It’s my friend.']]),
        { t: 'tip', html: '[[이게]] is short for 이것이 (this + subject marker). [[제]] means “my” (polite), and [[누구]] means “who”.' },
        { t: 'p', html: 'Remember from chapter 5: noun + <b>이에요</b> after a consonant, <b>예요</b> after a vowel.' },
      ] },
      { title: 'Words: people and things', blocks: [
        { t: 'words', items: [
          { ko: '학생', en: 'student' }, { ko: '선생님', en: 'teacher' }, { ko: '의사', en: 'doctor' }, { ko: '간호사', en: 'nurse' },
          { ko: '회사원', en: 'office worker' }, { ko: '가수', en: 'singer' }, { ko: '배우', en: 'actor' }, { ko: '경찰', en: 'police officer' },
          { ko: '요리사', en: 'cook, chef' }, { ko: '친구', en: 'friend' }, { ko: '남자', en: 'man' }, { ko: '여자', en: 'woman' },
          { ko: '가방', en: 'bag' }, { ko: '우산', en: 'umbrella' }, { ko: '휴대폰', en: 'mobile phone' }, { ko: '컴퓨터', en: 'computer' },
          { ko: '연필', en: 'pencil' }, { ko: '볼펜', en: 'ballpoint pen' }, { ko: '공책', en: 'notebook' }, { ko: '책상', en: 'desk' },
          { ko: '안경', en: 'glasses' }, { ko: '지갑', en: 'wallet' }, { ko: '열쇠', en: 'key' }, { ko: '사진', en: 'photo' },
        ] },
      ] },
    ] },
    { id: 'c6l2', title: 'The topic marker 은/는', ko: '은/는', pages: [
      { title: '“As for …”', blocks: [
        { t: 'p', html: 'Korean marks the <b>topic</b> of a sentence (what you’re talking about) with a small word after the noun:' },
        { t: 'table', head: ['Noun ends in…', 'add', 'example'], rows: [
          ['a consonant', '은', '[[선생님은]] as for the teacher'],
          ['a vowel', '는', '[[저는]] as for me'],
        ] },
        K.ex([['저는 학생이에요.', 'I’m a student.'], ['이 사람은 제 친구예요.', 'This person is my friend.'], ['민수는 회사원이에요.', 'Minsu is an office worker.']]),
      ] },
      { title: 'Contrast', blocks: [
        { t: 'p', html: '은/는 also shows <b>contrast</b>: “I … but my friend …”.' },
        K.ex([['저는 학생이에요. 친구는 의사예요.', 'I’m a student. My friend (on the other hand) is a doctor.']]),
        { t: 'check', q: 'Which is correct?', options: ['선생님은', '선생님는'], answer: 0, explain: '님 ends in a consonant (ㅁ) → 은.' },
      ] },
    ] },
    { id: 'c6l3', title: 'The subject marker 이/가 and “not”', ko: '이/가 아니에요', pages: [
      { title: 'The subject marker 이/가', blocks: [
        { t: 'table', head: ['Noun ends in…', 'add', 'example'], rows: [
          ['a consonant', '이', '[[이름이]]'],
          ['a vowel', '가', '[[친구가]]'],
        ] },
        { t: 'p', html: 'For beginners, a good rule of thumb:' },
        { t: 'table', head: ['Use 이/가…', 'example'], rows: [
          ['with question words (who? what?)', '[[누가 학생이에요?]] Who is a student?'],
          ['to answer those questions', '[[민수가 학생이에요.]] Minsu is (the student).'],
          ['with 아니다 (to not be)', '[[의사가 아니에요.]] I’m not a doctor.'],
          ['with 있다 / 없다 (next chapter)', '[[시간이 있어요.]] I have time.'],
        ] },
        { t: 'tip', html: 'Three special forms: 저 + 가 → [[제가]] (I), 나 + 가 → [[내가]] (I, casual), 누구 + 가 → [[누가]] (who).' },
      ] },
      { title: 'I’m not …', blocks: [
        { t: 'p', html: 'To say “is not”, use noun + <b>이/가 아니에요</b>:' },
        K.ex([['저는 의사가 아니에요.', 'I’m not a doctor.'], ['이건 커피가 아니에요. 차예요.', 'This isn’t coffee. It’s tea.'], ['그 사람은 학생이 아니에요.', 'That person isn’t a student.']]),
        { t: 'tip', html: '[[이건]] = 이것은 (as for this). [[아니요]] (“no”) and [[아니에요]] (“is not”) look alike — don’t mix them up!' },
        { t: 'check', q: '“I’m not a singer.”', options: ['저는 가수가 아니에요.', '저는 가수이 아니에요.', '저는 가수를 아니에요.'], answer: 0, explain: '가수 ends in a vowel → 가, then 아니에요.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c6', [['학생','student'],['선생님','teacher'],['의사','doctor'],['간호사','nurse'],['회사원','office worker'],['가수','singer'],['배우','actor'],['경찰','police officer'],['요리사','cook, chef'],['친구','friend'],['남자','man'],['여자','woman'],['가방','bag'],['우산','umbrella'],['휴대폰','mobile phone'],['컴퓨터','computer'],['연필','pencil'],['볼펜','ballpoint pen'],['공책','notebook'],['책상','desk'],['안경','glasses'],['지갑','wallet'],['열쇠','key'],['사진','photo'],['이름','name'],['나라','country'],['누구','who'],['뭐','what']]),
    ...K.phrases('c6', [['이게 뭐예요?','What is this?'],['저 사람은 누구예요?','Who is that person over there?'],['제 친구예요.','It’s my friend.'],['저는 의사가 아니에요.','I’m not a doctor.'],['이건 커피가 아니에요.','This isn’t coffee.'],['누가 학생이에요?','Who is a student?']]),
    ...K.fills('c6', [
      ['저__ 학생이에요.', '는', ['은', '이'], 'I’m a student.', '저 ends in a vowel → 는.'],
      ['선생님__ 한국 사람이에요.', '은', ['는', '가'], 'The teacher is Korean.', '님 ends in a consonant → 은.'],
      ['저는 의사__ 아니에요.', '가', ['이', '를'], 'I’m not a doctor.', '의사 ends in a vowel → 가. 아니다 takes 이/가.'],
      ['이건 커피__ 아니에요.', '가', ['이', '을'], 'This isn’t coffee.', '커피 ends in a vowel → 가.'],
      ['그 사람은 학생__ 아니에요.', '이', ['가', '을'], 'That person isn’t a student.', '학생 ends in a consonant → 이.'],
      ['이게 제 가방__.', '이에요', ['예요', '이요'], 'This is my bag.', '가방 ends in a consonant → 이에요.'],
      ['저는 가수__.', '예요', ['이에요', '이요'], 'I’m a singer.', '가수 ends in a vowel → 예요.'],
      ['이게 뭐__?', '예요', ['이에요', '이요'], 'What is this?', '뭐 ends in a vowel → 예요.'],
      ['__ 학생이에요?', '누가', ['누구가', '누구를'], 'Who is a student?', '누구 + 가 becomes 누가.'],
      ['__ 한국 사람이에요.', '제가', ['저가', '제는'], 'I’m the one who’s Korean.', '저 + 가 becomes 제가.'],
      ['이 사람__ 누구예요?', '은', ['는', '를'], 'Who is this person?', '사람 ends in a consonant → 은.'],
    ]),
  ],
  quizzes: [
    { id: 'q6-1', q: '저 책 means…', options: ['that book over there', 'my book', 'this book'], answer: 0, explain: '이 = this, 그 = that (near you), 저 = that over there. (“My book” is 제 책.)' },
    { id: 'q6-2', q: '이게 뭐예요? means…', options: ['What is this?', 'Who is this?', 'Where is this?'], answer: 0, explain: '이게 = this (subject), 뭐 = what.' },
    { id: 'q6-3', q: '저 + 이/가 becomes…', options: ['제가', '저가', '저이'], answer: 0, explain: '저 + 가 → 제가.' },
    { id: 'q6-4', q: '“I’m not a student.”', options: ['저는 학생이 아니에요.', '저는 학생이 없어요.', '저는 학생을 아니에요.'], answer: 0, explain: 'Noun + 이/가 아니에요 = “is not”. 없어요 means “there isn’t / I don’t have”.' },
    { id: 'q6-5', q: 'Which marker shows contrast (“I…, but my friend…”)?', options: ['은/는', '이/가', '을/를'], answer: 0, explain: '은/는 marks the topic and contrast.' },
  ],
},
// =============================================================================
{
  id: 'c7', n: 7, title: 'Places, people and things', ko: '있어요 / 없어요',
  blurb: 'There is / I have, where things are, and family words.',
  lessons: [
    { id: 'c7l1', title: 'There is / I have', ko: '있어요', pages: [
      { title: '있어요 and 없어요', blocks: [
        { t: 'p', html: '[[있어요]] means both “there is” and “I have”. Its opposite is [[없어요]] (“there isn’t / I don’t have”). The thing takes <b>이/가</b>:' },
        K.ex([['시간이 있어요?', 'Do you have time?'], ['네, 있어요.', 'Yes, I do.'], ['돈이 없어요.', 'I have no money.'], ['동생이 있어요?', 'Do you have a younger brother or sister?'], ['아니요, 없어요.', 'No, I don’t.']]),
        { t: 'tip', html: 'Many useful adjectives are built from these: [[재미있어요]] it’s fun / [[재미없어요]] it’s boring; [[맛있어요]] it’s tasty / [[맛없어요]] it’s not tasty.' },
      ] },
      { title: 'Family', blocks: [
        { t: 'p', html: 'Korean family words depend on <b>who is speaking</b>. Older siblings have different words for male and female speakers:' },
        { t: 'table', head: ['', 'said by a man', 'said by a woman'], rows: [
          ['older brother', '[[형]]', '[[오빠]]'],
          ['older sister', '[[누나]]', '[[언니]]'],
        ] },
        { t: 'words', items: [
          { ko: '가족', en: 'family' }, { ko: '아버지', en: 'father' }, { ko: '어머니', en: 'mother' }, { ko: '부모님', en: 'parents' },
          { ko: '동생', en: 'younger sibling' }, { ko: '남동생', en: 'younger brother' }, { ko: '여동생', en: 'younger sister' },
          { ko: '할아버지', en: 'grandfather' }, { ko: '할머니', en: 'grandmother' }, { ko: '남편', en: 'husband' }, { ko: '아내', en: 'wife' },
          { ko: '아들', en: 'son' }, { ko: '딸', en: 'daughter' },
        ] },
        { t: 'tip', html: '[[아빠]] and [[엄마]] are the everyday words for dad and mum. [[아버지]] and [[어머니]] are more formal.' },
      ] },
    ] },
    { id: 'c7l2', title: 'Where is it?', ko: '어디에 있어요?', pages: [
      { title: 'Here, there, over there', blocks: [
        { t: 'p', html: 'Same pattern as 이/그/저: [[여기]] here, [[거기]] there (near you), [[저기]] over there. [[어디]] means “where?”.' },
        { t: 'p', html: 'To say <b>where something is</b>, use place + <b>에</b> + 있어요:' },
        K.ex([['화장실이 어디에 있어요?', 'Where is the toilet?'], ['저기에 있어요.', 'It’s over there.'], ['민수 씨는 지금 집에 있어요.', 'Minsu is at home now.'], ['은행이 어디예요?', 'Where is the bank? (short form)']]),
      ] },
      { title: 'Places in town', blocks: [
        { t: 'words', items: [
          { ko: '학교', en: 'school' }, { ko: '집', en: 'house, home' }, { ko: '회사', en: 'company, office' }, { ko: '식당', en: 'restaurant' },
          { ko: '은행', en: 'bank' }, { ko: '병원', en: 'hospital, clinic' }, { ko: '약국', en: 'pharmacy' }, { ko: '우체국', en: 'post office' },
          { ko: '도서관', en: 'library' }, { ko: '시장', en: 'market' }, { ko: '백화점', en: 'department store' }, { ko: '편의점', en: 'convenience store' },
          { ko: '공원', en: 'park' }, { ko: '화장실', en: 'toilet, bathroom' }, { ko: '카페', en: 'café' }, { ko: '역', en: 'station' },
          { ko: '공항', en: 'airport' }, { ko: '영화관', en: 'cinema' }, { ko: '서점', en: 'bookshop' }, { ko: '빵집', en: 'bakery' },
          { ko: '교실', en: 'classroom' }, { ko: '방', en: 'room' }, { ko: '호텔', en: 'hotel' }, { ko: '가게', en: 'shop' },
        ] },
      ] },
    ] },
    { id: 'c7l3', title: 'On, under, next to', ko: '위, 아래, 옆', pages: [
      { title: 'Position words', blocks: [
        { t: 'p', html: 'Position words come <b>after</b> the noun: “the desk’s top” = [[책상 위]] (on the desk). Then add 에.' },
        { t: 'words', items: [
          { ko: '위', en: 'on, above' }, { ko: '아래', en: 'below, under' }, { ko: '밑', en: 'under, beneath' }, { ko: '앞', en: 'in front of' },
          { ko: '뒤', en: 'behind' }, { ko: '옆', en: 'next to' }, { ko: '안', en: 'inside' }, { ko: '밖', en: 'outside' },
          { ko: '사이', en: 'between' }, { ko: '오른쪽', en: 'right side' }, { ko: '왼쪽', en: 'left side' },
        ] },
        K.ex([['책이 책상 위에 있어요.', 'The book is on the desk.'], ['고양이가 의자 밑에 있어요.', 'The cat is under the chair.'], ['은행은 우체국 옆에 있어요.', 'The bank is next to the post office.'], ['약국은 병원하고 은행 사이에 있어요.', 'The pharmacy is between the hospital and the bank.']]),
        { t: 'tip', html: '[[하고]] means “and” between nouns. More on that in chapter 15.' },
        { t: 'check', q: '“The bag is under the desk.”', options: ['가방이 책상 밑에 있어요.', '가방이 밑 책상에 있어요.', '책상이 가방 밑에 있어요.'], answer: 0, explain: 'Noun + position word + 에: 책상 밑에 (under the desk).' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c7', [['가족','family'],['아버지','father'],['어머니','mother'],['부모님','parents'],['형','older brother (said by a man)'],['오빠','older brother (said by a woman)'],['누나','older sister (said by a man)'],['언니','older sister (said by a woman)'],['동생','younger sibling'],['남동생','younger brother'],['여동생','younger sister'],['할아버지','grandfather'],['할머니','grandmother'],['남편','husband'],['아내','wife'],['아들','son'],
      ['학교','school'],['회사','company, office'],['식당','restaurant'],['은행','bank'],['병원','hospital, clinic'],['약국','pharmacy'],['우체국','post office'],['도서관','library'],['시장','market'],['백화점','department store'],['편의점','convenience store'],['공원','park'],['화장실','toilet, bathroom'],['역','station'],['공항','airport'],['영화관','cinema'],['서점','bookshop'],['빵집','bakery'],['교실','classroom'],
      ['위','on, above'],['아래','below, under'],['밑','under, beneath'],['뒤','behind'],['옆','next to'],['안','inside'],['사이','between'],['오른쪽','right side'],['왼쪽','left side'],['여기','here'],['거기','there (near you)'],['저기','over there'],['어디','where'],['돈','money'],['시간','time'],['고양이','cat'],['강아지','puppy, dog']]),
    ...K.phrases('c7', [['시간이 있어요?','Do you have time?'],['돈이 없어요.','I have no money.'],['화장실이 어디에 있어요?','Where is the toilet?'],['책이 책상 위에 있어요.','The book is on the desk.'],['은행은 우체국 옆에 있어요.','The bank is next to the post office.'],['동생이 있어요?','Do you have a younger sibling?']]),
    ...K.fills('c7', [
      ['시간__ 있어요?', '이', ['가', '을'], 'Do you have time?', '있다 takes 이/가. 시간 ends in a consonant → 이.'],
      ['돈__ 없어요.', '이', ['가', '를'], 'I have no money.', '돈 ends in a consonant → 이.'],
      ['동생__ 있어요.', '이', ['가', '을'], 'I have a younger sibling.', '동생 ends in ㅇ (a consonant) → 이.'],
      ['언니__ 있어요?', '가', ['이', '를'], 'Do you have an older sister?', '언니 ends in a vowel → 가.'],
      ['화장실이 어디__ 있어요?', '에', ['에서', '을'], 'Where is the toilet?', 'Where something IS → 에.'],
      ['책이 가방 안__ 있어요.', '에', ['에서', '이'], 'The book is in the bag.', 'Location of existence → 에.'],
      ['고양이가 침대 __에 있어요.', '밑', ['위', '옆'], 'The cat is UNDER the bed.', '밑 = under.'],
      ['은행은 병원 __에 있어요.', '옆', ['위', '안'], 'The bank is NEXT TO the hospital.', '옆 = next to.'],
      ['우리 집에는 강아지__ 없어요.', '가', ['이', '를'], 'There’s no dog at our house.', '강아지 ends in a vowel → 가.'],
      ['__ 어디예요?', '여기는', ['여기를', '여기에서'], 'Where is this (place)?', '여기 + topic 는.'],
    ]),
  ],
  quizzes: [
    { id: 'q7-1', q: 'A man talks about his older brother. He says…', options: ['형', '오빠', '누나'], answer: 0, explain: 'Men say 형 (older brother) and 누나 (older sister). Women say 오빠 and 언니.' },
    { id: 'q7-2', q: 'A woman talks about her older sister. She says…', options: ['언니', '누나', '여동생'], answer: 0, explain: '언니 = older sister, said by a woman.' },
    { id: 'q7-3', q: '“Over there” (far from both of you) is…', options: ['저기', '거기', '여기'], answer: 0, explain: '여기 here, 거기 there (near you), 저기 over there.' },
    { id: 'q7-4', q: '없어요 means…', options: ['there isn’t / I don’t have', 'it isn’t (a thing)', 'I don’t know'], answer: 0, explain: '“It isn’t (a thing)” is 아니에요; “I don’t know” is 몰라요.' },
    { id: 'q7-5', q: '“The cat is next to the chair.”', options: ['고양이가 의자 옆에 있어요.', '고양이가 옆 의자에 있어요.', '의자가 고양이 옆에 있어요.'], answer: 0, explain: 'Noun + position + 에: 의자 옆에.' },
    { id: 'q7-6', q: '재미있어요 means…', options: ['It’s fun', 'It’s tasty', 'I have time'], answer: 0, explain: '재미 = fun, 재미있다 = to be fun. 맛있다 = to be tasty.' },
  ],
},
// =============================================================================
{
  id: 'c8', n: 8, title: 'Verbs: the present tense', ko: '-아요/어요',
  blurb: 'Conjugating verbs and adjectives, plus 을/를, 에 and 에서.',
  verbs: K.verbs([
    ['가다','to go'],['오다','to come'],['먹다','to eat'],['마시다','to drink'],['보다','to see, to watch'],['읽다','to read'],['자다','to sleep'],
    ['일어나다','to get up'],['만나다','to meet'],['사다','to buy'],['배우다','to learn'],['가르치다','to teach'],['일하다','to work'],['공부하다','to study'],
    ['운동하다','to exercise'],['좋아하다','to like'],['쉬다','to rest'],['앉다','to sit'],['기다리다','to wait'],['주다','to give'],['받다','to receive'],
    ['입다','to wear (clothes)'],['씻다','to wash'],['타다','to ride, to take (transport)'],['놀다','to play, to hang out'],['살다','to live'],['만들다','to make'],
    ['알다','to know'],['좋다','to be good','reg',{adj:1}],['많다','to be many, a lot','reg',{adj:1}],['작다','to be small','reg',{adj:1}],
    ['싸다','to be cheap','reg',{adj:1}],['비싸다','to be expensive','reg',{adj:1}],['재미있다','to be fun','reg',{adj:1}],['맛있다','to be tasty','reg',{adj:1}],['괜찮다','to be okay','reg',{adj:1}],
  ]),
  drills: ['present'],
  lessons: [
    { id: 'c8l1', title: 'Verbs and adjectives', ko: '동사와 형용사', pages: [
      { title: 'The dictionary form', blocks: [
        { t: 'p', html: 'Every verb in the dictionary ends in <b>다</b>: [[가다]] to go, [[먹다]] to eat. Remove 다 and you get the <b>stem</b>: 가-, 먹-. Endings are added to the stem.' },
        { t: 'p', html: 'Korean adjectives work exactly like verbs: [[좋다]] means “to be good”, so [[좋아요]] = “(it) is good”. You don’t need a separate word for “is”.' },
        { t: 'tip', html: 'The subject is often left out when it’s obvious: [[가요]] can mean “I go”, “you go”, “she goes”… Context and intonation do the work ([[가요?]] = “are you going?”).' },
      ] },
    ] },
    { id: 'c8l2', title: 'The polite present -아요/어요', ko: '-아요/어요', pages: [
      { title: 'The rule', blocks: [
        { t: 'p', html: 'Look at the <b>last vowel of the stem</b>:' },
        { t: 'table', head: ['Last vowel', 'add', 'examples'], rows: [
          ['ㅏ or ㅗ', '-아요', '[[앉아요]] (앉다), [[좋아요]] (좋다), [[살아요]] (살다)'],
          ['anything else', '-어요', '[[먹어요]] (먹다), [[읽어요]] (읽다), [[있어요]] (있다)'],
          ['하다', '→ 해요', '[[공부해요]] (공부하다), [[일해요]] (일하다)'],
        ] },
      ] },
      { title: 'Vowels merge', blocks: [
        { t: 'p', html: 'When the stem ends in a vowel, the vowels merge:' },
        { t: 'table', head: ['Stem ends in', 'becomes', 'example'], rows: [
          ['ㅏ ㅓ ㅕ ㅐ ㅔ', 'just add 요', '[[가요]], [[서요]], [[보내요]]'],
          ['ㅗ + 아', 'ㅘ', '[[봐요]] (보다), [[와요]] (오다)'],
          ['ㅜ + 어', 'ㅝ', '[[줘요]] (주다), [[배워요]] (배우다)'],
          ['ㅣ + 어', 'ㅕ', '[[마셔요]] (마시다), [[기다려요]] (기다리다)'],
          ['ㅚ + 어', 'ㅙ', '[[돼요]] (되다)'],
        ] },
        { t: 'conjtable', forms: ['present'], verbs: ['가다', '오다', '먹다', '마시다', '보다', '배우다', '공부하다', '앉다', '읽다', '쉬다'] },
        { t: 'check', q: '마시다 (to drink) →', options: ['마셔요', '마시어요요', '마사요'], answer: 0, explain: 'ㅣ + 어 merges into ㅕ: 마셔요.' },
      ] },
    ] },
    { id: 'c8l3', title: 'Objects and places: 을/를, 에, 에서', ko: '을/를 · 에 · 에서', pages: [
      { title: 'The object marker 을/를', blocks: [
        { t: 'p', html: 'Korean word order is <b>Subject – Object – Verb</b>. The verb always comes last. The object takes <b>을</b> (after a consonant) or <b>를</b> (after a vowel):' },
        K.ex([['저는 빵을 먹어요.', 'I eat bread.'], ['커피를 마셔요.', 'I drink coffee.'], ['민수 씨는 한국어를 배워요.', 'Minsu learns Korean.'], ['뭐 해요?', 'What are you doing? (뭐를 → 뭐; 하다 → 해요)']]),
      ] },
      { title: '에 (to) and 에서 (at)', blocks: [
        { t: 'table', head: ['Particle', 'use', 'example'], rows: [
          ['에', 'going TO a place (가다, 오다)', '[[학교에 가요.]] I go to school.'],
          ['에', 'where something IS (있다, 없다)', '[[집에 있어요.]] I’m at home.'],
          ['에서', 'where an ACTION happens', '[[도서관에서 공부해요.]] I study at the library.'],
        ] },
        K.ex([['식당에서 밥을 먹어요.', 'I eat at a restaurant.'], ['카페에서 친구를 만나요.', 'I meet a friend at a café.'], ['주말에 공원에 가요.', 'I go to the park on the weekend.']]),
        { t: 'check', q: '“I read a book at the café.”', options: ['카페에서 책을 읽어요.', '카페에 책을 읽어요.', '카페를 책에서 읽어요.'], answer: 0, explain: 'Reading is an action → 에서.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c8', [['밥','rice, meal'],['빵','bread'],['우유','milk'],['물','water'],['커피','coffee'],['차','tea / car'],['영화','movie'],['음악','music'],['책','book'],['한국어','the Korean language'],['영어','English'],['운동','exercise, sport'],['주말','weekend'],['아침','morning, breakfast'],['점심','lunch, midday'],['저녁','evening, dinner']]),
    ...K.phrases('c8', [['저는 빵을 먹어요.','I eat bread.'],['커피를 마셔요.','I drink coffee.'],['도서관에서 공부해요.','I study at the library.'],['학교에 가요.','I go to school.'],['뭐 해요?','What are you doing?'],['카페에서 친구를 만나요.','I meet a friend at a café.']]),
    ...K.fills('c8', [
      ['저는 빵__ 먹어요.', '을', ['를', '이'], 'I eat bread.', '빵 ends in ㅇ → 을.'],
      ['커피__ 마셔요.', '를', ['을', '가'], 'I drink coffee.', '커피 ends in a vowel → 를.'],
      ['학교__ 가요.', '에', ['을', '이'], 'I go to school.', 'Going to a place → 에.'],
      ['도서관__ 공부해요.', '에서', ['에', '을'], 'I study at the library.', 'Studying is an action → 에서.'],
      ['식당__ 밥을 먹어요.', '에서', ['에', '이'], 'I eat at a restaurant.', 'Eating is an action → 에서.'],
      ['주말에 뭐 __? (하다)', '해요', ['하요', '하어요'], 'What do you do on the weekend?', '하다 → 해요.'],
      ['한국어를 __. (배우다)', '배워요', ['배우요', '배와요'], 'I learn Korean.', 'ㅜ + 어 → ㅝ: 배워요.'],
      ['우유를 __. (마시다)', '마셔요', ['마시요', '마사요'], 'I drink milk.', 'ㅣ + 어 → ㅕ: 마셔요.'],
      ['영화를 __. (보다)', '봐요', ['보어요', '버요'], 'I watch a movie.', 'ㅗ + 아 → ㅘ: 봐요.'],
      ['의자에 __. (앉다)', '앉아요', ['앉어요', '앉요'], 'I sit on the chair.', 'Last vowel ㅏ → 아요.'],
      ['이 가방은 __. (비싸다)', '비싸요', ['비싸어요', '비써요'], 'This bag is expensive.', '싸 ends in ㅏ → just add 요.'],
    ]),
  ],
  quizzes: [
    { id: 'q8-1', q: 'The stem of 먹다 is…', options: ['먹-', '먹다-', '머-'], answer: 0, explain: 'Remove 다: 먹-.' },
    { id: 'q8-2', q: 'Korean word order is usually…', options: ['Subject – Object – Verb', 'Subject – Verb – Object', 'Verb – Subject – Object'], answer: 0, explain: 'The verb comes at the end: 저는 밥을 먹어요.' },
    { id: 'q8-3', q: '“I’m at home” (location) uses…', options: ['집에 있어요', '집에서 있어요', '집을 있어요'], answer: 0, explain: '있다 uses 에.' },
    { id: 'q8-4', q: '좋아요 literally means…', options: ['(it) is good', 'I like', 'good + is'], answer: 0, explain: '좋다 is an adjective, “to be good”. “I like it” is 좋아해요.' },
    { id: 'q8-5', q: 'Which ending for 읽다 (to read)?', options: ['읽어요', '읽아요', '읽요'], answer: 0, explain: 'The last vowel is ㅣ (not ㅏ/ㅗ) → 어요.' },
  ],
},
// =============================================================================
{
  id: 'c9', n: 9, title: 'Numbers and counting', ko: '숫자',
  blurb: 'Two number systems, counters, prices and ages.',
  lessons: [
    { id: 'c9l1', title: 'Sino-Korean numbers', ko: '일, 이, 삼', pages: [
      { title: 'From 1 to 10,000', blocks: [
        { t: 'p', html: 'Korean has two sets of numbers. The first set comes from Chinese:' },
        { t: 'words', items: [
          { ko: '일', en: '1' }, { ko: '이', en: '2' }, { ko: '삼', en: '3' }, { ko: '사', en: '4' }, { ko: '오', en: '5' },
          { ko: '육', en: '6' }, { ko: '칠', en: '7' }, { ko: '팔', en: '8' }, { ko: '구', en: '9' }, { ko: '십', en: '10' },
          { ko: '백', en: '100' }, { ko: '천', en: '1,000' }, { ko: '만', en: '10,000' },
        ] },
        { t: 'p', html: 'Build bigger numbers like a calculator: [[십일]] 11, [[이십]] 20, [[이십오]] 25, [[구십구]] 99, [[삼백]] 300, [[이천이십육]] 2026.' },
        { t: 'tip', html: 'Say [[십]], [[백]], [[천]], [[만]] — not 일십, 일백, 일천, 일만. And note 16 = [[십육]], pronounced [심뉵].' },
      ] },
      { title: 'Big numbers: think in 만', blocks: [
        { t: 'p', html: 'Korean groups big numbers by <b>10,000 (만)</b>, not by thousands. So:' },
        { t: 'table', head: ['Number', 'Korean', 'literally'], rows: [
          ['10,000', '[[만]]', '1 man'], ['50,000', '[[오만]]', '5 man'], ['150,000', '[[십오만]]', '15 man'], ['1,000,000', '[[백만]]', '100 man'],
        ] },
        { t: 'p', html: 'Sino-Korean numbers are used for: <b>money</b> ([[원]]), <b>phone numbers</b>, <b>minutes</b> ([[분]]), <b>dates</b>, <b>floors</b> ([[층]]), <b>bus numbers</b> ([[번]]).' },
        { t: 'tip', html: 'In phone numbers, 0 is read [[공]]: 010 = [[공일공]].' },
      ] },
    ] },
    { id: 'c9l2', title: 'Native Korean numbers', ko: '하나, 둘, 셋', pages: [
      { title: 'From 1 to 99', blocks: [
        { t: 'words', items: [
          { ko: '하나', en: '1' }, { ko: '둘', en: '2' }, { ko: '셋', en: '3' }, { ko: '넷', en: '4' }, { ko: '다섯', en: '5' },
          { ko: '여섯', en: '6' }, { ko: '일곱', en: '7' }, { ko: '여덟', en: '8' }, { ko: '아홉', en: '9' }, { ko: '열', en: '10' },
          { ko: '스물', en: '20' }, { ko: '서른', en: '30' }, { ko: '마흔', en: '40' }, { ko: '쉰', en: '50' },
        ] },
        { t: 'p', html: 'Again like a calculator: [[열하나]] 11, [[스물다섯]] 25, [[서른둘]] 32 Native numbers stop at 99; above that, use Sino-Korean.' },
      ] },
      { title: 'Counters', blocks: [
        { t: 'p', html: 'When counting things, Korean uses a <b>counter word</b> after the number — like “two <i>cups</i> of coffee”. Native numbers 1–4 and 20 change shape before a counter:' },
        { t: 'table', head: ['Number', 'before a counter'], rows: [ ['하나', '[[한]]'], ['둘', '[[두]]'], ['셋', '[[세]]'], ['넷', '[[네]]'], ['스물', '[[스무]]'] ] },
        { t: 'table', head: ['Counter', 'for', 'example'], rows: [
          ['개', 'things', '[[사과 세 개]] three apples'], ['명', 'people', '[[학생 다섯 명]] five students'], ['분', 'people (polite)', '[[손님 두 분]] two guests'],
          ['살', 'age', '[[스무 살]] 20 years old'], ['잔', 'cups, glasses', '[[커피 한 잔]] a cup of coffee'], ['병', 'bottles', '[[물 두 병]] two bottles of water'],
          ['권', 'books', '[[책 네 권]] four books'], ['마리', 'animals', '[[고양이 한 마리]] one cat'], ['장', 'flat things (paper, tickets)', '[[표 두 장]] two tickets'],
          ['번', 'times (how often)', '[[세 번]] three times'],
        ] },
        { t: 'p', html: 'Ask “how many?” with [[몇]]: [[몇 개예요?]] how many (things)? [[몇 살이에요?]] how old are you? [[몇 명이에요?]] how many people?' },
      ] },
    ] },
    { id: 'c9l3', title: 'Shopping with numbers', ko: '얼마예요?', pages: [
      { title: 'At the shop', blocks: [
        K.ex([['사과 세 개 주세요.', 'Three apples, please.'], ['이거 얼마예요?', 'How much is this?'], ['만 오천 원이에요.', 'It’s 15,000 won.'], ['표 두 장 주세요.', 'Two tickets, please.'], ['몇 명이에요?', 'How many people (are you)?'], ['네 명이에요.', 'There are four of us.']]),
        { t: 'tip', html: 'Money is always Sino-Korean: [[삼천 원]] ₩3,000. Counting objects is native: [[세 개]] three things. Both can appear in one sentence: [[사과 세 개에 삼천 원이에요]] (three apples for ₩3,000).' },
        { t: 'check', q: '“Two bottles of water, please.”', options: ['물 두 병 주세요.', '물 이 병 주세요.', '물 둘 병 주세요.'], answer: 0, explain: 'Counters use native numbers, and 둘 → 두.' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c9', [['일','1'],['이','2'],['삼','3'],['사','4'],['오','5'],['육','6'],['칠','7'],['팔','8'],['구','9'],['십','10'],['백','100'],['천','1,000'],['만','10,000'],['이십','20'],['오십','50'],['오만','50,000'],
      ['하나','1 (native)'],['둘','2 (native)'],['셋','3 (native)'],['넷','4 (native)'],['다섯','5 (native)'],['여섯','6 (native)'],['일곱','7 (native)'],['여덟','8 (native)'],['아홉','9 (native)'],['열','10 (native)'],['스물','20 (native)'],['서른','30 (native)'],['마흔','40 (native)'],['쉰','50 (native)'],
      ['개','counter for things'],['명','counter for people'],['살','counter for age (years old)'],['잔','counter for cups'],['병','counter for bottles'],['권','counter for books'],['마리','counter for animals'],['장','counter for sheets, tickets'],['번','times / number'],['층','floor (storey)'],['원','won (currency)'],['몇','how many'],['얼마','how much'],['표','ticket']]),
    ...K.fills('c9', [
      ['사과 __ 개 주세요. (3)', '세', ['셋', '삼'], 'Three apples, please.', 'Counters use native numbers; 셋 → 세.'],
      ['학생이 __ 명 있어요. (2)', '두', ['둘', '이'], 'There are two students.', '둘 → 두 before a counter.'],
      ['저는 __ 살이에요. (20)', '스무', ['스물', '이십'], 'I’m 20 years old.', 'Age uses native numbers; 스물 → 스무.'],
      ['커피 __ 잔 주세요. (1)', '한', ['하나', '일'], 'One coffee, please.', '하나 → 한 before a counter.'],
      ['이 책은 __ 원이에요. (₩15,000)', '만 오천', ['십오천', '일만 오천'], 'This book is 15,000 won.', '15,000 = 만 (10,000) + 오천 (5,000).'],
      ['우리 집은 __ 층이에요. (3rd floor)', '삼', ['세', '셋'], 'Our home is on the 3rd floor.', 'Floors use Sino-Korean numbers.'],
      ['표 __ 장 주세요. (4)', '네', ['넷', '사'], 'Four tickets, please.', '넷 → 네 before a counter.'],
      ['고양이가 __ 마리 있어요. (2)', '두', ['둘', '이'], 'I have two cats.', 'Animals: native number + 마리.'],
      ['이거 __예요?', '얼마', ['몇', '뭐가'], 'How much is this?', '얼마 = how much (price).'],
      ['__ 살이에요?', '몇', ['얼마', '무슨'], 'How old are you?', '몇 = how many.'],
      ['이 가방은 __ 원이에요. (₩50,000)', '오만', ['오십천', '오천'], 'This bag is 50,000 won.', '50,000 = 5 × 만.'],
    ]),
  ],
  quizzes: [
    { id: 'q9-1', q: 'Money uses…', options: ['Sino-Korean numbers (일, 이, 삼)', 'native numbers (하나, 둘, 셋)'], answer: 0, explain: '₩5,000 = 오천 원.' },
    { id: 'q9-2', q: 'Counting people with 명 uses…', options: ['native numbers', 'Sino-Korean numbers'], answer: 0, explain: '세 명 = three people.' },
    { id: 'q9-3', q: '₩30,000 is…', options: ['삼만 원', '삼십천 원', '서른천 원'], answer: 0, explain: '30,000 = 3 × 만.' },
    { id: 'q9-4', q: 'The counter for animals is…', options: ['마리', '명', '권'], answer: 0, explain: '마리 for animals, 명 for people, 권 for books.' },
    { id: 'q9-5', q: '몇 개예요? asks…', options: ['How many (things)?', 'How much is it?', 'What time is it?'], answer: 0, explain: '몇 = how many, 개 = things.' },
    { id: 'q9-6', q: '“Five students” is…', options: ['학생 다섯 명', '학생 오 명', '다섯 학생 명'], answer: 0, explain: 'Noun + native number + counter.' },
  ],
},
// =============================================================================
{
  id: 'c10', n: 10, title: 'Time and dates', ko: '시간과 날짜',
  blurb: 'Telling the time, days, dates, and 에 · 부터 · 까지.',
  lessons: [
    { id: 'c10l1', title: 'What time is it?', ko: '몇 시예요?', pages: [
      { title: 'Hours and minutes', blocks: [
        { t: 'p', html: 'Time mixes both number systems: <b>hours are native</b>, <b>minutes are Sino-Korean</b>.' },
        { t: 'table', head: ['Time', 'Korean'], rows: [
          ['1:00', '[[한 시]]'], ['3:10', '[[세 시 십 분]]'], ['4:30', '[[네 시 삼십 분]] or [[네 시 반]]'], ['12:45', '[[열두 시 사십오 분]]'],
        ] },
        { t: 'p', html: '[[반]] = half (past). [[오전]] = a.m., [[오후]] = p.m.: [[오후 두 시]] 2 p.m.' },
        K.ex([['지금 몇 시예요?', 'What time is it now?'], ['오후 세 시 이십 분이에요.', 'It’s 3:20 p.m.']]),
        { t: 'tip', html: '[[시]] is “o’clock”, but [[시간]] is “hour(s)” as a length of time: [[두 시]] two o’clock, [[두 시간]] two hours. [[동안]] means “for (a period)”: [[세 시간 동안]] for three hours.' },
      ] },
    ] },
    { id: 'c10l2', title: 'Days and time words', ko: '요일', pages: [
      { title: 'Days of the week', blocks: [
        { t: 'words', items: [
          { ko: '월요일', en: 'Monday' }, { ko: '화요일', en: 'Tuesday' }, { ko: '수요일', en: 'Wednesday' }, { ko: '목요일', en: 'Thursday' },
          { ko: '금요일', en: 'Friday' }, { ko: '토요일', en: 'Saturday' }, { ko: '일요일', en: 'Sunday' }, { ko: '주말', en: 'weekend' },
        ] },
        { t: 'p', html: '[[무슨 요일이에요?]] What day is it?' },
      ] },
      { title: 'Time words', blocks: [
        { t: 'words', items: [
          { ko: '오늘', en: 'today' }, { ko: '어제', en: 'yesterday' }, { ko: '내일', en: 'tomorrow' }, { ko: '모레', en: 'the day after tomorrow' },
          { ko: '지금', en: 'now' }, { ko: '매일', en: 'every day' }, { ko: '이번 주', en: 'this week' }, { ko: '지난주', en: 'last week' },
          { ko: '다음 주', en: 'next week' }, { ko: '올해', en: 'this year' }, { ko: '작년', en: 'last year' }, { ko: '내년', en: 'next year' },
          { ko: '아침', en: 'morning' }, { ko: '점심', en: 'lunchtime' }, { ko: '저녁', en: 'evening' }, { ko: '밤', en: 'night' },
        ] },
      ] },
      { title: 'At a time: 에', blocks: [
        { t: 'p', html: 'Add <b>에</b> to times and days to say <i>when</i> something happens:' },
        K.ex([['일곱 시에 일어나요.', 'I get up at 7.'], ['월요일에 학교에 가요.', 'I go to school on Monday.'], ['주말에 뭐 해요?', 'What do you do at the weekend?']]),
        { t: 'tip', html: '<b>No 에</b> after [[오늘]], [[어제]], [[내일]], [[지금]], [[매일]]: [[내일 만나요]] (see you tomorrow), not 내일에.' },
        { t: 'check', q: '“I study every day.”', options: ['매일 공부해요.', '매일에 공부해요.', '매일에서 공부해요.'], answer: 0, explain: '매일 never takes 에.' },
      ] },
    ] },
    { id: 'c10l3', title: 'Dates, from … to …', ko: '날짜 · 부터 · 까지', pages: [
      { title: 'Year, month, day', blocks: [
        { t: 'p', html: 'Dates use Sino-Korean numbers with [[년]] (year), [[월]] (month) and [[일]] (day), in that order: [[이천이십육 년 삼월 십일 일]] = 10 March 2026.' },
        { t: 'p', html: 'Months are number + 월: [[일월]] January … [[십이월]] December. <b>Two exceptions</b>: June is [[유월]] (not 육월) and October is [[시월]] (not 십월).' },
        K.ex([['오늘이 며칠이에요?', 'What’s the date today?'], ['생일이 언제예요?', 'When is your birthday?'], ['제 생일은 시월 구 일이에요.', 'My birthday is 9 October.']]),
      ] },
      { title: 'From … to …', blocks: [
        { t: 'p', html: '[[부터]] = from (a time), [[까지]] = until / to:' },
        K.ex([['아홉 시부터 여섯 시까지 일해요.', 'I work from 9 to 6.'], ['월요일부터 금요일까지 학교에 가요.', 'I go to school from Monday to Friday.'], ['몇 시까지 해요?', 'Until what time are you open?']]),
        { t: 'tip', html: 'For <b>places</b>, “from” is [[에서]]: [[집에서 학교까지]] from home to school (chapter 15).' },
      ] },
    ] },
  ],
  items: [
    ...K.words('c10', [['시','o’clock'],['분','minute'],['반','half (past)'],['시간','hour; time'],['동안','for (a period)'],['오전','a.m., morning'],['오후','p.m., afternoon'],['월요일','Monday'],['화요일','Tuesday'],['수요일','Wednesday'],['목요일','Thursday'],['금요일','Friday'],['토요일','Saturday'],['일요일','Sunday'],
      ['오늘','today'],['어제','yesterday'],['내일','tomorrow'],['모레','the day after tomorrow'],['지금','now'],['매일','every day'],['이번 주','this week'],['지난주','last week'],['다음 주','next week'],['올해','this year'],['작년','last year'],['내년','next year'],['밤','night'],
      ['년','year'],['월','month'],['일','day (date)'],['유월','June'],['시월','October'],['생일','birthday'],['언제','when'],['며칠','what date; a few days']]),
    ...K.phrases('c10', [['지금 몇 시예요?','What time is it now?'],['일곱 시에 일어나요.','I get up at 7.'],['주말에 뭐 해요?','What do you do at the weekend?'],['아홉 시부터 여섯 시까지 일해요.','I work from 9 to 6.'],['생일이 언제예요?','When is your birthday?'],['오늘이 며칠이에요?','What’s the date today?']]),
    ...K.fills('c10', [
      ['지금 __ 시예요. (3:00)', '세', ['삼', '셋'], 'It’s 3 o’clock now.', 'Hours use native numbers: 세 시.'],
      ['아홉 시 __ 분이에요. (9:30)', '삼십', ['서른', '세'], 'It’s 9:30.', 'Minutes use Sino-Korean numbers.'],
      ['일곱 시__ 일어나요.', '에', ['에서', '을'], 'I get up at 7.', 'At a time → 에.'],
      ['제 생일은 __이에요. (June)', '유월', ['육월', '륙월'], 'My birthday is in June.', 'June is 유월 (exception).'],
      ['오늘은 __ 일 일이에요. (October 1)', '시월', ['십월', '열월'], 'Today is 1 October.', 'October is 시월 (exception).'],
      ['아홉 시__ 다섯 시까지 일해요.', '부터', ['까지', '을'], 'I work from 9 to 5.', '부터 = from (a time).'],
      ['주말__ 뭐 해요?', '에', ['에서', '이'], 'What do you do at the weekend?', 'Time → 에.'],
      ['두 __ 동안 공부해요.', '시간', ['시', '분'], 'I study for two hours.', '시간 = hours (duration). 시 = o’clock.'],
      ['__ 친구를 만나요. (tomorrow)', '내일', ['내일에', '어제'], 'I meet a friend tomorrow.', '내일 doesn’t take 에.'],
      ['오늘은 __이에요. (Friday)', '금요일', ['목요일', '토요일'], 'Today is Friday.', '금요일 = Friday.'],
    ]),
  ],
  quizzes: [
    { id: 'q10-1', q: '4 o’clock is…', options: ['네 시', '사 시', '넷 시'], answer: 0, explain: 'Hours are native, and 넷 → 네.' },
    { id: 'q10-2', q: '15 minutes is…', options: ['십오 분', '열다섯 분', '십오 시'], answer: 0, explain: 'Minutes are Sino-Korean.' },
    { id: 'q10-3', q: 'Which word never takes 에?', options: ['내일', '월요일', '세 시'], answer: 0, explain: '오늘, 어제, 내일, 지금, 매일 — no 에.' },
    { id: 'q10-4', q: '6월 (June) is read…', options: ['유월', '육월', '유궐'], answer: 0, explain: 'Exceptions: 유월 (June) and 시월 (October).' },
    { id: 'q10-5', q: '반 in 두 시 반 means…', options: ['half (2:30)', 'about (around 2)', 'p.m.'], answer: 0, explain: '반 = half.' },
    { id: 'q10-6', q: 'Sunday is…', options: ['일요일', '월요일', '토요일'], answer: 0, explain: '일 = sun → 일요일.' },
  ],
},
);
})();
