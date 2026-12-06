// 퀴즈 데이터
// mode "order": 옛날부터 오늘날까지 순서대로 놓기 / "sort": 옛날과 오늘날로 나누기
// order: 시간 순서(작을수록 옛날)
// era: 나누기 문제에서 "past"(옛날) 또는 "present"(오늘날)
// pair: 같은 놀이를 옛날 도구와 오늘날 도구로 보여 주는 짝. 늘 함께 나온다.
// conflicts: 함께 나오면 순서에 이견이 생길 수 있는 항목. 한 문제에 같이 내지 않는다.
// emoji: 사진을 불러오지 못했을 때만 대신 보여 준다.
const TOPICS = {
  transport: {
    mode: "order", tab: "교통", unit: "교통과 통신 수단의 발달",
    title: "교통 수단",
    hint: "사람의 힘 → 동물의 힘 → 기계의 힘 순서로 발달했어요.",
    items: [
      {
        id: "palanquin", name: "가마", emoji: "🪑", order: 1,
        when: "아주 먼 옛날",
        desc: "사람이 어깨에 메고 옮기는 탈것이에요. 사람의 힘으로 움직였어요.",
      },
      {
        id: "carriage", name: "마차", emoji: "🐴", order: 2,
        when: "옛날",
        desc: "말이 끄는 수레예요. 동물의 힘을 빌려 사람과 짐을 더 멀리 옮겼어요.",
      },
      {
        id: "train", name: "기차", emoji: "🚂", order: 3,
        when: "1825년",
        desc: "증기의 힘으로 달리는 기차가 처음 사람과 짐을 실어 날랐어요. 우리나라에서는 1899년 경인선이 처음 놓였어요.",
        conflicts: ["bicycle"],
      },
      {
        id: "bicycle", name: "자전거", emoji: "🚲", order: 3.5,
        when: "1800년대",
        desc: "1800년대 초에 처음 만들어졌고, 페달과 체인이 달린 지금과 비슷한 모습은 1880년대에 나왔어요.",
        conflicts: ["train", "car"],
      },
      {
        id: "car", name: "자동차", emoji: "🚗", order: 4,
        when: "1886년",
        desc: "독일의 칼 벤츠가 엔진으로 달리는 자동차를 만들었어요. 우리나라에는 1900년대 초에 처음 들어왔어요.",
        conflicts: ["bicycle"],
      },
      {
        id: "airplane", name: "비행기", emoji: "✈️", order: 5,
        when: "1903년",
        desc: "라이트 형제가 엔진을 단 비행기로 처음 하늘을 날았어요.",
      },
      {
        id: "rocket", name: "우주 로켓", emoji: "🚀", order: 6,
        when: "1957년",
        desc: "로켓이 처음으로 인공위성을 우주로 쏘아 올렸어요. 우리나라는 2022년 누리호 발사에 성공했어요. (사진: 누리호)",
      },
    ],
  },
  communication: {
    mode: "order", tab: "통신", unit: "교통과 통신 수단의 발달",
    title: "통신 수단",
    hint: "사람이 직접 전하던 방법 → 전기 → 전파 → 인터넷 순서로 발달했어요.",
    items: [
      {
        id: "beacon", name: "봉수", emoji: "🔥", order: 1,
        when: "옛날",
        desc: "산꼭대기 봉수대에서 낮에는 연기, 밤에는 불을 올려 나라의 급한 소식을 알렸어요. (사진: 서울 남산 봉수대)",
        conflicts: ["letter"],
      },
      {
        id: "letter", name: "편지", emoji: "✉️", order: 1,
        when: "옛날",
        desc: "종이에 글을 써서 사람이 직접 전했어요. 우리나라에서는 1884년 우정총국이 문을 열어 우편 일을 시작했어요.",
        conflicts: ["beacon"],
      },
      {
        id: "telegraph", name: "전보", emoji: "📟", order: 2,
        when: "1844년",
        desc: "전기 신호(모스 부호)로 짧은 글을 먼 곳까지 빠르게 보냈어요. 우리나라에서는 1885년 서울과 인천 사이에 처음 전신이 놓였어요.",
      },
      {
        id: "telephone", name: "전화", emoji: "☎️", order: 3,
        when: "1876년",
        desc: "벨이 전화기를 발명해 멀리 있는 사람과 목소리로 이야기할 수 있게 되었어요. 우리나라에는 1898년 궁궐에 처음 전화가 놓였어요.",
      },
      {
        id: "radio", name: "라디오", emoji: "📻", order: 4,
        when: "1920년",
        desc: "전파로 소리를 보내는 라디오 방송이 시작되었어요. 우리나라에서는 1927년에 처음 방송했어요.",
      },
      {
        id: "tv", name: "텔레비전", emoji: "📺", order: 5,
        when: "1936년",
        desc: "소리와 움직이는 화면을 함께 보내는 텔레비전 방송이 시작되었어요. 우리나라에서는 1956년에 처음 방송했어요.",
      },
      {
        id: "computer", name: "컴퓨터", emoji: "💻", order: 6,
        when: "1980~1990년대",
        desc: "집집마다 컴퓨터가 생기고, 인터넷으로 전자 우편을 주고받거나 정보를 찾게 되었어요.",
      },
      {
        id: "smartphone", name: "스마트폰", emoji: "📱", order: 7,
        when: "2007년 무렵",
        desc: "전화, 인터넷, 사진, 영상 통화를 손안의 기기 하나로 할 수 있게 되었어요.",
      },
    ],
  },
  family: {
    mode: "sort", tab: "가족", unit: "가족의 모습과 역할 변화",
    title: "가족의 모습",
    bins: { past: "옛날 가족", present: "오늘날 가족" },
    hint: "옛날에는 여러 세대가 한집에 사는 큰 가족이 많았어요. 오늘날에는 가족의 크기가 작아지고 모습이 여러 가지로 바뀌었어요.",
    counts: { easy: 4, normal: 5, hard: 6 },
    items: [
      {
        id: "fam_extended", name: "대가족", emoji: "👨‍👩‍👧‍👦", era: "past",
        desc: "할아버지, 할머니, 부모님, 아이들까지 여러 세대가 한집에 모여 살았어요. 농사일과 집안일을 온 식구가 함께 했어요. (사진: 1918년 무렵)",
      },
      {
        id: "fam_large", name: "형제자매가 많은 가족", emoji: "👪", era: "past",
        desc: "옛날에는 아이를 많이 낳아 형제자매가 여럿인 집이 흔했어요. (사진: 1901년 서울)",
      },
      {
        id: "fam_nuclear", name: "핵가족", emoji: "👨‍👩‍👧", era: "present",
        desc: "부모와 결혼하지 않은 자녀만 함께 사는 가족이에요. 도시로 일자리를 찾아 떠나면서 많아졌어요.",
      },
      {
        id: "fam_single", name: "1인 가구", emoji: "🧍", era: "present",
        desc: "혼자 사는 사람이에요. 오늘날 우리나라에서는 세 집 가운데 한 집꼴로 혼자 살아요.",
      },
      {
        id: "fam_pet", name: "반려동물 가족", emoji: "🐶", era: "present",
        desc: "개나 고양이 같은 반려동물을 가족으로 여기며 함께 사는 집이 많아졌어요.",
      },
      {
        id: "fam_dink", name: "딩크 가족", emoji: "👫", era: "present",
        desc: "부부가 함께 일하며 아이를 두지 않고 둘이 사는 가족이에요.",
      },
    ],
  },
  play: {
    mode: "sort", tab: "놀이", unit: "옛날과 오늘날의 놀이",
    title: "놀이",
    bins: { past: "옛날 놀이 (전통 놀이)", present: "오늘날 놀이" },
    hint: "놀잇감을 무엇으로 만들었는지 보세요. 나무, 종이, 천으로 만들었는지, 플라스틱이나 전자 기기인지 살펴봐요. 이름이 같은 놀이도 도구가 달라요.",
    counts: { easy: 4, normal: 6, hard: 8 },
    items: [
      {
        id: "play_top_old", name: "팽이치기", emoji: "🪀", era: "past", pair: "top",
        desc: "나무를 깎아 만든 팽이를 팽이채로 쳐서 돌렸어요. 겨울에는 꽁꽁 언 논이나 냇가에서 많이 했어요.",
      },
      {
        id: "play_top_new", name: "팽이치기", emoji: "🪀", era: "present", pair: "top",
        desc: "플라스틱과 쇠로 만든 팽이를 발사기로 돌려 경기장 안에서 서로 부딪쳐 겨뤄요.",
      },
      {
        id: "play_sled_old", name: "썰매 타기", emoji: "🛷", era: "past", pair: "sled",
        desc: "나무로 만든 썰매를 끌고 다니며 얼음이나 눈 위에서 탔어요. (사진: 1907년)",
      },
      {
        id: "play_sled_new", name: "썰매 타기", emoji: "🛷", era: "present", pair: "sled",
        desc: "가볍고 미끄러운 플라스틱 눈썰매를 타고 눈썰매장 비탈을 내려와요.",
      },
      {
        id: "play_kite", name: "연날리기", emoji: "🪁", era: "past",
        desc: "종이와 대나무로 만든 방패연을 얼레에 감은 실로 높이 띄웠어요. 설날부터 정월 대보름까지 많이 날렸어요.",
      },
      {
        id: "play_yut", name: "윷놀이", emoji: "🎲", era: "past",
        desc: "윷가락 네 개를 던져 나온 모양만큼 말을 옮기는 놀이예요. 지금도 설날이면 온 가족이 함께해요.",
      },
      {
        id: "play_tuho", name: "투호", emoji: "🏺", era: "past",
        desc: "멀리 놓인 항아리에 화살을 던져 넣는 놀이예요. 조선 시대 궁궐과 양반 집에서 즐겼어요.",
      },
      {
        id: "play_jegi", name: "제기차기", emoji: "🪶", era: "past",
        desc: "엽전을 종이나 천으로 싸서 만든 제기를 땅에 떨어뜨리지 않고 발로 차올렸어요.",
      },
      {
        id: "play_game", name: "비디오 게임", emoji: "🎮", era: "present",
        desc: "게임기, 컴퓨터, 스마트폰 화면을 보며 게임을 해요. 멀리 있는 친구와 함께할 수도 있어요.",
      },
      {
        id: "play_blocks", name: "블록 놀이", emoji: "🧱", era: "present",
        desc: "플라스틱 블록을 끼우고 쌓아서 집이나 탈것 같은 여러 모양을 만들어요.",
      },
    ],
  },
};

