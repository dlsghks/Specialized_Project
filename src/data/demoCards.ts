export const issuerColors: Record<string, string> = {
    신한카드: "#0046ff", KB국민카드: "#ffbc00", 삼성카드: "#1428a0",
    현대카드: "#222222", 롯데카드: "#ed1c24", 우리카드: "#007bc3",
    하나카드: "#009490", NH농협카드: "#00a651", BC카드: "#e6002d",
};
export const demoCardIssuers = Object.keys(issuerColors);
export const cardTypes = ["신용", "체크"] as const;
export const demoCardNumber = "4242424242424242";
