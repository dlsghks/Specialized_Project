import {
    BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshStandardMaterial,
    SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from "three";
import type { BufferGeometry } from "three";
import { customizeParts, type PartKind } from "../../data/customize/customizeParts";

type Point = [number, number, number];
type Material = MeshStandardMaterial;
export type BikeKind = "tarmac-sl9" | "crux-5" | "demo-11";
export type PartVariants = Record<PartKind, string | null | undefined>;

const paints: Record<BikeKind, [string, string][]> = {
    "tarmac-sl9": [["#adbac0", "#75848b"], ["#e5e8e8", "#a50023"], ["#a30530", "#6f0021"]],
    "demo-11": [["#6d759d", "#2e3359"], ["#373b43", "#dee0dc"]],
    "crux-5": [["#893d38", "#d29f83"], ["#26414b", "#9caeb6"]],
};

function material(color: string, metalness = 0.2, roughness = 0.45) {
    return new MeshStandardMaterial({ color, metalness, roughness });
}

function mesh(group: Group, geometry: BufferGeometry, finish: Material, position: Point = [0, 0, 0]) {
    const item = new Mesh(geometry, finish);
    item.position.set(...position);
    group.add(item);
    return item;
}

function tube(group: Group, start: Point, end: Point, radius: number, finish: Material, taper = radius) {
    const from = new Vector3(...start);
    const to = new Vector3(...end);
    const center = from.clone().lerp(to, 0.5);
    const piece = mesh(group, new CylinderGeometry(taper, radius, from.distanceTo(to), 12), finish, center.toArray());
    piece.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.sub(from).normalize());
}

function curve(group: Group, points: Point[], radius: number, finish: Material) {
    const route = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
    mesh(group, new TubeGeometry(route, 24, radius, 8, false), finish);
}

function ring(group: Group, radius: number, thickness: number, finish: Material, position: Point) {
    return mesh(group, new TorusGeometry(radius, thickness, 12, 64), finish, position);
}

export function bikeLayout(kind: BikeKind) {
    const mountain = kind === "demo-11";
    const gravel = kind === "crux-5";
    const rearX = mountain ? -0.85 : -0.75;
    const frontX = mountain ? 0.84 : gravel ? 0.77 : 0.73;
    const axle = mountain ? 0.51 : 0.47;
    const saddle: Point = [-0.43, mountain ? 1.37 : 1.54, 0];
    const cockpit: Point = [mountain ? 0.57 : 0.49, mountain ? 1.47 : 1.41, 0];

    return {
        mountain, gravel, rearX, frontX, axle, saddle, cockpit,
        focus: {
            tire: [frontX + 0.08, axle + 0.28, 0],
            wheel: [frontX - 0.03, axle, 0],
            handlebar: cockpit,
            saddle,
        } satisfies Record<PartKind, Point>,
    };
}

