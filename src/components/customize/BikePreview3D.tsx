import { useEffect, useRef } from "react";
import {
    AmbientLight, Color, DirectionalLight, Group, HemisphereLight, Mesh, PerspectiveCamera,
    Scene, Vector3, WebGLRenderer,
} from "three";
import type { BufferGeometry, Material } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { bikeLayout, buildBike } from "./bikeGeometry";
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
    const geometries = new Set<BufferGeometry>();
    const materials = new Set<Material>();
    group.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    });
    geometries.forEach((item) => item.dispose());
    materials.forEach((item) => item.dispose());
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
    const camera = new PerspectiveCamera(37, 1, 0.05, 30);
    const controls = new OrbitControls(camera, renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y";
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = 1.85;
    controls.rotateSpeed = 0.62;
    const sky = new HemisphereLight(0xf5f8ff, 0x8b7770, 2);
    const key = new DirectionalLight(0xfff0dc, 3);
    key.position.set(1.5, 4, 4);
    const rim = new DirectionalLight(0xd4e5ff, 2.2);
    rim.position.set(-1.5, 2.5, -3);
    scene.add(sky, key, rim, new AmbientLight(new Color(0xffffff), 0.45));

    let bike: Group | undefined;
    let frame = 0;
    let shot: { target: Vector3; position: Vector3; startedAt: number } | undefined;
    let lastView: { kind: BikeKind; focus: PartKind | undefined; zoom: number } | undefined;

    const draw = () => renderer.render(scene, camera);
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
        scene.add(bike);
        draw();
    };

    const setView = (kind: BikeKind, focus: PartKind | undefined, zoom: number, immediate = false, pose?: CameraPose) => {
        lastView = { kind, focus, zoom };
        const layout = bikeLayout(kind);
        const target = pose?.target ?? (focus ? new Vector3(...layout.focus[focus]) : new Vector3(0, 0.8, 0));
        const closeup = focus === "wheel" ? 1.85 : focus === "tire" ? 1.44 : 1.38;
        const distance = (focus ? closeup * Math.max(1, 1 / camera.aspect) : Math.max(2.95, 4.25 / camera.aspect)) / zoom;
        const direction = focus === "saddle" || focus === "handlebar"
            ? new Vector3(0.8, 1.0, 2.9) : new Vector3(-0.38, 0.42, 3);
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
        setView,
        getPose: () => ({ target: controls.target.clone(), position: camera.position.clone() }),
        dispose() {
            cancelAnimationFrame(frame);
            observer.disconnect();
            controls.dispose();
            if (bike) disposeBike(bike);
            renderer.domElement.removeEventListener("webglcontextlost", onUnavailable);
            renderer.dispose();
            renderer.domElement.remove();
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
        try {
            current.setBike(buildBike(kind, color, { tire, wheel, handlebar, saddle }));
        } catch {
            onUnavailable();
        }
    }, [kind, color, tire, wheel, handlebar, saddle, onUnavailable]);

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
