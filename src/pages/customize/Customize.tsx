import { CarouselArrow } from "../../components/ui/CarouselArrow";
import { PageLoading } from "../../components/ui/PageLoading";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bookmark, Check, ChevronDown, ChevronUp, CircleHelp, Box, MousePointerClick, SquareCheck, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { Link, useLocation, useNavigate, useNavigationType, useParams, useSearchParams } from "react-router-dom";
import "../../styles/pages/Customize.scss";
import { getAccountUser, readAccountList, saveAccountEntry, subscribeAccountActivity } from "../../data/accountActivity";
import { addCartItem, calculateTotals, gearCartItem, replaceCartItem, useShop } from "../../data/commerce";
import { studioPhotoProps } from "../../components/products/removePhotoBackground";
import { photoFramingStyle } from "../../data/photoFraming";

import { gearImage, type GearItem } from "../../data/commerce/gearCart";
import { bikePhoto, customizeBikes, customizeCategories, defaultRecommendedGear, type CustomizeBike, type FrameColor } from "../../data/customize/customizeBikes";
import { partImage, partSteps, type PartCatalog, type PartKind } from "../../data/customize/customizeParts";

const BikePreview3D = lazy(() => import("../../components/customize/BikePreview3D").catch(() => ({ default: UnavailablePreview })));

function UnavailablePreview({ onUnavailable }: { onUnavailable: () => void }) {
    useEffect(onUnavailable, [onUnavailable]);
    return <></>;
}

const firstPartStep = 4;
const steps = ["CATEGORY", "MODEL", "SIZE", "COLOR", ...partSteps.map(({ label }) => label), "추천 장비", "각인"];
const gearStep = steps.length - 2;
const engravingStep = steps.length - 1;
const categoryNames: Record<string, string> = { "tarmac-sl9": "ROAD", "crux-5": "GRAVEL", "demo-11": "MOUNTAIN" };
const engravingFonts = ["이탤릭", "스탠다드", "라이트"] as const;
type EngravingFont = typeof engravingFonts[number];

type Build = {
    engraving?: { text: string; font: EngravingFont };
    size: number | string | null;
    color: number | null;
    parts: Partial<Record<PartKind, string | null>>;
};

type LoginBuildDraft = {
    build: Partial<Build>;
    categoryId: string;
    step: number;
    furthestStep: number;
    gearImages: string[];
    summaryOpen: boolean;
};

function parseLoginBuild(value: unknown): LoginBuildDraft | undefined {
    if (!value || typeof value !== "object") return undefined;
    const draft = value as Partial<LoginBuildDraft>;
    if (!draft.build || typeof draft.build !== "object" || typeof draft.categoryId !== "string"
        || !Object.hasOwn(customizeCategories, draft.categoryId)
        || !Number.isInteger(draft.step) || !Number.isInteger(draft.furthestStep)
        || !Array.isArray(draft.gearImages)) return undefined;
    const step = Math.max(0, Math.min(steps.length, draft.step!));
    const furthestStep = Math.max(step, Math.min(steps.length, draft.furthestStep!));
    return {
        build: draft.build, categoryId: draft.categoryId, step, furthestStep,
        gearImages: draft.gearImages.filter((image): image is string => typeof image === "string"),
        summaryOpen: draft.summaryOpen !== false,
    };
}

function restoreBuild(saved: Partial<Build> | null, sizes: (number | string)[], colors: FrameColor[], catalog: PartCatalog, confirmedParts = 0): Build {
    const parts: Build["parts"] = {};
    partSteps.forEach(({ key }, index) => {
        const choice = saved?.parts?.[key];
        if (choice === null || (choice && catalog[key].some(({ id }) => id === choice))) {
            parts[key] = choice;
        } else if (!saved?.parts && index < confirmedParts) {
            parts[key] = null;
        }
    });

    return {
        size: saved?.size != null && sizes.includes(saved.size) ? saved.size : null,
        color: typeof saved?.color === "number" && Number.isInteger(saved.color) && colors[saved.color] ? saved.color : null,
        parts,
        engraving: saved?.engraving && engravingFonts.includes(saved.engraving.font) ? { text: String(saved.engraving.text ?? "").toUpperCase().replace(/[^A-Z0-9 ]/g, "").slice(0, 12), font: saved.engraving.font } : undefined,
    };
}

export function customCartBuild(id: string) {
    if (!id.startsWith('["custom",')) return null;
    try {
        const data: unknown = JSON.parse(id);
        if (!Array.isArray(data) || (data.length !== 4 + partSteps.length && data.length !== 5 + partSteps.length)) return null;
        const [, bikeId, size, colorName, ...choices] = data;
        const bike = customizeBikes.find((entry) => entry.id === bikeId);
        if (!bike || !bike.sizes.includes(size)) return null;
        const color = bike.colors.findIndex((entry) => entry.name === colorName);
        if (color < 0) return null;
        const build = restoreBuild({ size, color, parts: Object.fromEntries(partSteps.map(({ key }, index) => [key, choices[index]])), engraving: choices[partSteps.length] }, bike.sizes, bike.colors, bike.parts);
        if (partSteps.some(({ key }) => build.parts[key] === undefined)) return null;
        return { bikeId: bike.id, build };
    } catch {
        return null;
    }
}

