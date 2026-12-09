export const testRideServices = ["시승", "피팅", "시승 + 피팅"] as const;
export type TestRideService = typeof testRideServices[number];

type TestRideStore = {
    id: string;
    name: string;
    address: string;
    aliases?: readonly string[];
    latitude: number;
    longitude: number;
    models: readonly string[];
    services: readonly TestRideService[];
};

// Demo availability and approximate area coordinates for the portfolio booking flow.
export const testRideStores: readonly TestRideStore[] = [
    { id: "hannam", name: "스페셜라이즈드 한남점", address: "서울 용산구 한남동", latitude: 37.5345, longitude: 127.0004,
        models: ["4293534", "roubaix-sl8-comp"], services: testRideServices },
    { id: "seongsu", name: "스페셜라이즈드 성수점", address: "서울 성동구 성수동", latitude: 37.5446, longitude: 127.0559,
        models: ["4293534"], services: testRideServices },
    { id: "cheonho", name: "스페셜라이즈드 천호점", address: "서울 강동구 천호동", latitude: 37.5385, longitude: 127.1238,
        models: ["4293534", "roubaix-sl8-comp"], services: testRideServices },
    { id: "bundang", name: "스페셜라이즈드 분당점", aliases: ["스페셜라이즈드 성남분당점"], address: "경기 성남시 분당구 정자일로232번길 25", latitude: 37.3851, longitude: 127.1227,
        models: ["roubaix-sl8-comp"], services: ["시승", "시승 + 피팅"] },
];

const bookingStoreKey = (name: string) => name.normalize("NFKC").toLowerCase().replace(/\s+/g, "").replace(/^스페셜라이즈드|^specialized/, "");

export function findTestRideStore(name?: string, id?: string) {
    const key = name ? bookingStoreKey(name) : "";
    return testRideStores.find((store) => store.id === id ||
        Boolean(key && [store.name, ...(store.aliases ?? [])].some((alias) => bookingStoreKey(alias) === key)));
}

export function supportsTestRideService(store: TestRideStore, service: TestRideService) {
    return store.services.includes(service) || (service !== "시승 + 피팅" && store.services.includes("시승 + 피팅"));
}
