import { CarouselArrow } from "../../components/ui/CarouselArrow";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bookmark, Check, ChevronDown, ChevronRight, CircleHelp, Eye, List, MessageCircle, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import "../../styles/pages/Customize.scss";
import { getAccountUser, saveAccountEntry } from "../../data/accountActivity";
import { addCartItem, calculateTotals, gearCartId, gearCartItem, replaceCartItem, useShop } from "../../data/commerce";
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
const engravingFonts = ["이탤릭", "스탠다드", "라이트"] as const;
type EngravingFont = typeof engravingFonts[number];

type Build = {
    engraving?: { text: string; font: EngravingFont };
    size: number | string | null;
    color: number | null;
    parts: Partial<Record<PartKind, string | null>>;
};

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

function readBuild(storageKey: string): Partial<Build> | null {
    try {
        return JSON.parse(localStorage.getItem(storageKey) ?? "null");
    } catch {
        return null;
    }
}

type BuildDraft = {
    build: Partial<Build>;
    categoryId: string;
    step: number;
    furthestStep: number;
    confirmedParts?: number;
    summaryOpen: boolean;
};

function readDraft(key: string): BuildDraft | null {
    try {
        return JSON.parse(sessionStorage.getItem(key) ?? "null");
    } catch {
        return null;
    }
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
                <button key={label} type="button" aria-current={step === index ? "step" : undefined} disabled={index > furthestStep} onClick={() => onSelect(index)}>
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
    return Object.entries(customizeCategories).map(([id, { label, image }]) => (
        <button key={id} type="button" className="bike-build__option bike-build__bike-card bike-build__category-card"
            aria-pressed={categoryId === id} onClick={() => onSelect(id)}>
            {!compact && <OptionPhoto src={`${import.meta.env.BASE_URL}images/customize/categories/${image}`} />}
            <strong>{label}</strong>
            {compact && categoryId === id && <SelectionCheck />}
        </button>
    ));
}

function ModelOption({ bike }: { bike: CustomizeBike }) {
    return (
        <Link className="bike-build__option bike-build__bike-card" to={`/customize/${bike.id}`} state={{ modelSelected: true }}>
            <OptionPhoto src={bike.colors[0].image ?? bikePhoto(bike.image)} />
            <strong>{bike.name}</strong>
        </Link>
    );
}

export function CustomizeStart() {
    const [params, setParams] = useSearchParams();
    const categoryId = params.get("category");
    const bikes = customizeBikes.filter((bike) => bike.categoryId === categoryId);
    const step = bikes.length ? 1 : 0;

    useLayoutEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    return (
        <article className="bike-build">
            <h1 className="bike-build__start-title">자전거 커스터마이징</h1>
            <BuildSteps step={step} furthestStep={step} onSelect={(nextStep) => {
                if (nextStep !== step) setParams({}, { replace: true });
            }} />
            <section key={step} className="bike-build__options" aria-label={`${steps[step]} 옵션`}>
                <div className="bike-build__photo-grid">
                    {bikes.length
                        ? bikes.map((bike) => <ModelOption key={bike.id} bike={bike} />)
                        : <CategoryOptions onSelect={(id) => setParams({ category: id })} />}
                </div>
            </section>
        </article>
    );
}

export function Customize() {
    const { id } = useParams();
    const { key, state } = useLocation();
    const bike = customizeBikes.find((item) => item.id === id);
    const editId = typeof state?.editId === "string" ? state.editId : undefined;
    const edit = editId ? customCartBuild(editId) : null;
    const editing = edit && edit.bikeId === bike?.id;
    return bike ? <BikeCustomizer key={`${bike.id}:${key}`} bike={bike}
        initialStep={editing || state?.modelSelected || state?.savedBuild ? 2 : 0}
        savedBuild={editing ? edit.build : state?.savedBuild} editId={editing ? editId : undefined}
        draftKey={`specialized-${bike.id}-draft-${key}`} /> : <Link to="/customize">카테고리 선택으로 돌아가기</Link>;
}

