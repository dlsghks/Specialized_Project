import type { ProductPhoto } from "./productTypes";

const cdn = "https://resources.specialized.com/media-libraries/mleF1gIlpsGs/images/containers/";
const studioPhotos: Readonly<Record<string, string>> = {
    "tarmac-s-level": "3HEcA5JYV0u9qU4Wadv0RnwpEdp/94927-10_TARMAC-SL9-S-LEVEL-AXS-WHT-MAJBLUMET-METOBSD_HERO-PDP.webp",
    "tarmac-comp": "3HEc8q2QzF31t61yJ8coAgExubV/94927-50_TARMAC-SL9-COMP-AXS-VIVRED-WHT_HERO-PDP.webp",
    "tarmac-frameset": "https://resources.specialized.com/image/74927-16_TARMAC-SL9-SW-FRMSET-CARB-SILHLG_HERO-PDP_DARK",
    "allez-dove-side": "3DKqaSuUqGoaJpCz9s104Mg6gBP/90022-60_ALLEZ-E5-DISC-SPORT-DOVGRY-CLGRY-CMLNLPS_HERO.webp",
    "allez-dove-front": "3DKqaTbDEpEW86zxKAbHH3NOmUp/90022-60_ALLEZ-E5-DISC-SPORT-DOVGRY-CLGRY-CMLNLPS_FDSQ.webp",
    "allez-dove-rear": "3DKqac95pzS7KI3hNAx2UhuRf8d/90022-60_ALLEZ-E5-DISC-SPORT-DOVGRY-CLGRY-CMLNLPS_RDSQ.webp",
    "allez-teal-side": "3DKqajky7fP7K8XrE5LTOwy7q6G/90022-64_ALLEZ-E5-DISC-SPORT-TRPTL-TLTNT-ARCTBLU_HERO.webp",
    "allez-teal-front": "3DKqasoBNnZurNhTlQFJtRGjoHY/90022-64_ALLEZ-E5-DISC-SPORT-TRPTL-TLTNT-ARCTBLU_FDSQ.webp",
    "allez-teal-rear": "3DKqax9x1DFBlrE4EQ5l028X2gP/90022-64_ALLEZ-E5-DISC-SPORT-TRPTL-TLTNT-ARCTBLU_RDSQ.webp",
    "allez-black-side": "3DKqaiCYUj7n2XSBUBGtMUB1kWZ/90022-62_ALLEZ-E5-DISC-SPORT-TARBLK_HERO.webp",
    "allez-black-front": "3DKqaczm3uGJNbAkb9RUO6GL3a4/90022-62_ALLEZ-E5-DISC-SPORT-TARBLK_FDSQ.webp",
    "allez-black-rear": "3DKqalLtfWOuwHh0EJT8vwQoCGu/90022-62_ALLEZ-E5-DISC-SPORT-TARBLK_RDSQ.webp",
    "roubaix-lake-side": "3DKwDt0r8ljEDfJSg8ngmee2HNc/94423-52_ROUBAIX-COMP-DPLAKEMET-METWHTSGE_HERO.webp",
    "roubaix-lake-front": "3DKwDsCdD8vPy2L785zHXfB7JMt/94423-52_ROUBAIX-COMP-DPLAKEMET-METWHTSGE_FDSQ.webp",
    "roubaix-lake-rear": "3DKwDiXGUZHR4ag4v7GbNJytjWK/94423-52_ROUBAIX-COMP-DPLAKEMET-METWHTSGE_RDSQ.webp",
    "roubaix-lake-cockpit": "3DKwDeSqZG8szrWiwlKQqSZimWn/94423-52_ROUBAIX-COMP-DPLAKEMET-METWHTSGE_D1-POV.webp",
    "roubaix-lake-head-tube": "3DKwDjwKM4e9IVWMuYKq4E77AbV/94423-52_ROUBAIX-COMP-DPLAKEMET-METWHTSGE_D3-HT.webp",
    "roubaix-dune-side": "3DKwDeIxTkmOCewO9lrcf9xY3VB/94423-51_ROUBAIX-COMP-REDGSTPRL-DUNEWHT-METOBSD_HERO.webp",
    "roubaix-dune-front": "3DKwDSSG9qdTeU3tPKup1ZuEthz/94423-51_ROUBAIX-COMP-REDGSTPRL-DUNEWHT-METOBSD_FDSQ.webp",
    "roubaix-dune-rear": "3DKwDs5AJdDSAwDXWuPuJYvgpOJ/94423-51_ROUBAIX-COMP-REDGSTPRL-DUNEWHT-METOBSD_RDSQ.webp",
    "roubaix-dune-cockpit": "3DKwDMHhFxKMaaqWydtliJN12VR/94423-51_ROUBAIX-COMP-REDGSTPRL-DUNEWHT-METOBSD_D1-POV.webp",
    "roubaix-dune-head-tube": "3DKwDglDi2FJ49RiMx0xMZbiZ5J/94423-51_ROUBAIX-COMP-REDGSTPRL-DUNEWHT-METOBSD_D3-HT.webp",
    "jett-20-cobalt-side": "3DKuO6dETYjzFpM4T3H4BvzYTwU/92722-52_JETT-20_HERO.webp",
    "jett-20-cobalt-front": "3DKuO4naP5kByH41yTXgJzeJLH2/92722-52_JETT-20_FDSQ.webp",
    "jett-20-cobalt-rear": "3DKuODRRQtiYJNJSIGkUBIdaOPu/92722-52_JETT-20_RDSQ.webp",
    "jett-20-black-side": "3DKuNstgjHyj5pwBl2JgfN01GbJ/92722-51_JETT-20_HERO.webp",
    "jett-20-black-front": "3DKuNzXBM8SysxcUXeALRs6RaQ7/92722-51_JETT-20_FDSQ.webp",
    "jett-20-black-rear": "3DKuO3OqSkWQqa9lH3Q7Mt4XCXR/92722-51_JETT-20_RDSQ.webp",
    "jett-20-oasis-side": "3DKuOR9p8gz7BFjMpeHHKB17ZJ0/92722-53_JETT-20_HERO.webp",
    "jett-20-oasis-front": "3DKuOH4LO8ZBxjdOPqeu55wnjpR/92722-53_JETT-20_FDSQ.webp",
    "jett-20-oasis-rear": "3DKuOW70BX5F86vh1V2vmaG5HnA/92722-53_JETT-20_RDSQ.webp",
    "jett-20-raspberry-side": "3DKuOY5SSkkHwzvdaDDFg3WNhmw/92722-54_JETT-20_HERO.webp",
    "jett-20-raspberry-front": "3DKuOX3JtPha8Ns3BAc1GL50P1o/92722-54_JETT-20_FDSQ.webp",
    "jett-20-raspberry-rear": "3DKuOW2iHPUFgQIRpKu6KSD0WcS/92722-54_JETT-20_RDSQ.webp",
    "hotwalk-sunshine": "3DKvts12rcOneGB0jyB0PlxKNmP/94026-70_HOTWALK-CALSUN-ORGZST-OIS_HERO-PDP.webp",
    "hotwalk-oasis": "3DKvu5awdu3eccQgETUf7Gf7Sl3/94026-71_HOTWALK-OIS-PNGRN-DUNEWHT_HERO-PDP.webp",
    "hotwalk-purple": "3DQ1lJmBSPVKN7RPfdFvgFGltOR/94026-72_HOTWALK-PRPHZ-PST-DSRTRS_HERO-PDP",
    "hotwalk-sky-blue": "3DKvuYcPGAx4zK61afDrRBtvAqE/94026-73_HOTWALK-SKYBLU-LGNBLU-CALSUN_HERO-PDP.webp",
    "stumpjumper-obsidian-side": "3DKv4dP01XFW3HSyal0RUD7RHlP/93326-71_SJ-15-ALLOY-METOBSD-SNDSTNMET_HERO-PDP.webp",
    "stumpjumper-obsidian-front": "3DKv4ePn1BfZjpz1zLb9gGrayAt/93326-71_SJ-15-ALLOY-METOBSD-SNDSTNMET_FDSQ.webp",
    "stumpjumper-obsidian-rear": "3DKv4mxCkhdQvQstHnU6R704ukz/93326-71_SJ-15-ALLOY-METOBSD-SNDSTNMET_RDSQ.webp",
    "stumpjumper-gold-side": "3DKv4hFaa6IVQ0ZaauZLM2fdA9I/93326-70_SJ-15-ALLOY-BNTGLDMET-SNDSTNMET_HERO-PDP.webp",
    "stumpjumper-gold-front": "3DKv4OVoTG6LaZJgemsqTjfVcD8/93326-70_SJ-15-ALLOY-BNTGLDMET-SNDSTNMET_FDSQ.webp",
};

export function studioBikePhoto(key: string, localImage: string, label: string): ProductPhoto {
    const path = studioPhotos[key];
    const source = path.startsWith("https://") ? path : cdn + path;
    return {
        label,
        image: source + "?fit=max&w=2000&q=90&fm=webp",
        thumbnail: source + "?fit=max&w=240&q=78&fm=webp",
        fallbackImage: localImage,
        framing: label === "측면" ? { scale: 0.9 } : undefined,
    };
}
