export const testRideServices = ["시승", "피팅", "시승 + 피팅"] as const;
export type TestRideService = typeof testRideServices[number];

type TestRideStore = {
    id: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    models: readonly string[];
    services: readonly TestRideService[];
};

// Demo availability and approximate area coordinates for the portfolio booking flow.
export const testRideStores: readonly TestRideStore[] = [
    { id: "seongsu", name: "스페셜라이즈드 성수점", address: "서울 성동구 성수동", latitude: 37.5446, longitude: 127.0559,
        models: ["4293534"], services: testRideServices },
    { id: "cheonho", name: "스페셜라이즈드 천호점", address: "서울 강동구 천호동", latitude: 37.5385, longitude: 127.1238,
        models: ["4293534", "roubaix-sl8-comp"], services: testRideServices },
    { id: "bundang", name: "스페셜라이즈드 분당점", address: "경기 성남시 분당구", latitude: 37.3851, longitude: 127.1227,
        models: ["roubaix-sl8-comp"], services: ["시승", "시승 + 피팅"] },
];