// A configuration is transient unless the signed-in user explicitly saves it.
function clearLegacyBuildDrafts() {
    // Remove only obsolete, unscoped configurator caches. Account builds and carts are untouched.
    try {
        for (const bike of customizeBikes) localStorage.removeItem(`specialized-${bike.id}-build`);
    } catch {
        // Storage may be disabled by the browser.
    }
    try {
        for (const key of Object.keys(sessionStorage)) {
            if (customizeBikes.some(({ id }) =>
                key.startsWith(`specialized-${id}-draft-`) || key.startsWith(`specialized-start-${id}-`))) {
                sessionStorage.removeItem(key);
            }
        }
    } catch {
        // No storage access is needed to configure a bike.
    }
}

function useBuildMember() {
    const [uid, setUid] = useState<string | null | undefined>(undefined);

    useEffect(() => {
        let active = true;
        let unsubscribe: (() => void) | undefined;
        void import("../../firebase/firebase").then(({ auth }) => {
            if (!active) return;
            unsubscribe = auth.onAuthStateChanged(
                (user) => { if (active) setUid(user && !user.isAnonymous ? user.uid : null); },
                () => { if (active) setUid(null); },
            );
        }).catch(() => { if (active) setUid(null); });
        return () => {
            active = false;
            unsubscribe?.();
        };
    }, []);

    return uid;
}

const stepDescriptions = ["카테고리를 선택하세요", "모델을 선택하세요", "사이즈를 선택하세요", "컬러를 선택하세요",
    "타이어를 선택하세요", "휠을 선택하세요", "핸들바를 선택하세요", "안장을 선택하세요", "추천 장비를 확인하세요", "각인 문구를 입력하세요"];

function BuildSteps({ step, furthestStep, onSelect, detail = false }: { step: number; furthestStep: number; onSelect: (step: number) => void; detail?: boolean }) {
    const track = useRef<HTMLElement>(null);
    useLayoutEffect(() => {
        const nav = track.current;
        const current = nav?.querySelector('[aria-current="step"]');
        if (!nav || !current) return;
        const visible = nav.getBoundingClientRect();
        const item = current.getBoundingClientRect();
        nav.scrollLeft += item.left < visible.left ? item.left - visible.left : Math.max(0, item.right - visible.right);
    }, [step]);

    return (
        <nav ref={track} className="bike-build__steps" aria-label="커스터마이징 단계">
            {steps.map((label, index) => (
                <button key={label} type="button" data-completed={detail && index < step} aria-current={step === index ? "step" : undefined} disabled={index > furthestStep} onClick={() => onSelect(index)}>
                    <span className="bike-build__step-marker"><span>{detail && index < step ? <Check size={14} aria-hidden="true" /> : index + 1}</span></span>
                    <span>{label}{detail && step === index && <small>{stepDescriptions[index]}</small>}</span>
                </button>
            ))}
        </nav>
    );
}

function OptionPhoto({ src, scale, removeBackground }: { src: string; scale?: number; removeBackground?: boolean }) {
    return (
        <span className="bike-build__option-photo">
            <img key={src} src={src} {...studioPhotoProps({ image: src, removeBackground })} alt="" width={640} height={360} style={{ scale }} />
        </span>
    );
}

function CategoryOptions({ categoryId, onSelect, compact = false }: { categoryId?: string; compact?: boolean; onSelect: (id: string) => void }) {
    const categoryIds = [...new Set(customizeBikes.map(({ categoryId }) => categoryId))];
    return categoryIds.map((id) => {
        const { label, image } = customizeCategories[id];
        return (
            <button key={id} type="button" className="bike-build__option bike-build__bike-card bike-build__category-card"
                aria-pressed={categoryId === id} onClick={() => onSelect(id)}>
                {!compact && <OptionPhoto src={`${import.meta.env.BASE_URL}images/customize/categories/${image}`} />}
                <strong>{categoryNames[id] ?? label}</strong>
                {compact && categoryId === id && <SelectionCheck />}
            </button>
        );
    });
}

function ModelOption({ bike }: { bike: CustomizeBike }) {
    return (
        <Link className="bike-build__option bike-build__bike-card" to={`/customize/${bike.id}`} state={{ modelSelected: true }}>
            <OptionPhoto src={bike.colors[0].image ?? bikePhoto(bike.image)} />
            <span className="bike-build__option-info"><strong>{bike.name}</strong><small>{categoryNames[bike.categoryId]}</small></span>
        </Link>
    );
}

export function CustomizeStart() {
    const [params] = useSearchParams();
    const { key } = useLocation();
    const memberUid = useBuildMember();
    const categoryId = params.get("category");
    const selected = customizeBikes.find((bike) => bike.categoryId === categoryId);
    const bike = selected ?? customizeBikes[0];

    useLayoutEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    // The entry route uses the same viewer and step rail as every other stage.
    return <BikeCustomizer key={`start:${bike.id}:${key}`} bike={bike}
        initialStep={selected ? 1 : 0} memberUid={memberUid} fromStart />;
}

