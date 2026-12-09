export const testRideServices = ["시승", "피팅", "시승 + 피팅"] as const;
export type TestRideService = typeof testRideServices[number];

export type TestRideStore = {
    id: string;
    name: string;
    address: string;
    aliases?: readonly string[];
    latitude: number;
    longitude: number;
    phone: string;
};

// 스페셜라이즈드 코리아 공식 대리점 찾기(specialized.com/kr/ko/store-finder)의 국내 매장 목록 (2026-12 기준).
// 시연용 예약 흐름에서는 모든 매장이 시승·피팅·시승 + 피팅을 받을 수 있다고 본다.
export const testRideStores: readonly TestRideStore[] = [
    { id: "9794153", name: "워크아웃-서울", address: "서울특별시 종로구 자하문로19길 38-25 1층 (옥인동)", latitude: 37.581592, longitude: 126.968597, phone: "0507-1334-0333" },
    { id: "661631", name: "스페셜라이즈드 한남 플래그십 스토어", address: "서울특별시 용산구 한남대로 98 (일신빌딩 1층, 한남동)", latitude: 37.537158, longitude: 127.005506, phone: "02-6932-7474" },
    { id: "6843674", name: "벨로데이-서울", address: "서울특별시 성동구 왕십리로 271, 1층", latitude: 37.558675, longitude: 127.037307, phone: "0507-1433-8989" },
    { id: "1607567", name: "스페셜라이즈드 서울 합정점", address: "서울특별시 마포구 포은로 31 (선우쉐르빌가동 101호, 합정동)", latitude: 37.550438, longitude: 126.907719, phone: "02-6052-6975" },
    { id: "660101", name: "옥수자전거-서울", address: "서울특별시 성동구 성수이로6길 2 (101호, 성수동2가)", latitude: 37.536244, longitude: 127.053946, phone: "070-7617-8284" },
    { id: "500111", name: "행복한자전거-서울", address: "서울특별시 서초구 방배로 254", latitude: 37.495820, longitude: 126.988806, phone: "02-3477-0202" },
    { id: "784912", name: "펀박스-서울", address: "서울특별시 양천구 공항대로 656 (1층 102호, 목동)", latitude: 37.546732, longitude: 126.877763, phone: "02-2655-1810" },
    { id: "6906007", name: "오엠바이크-서울", address: "서울특별시 동작구 사당로14길 58 (사당동)", latitude: 37.481870, longitude: 126.970337, phone: "02-532-2257" },
    { id: "500067", name: "스페셜라이즈드 서울 창동점", address: "서울특별시 도봉구 덕릉로 408 (1층 1호, 창동)", latitude: 37.645648, longitude: 127.054261, phone: "02-992-1888" },
    { id: "500145", name: "스페셜라이즈드 서울 송파점", address: "서울특별시 송파구 백제고분로 113 (101호, 잠실동)", latitude: 37.506983, longitude: 127.079911, phone: "02-425-4440" },
    { id: "874546", name: "스페셜라이즈드 서울 서초점", address: "서울특별시 서초구 강남대로23길 88 (양재동, 양재소호m타워 1층 101호)", latitude: 37.474202, longitude: 127.035441, phone: "02-575-1163" },
    { id: "500049", name: "닥터바이크-서울", address: "서울특별시 구로구 안양천로539길 6 (고척동)", latitude: 37.505066, longitude: 126.870529, phone: "02-3667-0224" },
    { id: "10159681", name: "섭바이크-서울", address: "서울특별시 중랑구 용마산로136가길 2, 1층(망우동)", latitude: 37.611525, longitude: 127.105115, phone: "010-6436-1495" },
    { id: "873553", name: "스페셜라이즈드 서울 천호점", address: "서울특별시 강동구 천중로 7 (b&a빌딩 1층, 천호동)", latitude: 37.546053, longitude: 127.122819, phone: "02-826-2988" },
    { id: "499733", name: "스페셜라이즈드 안양 동안점", address: "경기도 안양시 동안구 관악대로 408 (1층, 관양동)", latitude: 37.404377, longitude: 126.968190, phone: "031-387-8787" },
    { id: "891142", name: "찬스바이크-안양", address: "경기도 안양시 동안구 전파로 88 (호계동, 신원비젼타워 101호)", latitude: 37.389484, longitude: 126.942544, phone: "0507-1415-7330" },
    { id: "8241060", name: "백이자전거-의정부", address: "경기도 의정부시 호국로 1354 (의정부동)", latitude: 37.745019, longitude: 127.054266, phone: "0507-1414-3031" },
    { id: "7028619", name: "스페셜라이즈드 일산점", address: "경기도 고양시 일산서구 호수로 852 (대화동)", latitude: 37.670548, longitude: 126.748486, phone: "031-922-4445" },
    { id: "499691", name: "세이스포츠-성남", address: "경기도 성남시 분당구 정자일로232번길 25 (107호, 정자동, 위브제니스)", latitude: 37.369520, longitude: 127.107498, phone: "031-716-2777" },
    { id: "1831820", name: "자전거갤러리-인천", address: "인천광역시 남동구 인주대로 747 (101호, 구월동)", latitude: 37.449274, longitude: 126.720228, phone: "070-8869-7272" },
    { id: "6880002", name: "라트바이크-김포", address: "경기도 김포시 김포한강2로 41 (에비뉴동 1층 A-18호)", latitude: 37.640478, longitude: 126.677557, phone: "0507-1434-2000" },
    { id: "2189034", name: "해피바이크-광주", address: "경기도 광주시 파발로 115 (1층, 경안동)", latitude: 37.413582, longitude: 127.258143, phone: "0507-1345-2414" },
    { id: "6255863", name: "스페셜라이즈드 수원 광교점", address: "경기도 수원시 영통구 광교로 116 (105-107호, 이의동)", latitude: 37.290892, longitude: 127.046139, phone: "0507-1372-4165" },
    { id: "499957", name: "연수바이크-인천", address: "인천광역시 연수구 청능대로 38 (동춘동, 태평2차아파트 상가동 107호)", latitude: 37.416900, longitude: 126.670170, phone: "032-815-2244" },
    { id: "9108977", name: "자전거타고-시흥", address: "경기도 시흥시 서울대학로 59-47 (배곧동) 114호 자타고 Jatago (cu편의점 옆)", latitude: 37.360131, longitude: 126.707849, phone: "031-318-5333" },
    { id: "1949780", name: "바이씨클원-수원", address: "경기도 수원시 팔달구 권광로263번길 14 (2층, 인계동)", latitude: 37.271097, longitude: 127.034528, phone: "031-214-7435" },
    { id: "940800", name: "날스바이크-인천", address: "인천광역시 연수구 컨벤시아대로 42번길 12, 202동 1층 102호(송도동, 송도 코오롱 더 프라우 2단지)", latitude: 37.399358, longitude: 126.651539, phone: "0507-1404-6781" },
    { id: "7962997", name: "거러바이크-화성", address: "경기도 화성시 큰나래2길 4-8 101호(새솔동)", latitude: 37.273852, longitude: 126.826004, phone: "031-355-5621" },
    { id: "590154", name: "스페셜라이즈드 화성 동탄점", address: "경기도 화성시 동탄원천로 360 (능동, 동탄푸르지오시티 104-105호)", latitude: 37.218366, longitude: 127.057321, phone: "031-613-3437" },
    { id: "10433717", name: "유어스바이크-평택", address: "경기도 평택시 비전6길 14, 101호", latitude: 37.004719, longitude: 127.102130, phone: "010-3931-5080" },
    { id: "499155", name: "바이크월드-춘천", address: "강원도 춘천시 금강로 95 (운교동)", latitude: 37.877278, longitude: 127.730831, phone: "033-241-7228" },
    { id: "499473", name: "스페셜라이즈드 천안 두정점", address: "충청남도 천안시 서북구 동서대로 59 (두정동)", latitude: 36.825859, longitude: 127.129862, phone: "0507-1493-5701" },
    { id: "1890670", name: "일봉엠티비-천안", address: "충청남도 천안시 동남구 충무로 309 (다가동, 학산아파트 상가 101호)", latitude: 36.798974, longitude: 127.139767, phone: "041-574-5569" },
    { id: "499469", name: "스페셜라이즈드 세종점", address: "세종특별자치시 조치원읍 문화길 27", latitude: 36.602020, longitude: 127.289529, phone: "010-5912-6776" },
    { id: "499441", name: "씨앤제이자전거-청주", address: "충청북도 청주시 청원구 무심동로 530-1 (우암동)", latitude: 36.647661, longitude: 127.482052, phone: "043-236-4743" },
    { id: "3557723", name: "바이크워크샵-대전", address: "대전광역시 유성구 노은서로112번길 108 (노은동) 지하 1층", latitude: 36.371999, longitude: 127.315933, phone: "010-3440-0875" },
    { id: "499309", name: "자전거스토리-대전", address: "대전광역시 유성구 원신흥로40번길 37 (원신흥동)", latitude: 36.337850, longitude: 127.341952, phone: "042-824-0289" },
    { id: "2397556", name: "스페셜라이즈드 대전 서구점", address: "대전광역시 서구 둔산남로 184-1 (탄방동)", latitude: 36.348748, longitude: 127.398063, phone: "0507-1378-6600" },
    { id: "697097", name: "맥스바이크-군산", address: "전라북도 군산시 대학로 214 (문화동)", latitude: 35.973317, longitude: 126.700556, phone: "063-466-6061" },
    { id: "499987", name: "맥스바이크-전주", address: "전라북도 전주시 완산구 서신로 22 (서신동)", latitude: 35.827256, longitude: 127.116021, phone: "063-255-6061" },
    { id: "1342481", name: "더바이크-구미", address: "경상북도 구미시 산호대로 793 (옥계동)", latitude: 36.136987, longitude: 128.426694, phone: "054-474-9371" },
    { id: "1836741", name: "민우바이크-대구", address: "대구광역시 달성군 다사읍 대실역남로4길 30-32", latitude: 35.849627, longitude: 128.468270, phone: "053-585-7710" },
    { id: "499485", name: "인스피드자전거-대구", address: "대구광역시 남구 성당로 90-1 (대명동)", latitude: 35.844637, longitude: 128.563938, phone: "053-628-9393" },
    { id: "8112151", name: "바이시클메모리즈-대구", address: "대구광역시 달서구 월배로 364, 1층(송현동)", latitude: 35.827307, longitude: 128.548979, phone: "010-7263-0917" },
    { id: "499501", name: "스페셜라이즈드 대구 앞산점", address: "대구광역시 남구 앞산순환로 673 (봉덕동)", latitude: 35.833025, longitude: 128.598226, phone: "053-764-1289" },
    { id: "499505", name: "스페셜라이즈드 대구 수성점", address: "대구광역시 수성구 들안로 141-1 (중동)", latitude: 35.841942, longitude: 128.615957, phone: "053-762-3355" },
    { id: "10749310", name: "굿바이크-경산", address: "경상북도 경산시 원효로 78, 1층", latitude: 35.823181, longitude: 128.746157, phone: "053-801-2114" },
    { id: "923411", name: "나이스바이크-경산", address: "경상북도 경산시 백양로33길 8 (102호, 사동)", latitude: 35.811995, longitude: 128.759543, phone: "0507-1478-1083" },
    { id: "9880503", name: "스페셜라이즈드 광주 신가점", address: "광주광역시 광산구 신가로4번길 8 (신가동)", latitude: 35.179188, longitude: 126.827703, phone: "062-531-6140" },
    { id: "9609717", name: "광주자전거-광주", address: "광주광역시 서구 풍서좌로 455", latitude: 35.139553, longitude: 126.830941, phone: "010-5948-0157" },
    { id: "499367", name: "바이크엣지-포항", address: "경상북도 포항시 북구 장량로 166-1 (양덕동)", latitude: 36.081518, longitude: 129.398733, phone: "054-241-3003" },
    { id: "6196371", name: "로버-포항", address: "경상북도 포항시 남구 희망대로 851-10 (해도동)", latitude: 36.011240, longitude: 129.366185, phone: "0507-1323-5037" },
    { id: "10159689", name: "라온바이크-창녕", address: "경상남도 창녕군 남지읍 동포로 3", latitude: 35.389417, longitude: 128.481687, phone: "010-8501-0811" },
    { id: "10739134", name: "스페셜라이즈드 나주점", address: "전라남도 나주시 노안면 학산용산길 58-23", latitude: 35.069711, longitude: 126.765455, phone: "010-2661-5366" },
    { id: "2204917", name: "박정민의잔차방-진주", address: "경상남도 진주시 새들말로22번길 9-9 (평거동)", latitude: 35.165962, longitude: 128.058124, phone: "010-7181-1452" },
    { id: "9576142", name: "바이크투게더-진주", address: "경상남도 진주시 에나로 83, 1층 104호 (충무공동)", latitude: 35.177623, longitude: 128.138253, phone: "010-9234-1974" },
    { id: "499983", name: "스페셜라이즈드 순천점", address: "전라남도 순천시 봉화1길 64 (조례동)", latitude: 34.955596, longitude: 127.514517, phone: "010-2597-3451" },
    { id: "933880", name: "동보엠티비-창원", address: "경상남도 창원시 의창구 서상로12번길 21 (1층, 서상동)", latitude: 35.262173, longitude: 128.616690, phone: "055-288-1121" },
    { id: "499915", name: "킹바이크-창원", address: "경상남도 창원시 성산구 외동반림로 130 (중앙동)", latitude: 35.230385, longitude: 128.672105, phone: "055-285-8688" },
    { id: "2298119", name: "스페셜라이즈드 창원점", address: "경상남도 창원시 성산구 상남로 242 (신월동), 1층", latitude: 35.232696, longitude: 128.690904, phone: "0507-1497-7335" },
    { id: "10180511", name: "모든자전거-울산", address: "울산광역시 북구 당수골15길 12. 102호 (호계동)", latitude: 35.634403, longitude: 129.362152, phone: "010-8038-2500" },
    { id: "500281", name: "태화코렉스-울산", address: "울산광역시 중구 태화로 112-1 (태화동)", latitude: 35.553053, longitude: 129.288284, phone: "052-224-3526" },
    { id: "1853580", name: "스페셜라이즈드 울산 남구점", address: "울산광역시 남구 돋질로 95-1 (1층, 신정동)", latitude: 35.539300, longitude: 129.316080, phone: "0507-1462-1990" },
    { id: "9844687", name: "주바이크-무안", address: "전라남도 무안군 삼향읍 남악로 267 (펠리시티5차 리버뷰), 123호", latitude: 34.806005, longitude: 126.466798, phone: "010-5252-6643" },
    { id: "820481", name: "포디엄-김해", address: "경상남도 김해시 율하3로 7번길 36", latitude: 35.170209, longitude: 128.810064, phone: "055-333-4058" },
    { id: "499389", name: "심바이크-부산", address: "부산광역시 사상구 모라로 27 (모라동)", latitude: 35.191611, longitude: 128.985700, phone: "051-321-2338" },
    { id: "7776522", name: "바이크패들러-부산", address: "부산광역시 동래구 온천천로253번길 2(수안동)", latitude: 35.197736, longitude: 129.082694, phone: "051-863-4950" },
    { id: "9247202", name: "써밋바이크-부산", address: "부산광역시 강서구 명지국제12로19번길 20-3 (명지동)", latitude: 35.106746, longitude: 128.923825, phone: "010-9273-5473" },
    { id: "970468", name: "칼리버바이크-부산", address: "부산광역시 부산진구 가야대로 471(개금동)", latitude: 35.153531, longitude: 129.023518, phone: "010-9398-1501" },
    { id: "499397", name: "스페셜라이즈드 부산 광안점", address: "부산광역시 수영구 광안해변로 29-1 (남천동)", latitude: 35.147112, longitude: 129.110996, phone: "051-804-8706" },
    { id: "4972336", name: "벨로웍스-부산", address: "부산광역시 해운대구 해운대로 600, 1층(우동)", latitude: 35.162269, longitude: 129.156981, phone: "010-3742-9674" },
    { id: "499119", name: "제주프로샵-제주", address: "제주특별자치도 제주시 연삼로 374 (이도이동)", latitude: 33.500071, longitude: 126.538358, phone: "064-702-8243" },
];

// 매장명 비교용 키: 공백·대소문자·브랜드 접두어("스페셜라이즈드", "specialized")를 무시한다.
const bookingStoreKey = (name: string) => name.normalize("NFKC").toLowerCase().replace(/\s+/g, "").replace(/^스페셜라이즈드|^specialized/, "");

/** 매장 id 또는 이름(별칭 포함)으로 등록된 시승·피팅 매장을 찾는다. */
export function findTestRideStore(name?: string, id?: string) {
    const key = name ? bookingStoreKey(name) : "";
    return testRideStores.find((store) => store.id === id ||
        Boolean(key && [store.name, ...(store.aliases ?? [])].some((alias) => bookingStoreKey(alias) === key)));
}

