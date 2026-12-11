import type { ProductPhoto } from "./productTypes";

// Exported original product images from shopping > 상품목록 · 컴포넌트.
// Match the exact manufacturer SKU or verified local filename, never a similar color.
const skuPhotos: Record<string, string> = {
    "74927-14": "TarmacTarmacSl9SwFrmsetMetwhtsilGldprlMetobsd.png",
    "93927-51": "VadoVadoSl402GunAgve.png",
    "94927-10": "TarmacTarmacSl9SLevelAxsWhtMajblumetMetobsd.png",
    "94927-50": "TarmacTarmacSl9CompAxsVivredWht.png",
    "94926-58": "TarmacTarmacSl8CompAxsRedtntSildst.png",
    "90625-66": "TarmacTarmacSl7SportDskpnkBrch.png",
    "93326-70": "SjSj15AlloyBntgldmetSndstnmet.png",
    "92422-70": "SirrusSirrusX30MrnBlkBlkrefl.png",
    "94423-52": "RoubaixRoubaixCompDplakemetMetwhtsge.png",
    "91827-55": "RockhopperRockhopperCompKhShdwsilSildstM29.png",
    "94026-70": "HotwalkHotwalkCalsunOrgzstOis.png",
    "93126-01": "EpicEpicWcSwMetpngrnOisLqdmet.png",
    "95426-63": "DivergeDivergeE5SportDknvyDlmmet.png",
    "95426-52": "DivergeDivergeE5CompShdwsilFjdmet.png",
    "94527-00": "DemoDemo11SwPdrndgotntBlktntWht.png",
    "91427-10": "CruxCrux5SLevelAxsRedprlRedwdBrch.png",
    "90022-64": "AllezAllezE5DiscSportTrptlTltntArctblu.png",
    "90022-62": "AllezAllezE5DiscSportTarblk.png",
    "90022-60": "AllezAllezE5DiscSportDovgryClgryCmlnlps.png",
    "90022-74": "AllezAllezE5DiscLgnbluClgryBlz.png",
    "97226-02": "AethosAethosSwAxsCarbDlmmet.png",
    "21026-030": "RovalAlpinistIiRdCockpitSatinCarbo.png",
    "60924-101": "SwPrevail3HlmtCePneGrn.png",
    "60923-100": "SwPrevail3HlmtCeBlkM.png",
    "60124-171": "Propero4HlmtCeWhtM.png",
    "60224-146": "Ambush3HlmtCeGrn.png",
    "60824-100": "AlignIiHlmtMipsCeAmbrglw.png",
    "4722-405": "AirToolCpro2TriggerBlk.png",
    "27223-2503": "SwPhenomMirrorSaddleBlk143.png",
    "27123-860": "PowerExpertMirrorSaddleBlk143.png",
    "27126-670": "PowerEvoProMirrorSaddleBlk.png",
    "61023-334": "Torch20RdShoeWht44.png",
    "41123-650": "SFCaveDrybagBlkOneSize.png"
};
const localPhotos: Record<string, string> = {
    "s-level.webp": "TarmacTarmacSl9SLevelAxsWhtMajblumetMetobsd.png",
    "comp.webp": "TarmacTarmacSl9CompAxsVivredWht.png",
    "shiv-ruby-side.png": "ShivShivTtSwModuleRbymetMetwhtsil.png",
    "shiv-black-side.webp": "ShivShivTtSwModuleTarblkMetwhtsil.png",
    "tarmac-frameset.webp": "TarmacTarmacSl9FrmsetMetwhtsilTarblk.png",
    "quick-step-frameset.webp": "TarmacTarmacSl9SwFrmsetTeamReplicaQsBluonyxCbltMornmst.png",
    "red-bull-frameset.webp": "TarmacTarmacSl9SwFrmsetTeamReplicaRbMetwhtsilWhtDpblu.png",
    "allez-dove-side.webp": "AllezAllezE5DiscSportDovgryClgryCmlnlps.png",
    "allez-teal-side.webp": "AllezAllezE5DiscSportTrptlTltntArctblu.png",
    "allez-black-side.webp": "AllezAllezE5DiscSportTarblk.png",
    "roubaix-lake-side.webp": "RoubaixRoubaixCompDplakemetMetwhtsge.png"
};
const originalScale: Record<string, number> = {
    "ShivShivTtSwModuleTarblkMetwhtsil.png": 1.607,
    "RockhopperRockhopperCompKhShdwsilSildstM29.png": 1.65,
    "TarmacTarmacSl9SLevelAxsWhtMajblumetMetobsd.png": 1.638,
    "Ambush3HlmtCeGrn.png": 1.122,
    "Torch20RdShoeWht44.png": 1.65,
    "AirToolCpro2TriggerBlk.png": 1.05,
    "TarmacTarmacSl9SwFrmsetTeamReplicaQsBluonyxCbltMornmst.png": 1.208,
    "SjSj15AlloyBntgldmetSndstnmet.png": 1.65,
    "SFCaveDrybagBlkOneSize.png": 1.129,
    "RoubaixRoubaixCompDplakemetMetwhtsge.png": 1.65,
    "TarmacTarmacSl9SwFrmsetMetwhtsilGldprlMetobsd.png": 1.23,
    "TarmacTarmacSl9FrmsetMetwhtsilTarblk.png": 1.196,
    "PowerEvoProMirrorSaddleBlk.png": 1.578,
    "AlignIiHlmtMipsCeAmbrglw.png": 1,
    "AethosAethosSwAxsCarbDlmmet.png": 1.638,
    "TarmacTarmacSl8CompAxsRedtntSildst.png": 1.63,
    "Propero4HlmtCeWhtM.png": 1.122,
    "SirrusSirrusX30MrnBlkBlkrefl.png": 1.65,
    "DemoDemo11SwPdrndgotntBlktntWht.png": 1.65,
    "RovalAlpinistIiRdCockpitSatinCarbo.png": 1.65,
    "DivergeDivergeE5SportDknvyDlmmet.png": 1.65,
    "AllezAllezE5DiscSportDovgryClgryCmlnlps.png": 1.65,
    "DivergeDivergeE5CompShdwsilFjdmet.png": 1.65,
    "HotwalkHotwalkCalsunOrgzstOis.png": 1.529,
    "AllezAllezE5DiscLgnbluClgryBlz.png": 1.65,
    "TarmacTarmacSl9CompAxsVivredWht.png": 1.63,
    "VadoVadoSl402GunAgve.png": 1.65,
    "EpicEpicWcSwMetpngrnOisLqdmet.png": 1.65,
    "ShivShivTtSwModuleRbymetMetwhtsil.png": 1.416,
    "AllezAllezE5DiscSportTrptlTltntArctblu.png": 1.65,
    "SwPrevail3HlmtCeBlkM.png": 1.126,
    "TarmacTarmacSl7SportDskpnkBrch.png": 1.638,
    "SwPhenomMirrorSaddleBlk143.png": 1.6,
    "SwPrevail3HlmtCePneGrn.png": 1.122,
    "TarmacTarmacSl9SwFrmsetTeamReplicaRbMetwhtsilWhtDpblu.png": 1.204,
    "CruxCrux5SLevelAxsRedprlRedwdBrch.png": 1.65,
    "PowerExpertMirrorSaddleBlk143.png": 1.557,
    "AllezAllezE5DiscSportTarblk.png": 1.65
};
// Vite includes these assets automatically in deployment, rather than relying on
// manually copied public paths. Missing assets fall back to the existing product image.
const bundledPhotos = import.meta.glob<string>("../assets/product-photos/*.png", {
    eager: true, import: "default", query: "?url",
});

export function originalProductGallery(gallery: readonly ProductPhoto[]): readonly ProductPhoto[] {
    return gallery.map((photo, index) => {
        // The component board supplies side/hero images, not alternate perspectives.
        if (index === 0) {
            const sources = [photo.image, photo.fallbackImage].filter((source): source is string => Boolean(source));
            for (const source of sources) {
                const file = source.split("?")[0].split("/").pop() ?? "";
                const sku = file.match(/^(\d{4,5}-\d{2,4})_/)?.[1];
                const original = localPhotos[file] ?? (sku ? skuPhotos[sku] : undefined);
                const bundled = original && bundledPhotos["../assets/product-photos/" + original];
                if (original && bundled) return {
                    ...photo, image: bundled, thumbnail: bundled,
                    fallbackImage: photo.fallbackImage ?? photo.image,
                    removeBackground: false, originalStudio: true,
                    framing: { scale: originalScale[original] ?? 1 },
                };
            }
        }
        // Keep original imagery for unmatched colors/angles; never erase the original shadow.
        return { ...photo, removeBackground: false, originalStudio: Boolean(photo.removeBackground) };
    });
}
