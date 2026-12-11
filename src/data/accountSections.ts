export const accountSections = [
    { title: "내 활동", links: [
        ["orders", "주문내역"], ["reservations", "시승·피팅 예약 내역"], ["wishlist", "위시리스트"], ["activity", "내가 작성한 글"],
    ] },
    { title: "내 자전거", links: [
        ["gear", "My Gear"], ["serials", "각인·제품번호"], ["builds", "저장한 3D 조합"], ["finder", "자전거 파인더"], ["fitting", "나의 피팅 정보"],
    ] },
    { title: "계정 설정", links: [["addresses", "주소록"], ["payments", "지불 방식"], ["profile", "프로필 수정"]] },
] as const;

export const accountFields = {
    bike: ["자전거 이름", "모델", "제품번호", "사이즈"],
    wheel: ["휠 이름", "모델", "제품번호"],
    bikeFit: ["키 (cm)", "인심 (cm)", "자전거 사이즈"],
    shoeFit: ["왼발 길이 (mm)", "오른발 길이 (mm)", "발볼 너비 (mm)", "아치 높이"],
    kitFit: ["헬멧", "장갑", "상의", "하의"],
    address: ["별칭", "받는 분", "연락처", "우편번호", "주소", "상세 주소"],
    payment: ["별칭", "카드 종류", "카드 구분", "테스트 카드 번호"],
    profile: ["이름", "성", "연락처", "생년월일", "국가", "도시", "지역"],
    ridingStyle: ["키", "인심", "구매 사이즈", "라이딩 경력", "라이딩 빈도", "주 코스"],
    inquiry: ["제목", "문의 내용"],
} as const;
