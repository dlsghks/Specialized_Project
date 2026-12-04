import type { SyntheticEvent } from "react";

const cdn = "https://resources.specialized.com/images/b451zfdu/production/";
const originalPhotos: Partial<Record<string, string>> = {
    "athletes/adrien-boichis.webp": "2b9c4d69a32f7f6b0476c52c7e5efadf228883a0-1488x2720.webp",
    "athletes/anna-van-der-breggen.webp": "8fe4d1b870d9acbcf0dbc0716627e717ff6049d0-1488x2720.webp",
    "athletes/celia-gery.webp": "605b6988102518d8b6a74f93f0baf5894a2aefda-1488x2720.webp",
    "athletes/christopher-blevins.webp": "98d9de5beeaceec9d4c43b4c84257bf64558a611-1488x2720.webp",
    "athletes/demi-vollering.webp": "4cd3711c79de4a1b1c561fb24c2d194b37beddc9-1488x2720.webp",
    "athletes/evita-muzic.webp": "3177c0a9723166ef60dd512bc5db8895d5abef10-1488x2720.webp",
    "athletes/finn-iles.webp": "5d9e1de80778be8e51deda049084229a34c2f0a6-1488x2720.webp",
    "athletes/florian-lipowitz.webp": "f23caa86c23049a5ec936a46789b364337a8dd70-1488x2720.webp",
    "athletes/giulio-pellizzari.webp": "98936604f773b06f8eb8e0aaeac2845c98d97c85-1488x2720.webp",
    "athletes/haley-batten.webp": "4c15eee0eb8e2c7493cdd6d484911d9b86bc64eb-1488x2720.webp",
    "athletes/jordan-williams.webp": "5fd68adf97e74246dce06a3608dbd0f648d58b39-1488x2720.webp",
    "athletes/juliette-labous.webp": "00640cfa88ed2fe84797989620ba96cc0712bcfb-1488x2720.webp",
    "athletes/loic-bruni.webp": "e93123c23d99c3692164a8974525da2b7a1a5a45-1488x2720.webp",
    "athletes/lorena-wiebes.webp": "22ef2bbdeac8d5f9ad8aa76f15f34959e8edfde3-1488x2720.webp",
    "athletes/lorenzo-finn.webp": "e470878df81bd23810a7e06ef5d1d13fc81af5b1-1488x2720.webp",
    "athletes/lotte-kopecky.webp": "d2c1a2c46e730016f7cbd8f9552afb6ebc5f0f1d-1488x2720.webp",
    "athletes/martin-vidaurre.webp": "38449bb1dd8a123d3397bf37e44b5751367183bb-1488x2720.webp",
    "athletes/mischa-bredewold.webp": "b216c89f000283700153212a9521d6a4e5c5ede5-1488x2720.webp",
    "athletes/remco-evenepoel.webp": "f4fbf5229c9dd98bd724ddb4d64c934eb35a297e-1488x2720.webp",
    "athletes/rosa-marie-jensen.webp": "d3f5a58cbc5bfb52e3790940f8446d28008f140d-1488x2720.webp",
    "athletes/sina-frei.webp": "840aad6fbab6cf9ae83604a7ca465875a60fb598-1488x2720.webp",
    "athletes/victor-koretzky.webp": "6cf025958bb290f12acf7583b23034c6f249d2b7-1488x2720.webp",
    "details/demi-race-hero.webp": "783f24bf94c917c066d858e6b81859e15e6070a0-5760x2432.jpg",
    "stories-hero.webp": "a42da7d56a943157aae9081d40a50ab4ed6b7781-3000x2000.webp",
    "stories/adrien-boichis.webp": "b9de7ac88f3551c9e62ec78d94c5eb58f88fbc2d-1500x1000.webp",
    "stories/christopher-blevins.webp": "ce80506a4f3b793911a2c06e38bef4566bd3be11-1500x1000.webp",
    "stories/finn-iles.webp": "6096529353bc11045e92cc18252d6514d79ed397-1500x1000.webp",
    "stories/haley-batten.webp": "1ab160744864a49fb15960bc7884f85810d00b6e-1500x1000.webp",
    "stories/jordan-williams.webp": "4ad20dd8a740952ec911e2bab06389385bc866c7-1500x1000.webp",
    "stories/loic-bruni.webp": "34aba1d1ad98aca6af9a42e08c2d441b1fc462dc-1500x1000.webp",
    "stories/martin-vidaurre.webp": "9d36b59ab91a6c4eefd7618ac16c4df506113128-1500x1000.webp",
    "stories/rosa-marie-jensen.webp": "f175faac98d1867e47a55a73b495cf622b813a60-1500x1000.webp",
    "stories/sina-frei.webp": "dc83f42e5adab4b670f78cc80367ff482039a067-1500x1000.webp",
    "stories/specialized-radial-mtb-tires.webp": "8e2c686b0b52563152a042670b8935249d569cbd-1110x740.webp",
    "stories/tarmac-sl9-bike-level-guide.webp": "10f7670a0d1a122ec29c9fc73ea16b28dcd0c36f-1500x1000.webp",
    "stories/victor-koretzky.webp": "d3b35958ac8bb3126eb18bbb2e9312745cf06f6d-1500x1000.webp",
};

export function communityPhotoSources(path: string, sizes: string, widths: readonly number[]) {
    const original = originalPhotos[path];
    if (!original) return {};

    const originalWidth = Number(original.match(/-(\d+)x\d+\./)?.[1]);
    const sourceWidths = [...new Set(widths.map((width) => Math.min(width, originalWidth)))];

    return {
        sizes,
        srcSet: sourceWidths.map((width) => `${cdn}${original}?w=${width}&fit=max&fm=webp&q=88 ${width}w`).join(", "),
        onError: ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => currentTarget.removeAttribute("srcset"),
    };
}