export function Customize() {
    const { id } = useParams();
    const { key, state } = useLocation();
    const navigationType = useNavigationType();
    const memberUid = useBuildMember();
    const bike = customizeBikes.find((item) => item.id === id);
    const editId = typeof state?.editId === "string" ? state.editId : undefined;
    const edit = editId ? customCartBuild(editId) : null;
    const editing = edit && edit.bikeId === bike?.id;

    // Explicitly opened cart edits are preserved even for guests. A saved account
    // build can be restored only from a fresh member-account navigation, not from history.
    const openingSavedBuild = navigationType !== "POP" && Boolean(state?.savedBuild);
    const openingLoginBuild = navigationType !== "POP" ? parseLoginBuild(state?.loginBuild) : undefined;
    if (bike && (openingLoginBuild || (!editing && openingSavedBuild)) && memberUid === undefined) return <PageLoading />;
    const loginBuild = memberUid ? openingLoginBuild : undefined;
    const savedBuild = !editing && openingSavedBuild && memberUid && state?.savedBuild
        && readAccountList(memberUid, "builds").some((entry) =>
            entry.href === `/customize/${bike?.id}` && JSON.stringify(entry.configuration) === JSON.stringify(state.savedBuild))
        ? state.savedBuild as Partial<Build>
        : undefined;
    const modelSelected = navigationType !== "POP" && Boolean(state?.modelSelected);
    return bike ? <BikeCustomizer key={`${bike.id}:${key}:${savedBuild || loginBuild ? memberUid : "default"}`} bike={bike}
        initialStep={loginBuild?.step ?? (editing || modelSelected || savedBuild ? 2 : 0)}
        savedBuild={loginBuild?.build ?? (editing ? edit.build : savedBuild)} editId={editing ? editId : undefined}
        memberUid={memberUid} loginBuild={loginBuild} /> : <Link to="/customize">카테고리 선택으로 돌아가기</Link>;
}

function SelectionCheck() {
    return <span className="bike-build__color-check" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>;
}

function DetailOptions({ label, description, count, selectedCount = 0, actions, children }: {
    label: string; description: string; count: number; selectedCount?: number; actions?: React.ReactNode; children: React.ReactNode;
}) {
    const rail = useRef<HTMLDivElement>(null);
    const [edges, setEdges] = useState({ start: true, end: true });
    const updateEdges = useCallback(() => {
        const element = rail.current;
        if (!element) return;
        const { scrollLeft, scrollWidth, clientWidth } = element;
        setEdges({ start: scrollLeft <= 1, end: scrollLeft + clientWidth >= scrollWidth - 1 });
    }, []);

    useLayoutEffect(() => {
        const element = rail.current;
        if (!element) return;
        const observer = new ResizeObserver(updateEdges);
        observer.observe(element);
        updateEdges();
        return () => observer.disconnect();
    }, [count, updateEdges]);

    const scrollOptions = (direction: number) => {
        const element = rail.current;
        if (!element) return;
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        element.scrollBy({ left: direction * element.clientWidth * .8, behavior: reducedMotion ? "instant" : "smooth" });
    };

    return (
        <section className="bike-build__options" data-option={label} data-gear={label === "추천 장비"} data-engraving={label === "각인"} aria-label={`${label} 옵션`}>
            <div className="bike-build__options-heading">
                <h2>{label}</h2>
                <span>{label === "각인" ? description : label === "COLOR" ? `프레임 컬러 · ${count}개` : `${count}개 ${label === "CATEGORY" ? "카테고리" : label === "MODEL" ? "모델" : label === "SIZE" ? "사이즈" : "제품"}${label === "추천 장비" && selectedCount > 1 ? ` · ${selectedCount}개 선택` : ""}`}</span>
                <div className="bike-build__options-actions">{actions}</div>
            </div>
            <div className="bike-build__option-carousel" data-overflow={!edges.start || !edges.end}>
                <div className="bike-build__option-rail" ref={rail} onScroll={updateEdges}>
                    {children}
                </div>
                <div className="bike-build__option-arrows" hidden={label === "각인" || (edges.start && edges.end)}>
                    <CarouselArrow direction="previous" label="이전 옵션" disabled={edges.start} onClick={() => scrollOptions(-1)} icon={{ size: 16 }} />
                    <CarouselArrow direction="next" label="다음 옵션" disabled={edges.end} onClick={() => scrollOptions(1)} icon={{ size: 16 }} />
                </div>
            </div>
        </section>
    );
}

