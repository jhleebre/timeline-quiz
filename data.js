// 퀴즈 데이터
// order: 시간 순서(작을수록 옛날)
// conflicts: 함께 나오면 순서에 이견이 생길 수 있는 항목. 한 문제에 같이 내지 않는다.
// emoji: 사진을 불러오지 못했을 때만 대신 보여 준다.
const TOPICS = {
  transport: {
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
};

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
];