// 사진 파일을 바꾸거나 새로 넣을 때마다 1씩 올린다.
const PHOTO_VERSION = 2;

// 카드 수. 주제에 counts가 있으면 그 값을 쓴다.
const LEVELS = {
  easy: { count: 4 },
  normal: { count: 5 },
  hard: { count: 6 },
};

// 사진 출처 (Wikimedia Commons)
const CREDITS = [
  ["가마", "Gama2 crop.jpg", "작자 미상", "퍼블릭 도메인"],
  ["마차", "Horse drawn carriage - Vienna.jpg", "MrPanyGoff", "CC BY-SA 3.0"],
  ["기차", "South Korea steam locomotive Mika 5-56 front.jpg", "Sim1992", "CC BY-SA 4.0"],
  ["자전거", "Dutch bicycle.jpg", "Petar Milošević", "CC BY-SA 4.0"],
  ["자동차", "Hyundai Sonata in Basel.jpg", "Calreyn88", "CC0"],
  ["비행기", "A350 First Flight - Takeoff 06.jpg", "Don-vip", "CC BY-SA 3.0"],
  ["우주 로켓", "P R KSLV-2 211021 0113.jpg", "한국항공우주연구원", "공공누리 제1유형"],
  ["봉수", "Seoul-Namsan-Bongsudae-01.jpg", "Andrew Currie", "CC BY 2.0"],
  ["편지", "Handwritten letter by Wilbur Underhill Jr. - Envelope.jpg", "Wilbur Underhill Jr.", "퍼블릭 도메인"],
  ["전보", "Morse Key.jpg", "Lauren.mcalary", "CC BY-SA 4.0"],
  ["전화", "Grey rotary dial telephone.jpg", "Wilfredo Rodríguez (Wilfredor)", "CC BY-SA 4.0"],
  ["라디오", "Antique Philips AM Radio.jpg", "Amitbalani", "CC0"],
  ["텔레비전", "Vintage television (Unsplash).jpg", "Sven Scheuermeier", "CC0"],
  ["컴퓨터", "Classic desktop computer.jpg", "Microrao", "CC BY-SA 4.0"],
  ["스마트폰", "Smartphone Use.jpg", "Océanos y dados", "CC0"],
  ["대가족", "서상륜 장로 가족.jpg", "Lillias Horton Underwood", "퍼블릭 도메인"],
  ["형제자매가 많은 가족", "Burton Holmes Lectures – Seoul, Korea p 1 pic 1.jpg", "E. Burton Holmes", "퍼블릭 도메인"],
  ["핵가족", "A family in the park on the grass.jpg", "Daniel Andrew Szpunar", "CC BY-SA 4.0"],
  ["1인 가구", "Eating alone.jpg", "Guian Bolisay", "CC BY-SA 2.0"],
  ["반려동물 가족", "2015-11-13 Dog Stroller in Taipei.jpg", "Sonse", "CC BY 2.0"],
  ["딩크 가족", "Couple working at home (Unsplash).jpg", "Crew crew", "CC0"],
  ["팽이치기 (옛날)", "Korean traditional toy-Paengi-01.jpg", "Tory", "CC BY-SA 2.0"],
  ["팽이치기 (오늘날)", "Beyblade tournament.JPG", "Clayton Lenhardt (미 공군)", "퍼블릭 도메인"],
  ["썰매 타기 (옛날)", "The farmer's boy (1907) (14595123050).jpg", "Clifton Johnson", "퍼블릭 도메인"],
  ["썰매 타기 (오늘날)", "Child sledding head-first on a toboggan.jpg", "Margalob", "CC BY-SA 4.0"],
  ["연날리기", "Shield-shaped Kite(Bangpaeyeon) and Kite Reel, Jegi (1).jpg", "고려", "CC BY 4.0"],
  ["윷놀이", "Korea 2013 Seollal 10.jpg", "Korea.net (전한)", "CC BY-SA 2.0"],
  ["투호", "Korea Traditional Game Tuho.jpg", "Kang Byeong Kee", "CC BY 3.0"],
  ["제기차기", "Jegis.jpg", "고려", "CC BY 4.0"],
  ["비디오 게임", "Two children are focused on video gaming.jpg", "Shixart1985", "CC BY 2.0"],
  ["블록 놀이", "Child playing with large Mega Bloks.jpg", "MHV", "퍼블릭 도메인"],
];