function BikeCustomizer({ bike, initialStep, savedBuild, editId, memberUid, loginBuild, fromStart = false }: { bike: CustomizeBike; initialStep: number; savedBuild?: Partial<Build>; editId?: string; memberUid: string | null | undefined; loginBuild?: LoginBuildDraft; fromStart?: boolean }) {
    const { name: model, sizes, colors, price, parts: catalog } = bike;
    const gear = bike.gear ?? defaultRecommendedGear;
    const navigate = useNavigate();
    useEffect(clearLegacyBuildDrafts, []);
    const [categoryId, setCategoryId] = useState(loginBuild?.categoryId ?? bike.categoryId);
    const [build, setBuild] = useState<Build>(() => {
        const restored = restoreBuild(savedBuild ?? null, sizes, colors, catalog);
        return {
            ...restored,
            size: restored.size ?? sizes[0] ?? null,
            color: restored.color ?? 0,
            parts: Object.fromEntries(partSteps.map(({ key }) => [
                key, restored.parts[key] ?? catalog[key][0]?.id,
            ])),
        } satisfies Build;
    });
    const previewColor = colors[build.color ?? 0];
    const requestedColor = previewColor.image ? previewColor : colors[0];
    const [stageColor, setStageColor] = useState(requestedColor);
    const [failedColor, setFailedColor] = useState<FrameColor | null>(null);
    const basePhoto = bikePhoto(bike.image);

    useEffect(() => {
        if (requestedColor === stageColor) return;

        const photo = new Image();
        photo.src = requestedColor.image ?? basePhoto;
        let current = true;
        void photo.decode().then(() => {
            if (current) {
                setStageColor(requestedColor);
                setFailedColor(null);
            }
        }, () => {
            if (current) setFailedColor(requestedColor);
        });
        return () => { current = false; };
    }, [requestedColor, stageColor, basePhoto]);
    const [step, setStep] = useState(initialStep);
    const [furthestStep, setFurthestStep] = useState(loginBuild?.furthestStep ?? (editId ? engravingStep : initialStep));
    const activePart = partSteps[step - firstPartStep];
    const engraving = build.engraving ?? { text: "", font: "이탤릭" as EngravingFont };
    const setEngraving = (text: string, font: EngravingFont = engraving.font) => setBuild(current => ({ ...current, engraving: { text: text.toUpperCase().replace(/[^A-Z0-9 ]/g, "").slice(0, 12), font } }));
    const changeStep = (nextStep: number) => {
        if (nextStep === step) return;
        setOverviewStep(null);
        setStep(nextStep);
    };
    const canAdvance = step === 1 ? categoryId === bike.categoryId
        : step === 2 ? build.size !== null
        : step === 3 ? build.color !== null
        : activePart ? build.parts[activePart.key] !== undefined
        : true;
    const advance = () => {
        if (!canAdvance) return;
        if (fromStart && step === 1) {
            navigate(`/customize/${bike.id}`, { state: { modelSelected: true } });
            return;
        }
        if (activePart) setZoom(1);
        const nextStep = step + 1;
        setFurthestStep((furthest) => Math.max(furthest, nextStep));
        changeStep(nextStep);
    };
    const selectPart = (kind: PartKind, id: string | null) => {
        setBuild((current) => ({ ...current, parts: { ...current.parts, [kind]: id } }));
    };
    const [summaryOpen, setSummaryOpen] = useState(loginBuild?.summaryOpen ?? true);

    const [helpOpen, setHelpOpen] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [webGLUnavailable, setWebGLUnavailable] = useState(false);
    const show3D = !webGLUnavailable;
    const [cameraReset, setCameraReset] = useState(0);
    const [overviewStep, setOverviewStep] = useState<number | null>(null);
    const overview = overviewStep === step;
    const partZoom = useRef(1);
    const canTogglePartView = show3D && Boolean(activePart);
    const toggleCameraView = () => {
        if (canTogglePartView && overview) {
            setZoom(partZoom.current);
            setOverviewStep(null);
        } else {
            partZoom.current = zoom;
            setZoom(1);
            if (canTogglePartView) setOverviewStep(step);
        }
        setCameraReset((current) => current + 1);
    };
    const on3DUnavailable = useCallback(() => {
        setWebGLUnavailable(true);
    }, []);
    const [notice, setNotice] = useState("");
    const { cart: cartItems } = useShop();
    const [addingBike, setAddingBike] = useState(false);
    const purchasePending = useRef(false);
    const [selectedGearImages, setSelectedGearImages] = useState<string[]>(() => loginBuild?.gearImages.filter(image => gear.some(item => item.image === image)) ?? []);
    const selectedGear = gear.filter(({ image }) => selectedGearImages.includes(image));
    const summaryGear = selectedGear.map(gearCartItem);
    const buildTotal = price + calculateTotals(summaryGear).subtotal;

    const toggleGear = (item: GearItem) => {
        setSelectedGearImages(current => current.includes(item.image)
            ? current.filter(image => image !== item.image)
            : [...current, item.image]);
    };

    const helpToggle = useRef<HTMLButtonElement>(null);
    const closeHelp = () => {
        setHelpOpen(false);
        helpToggle.current?.focus();
    };
    const values = [
        categoryNames[categoryId] ?? categoryId,
        categoryId === bike.categoryId ? model.toUpperCase() : undefined,
        build.size?.toString(),
        build.color === null ? undefined : colors[build.color].name,
        ...partSteps.map(({ key }) => {
            const id = build.parts[key];
            return id === null ? catalog[key][0]?.name : catalog[key].find((option) => option.id === id)?.name;
        }),
    ];

    const modelOptions = customizeBikes.filter((item) => item.categoryId === categoryId);
    const optionCount = activePart ? catalog[activePart.key].length
        : [Object.keys(customizeCategories).length, modelOptions.length, sizes.length, colors.length][step] ?? gear.length;
    const optionDescription = ["자전거 카테고리", "자전거 모델", "프레임 사이즈", "프레임 컬러",
        "타이어", "휠", "핸들바", "안장", "추천 제품", "선택 사항"][step];

    const canAddBike = !fromStart && furthestStep >= 2 && categoryId === bike.categoryId && build.size !== null && build.color !== null && partSteps.every(({ key }) => build.parts[key] !== undefined);
    const configuredId = JSON.stringify(["custom", bike.id, build.size, previewColor.name, ...partSteps.map(({ key }) => build.parts[key]), ...(engraving.text ? [engraving] : [])]);

    // Reflect the signed-in member's actual saved configurations, not a transient click.
    const isBuildSaved = useSyncExternalStore(
        subscribeAccountActivity,
        () => Boolean(memberUid && readAccountList(memberUid, "builds").some(({ id }) => id === configuredId)),
        () => false,
    );
    const bikeInCart = cartItems.some(({ id }) => id === configuredId);

    const addBike = async (buyNow: boolean) => {
        if (!canAddBike || purchasePending.current) return;
        purchasePending.current = true;
        setAddingBike(true);
        setNotice("");
        try {
            const item = {
                id: configuredId,
                name: model,
                price,
                quantity: 1,
                image: requestedColor.image ?? basePhoto,
                pickupOnly: true,
                options: [`색상 ${previewColor.name}`, `사이즈 ${build.size}`, ...values.slice(firstPartStep).filter((value): value is string => Boolean(value && value !== "기본 구성")), ...(engraving.text ? [`각인 ${engraving.text} · ${engraving.font}`] : [])],
            };
            if (editId) {
                await replaceCartItem(editId, item);
                for (const accessory of summaryGear) await addCartItem(accessory, true);
                navigate("/cart", { replace: true });
                return;
            }
            await addCartItem(item, true);
            for (const accessory of summaryGear) await addCartItem(accessory, true);
            if (buyNow) navigate("/checkout", { state: { buyNowIds: [configuredId, ...summaryGear.map(({ id }) => id)] } });
            else setNotice("구성한 자전거를 장바구니에 담았어요.");
        } catch (error) {
            setNotice(editId && error instanceof Error ? error.message : "자전거를 장바구니에 담지 못했어요.");
        } finally {
            purchasePending.current = false;
            setAddingBike(false);
        }
    };

    const loginForSave = () => {
        // This is an explicit login handoff only, not automatic draft persistence.
        // Back/refresh does not reload this draft; only a successful login returns it.
        const loginBuild: LoginBuildDraft = {
            build, categoryId, step, furthestStep,
            gearImages: selectedGearImages, summaryOpen,
        };
        navigate("/login", {
            state: {
                returnTo: `/customize/${bike.id}`,
                returnState: { loginBuild, ...(editId ? { editId } : {}) },
            },
        });
    };

    const save = async () => {
        setNotice("");
        // Check Firebase even if the authentication listener is still loading.
        try {
            const user = await getAccountUser();
            if (!user || user.isAnonymous) {
                loginForSave();
                return;
            }
            if (memberUid && user.uid !== memberUid) {
                setNotice("로그인 상태가 변경됐어요. 다시 저장해 주세요.");
                return;
            }
            const image = requestedColor.image ?? basePhoto;
            saveAccountEntry(user.uid, "builds", {
                id: configuredId, title: model, image, configuration: build, href: `/customize/${bike.id}`,
                details: [previewColor.name, build.size !== null ? `사이즈 ${build.size}` : undefined].filter(Boolean).join(" · "),
                date: new Date().toISOString(),
                cartItem: canAddBike ? {
                    id: configuredId, name: model, price, image, quantity: 1, pickupOnly: true,
                    options: [`색상 ${previewColor.name}`, `사이즈 ${build.size}`, ...values.slice(firstPartStep).filter((value): value is string => Boolean(value && value !== "기본 구성")), ...(engraving.text ? [`각인 ${engraving.text} · ${engraving.font}`] : [])],
                } : undefined,
            });
        } catch {
            if (!memberUid) loginForSave();
            else setNotice("구성을 저장하지 못했어요.");
        }
    };

    const photoPreview = (
        <div className="bike-build__stage-photo" style={{ scale: zoom }}>
            <img key={stageColor.image ?? basePhoto} src={stageColor.image ?? basePhoto} width={900} height={506}
                alt={stageColor.image ? `${model} · ${stageColor.name}` : model} style={photoFramingStyle(stageColor.framing)} />
        </div>
    );

    return (
        <article className="bike-build bike-build--detail" data-engraving-step={step === engravingStep} data-step={step}>
            <div className="bike-build__configurator">
                <div className="bike-build__workspace" data-summary={summaryOpen}>
                    <section className="bike-build__preview" aria-label="자전거 미리보기">
                        <header><span>CONFIGURE</span><h1>{model}</h1></header>
                        <button ref={helpToggle} type="button" className="bike-build__help" aria-controls="bike-build-help" aria-label="커스터마이징 도움말" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>
                            <CircleHelp size={16} aria-hidden="true" /> 도움말
                        </button>
                        <section id="bike-build-help" className="bike-build__help-panel" aria-labelledby="bike-build-help-title" hidden={!helpOpen}
                            onKeyDown={(event) => { if (event.key === "Escape") closeHelp(); }}>
                            <div className="bike-build__help-heading">
                                <div className="bike-build__help-title">
                                    <span>HELP</span>
                                    <h2 id="bike-build-help-title">3D 커스터마이징 도움말</h2>
                                    <p>세 가지만 알면 바로 시작할 수 있어요.</p>
                                </div>
                                <button type="button" aria-label="도움말 닫기" onClick={closeHelp}><X size={20} aria-hidden="true" /></button>
                            </div>
                            <ul>
                                <li><span><MousePointerClick size={20} aria-hidden="true" /></span><div><strong>옵션 선택</strong><p>아래 단계 바에서 옵션을 골라 주세요.</p></div></li>
                                <li><span><Box size={20} aria-hidden="true" /></span><div><strong>3D 화면 조작</strong><p>드래그로 자전거를 회전하고,<br />버튼으로 확대 · 축소해요.</p></div></li>
                                <li><span><SquareCheck size={20} aria-hidden="true" /></span><div><strong>선택 결과 확인</strong><p>3D 화면과 SUMMARY에 바로 반영돼요.</p></div></li>
                            </ul>
                        </section>
                        <div className="bike-build__stage" data-view={show3D ? "3d" : "photo"}>
                            {show3D ? (
                                <Suspense fallback={photoPreview}>
                                    <BikePreview3D kind={bike.categoryId} color={build.color ?? 0} parts={build.parts}
                                        part={activePart?.key} overview={overview} zoom={zoom} cameraReset={cameraReset} onUnavailable={on3DUnavailable} />
                                </Suspense>
                            ) : photoPreview}
                            {step >= engravingStep && engraving.text && (
                                <div className="bike-build__engraving-preview" data-font={engraving.font}>
                                    <span className="bike-build__engraving-marker" aria-hidden="true" />
                                    <span className="bike-build__engraving-connector" aria-hidden="true" />
                                    <div className="bike-build__engraving-card">
                                        <small>각인 미리보기</small>
                                        <strong>{engraving.text}</strong>
                                        <span>글꼴 · {engraving.font}</span>
                                    </div>
                                </div>
                            )}
                        </div>
                        {webGLUnavailable && <p className="bike-build__mode-note" role="status">이 브라우저에서는 사진으로 미리보기를 표시해요.</p>}
                        {show3D && <p className="bike-build__mode-note">3D 데모 · 드래그하여 회전</p>}
                        {!show3D && !previewColor.image && <p className="bike-build__preview-status" role="status">선택한 컬러의 사진은 준비 중이에요. 기본 사진을 표시하고 있어요.</p>}
                        {!show3D && failedColor === requestedColor && stageColor !== requestedColor &&
                            <p className="bike-build__preview-status" role="status">컬러 사진을 불러오지 못했어요. 이전 사진을 표시하고 있어요.</p>}
                        <div className="bike-build__controls" aria-label="미리보기 조작">
                            <button type="button" disabled={zoom <= .7} onClick={() => setZoom(Math.max(.7, zoom - .15))}><ZoomOut aria-hidden="true" /> 축소</button>
                            <button type="button" disabled={zoom >= 1.6} onClick={() => setZoom(Math.min(1.6, zoom + .15))}><ZoomIn aria-hidden="true" /> 확대</button>
                            <button type="button" disabled={!show3D} onClick={toggleCameraView}><RotateCcw aria-hidden="true" /><span>{canTogglePartView ? (overview ? "부품 보기" : "전체 보기") : "초기화"}</span></button>
                        </div>
                        {!summaryOpen && <button type="button" className="bike-build__summary-reopen" aria-controls="bike-build-summary-content" aria-expanded={false} onClick={() => setSummaryOpen(true)}>
                            <strong>선택 요약 펼쳐보기</strong>
                            <span>{Math.min(step + 1, steps.length)} / {steps.length} <ChevronUp size={16} aria-hidden="true" /></span>
                        </button>}
                    </section>
                    <div className="bike-build__summary-slot">
                        <div className="bike-build__summary-clip">
                            <aside className="bike-build__summary" aria-label="선택 요약">
                                <div className="bike-build__summary-top">
                                    {summaryOpen && <h2>SUMMARY</h2>}
                                    <button className="bike-build__summary-save" type="button" onClick={save} inert={!summaryOpen}
                                        aria-label={isBuildSaved ? "저장된 구성" : "구성 저장"}
                                        title={isBuildSaved ? "저장된 구성" : memberUid ? "구성 저장" : "로그인 후 구성 저장"}>
                                        <Bookmark size={17} fill={isBuildSaved ? "#222222" : "none"} color={isBuildSaved ? "#222222" : "currentColor"} aria-hidden="true" /> 저장
                                    </button>
                                    <button className="bike-build__summary-toggle" type="button" aria-expanded={summaryOpen}
                                        aria-controls="bike-build-summary-content" aria-label={summaryOpen ? "선택 요약 접기" : "선택 요약 펼치기"}
                                        onClick={() => setSummaryOpen((open) => !open)}>
                                        {!summaryOpen && <span>선택 요약</span>}
                                        {summaryOpen ? <X size={16} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
                                    </button>
                                </div>
                                <div id="bike-build-summary-content" className="bike-build__summary-content" inert={!summaryOpen}>
                                    <p className="bike-build__model">{model}</p>
                                    <dl>
                                        {steps.slice(0, gearStep).map((label, index) => (
                                            <div key={label} className="bike-build__summary-row" data-current={step === index} data-pending={index > furthestStep}>
                                                <dt>{label}</dt>
                                                <dd>{index > furthestStep ? "선택 전" : values[index] ?? (step === index ? "선택 중" : "선택 전")}</dd>
                                                {values[index] && index <= furthestStep && <button type="button" aria-label={`${label} 변경`} onClick={() => changeStep(index)}>변경</button>}
                                            </div>
                                        ))}
                                        <div className="bike-build__summary-row bike-build__summary-gear-row" data-current={step === gearStep} data-pending={gearStep > furthestStep}>
                                            <dt>{steps[gearStep]}</dt>
                                            <dd className="bike-build__summary-gear" data-multiple={summaryGear.length > 1}>
                                                {summaryGear.length > 1 ? (
                                                    <>
                                                        <strong>{summaryGear.length}개 선택</strong>
                                                        <small title={summaryGear.map(item => item.name).join(", ")}>{summaryGear[0].name.toUpperCase()} 외 {summaryGear.length - 1}개</small>
                                                    </>
                                                ) : summaryGear.length === 1 ? (
                                                    <span title={summaryGear[0].name}>{summaryGear[0].name.toUpperCase()}</span>
                                                ) : gearStep > furthestStep ? "선택 전" : "-"}
                                            </dd>
                                            {gearStep <= furthestStep && <button type="button" aria-label="추천 장비 변경" onClick={() => changeStep(gearStep)}>변경</button>}
                                        </div>
                                        <div className="bike-build__summary-row" data-current={step === engravingStep} data-pending={engravingStep > furthestStep}><dt>각인</dt><dd>{engravingStep > furthestStep ? "선택 전" : engraving.text || (build.engraving ? "각인 안 함" : "선택 전")}</dd>{engravingStep <= furthestStep && <button type="button" onClick={() => changeStep(engravingStep)}>변경</button>}</div>
                                    </dl>
                                    <div className="bike-build__total"><span>합산 가격</span><strong>₩ {furthestStep >= 2 && build.size !== null && build.color !== null ? buildTotal.toLocaleString("ko-KR") : "00,000,000"}</strong></div>
                                    <div className="bike-build__purchase">
                                        <button type="button" disabled={!canAddBike || addingBike || (bikeInCart && !editId && summaryGear.every(({ id }) => cartItems.some(item => item.id === id)))}
                                            onClick={() => { void addBike(false); }}>{editId ? "옵션 변경 저장" : bikeInCart && summaryGear.every(({ id }) => cartItems.some(item => item.id === id)) ? "장바구니에 담김" : "장바구니 담기"}</button>
                                        {!editId && <button className="bike-build__buy" type="button" disabled={!canAddBike || addingBike}
                                            onClick={() => { void addBike(true); }}>결제하기</button>}
                                    </div>
                                    {bikeInCart && <Link className="bike-build__cart-link" to="/cart">장바구니 보기</Link>}
                                    {notice && <p role="status" className="bike-build__notice">{notice}</p>}
                                </div>
                            </aside>
                        </div>
                    </div>
                </div>
                <BuildSteps step={step} furthestStep={furthestStep} onSelect={changeStep} detail />
                {step < steps.length && <DetailOptions key={step} label={steps[step]} description={optionDescription} count={optionCount} selectedCount={selectedGear.length} actions={<>
                    <button className="bike-build__previous" type="button" disabled={step === 0} onClick={() => changeStep(step - 1)}>이전</button>
                    {step === engravingStep ? (
                        <button className="bike-build__finish" type="button" onClick={() => { setEngraving(engraving.text); setSummaryOpen(true); setNotice("구성이 완료됐어요."); advance(); }}>선택 완료</button>
                    ) : (
                        <button className="bike-build__finish" type="button" disabled={!canAdvance} onClick={advance}>{step === gearStep ? "선택 완료" : "다음"}</button>
                    )}
                </>}>
                    {step === 3 && colors.map(({ name, finish }, index) => (
                        <button className="bike-build__color" key={name} type="button" aria-pressed={build.color === index} onClick={() => setBuild(current => ({ ...current, color: index }))}>
                            <span className="bike-build__swatch" style={{ background: finish }} />
                            <span>
                                <strong>프레임 컬러 {index + 1}</strong>
                                <small>{name}</small>
                            </span>
                            {build.color === index && <SelectionCheck />}
                        </button>
                    ))}
                    {step === 2 && sizes.map((size) => <button className="bike-build__option bike-build__size" key={size} type="button" aria-pressed={build.size === size} onClick={() => setBuild(current => ({ ...current, size }))}><span className="bike-build__option-info"><strong>{size}</strong>{build.size === size && <small>선택한 사이즈</small>}</span>{build.size === size && <SelectionCheck />}</button>)}
                    {step < 2 && (
                        <div className="bike-build__photo-grid">
                            {step === 1 && modelOptions.map((option) => (
                                option.id === bike.id ? (
                                    <button key={option.id} className="bike-build__option bike-build__bike-card" type="button" aria-pressed="true" onClick={() => setCategoryId(bike.categoryId)}>
                                        <OptionPhoto src={option.colors[0].image ?? bikePhoto(option.image)} />
                                        <span className="bike-build__option-info"><strong>{option.name}</strong><small>{categoryNames[option.categoryId]}</small></span><SelectionCheck />
                                    </button>
                                ) : <ModelOption key={option.id} bike={option} />
                            ))}
                            {step === 0 && <CategoryOptions compact categoryId={categoryId} onSelect={(id) => {
                                setCategoryId(id);
                                if (id !== bike.categoryId) setFurthestStep(1);
                            }} />}
                        </div>
                    )}
                    {activePart && (
                        <div className="bike-build__part-options" data-part={activePart.key}>
                            <div className="bike-build__photo-grid">
                                {catalog[activePart.key].map(({ id, name, thumbnailScale, productUrl }, index) => (
                                    <button key={id} className="bike-build__option bike-build__bike-card bike-build__part-card"
                                        type="button" aria-pressed={build.parts[activePart.key] === id || (index === 0 && build.parts[activePart.key] === null)} onClick={() => selectPart(activePart.key, id)}>
                                        <OptionPhoto src={partImage(id)} scale={thumbnailScale} removeBackground />
                                        <span className="bike-build__option-info"><strong>{name}</strong><small>{productUrl.match(/\/p\/(\d+)/)?.[1] ? `상품번호 ${productUrl.match(/\/p\/(\d+)/)?.[1]}` : ""}</small></span>
                                        {(build.parts[activePart.key] === id || (index === 0 && build.parts[activePart.key] === null)) && <SelectionCheck />}
                                    </button>
                                ))}

                            </div>
                        </div>
                    )}
                    {step === engravingStep && <div className="bike-build__engraving">
                        <div className="bike-build__engraving-input">
                            <label htmlFor="build-engraving">각인 문구</label>
                            <div>
                                <input id="build-engraving" value={engraving.text} maxLength={12} placeholder="RIDE FAST" aria-describedby="build-engraving-hint" autoComplete="off" onChange={e => setEngraving(e.target.value)} />
                                <span>{engraving.text.length}/12</span>
                            </div>
                            <small id="build-engraving-hint">영문 대문자 · 숫자 최대 12자까지 입력할 수 있어요.</small>
                        </div>
                        <fieldset><legend>글꼴</legend><div>{engravingFonts.map(font => <button type="button" key={font} data-font={font} aria-pressed={engraving.font === font} onClick={() => setEngraving(engraving.text, font)}><strong>{engraving.text || "RIDE FAST"}</strong><small>{font}</small></button>)}</div></fieldset>
                        <button type="button" className="bike-build__engraving-skip" onClick={() => { setEngraving(""); setSummaryOpen(true); advance(); }}>각인 안 함</button>
                    </div>}
                    {step === gearStep && (
                        <div className="bike-build__gear">
                            {gear.length ? (
                                <div className="bike-build__photo-grid">
                                    {gear.map((item) => {
                                        const { name, image } = item;
                                        const inCart = selectedGear.includes(item);
                                        return (
                                            <button key={image} className="bike-build__option bike-build__gear-card"
                                                type="button" aria-pressed={inCart} disabled={addingBike}
                                                onClick={() => { toggleGear(item); }}>
                                                <span className="bike-build__option-photo">
                                                    <img src={gearImage(image)} alt="" />
                                                </span>
                                                <span className="bike-build__option-info"><strong>{name}</strong></span>
                                                {inCart && <SelectionCheck />}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : <p>이 모델의 추천 장비는 준비 중이에요.</p>}
                        </div>
                    )}
                </DetailOptions>}
            </div>


        </article>
    );
}
