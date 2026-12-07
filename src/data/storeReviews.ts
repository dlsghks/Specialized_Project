import { riderReviewImage } from "./riderReviews";
export type StoreReview = { id:string; region:string; store:string; visit:string; rating:number; date:string; title:string; body:string; image:string; photos:string[]; scores:number[]; tags:string[]; helpful:number; consultTime?:string; visitType?:string; purchase?:string; revisit?:string; author?:string; ownerId?:string; sample?:boolean; };
export const storeReviewList = "/community?tab=store-reviews";
export const storeReviewPath = (id:string) => "/community/store-reviews/"+id;
export const storePhotos = ["community/overview/dealer-interior-hero-hd.webp","community/stories/bike-maintenance-checklist.webp"];
// address · hours: 상세 페이지 "방문한 매장" 카드용 (주소 번지는 시안처럼 000으로 표기)
export const storeChoices = [{name:"스페셜라이즈드 천호점",region:"서울",address:"서울 강동구 천호대로 000",hours:"10:00 – 20:00",phone:"02-000-0000"},{name:"스페셜라이즈드 분당점",region:"경기 · 인천",address:"경기 성남시 분당구 000",hours:"10:00 – 20:00",phone:"031-000-0000"},{name:"스페셜라이즈드 성수점",region:"서울",address:"서울 성동구 000",hours:"10:00 – 20:00",phone:"02-000-0000"}];
const titles = ["천호점에서의 첫 구매 경험","제품 설명부터 시승까지, 정말 만족스러웠습니다.","피팅부터 시승까지 꼼꼼하게 안내받았어요","정비 맡기고 설명까지 꼼꼼하게 들었어요","처음 가 본 매장인데 편하게 둘러볼 수 있었어요","그래블 입문 상담을 친절하게 받았어요","주말에도 예약 덕분에 기다리지 않았어요","피팅 후 장거리 라이딩이 편해졌어요"];
const dates = ["2026-11-20","2026-11-15","2026-11-22","2026-11-18","2026-11-12","2026-11-08","2026-11-03","2026-10-29"];
// 예시 후기별 매장 사진 (후기마다 다른 사진, 상세 페이지는 다음 사진을 두 번째로 보여 준다)
const samplePhotos = ["store-cheonho-1.jpg","store-songpa-1.jpg","store-changdong-1.jpg","store-changdong-2.jpg","store-songpa-2.jpg","store-changdong-3.jpg","store-changdong-4.jpg","dealer-interior-hero-hd.webp"].map(name=>"community/overview/"+name);
const samplePhotoSet = (i:number) => [samplePhotos[i],samplePhotos[(i+1)%samplePhotos.length]].map(riderReviewImage);
const sample: StoreReview[] = titles.map((title,i)=>({id:"store-example-"+(i+1),...{store:storeChoices[i===3||i===5?1:i===4||i===6?2:0].name,region:storeChoices[i===3||i===5?1:i===4||i===6?2:0].region},visit:"구매 상담 · 피팅",rating:i===3?4:5,date:dates[i],title,body:"매장에서 자전거의 특징과 사이즈를 상담하고 주행 자세를 비교해 보았습니다. 제품 선택과 관리 방법에 대한 설명을 들을 수 있었어요. (디자인 확인용 예시 후기 · 사진은 매장 및 정비 참고 이미지입니다.)",image:riderReviewImage(samplePhotos[i]),photos:samplePhotoSet(i),scores:[5,5,4,5],tags:["구매 상담","피팅"],helpful:12,consultTime:"약 1시간 30분",visitType:"예약 방문",purchase:"구매 완료",revisit:"있어요",sample:true}));
export function getStoreReviews(): StoreReview[] {try {return [...JSON.parse(localStorage.getItem("specialized-store-reviews")??"[]") as StoreReview[],...sample];}catch{return sample;}}
export function saveStoreReview(review:StoreReview){localStorage.setItem("specialized-store-reviews",JSON.stringify([review,...getStoreReviews().filter(r=>!r.sample)]));}

export function removeStoreReview(id: string, uid: string) {
    const saved = getStoreReviews().filter((item) => !item.sample);
    localStorage.setItem("specialized-store-reviews", JSON.stringify(saved.filter((item) => item.id !== id || item.ownerId !== uid)));
}
