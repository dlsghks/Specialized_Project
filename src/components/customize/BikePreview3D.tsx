import { useEffect, useRef } from "react";
import {
    AmbientLight, Color, DirectionalLight, Group, HemisphereLight, Mesh, PerspectiveCamera,
    Scene, Vector3, WebGLRenderer, PMREMGenerator, ACESFilmicToneMapping, SRGBColorSpace, CanvasTexture, PlaneGeometry, MeshBasicMaterial,
} from "three";
import type { BufferGeometry, Material, Texture } from "three";
import { EXRLoader } from "three/addons/loaders/EXRLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { bikeLayout, bikeEngravingPoint, buildBike, applyBikeOptions } from "./bikeGeometry";
import type { BikeKind, PartVariants } from "./bikeGeometry";
import type { PartKind } from "../../data/customize/customizeParts";

type Props = {
    kind: BikeKind;
    color: number;
    parts: Partial<PartVariants>;
    part?: PartKind;
    overview: boolean;
    zoom: number;
    cameraReset: number;
    onUnavailable: () => void;
};

function disposeBike(group: Group) {
    const textures = new Set<Texture>();
    group.userData.paintMaps?.forEach((texture: Texture) => textures.add(texture));
    group.userData.paintEmbeddedMaps?.forEach((texture: Texture) => textures.add(texture));
    const geometries = new Set<BufferGeometry>();
    const materials = new Set<Material>();
    group.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            materials.add(material);
            // Also release embedded cockpit textures and generated sidewall decals.
            for (const value of Object.values(material)) {
                if (value && typeof value === "object" && "isTexture" in value && value.isTexture) textures.add(value as Texture);
            }
        }
    });
    geometries.forEach(item => item.dispose());
    materials.forEach(item => item.dispose());
    textures.forEach(texture => texture.dispose());
}

type CameraPose = { target: Vector3; position: Vector3 };