export function buildBike(kind: BikeKind, color: number, parts: PartVariants) {
    const model = new Group();
    const { mountain, gravel, rearX, frontX, axle, saddle, cockpit } = bikeLayout(kind);
    const [base, contrast] = paints[kind][color] ?? paints[kind][0];
    const paint = material(base, 0.48, 0.3);
    const accent = material(contrast, 0.35, 0.32);
    const carbon = material("#202329", 0.55, 0.47);
    const metal = material("#a3a8af", 0.77, 0.35);
    const rubber = material("#171718", 0.04, 0.85);
    const tread = material("#29292a", 0.04, 0.8);

    const variant = (part: PartKind) =>
        customizeParts[kind][part].findIndex(({ id }) => id === parts[part]) + 1;
    const wheelId = parts.wheel ?? "";
    const solidRear = wheelId.includes("321");
    const rimDepth = /rapide|terra-aero|alpinist/.test(wheelId) ? (0.034 + variant("wheel") * 0.004) : (mountain || gravel ? 0.023 : 0.032) + variant("wheel") * 0.003;
    const tireId = parts.tire ?? "";
    const knobby = mountain || /tracer|rhombus/.test(tireId);
    const skinwall = /cotton|tracer|pathfinder/.test(tireId) || (!tireId && !mountain && !gravel);
    const tireWidth = (mountain ? (tireId === "fast-trak" ? 0.044 : 0.052) : gravel ? 0.039 : 0.031) + variant("tire") * 0.0018;
    const rimRadius = axle - tireWidth * 1.8;
    const sidewall = skinwall ? material("#ae773a", 0.05, 0.75) : rubber;

    for (const x of [rearX, frontX]) {
        const wheel = new Group();
        wheel.position.set(x, axle, 0);
        model.add(wheel);
        ring(wheel, axle - tireWidth, tireWidth, rubber, [0, 0, 0]);
        for (const z of [-tireWidth * 0.76, tireWidth * 0.76]) {
            ring(wheel, axle - tireWidth * 1.08, tireWidth * 0.18, sidewall, [0, 0, z]);
        }
        ring(wheel, rimRadius, rimDepth, carbon, [0, 0, 0]);
        if (knobby) {
            const knob = new BoxGeometry(tireWidth * 0.6, 0.018, tireWidth * 0.67);
            const count = 48 + [0, -8, 8, -4][variant("tire") % 4];
            for (let i = 0; i < count; i++) {
                const angle = i / count * Math.PI * 2;
                const block = mesh(wheel, knob, tread, [Math.sin(angle) * (axle - 0.004), Math.cos(angle) * (axle - 0.004), (i % 2 ? -1 : 1) * tireWidth * 0.3]);
                block.rotation.z = -angle;
            }
        }
        if (solidRear && x === rearX) {
            const disc = mesh(wheel, new CylinderGeometry(rimRadius, rimRadius, 0.028, 64), carbon);
            disc.rotation.x = Math.PI / 2;
        } else {
            for (let i = 0; i < 24; i++) {
                const theta = i / 24 * 2 * Math.PI;
                const hubAngle = theta + (i % 2 ? 0.75 : -0.75);
                tube(wheel, [0.043 * Math.cos(hubAngle), 0.043 * Math.sin(hubAngle), i % 2 ? 0.062 : -0.062],
                    [Math.cos(theta) * rimRadius, Math.sin(theta) * rimRadius, 0], 0.0032, metal);
            }
        }
        tube(wheel, [0, 0, -0.11], [0, 0, 0.11], 0.03, metal);
        ring(wheel, mountain ? 0.113 : 0.083, 0.009, metal, [0, 0, -0.068]);
    }

    const rear: Point = [rearX, axle, 0];
    const crank: Point = [-0.19, axle - 0.072, 0];
    const seat: Point = mountain ? [-0.32, 1.08, 0] : [-0.30, 1.22, 0];
    const head: Point = [cockpit[0] - 0.075, cockpit[1] - 0.125, 0];
    const lowerHead: Point = [head[0] + 0.045, head[1] - (mountain ? 0.18 : 0.14), 0];
    const frame = mountain ? 0.063 : gravel ? 0.05 : 0.062;

    curve(model, [crank, [0.03, crank[1] + 0.28, 0], lowerHead], frame, paint);
    tube(model, seat, head, frame * 0.76, paint, frame * 0.94);
    tube(model, crank, seat, frame * 0.8, paint, frame * 0.59);
    tube(model, head, lowerHead, frame, accent);
    for (const z of [-0.073, 0.073]) {
        const dropout: Point = [rear[0], rear[1], z];
        tube(model, dropout, [crank[0], crank[1], z * 0.77], 0.025, paint);
        tube(model, dropout, [seat[0], seat[1] - (mountain ? 0.25 : 0.06), z * 0.36], mountain ? 0.036 : 0.015, accent);
        if (mountain) {
            const forkJoint: Point = [frontX - 0.13, axle + 0.38, z];
            tube(model, [frontX, axle, z], forkJoint, 0.039, carbon);
            tube(model, forkJoint, [lowerHead[0] + 0.045, lowerHead[1], z], 0.024, metal);
            tube(model, [head[0], head[1], z], [lowerHead[0], lowerHead[1], z], 0.032, carbon);
        } else {
            tube(model, [frontX, axle, z], [lowerHead[0], lowerHead[1], z * 0.42], 0.031, paint, 0.036);
        }
    }
    if (mountain) {
        const shock: Point = [0.04, 0.95, 0];
        tube(model, [-0.28, 0.72, 0], shock, 0.026, metal);
        tube(model, shock, [-0.42, 0.79, 0], 0.048, carbon, 0.037);
    }
    tube(model, crank, [crank[0], crank[1], 0.133], 0.044, carbon);
    ring(model, 0.127, 0.014, metal, [crank[0], crank[1], 0.129]);
    ring(model, 0.074, 0.017, metal, [rearX, axle, 0.104]);
    tube(model, [rearX, axle + 0.071, 0.106], [crank[0], crank[1] + 0.125, 0.129], 0.008, metal);
    tube(model, [rearX, axle - 0.071, 0.106], [crank[0], crank[1] - 0.125, 0.129], 0.008, metal);
    for (const side of [-1, 1]) {
        const pedal: Point = [crank[0] + side * 0.14, crank[1] - side * 0.08, side * 0.145];
        tube(model, [crank[0], crank[1], side * 0.13], pedal, 0.024, carbon);
        mesh(model, new BoxGeometry(0.105, 0.024, 0.105), carbon, [pedal[0], pedal[1], side * 0.19]);
    }

    const saddleId = parts.saddle ?? "";
    const wider = /romin|mimic|arc/.test(saddleId);
    const longer = /romin|sitero/.test(saddleId);
    tube(model, seat, saddle, mountain ? 0.03 : 0.025, carbon);
    const saddleBase = mesh(model, new SphereGeometry(1, 20, 12), carbon, [saddle[0] - 0.043, saddle[1] + 0.012, 0]);
    saddleBase.scale.set(0.124, 0.028, (wider ? 0.101 : 0.081) + variant("saddle") * 0.003);
    const nose = mesh(model, new SphereGeometry(1, 16, 10), carbon, [saddle[0] + 0.063, saddle[1] + 0.007, 0]);
    nose.scale.set(longer ? 0.132 : 0.107, 0.019, 0.042);

    const barId = parts.handlebar ?? "";
    const width = (mountain ? 0.382 : /terra|flare/.test(barId) || gravel ? 0.26 : 0.21) + variant("handlebar") * 0.012;
    tube(model, head, cockpit, 0.032, carbon);
    if (mountain) {
        curve(model, [[cockpit[0] - 0.04, cockpit[1] + 0.03, -width], cockpit, [cockpit[0] - 0.04, cockpit[1] + 0.03, width]], 0.021, carbon);
        for (const side of [-1, 1]) {
            tube(model, [cockpit[0] - 0.03, cockpit[1] + 0.025, side * (width - 0.12)],
                [cockpit[0] - 0.04, cockpit[1] + 0.03, side * width], 0.029, rubber);
        }
    } else {
        tube(model, [cockpit[0], cockpit[1], -width], [cockpit[0], cockpit[1], width], 0.02, carbon);
        const reach = /rapide|aero/.test(barId) ? 0.139 : 0.108;
        for (const side of [-1, 1]) {
            const z = width * side;
            curve(model, [[cockpit[0], cockpit[1], z], [cockpit[0] + reach, cockpit[1], z],
                [cockpit[0] + reach + 0.012, cockpit[1] - 0.09, z], [cockpit[0] - 0.07, cockpit[1] - 0.16, z * 1.12]], 0.022, rubber);
            mesh(model, new BoxGeometry(0.075, 0.056, 0.04), carbon, [cockpit[0] + reach, cockpit[1] + 0.018, z]);
        }
    }

    return model;
}