function SelectionCheck() {
    return <span className="bike-build__color-check" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>;
}

function DetailOptions({ label, description, count, actions, children }: {
    label: string; description: string; count: number; actions?: React.ReactNode; children: React.ReactNode;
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
        <section className="bike-build__options" data-gear={label === "추천 장비"} aria-label={`${label} 옵션`}>
            <div className="bike-build__options-heading">
                <h2>{label}</h2>
                <span>{label === "추천 장비" ? `${count}개 제품` : <>{description}{label !== "각인" && ` · ${count}개`}</>}</span>
                <div className="bike-build__options-actions">{actions}</div>
            </div>
            <div className="bike-build__option-carousel" data-overflow={!edges.start || !edges.end}>
                <div className="bike-build__option-rail" ref={rail} onScroll={updateEdges}>
                    {children}
                </div>
                <div className="bike-build__option-arrows" hidden={label === "각인"}>
                    <CarouselArrow direction="previous" label="이전 옵션" disabled={edges.start} onClick={() => scrollOptions(-1)} icon={{ size: 16 }} />
                    <CarouselArrow direction="next" label="다음 옵션" disabled={edges.end} onClick={() => scrollOptions(1)} icon={{ size: 16 }} />
                </div>
            </div>
        </section>
    );
}

function BikeCustomizer({ bike, initialStep, draftKey, savedBuild, editId }: { bike: CustomizeBike; initialStep: number; draftKey: string; savedBuild?: Partial<Build>; editId?: string }) {
    const { name: model, sizes, colors, price, parts: catalog } = bike;
    const gear = bike.gear ?? defaultRecommendedGear;
    const navigate = useNavigate();
    const category = customizeCategories[bike.categoryId].label;
    const storageKey = `specialized-${bike.id}-build`;
    const [draft] = useState(() => readDraft(draftKey));
    const [categoryId, setCategoryId] = useState(draft?.categoryId ?? bike.categoryId);
    const [build, setBuild] = useState(() => restoreBuild(draft?.build ?? savedBuild ?? readBuild(storageKey), sizes, colors, catalog, draft?.confirmedParts));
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
    const [step, setStep] = useState(draft?.step ?? initialStep);
    const [furthestStep, setFurthestStep] = useState(draft?.furthestStep ?? (editId ? engravingStep : initialStep));
    const activePart = partSteps[step - firstPartStep];
    const engraving = build.engraving ?? { text: "", font: "이탤릭" as EngravingFont };
    const setEngraving = (text: string, font: EngravingFont = engraving.font) => setBuild(current => ({ ...current, engraving: { text: text.toUpperCase().replace(/[^A-Z0-9 ]/g, "").slice(0, 12), font } }));
    const changeStep = (nextStep: number) => {
        if (nextStep === step) return;
        setOverviewStep(null);
        setStep(nextStep);
    };
    const advance = () => {
        const nextStep = step + 1;
        setFurthestStep((furthest) => Math.max(furthest, nextStep));
        changeStep(nextStep);
    };
    const selectPart = (kind: PartKind, id: string | null) => {
        setBuild((current) => ({ ...current, parts: { ...current.parts, [kind]: id } }));
        setZoom(1);
        advance();
    };
    const [summaryOpen, setSummaryOpen] = useState(draft?.summaryOpen ?? true);

    useEffect(() => {
        const currentDraft: BuildDraft = { build, categoryId, step, furthestStep, summaryOpen };
        try {
            sessionStorage.setItem(draftKey, JSON.stringify(currentDraft));
        } catch {
            // The current configuration stays usable when browser storage is unavailable.
        }
    }, [build, categoryId, step, furthestStep, summaryOpen, draftKey]);

    const [helpOpen, setHelpOpen] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [webGLUnavailable, setWebGLUnavailable] = useState(false);
    const show3D = !webGLUnavailable;
    const [cameraReset, setCameraReset] = useState(0);
    const [overviewStep, setOverviewStep] = useState<number | null>(null);
    const overview = overviewStep === step;
    const partZoom = useRef(1);
    const canTogglePartView = show3D && Boolean(activePart);
    const cameraButtonLabel = canTogglePartView
        ? overviewStep === step ? "부품 확대 보기" : "자전거 전체 보기"
        : "미리보기 초기화";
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
    const [selectedGearImages, setSelectedGearImages] = useState<string[]>([]);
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
        category,
        model.toUpperCase(),
        build.size?.toString(),
        build.color === null ? undefined : colors[build.color].name,
        ...partSteps.map(({ key }) => {
            const id = build.parts[key];
            return id === null ? "기본 구성" : catalog[key].find((option) => option.id === id)?.name;
        }),
    ];

    const modelOptions = customizeBikes.filter((item) => item.categoryId === categoryId);
    const optionCount = activePart ? catalog[activePart.key].length
        : [Object.keys(customizeCategories).length, modelOptions.length, sizes.length, colors.length][step] ?? gear.length;
    const optionDescription = ["자전거 카테고리", "자전거 모델", "프레임 사이즈", "프레임 컬러",
        "타이어", "휠", "핸들바", "안장", "추천 제품", "선택 사항"][step];

    const canAddBike = build.size !== null && build.color !== null && partSteps.every(({ key }) => build.parts[key] !== undefined);
    const configuredId = JSON.stringify(["custom", bike.id, build.size, previewColor.name, ...partSteps.map(({ key }) => build.parts[key]), ...(engraving.text ? [engraving] : [])]);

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

    const save = async () => {
        try {
            const user = await getAccountUser().catch(() => null);
            if (user) {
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
            }
            localStorage.setItem(storageKey, JSON.stringify(build));
            setNotice("이 브라우저에 구성을 저장했어요.");
        } catch {
            setNotice("구성을 저장하지 못했어요.");
        }
    };

    const photoPreview = (
        <div className="bike-build__stage-photo" style={{ scale: zoom }}>
            <img key={stageColor.image ?? basePhoto} src={stageColor.image ?? basePhoto} width={900} height={506}
                alt={stageColor.image ? `${model} · ${stageColor.name}` : model} style={photoFramingStyle(stageColor.framing)} />
        </div>
    );

    return (
        <article className="bike-build bike-build--detail">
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
                                <CircleHelp size={20} aria-hidden="true" />
                                <h2 id="bike-build-help-title">3D 커스터마이징 도움말</h2>
                                <button type="button" aria-label="도움말 닫기" onClick={closeHelp}><X size={20} aria-hidden="true" /></button>
                            </div>
                            <ul>
                                <li><span><List size={20} aria-hidden="true" /></span><div><strong>옵션 선택</strong><p>옵션 목록에서 원하는 구성을 선택하세요.</p></div></li>
                                <li><span><RotateCcw size={20} aria-hidden="true" /></span><div><strong>3D 화면 조작</strong><p>드래그해서 자전거를 돌려보세요. 부품 단계에서는 해당 부품을 가까이 보여드려요.</p></div></li>
                                <li><span><Eye size={20} aria-hidden="true" /></span><div><strong>선택 결과 확인</strong><p>선택한 옵션은 SUMMARY에 반영돼요. 3D 미리보기에서 컬러와 부품을 확인할 수 있어요.</p></div></li>
                            </ul>
                            <Link to="/support"><MessageCircle size={19} aria-hidden="true" /> 고객 지원 연결 <ChevronRight size={19} aria-hidden="true" /></Link>
                        </section>
                        <div className="bike-build__stage" data-view={show3D ? "3d" : "photo"}>
                            {show3D ? (
                                <Suspense fallback={photoPreview}>
                                    <BikePreview3D kind={bike.categoryId} color={build.color ?? 0} parts={build.parts}
                                        part={activePart?.key} overview={overview} zoom={zoom} cameraReset={cameraReset} onUnavailable={on3DUnavailable} />
                                </Suspense>
                            ) : photoPreview}
                            {step >= engravingStep && engraving.text && <div className="bike-build__engraving-preview" data-font={engraving.font}><small>● 각인 미리보기</small><strong>{engraving.text}</strong><span>글꼴 · {engraving.font}</span></div>}
                        </div>
                        {webGLUnavailable && <p className="bike-build__mode-note" role="status">이 브라우저에서는 사진으로 미리보기를 표시해요.</p>}
                        {show3D && <p className="bike-build__mode-note">3D 데모 · 드래그하여 회전</p>}
                        {!show3D && !previewColor.image && <p className="bike-build__preview-status" role="status">선택한 컬러의 사진은 준비 중이에요. 기본 사진을 표시하고 있어요.</p>}
                        {!show3D && failedColor === requestedColor && stageColor !== requestedColor &&
                            <p className="bike-build__preview-status" role="status">컬러 사진을 불러오지 못했어요. 이전 사진을 표시하고 있어요.</p>}
                        <div className="bike-build__controls" aria-label="미리보기 조작">
                            <button type="button" disabled={zoom <= .7} onClick={() => setZoom(Math.max(.7, zoom - .15))}><ZoomOut aria-hidden="true" /> 축소</button>
                            <button type="button" disabled={zoom >= 1.6} onClick={() => setZoom(Math.min(1.6, zoom + .15))}><ZoomIn aria-hidden="true" /> 확대</button>
                            <button type="button" disabled={!show3D} onClick={toggleCameraView}>{canTogglePartView ? cameraButtonLabel : <><RotateCcw aria-hidden="true" /> 초기화</>}</button>
                        </div>
                    </section>
                    <div className="bike-build__summary-slot">
                        <div className="bike-build__summary-clip">
                            <aside className="bike-build__summary" aria-label="선택 요약">
                                <div className="bike-build__summary-top">
                                    {summaryOpen && <h2>SUMMARY</h2>}
                                    <button className="bike-build__summary-save" type="button" onClick={save} inert={!summaryOpen}><Bookmark size={17} /> 저장</button>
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
                                                <dd>{values[index] ?? (step === index ? "선택 중" : "선택 전")}</dd>
                                                {values[index] && index <= furthestStep && <button type="button" aria-label={`${label} 변경`} onClick={() => changeStep(index)}>변경</button>}
                                            </div>
                                        ))}
                                        <div className="bike-build__summary-row bike-build__summary-gear-row" data-current={step === gearStep} data-pending={gearStep > furthestStep}>
                                            <dt>{steps[gearStep]}</dt>
                                            <dd className="bike-build__summary-gear">
                                                {summaryGear.length ? (
                                                    <ul aria-label="담긴 추천 장비">
                                                        {summaryGear.map(({ id, name }) => {
                                                            const item = selectedGear.find(({ image }) => gearCartId(image) === id);
                                                            return <li key={id}>
                                                                <span title={name}>{name}</span>
                                                                <button type="button" className="bike-build__gear-remove"
                                                                    aria-label={`${name} 제거`} disabled={addingBike || !item}
                                                                    onClick={() => { if (item) toggleGear(item); }}>
                                                                    <X size={14} aria-hidden="true" />
                                                                </button>
                                                            </li>;
                                                        })}
                                                    </ul>
                                                ) : "-"}
                                            </dd>
                                            {gearStep <= furthestStep && <button type="button" aria-label="추천 장비 변경" onClick={() => changeStep(gearStep)}>변경</button>}
                                        </div>
                                        <div className="bike-build__summary-row" data-current={step === engravingStep} data-pending={engravingStep > furthestStep}><dt>각인</dt><dd>{engraving.text || (build.engraving ? "각인 안 함" : "선택 전")}</dd>{engravingStep <= furthestStep && <button type="button" onClick={() => changeStep(engravingStep)}>변경</button>}</div>
                                    </dl>
                                    <div className="bike-build__total"><span>합산 가격</span><strong>₩ {build.size && build.color !== null ? buildTotal.toLocaleString("ko-KR") : "00,000,000"}</strong></div>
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
                {step < steps.length && <DetailOptions key={step} label={steps[step]} description={optionDescription} count={optionCount} actions={<>
                    {step > 0 && <button className="bike-build__previous" type="button" onClick={() => changeStep(step - 1)}>이전</button>}
                    {activePart ? <>
                        <button className="bike-build__part-default" type="button" aria-pressed={build.parts[activePart.key] === null}
                            onClick={() => selectPart(activePart.key, null)}>기본 구성 유지</button>
                    </> : step === gearStep ? (
                        <button className="bike-build__finish" type="button" onClick={advance}>다음</button>
                    ) : step === engravingStep ? (
                        <button className="bike-build__finish" type="button" onClick={() => { setEngraving(engraving.text); setSummaryOpen(true); setNotice("구성이 완료됐어요."); advance(); }}>선택 완료</button>
                    ) : step < furthestStep && step > 1 ? (
                        <button className="bike-build__finish" type="button" onClick={advance}>다음</button>
                    ) : null}
                </>}>
                    {step === 3 && colors.map(({ name, finish }, index) => (
                        <button className="bike-build__color" key={name} type="button" aria-pressed={build.color === index} onClick={() => { setBuild({ ...build, color: index }); advance(); }}>
                            <span className="bike-build__swatch" style={{ background: finish }} />
                            <span>
                                <strong>프레임 컬러 {index + 1}</strong>
                                <small>{name}</small>
                            </span>
                            {build.color === index && <SelectionCheck />}
                        </button>
                    ))}
                    {step === 2 && sizes.map((size) => <button className="bike-build__option bike-build__size" key={size} type="button" aria-pressed={build.size === size} onClick={() => { setBuild({ ...build, size }); advance(); }}><strong>{size}</strong>{build.size === size && <SelectionCheck />}</button>)}
                    {step < 2 && (
                        <div className="bike-build__photo-grid">
                            {step === 1 && modelOptions.map((option) => (
                                option.id === bike.id ? (
                                    <button key={option.id} className="bike-build__option bike-build__bike-card" type="button" aria-pressed="true" onClick={advance}>
                                        <OptionPhoto src={option.colors[0].image ?? bikePhoto(option.image)} />
                                        <strong>{option.name}</strong><SelectionCheck />
                                    </button>
                                ) : <ModelOption key={option.id} bike={option} />
                            ))}
                            {step === 0 && <CategoryOptions compact categoryId={categoryId} onSelect={(id) => {
                                setCategoryId(id);
                                if (id !== bike.categoryId) setFurthestStep(1);
                                advance();
                            }} />}
                        </div>
                    )}
                    {activePart && (
                        <div className="bike-build__part-options" data-part={activePart.key}>
                            <div className="bike-build__photo-grid">
                                {catalog[activePart.key].map(({ id, name, thumbnailScale }) => (
                                    <button key={id} className="bike-build__option bike-build__bike-card bike-build__part-card"
                                        type="button" aria-pressed={build.parts[activePart.key] === id} onClick={() => selectPart(activePart.key, id)}>
                                        <OptionPhoto src={partImage(id)} scale={thumbnailScale} removeBackground />
                                        <strong>{name}</strong>
                                        {build.parts[activePart.key] === id && <SelectionCheck />}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    {step === engravingStep && <div className="bike-build__engraving">
                        <div className="bike-build__engraving-input"><label htmlFor="build-engraving">각인 문구</label><div><input id="build-engraving" value={engraving.text} maxLength={12} placeholder="RIDE FAST" onChange={e => setEngraving(e.target.value)} /><span>{engraving.text.length}/12</span></div><small>영문 대문자 · 숫자 최대 12자까지 입력할 수 있어요.</small></div>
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
                                                <strong>{name}</strong>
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