function createViewer(host: HTMLDivElement, onUnavailable: () => void) {
    const renderer = new WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    host.append(renderer.domElement);
    renderer.domElement.addEventListener("webglcontextlost", onUnavailable);
    renderer.domElement.setAttribute("aria-hidden", "true");

    const scene = new Scene();
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    const pmrem = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.025);
    scene.environment = environment.texture;
    scene.environmentIntensity = 1.0;
    room.dispose();
    pmrem.dispose();
    const camera = new PerspectiveCamera(37, 1, 0.05, 30);
    const controls = new OrbitControls(camera, renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y";
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = 1.85;
    controls.rotateSpeed = 0.62;
    const sky = new HemisphereLight(0xf8faff, 0x777b83, 0.55);
    const key = new DirectionalLight(0xfffaf4, 1.3);
    key.position.set(1.5, 4, 4);
    const rim = new DirectionalLight(0xf3f6ff, 0.85);
    rim.position.set(-1.5, 2.5, -3);
    scene.add(sky, key, rim, new AmbientLight(new Color(0xffffff), 0.08));

    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 128;
    const shadowContext = shadowCanvas.getContext("2d")!;
    shadowContext.translate(128, 64);
    shadowContext.scale(1, 0.5);
    const gradient = shadowContext.createRadialGradient(0, 0, 0, 0, 0, 125);
    gradient.addColorStop(0, "rgba(20,20,20,0.28)");
    gradient.addColorStop(0.45, "rgba(20,20,20,0.16)");
    gradient.addColorStop(1, "rgba(20,20,20,0)");
    shadowContext.fillStyle = gradient;
    shadowContext.fillRect(-128, -128, 256, 256);
    const shadowTexture = new CanvasTexture(shadowCanvas);
    const shadow = new Mesh(new PlaneGeometry(2.7, 0.65), new MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -0.018;
    scene.add(shadow);

    let bike: Group | undefined;
    let studio: import("three").WebGLRenderTarget | undefined;
    let studioLoading = false;
    let disposed = false;
    let frame = 0;
    let shot: { target: Vector3; position: Vector3; startedAt: number } | undefined;
    let lastView: { kind: BikeKind; focus: PartKind | undefined; zoom: number } | undefined;

    // Reference points measured on each existing GLB's top tube. Project the
    // marker with the same camera as the bike so rotation and zoom stay aligned.
    const engravingPoint = new Vector3();
    const draw = () => {
        renderer.render(scene, camera);
        const stage = host.parentElement;
        if (!stage || !lastView) return;
        engravingPoint.set(...bikeEngravingPoint(lastView.kind)).project(camera);
        const x = (engravingPoint.x + 1) / 2;
        const y = (1 - engravingPoint.y) / 2;
        stage.style.setProperty("--engraving-anchor-x", `${x * 100}%`);
        stage.style.setProperty("--engraving-anchor-y", `${y * 100}%`);
        stage.dataset.engravingAnchorSide = x > .64 ? "left" : "right";
        stage.dataset.engravingAnchorVisible = String(x >= 0 && x <= 1 && y >= 0 && y <= 1 && Math.abs(engravingPoint.z) <= 1);
    };
    controls.addEventListener("change", draw);
    controls.addEventListener("start", () => {
        cancelAnimationFrame(frame);
        shot = undefined;
    });

    const setBike = (next: Group) => {
        if (bike) {
            scene.remove(bike);
            disposeBike(bike);
        }
        bike = next;
        const tarmac = !!next.userData.paintMaps;
        sky.intensity = tarmac ? .28 : .55;
        key.intensity = tarmac ? .78 : 1.3;
        rim.intensity = tarmac ? .48 : .85;
        scene.environmentIntensity = 1.0;
        scene.environment = tarmac && studio ? studio.texture : environment.texture;
        if (tarmac && !studio && !studioLoading) {
            studioLoading = true;
            new EXRLoader().load(`${import.meta.env.BASE_URL}models/customize/tarmac-studio.exr`, source => {
                if (disposed) { source.dispose(); return; }
                const generator = new PMREMGenerator(renderer);
                studio = generator.fromEquirectangular(source);
                source.dispose();
                generator.dispose();
                if (bike?.userData.paintMaps) { scene.environment = studio.texture; draw(); }
            }, undefined, () => { studioLoading = false; });
        }
        scene.add(bike);
        draw();
    };

    const setView = (kind: BikeKind, focus: PartKind | undefined, zoom: number, immediate = false, pose?: CameraPose) => {
        lastView = { kind, focus, zoom };
        const layout = bikeLayout(kind);
        const target = pose?.target ?? (focus ? new Vector3(...layout.focus[focus]) : new Vector3(0, kind === "tarmac-sl9" ? .75 : .8, 0));
        const closeup = focus === "wheel" ? 1.85 : focus === "tire" ? 1.44 : 1.38;
        const distance = (focus ? closeup * Math.max(1, 1 / camera.aspect) : Math.max(kind === "tarmac-sl9" ? 3.15 : 2.75, 4.65 / camera.aspect)) / zoom;
        const direction = focus === "saddle" || focus === "handlebar"
            ? new Vector3(0.8, 1.0, 2.9) : focus ? new Vector3(-0.38, 0.42, 3)
            : kind === "tarmac-sl9" ? new Vector3(0, .06, 3) : new Vector3(1.35, 0.45, 3);
        const position = pose?.position ?? target.clone().add(direction.normalize().multiplyScalar(distance));
        cancelAnimationFrame(frame);
        if (immediate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            shot = undefined;
            camera.position.copy(position);
            controls.target.copy(target);
            controls.update();
            draw();
            return;
        }
        shot = { target, position, startedAt: performance.now() };
        const startTarget = controls.target.clone();
        const startPosition = camera.position.clone();
        const tick = (now: number) => {
            if (!shot) return;
            const elapsed = Math.min((now - shot.startedAt) / 620, 1);
            const amount = elapsed * elapsed * (3 - 2 * elapsed);
            controls.target.lerpVectors(startTarget, shot.target, amount);
            camera.position.lerpVectors(startPosition, shot.position, amount);
            controls.update();
            draw();
            if (elapsed < 1) frame = requestAnimationFrame(tick);
            else shot = undefined;
        };
        frame = requestAnimationFrame(tick);
    };

    const resize = () => {
        const { clientWidth: width, clientHeight: height } = host;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        if (lastView) setView(lastView.kind, lastView.focus, lastView.zoom, true);
        else draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    return {
        setBike,
        updateBike(kind: BikeKind, color: number, parts: PartVariants) {
            if (bike) { applyBikeOptions(bike, kind, color, parts); draw(); }
        },
        setView,
        getPose: () => ({ target: controls.target.clone(), position: camera.position.clone() }),
        dispose() {
            disposed = true;
            studio?.dispose();
            cancelAnimationFrame(frame);
            observer.disconnect();
            controls.dispose();
            if (bike) disposeBike(bike);
            renderer.domElement.removeEventListener("webglcontextlost", onUnavailable);
            shadow.geometry.dispose();
            shadow.material.dispose();
            shadowTexture.dispose();
            environment.dispose();
            renderer.dispose();
            renderer.domElement.remove();
            const stage = host.parentElement;
            stage?.style.removeProperty("--engraving-anchor-x");
            stage?.style.removeProperty("--engraving-anchor-y");
            if (stage) {
                delete stage.dataset.engravingAnchorSide;
                delete stage.dataset.engravingAnchorVisible;
            }
        },
    };
}

export default function BikePreview3D({ kind, color, parts, part, overview, zoom, cameraReset, onUnavailable }: Props) {
    const host = useRef<HTMLDivElement>(null);
    const viewer = useRef<ReturnType<typeof createViewer> | null>(null);
    const firstView = useRef(true);
    const previousView = useRef<{ kind: BikeKind; part?: PartKind; overview: boolean; zoom: number; cameraReset: number } | undefined>(undefined);
    const partPose = useRef<CameraPose | undefined>(undefined);
    const { tire, wheel, handlebar, saddle } = parts;
    const latestOptions = useRef({ color, parts: { tire, wheel, handlebar, saddle } });
    useEffect(() => {
        latestOptions.current = { color, parts: { tire, wheel, handlebar, saddle } };
        viewer.current?.updateBike(kind, color, { tire, wheel, handlebar, saddle });
    }, [kind, color, tire, wheel, handlebar, saddle]);

    useEffect(() => {
        if (!host.current) return;
        try {
            viewer.current = createViewer(host.current, onUnavailable);
        } catch {
            onUnavailable();
        }
        return () => {
            viewer.current?.dispose();
            viewer.current = null;
            firstView.current = true;
            previousView.current = undefined;
            partPose.current = undefined;
        };
    }, [onUnavailable]);

    useEffect(() => {
        const current = viewer.current;
        if (!current) return;
        let cancelled = false;
        buildBike(kind).then(model => {
            if (cancelled || viewer.current !== current) {
                disposeBike(model);
                return;
            }
            applyBikeOptions(model, kind, latestOptions.current.color, latestOptions.current.parts);
            current.setBike(model);
        }).catch(() => { if (!cancelled) onUnavailable(); });
        return () => { cancelled = true; };
    }, [kind, onUnavailable]);

    useEffect(() => {
        const current = viewer.current;
        if (!current) return;
        const previous = previousView.current;
        if (previous?.part !== part) partPose.current = undefined;
        else if (overview && !previous?.overview) partPose.current = current.getPose();

        let pose = !overview && previous?.overview && previous.part === part ? partPose.current : undefined;
        const zoomOnly = previous && previous.kind === kind && previous.part === part && previous.overview === overview
            && previous.cameraReset === cameraReset && previous.zoom !== zoom;
        if (zoomOnly) {
            pose = current.getPose();
            pose.position.sub(pose.target).multiplyScalar(previous.zoom / zoom).add(pose.target);
        }
        current.setView(kind, overview ? undefined : part, zoom, firstView.current || zoomOnly, pose);
        if (!overview) partPose.current = undefined;
        previousView.current = { kind, part, overview, zoom, cameraReset };
        firstView.current = false;
    }, [kind, part, overview, zoom, cameraReset]);

    return <div className="bike-build__stage-3d" ref={host} role="img" aria-label="드래그해 돌려볼 수 있는 자전거 3D 미리보기" />;
}
