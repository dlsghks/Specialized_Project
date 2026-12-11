import { Group, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, TextureLoader, Texture, SRGBColorSpace, BufferGeometry, Float32BufferAttribute, CanvasTexture, DoubleSide } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { customizeParts, type PartKind } from "../../data/customize/customizeParts";

type Point = [number, number, number];
export type BikeKind = "tarmac-sl9" | "crux-5" | "demo-11";
export type PartVariants = Record<PartKind, string | null | undefined>;

const paints: Record<BikeKind, [string, string][]> = {
    "tarmac-sl9": [["#b8babc", "#7a7d7e"], ["#e5e8e8", "#a50023"], ["#92051b", "#6f0021"]],
    "demo-11": [["#6264a0", "#30335e"], ["#373b43", "#dee0dc"]],
    "crux-5": [["#8b2527", "#d6c3aa"], ["#26414b", "#9caeb6"]],
};

// Approximate studio finishes, matched to the project's product photos.
// The clear layer stays dielectric, even over metallic-pigment paint.
type PaintFinish = { roughness: number; metalness: number; clearcoat: number; clearcoatRoughness: number; grain: number };
const finishes: Record<BikeKind, PaintFinish[]> = {
    "tarmac-sl9": [
        { roughness: .33, metalness: .50, clearcoat: .4, clearcoatRoughness: .26, grain: .025 },
        { roughness: .25, metalness: .24, clearcoat: .82, clearcoatRoughness: .17, grain: .018 },
        { roughness: .19, metalness: .48, clearcoat: .91, clearcoatRoughness: .13, grain: .025 },
    ],
    "demo-11": [
        { roughness: .45, metalness: .23, clearcoat: .23, clearcoatRoughness: .42, grain: .025 },
        { roughness: .31, metalness: .24, clearcoat: .77, clearcoatRoughness: .16, grain: .03 },
    ],
    "crux-5": [
        { roughness: .32, metalness: .36, clearcoat: .72, clearcoatRoughness: .17, grain: .055 },
        { roughness: .34, metalness: .42, clearcoat: .68, clearcoatRoughness: .19, grain: .055 },
    ],
};

function isPaint(material: MeshStandardMaterial) {
    return material.name === "frame-paint" || material.name === "frame-accent";
}

// The GLBs have no UV coordinates. Use local-space, anti-aliased
// micro-roughness rather than stretching a photographic texture over the tubes.
function upgradePaint(model: Group) {
    const replacements = new Map<MeshStandardMaterial, MeshPhysicalMaterial>();
    const convert = (material: MeshStandardMaterial) => {
        if (!isPaint(material) || material instanceof MeshPhysicalMaterial) return material;
        const existing = replacements.get(material);
        if (existing) return existing;
        const physical = new MeshPhysicalMaterial();
        MeshStandardMaterial.prototype.copy.call(physical, material);
        physical.defines = { STANDARD: "", PHYSICAL: "" };
        const grain = { value: .035 };
        physical.userData.paintGrain = grain;
        physical.onBeforeCompile = shader => {
            shader.uniforms.paintGrain = grain;
            shader.vertexShader = shader.vertexShader
                .replace("#include <common>", "#include <common>\nvarying vec3 vPaintPosition;")
                .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPaintPosition = position;");
            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", `#include <common>
                    varying vec3 vPaintPosition;
                    uniform float paintGrain;
                    float paintHash(vec3 p) {
                        p = fract(p * .1031);
                        p += dot(p, p.yzx + 33.33);
                        return fract((p.x + p.y) * p.z);
                    }`)
                .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
                    vec3 grainPos = vPaintPosition * 900.0;
                    float footprint = max(length(dFdx(grainPos)), length(dFdy(grainPos)));
                    float grainFade = 1.0 - smoothstep(.4, 2.0, footprint);
                    roughnessFactor = clamp(roughnessFactor + (paintHash(floor(grainPos)) - .5) * paintGrain * grainFade, .08, 1.0);`);
        };
        physical.customProgramCacheKey = () => "bike-paint-grain-v1";
        replacements.set(material, physical);
        return physical;
    };
    model.traverse(object => {
        if (!(object instanceof Mesh)) return;
        const upgrade = (material: import("three").Material) =>
            material instanceof MeshStandardMaterial ? convert(material) : material;
        object.material = Array.isArray(object.material) ? object.material.map(upgrade) : upgrade(object.material);
    });
    replacements.forEach((_, original) => original.dispose());
}


// Tarmac SL9 side-photo calibration, normalized by the original 0.986-unit wheel diameter.
// Axles, wheels, chainset and lower drivetrain stay fixed. Only the upper frame is
// lowered progressively, and the exposed seatpost is shortened along its own axis.
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const seatTubeTop = 1.095;
const seatpostShortening = .085;
const seatpostSlope = .335;
const frameDrop = (x: number) => .012 + .043 * clamp01((x + .35) / .85);
const frameWeight = (y: number) => clamp01((y - .86) / .37);

function tarmacFrameY(x: number, y: number) {
    return y - frameDrop(x) * frameWeight(y);
}

const seatpostExtra = (y: number) => seatpostShortening * Math.max(0, y - seatTubeTop);
const saddleMount: Point = [-.462, 1.424, 0];
const saddleShiftX = seatpostSlope * seatpostExtra(saddleMount[1]);
const saddleShiftY = tarmacFrameY(saddleMount[0], saddleMount[1]) - saddleMount[1] - seatpostExtra(saddleMount[1]);
// Preserve the original straight down tube by applying a linear shear along
// its full span, rather than the former localized radial bow. The upper fork
// and headset share exactly the same mapping as the head tube. The fork blade
// has a separate linear taper to its fixed front axle, blended at the crown.
const frontShiftX = -.030;
const frontShiftY = .025;
function frontSmooth(a: number, b: number, value: number) {
    const t = clamp01((value - a) / (b - a));
    return t * t * (3 - 2 * t);
}
function frontSlope(a: number, b: number, value: number) {
    const t = clamp01((value - a) / (b - a));
    return 6 * t * (1 - t) / (b - a);
}
function frontFrameCorrection(x: number, y: number, fork = false) {
    const frameT = Math.max(0, (y - .38) / .65);
    const frameDerivative = y > .38 ? 1 / .65 : 0;
    let amount: number, dx: number, dy: number;
    if (fork) {
        const axle = .5037;
        const join = .94;
        const linear = Math.max(0, (y - axle) / (join - axle)) * ((join - .38) / .65);
        const linearDerivative = y > axle ? (join - .38) / (.65 * (join - axle)) : 0;
        const blend = frontSmooth(.82, join, y);
        amount = linear * (1 - blend) + frameT * blend;
        dx = 0;
        dy = linearDerivative * (1 - blend) + frameDerivative * blend
            + (frameT - linear) * frontSlope(.82, join, y);
    } else {
        // Fully affine in the down-tube and head-tube region. Ease into the
        // rear triangle near the bottom bracket and linearly across the top tube.
        const low = frontSmooth(-.30, -.08, x);
        const top = clamp01((x + .35) / .78);
        const topDerivative = x > -.35 && x < .43 ? 1 / .78 : 0;
        const blend = frontSmooth(1.02, 1.11, y);
        const weight = low * (1 - blend) + top * blend;
        amount = frameT * weight;
        dx = frameT * (frontSlope(-.30, -.08, x) * (1 - blend) + topDerivative * blend);
        dy = frameDerivative * weight + frameT * (top - low) * frontSlope(1.02, 1.11, y);
    }
    return {
        x: x + frontShiftX * amount, y: y + frontShiftY * amount,
        a: 1 + frontShiftX * dx, b: frontShiftX * dy,
        c: frontShiftY * dx, d: 1 + frontShiftY * dy,
    };
}
const handlebarMount = frontFrameCorrection(.49, tarmacFrameY(.49, 1.24));
const handlebarShiftX = handlebarMount.x - .49;
const handlebarShiftY = handlebarMount.y - 1.24;

// Straighten both visible edges of the down tube, not just its centreline.
// Cross sections below are measured from the original mesh after the V07
// coordinate mapping. Horizontal section scaling preserves the UVs, depth
// and taper; only the two short junction transitions remain rounded.
const downTubeSections = [
    [.550, -.052187, .062312],
    [.575, -.029184, .083713],
    [.600, -.006077, .105252],
    [.625, .017073, .126953],
    [.650, .040222, .148891],
    [.675, .063338, .171091],
    [.700, .086397, .193619],
    [.725, .109355, .216652],
    [.750, .132192, .240070],
    [.775, .154981, .263773],
    [.800, .177847, .287690],
    [.825, .200728, .311718],
    [.850, .223570, .335790],
    [.875, .246297, .359809],
    [.900, .271628, .387010],
    [.925, .297235, .414746],
    [.950, .322413, .443249],
    [.975, .346406, .471066],
    [1.000, .368214, .493935],
    [1.025, .387428, .521073],
] as const;
function downTubeEdge(y: number, edge: 1 | 2) {
    const position = (y - .55) / .025;
    const i = Math.min(downTubeSections.length - 2, Math.max(0, Math.floor(position)));
    const t = clamp01(position - i);
    const p0 = downTubeSections[Math.max(0, i - 1)][edge];
    const p1 = downTubeSections[i][edge];
    const p2 = downTubeSections[i + 1][edge];
    const p3 = downTubeSections[Math.min(downTubeSections.length - 1, i + 2)][edge];
    const m1 = i === 0 ? p2 - p1 : (p2 - p0) / 2;
    const m2 = i === downTubeSections.length - 2 ? p2 - p1 : (p3 - p1) / 2;
    const t2 = t * t, t3 = t2 * t;
    return {
        value: (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1
            + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2,
        slope: ((6 * t2 - 6 * t) * p1 + (3 * t2 - 4 * t + 1) * m1
            + (-6 * t2 + 6 * t) * p2 + (3 * t2 - 2 * t) * m2) / .025,
    };
}
function straightenDownTube(x: number, y: number) {
    if (y <= .55 || y >= 1.015) return undefined;
    const left = downTubeEdge(y, 1);
    const right = downTubeEdge(y, 2);
    // Exclude the seat tube and adjoining components; the measured envelope
    // identifies the main diagonal tube alone.
    if (x < left.value - .014 || x > right.value + .014) return undefined;

    const leftSlope = (.346406 - (-.052187)) / .425;
    const rightSlope = (.471066 - .062312) / .425;
    const targetLeft = -.052187 + leftSlope * (y - .55);
    const targetRight = .062312 + rightSlope * (y - .55);
    const width = right.value - left.value;
    const targetWidth = targetRight - targetLeft;
    const scale = targetWidth / width;
    const scaleSlope = ((rightSlope - leftSlope) * width
        - targetWidth * (right.slope - left.slope)) / (width * width);
    const idealX = targetLeft + (x - left.value) * scale;
    const idealSlope = leftSlope - left.slope * scale + (x - left.value) * scaleSlope;
    const bottom = frontSmooth(.55, .60, y);
    const top = 1 - frontSmooth(.975, 1.015, y);
    const weight = bottom * top;
    const weightSlope = frontSlope(.55, .60, y) * top - bottom * frontSlope(.975, 1.015, y);

    // Jacobian for the explicit cross-section mapping, to retain smooth shading.
    return {
        x: x + weight * (idealX - x),
        a: 1 + weight * (scale - 1),
        b: weightSlope * (idealX - x) + weight * idealSlope,
    };
}

// The original seat tube stops lower than the rear end of the top tube.
// In the fitted local seatpost coordinates this creates a ~.022 step.
// Extend the painted seat-tube end and blend the short raised top-tube cap
// into it, without moving the saddle or changing the rest of the frame.
const seatJointX = -.343486;
const seatJointY = 1.085575;
const seatAxisLength = Math.hypot(.326, .945);
const seatAxisX = -.326 / seatAxisLength;
const seatAxisY = .945 / seatAxisLength;
const seatSideX = seatAxisY;
const seatSideY = -seatAxisX;
function seatJointHermite(s: number, x0: number, x1: number, y0: number, y1: number, m0: number, m1: number) {
    const h = x1 - x0;
    const t = clamp01((s - x0) / h);
    const t2 = t * t, t3 = t2 * t;
    return {
        value: (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0
            + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1,
        slope: ((6 * t2 - 6 * t) * y0 + (3 * t2 - 4 * t + 1) * h * m0
            + (-6 * t2 + 6 * t) * y1 + (3 * t2 - 2 * t) * h * m1) / h,
    };
}
function fitSeatTubeJoint(x: number, y: number) {
    const dx = x - seatJointX, dy = y - seatJointY;
    const s = dx * seatAxisX + dy * seatAxisY;
    const u = dx * seatSideX + dy * seatSideY;
    if (s <= -.075 || s >= .060 || u <= -.060 || u >= .022) return undefined;
    const mapped = s <= .013
        ? seatJointHermite(s, -.075, .013, -.075, .034, 1, .13)
        : s <= .037
            ? seatJointHermite(s, .013, .037, .034, .037, .13, .13)
            : seatJointHermite(s, .037, .060, .037, .060, .13, 1);
    const weight = 1 - frontSmooth(-.008, .022, u);
    const weightDerivative = -frontSlope(-.008, .022, u);
    const offset = (mapped.value - s) * weight;
    const ds = weight * (mapped.slope - 1);
    const du = weightDerivative * (mapped.value - s);
    const gx = ds * seatAxisX + du * seatSideX;
    const gy = ds * seatAxisY + du * seatSideY;
    return {
        x: x + seatAxisX * offset,
        y: y + seatAxisY * offset,
        a: 1 + seatAxisX * gx, b: seatAxisX * gy,
        c: seatAxisY * gx, d: 1 + seatAxisY * gy,
    };
}

// Smooth the actual welded local mesh, including duplicated UV seam vertices.
// Local weighted smoothing removes the raised crease; final Taubin pairs control shrinkage.
function smoothSeatTubeJoint(geometry: BufferGeometry) {
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const index = geometry.index;
    if (!position || !index) return;
    type LocalVertex = { x: number; y: number; z: number; weight: number; indices: number[]; neighbors: Set<number> };
    const vertices: LocalVertex[] = [];
    const byPoint = new Map<string, number>();
    const byIndex = new Map<number, number>();
    const faces: number[][] = [];
    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        const dx = x - seatJointX, dy = y - seatJointY;
        const s = dx * seatAxisX + dy * seatAxisY;
        const u = dx * seatSideX + dy * seatSideY;
        if (s < -.085 || s > .065 || u < -.065 || u > .085 || Math.abs(z) > .045) continue;
        const weight = frontSmooth(-.048, -.026, u) * (1 - frontSmooth(.025, .067, u))
            * frontSmooth(-.067, -.032, s) * (1 - frontSmooth(.030, .055, s));
        const key = `${Math.round(x * 100000)}:${Math.round(y * 100000)}:${Math.round(z * 100000)}`;
        let id = byPoint.get(key);
        if (id === undefined) {
            id = vertices.length;
            byPoint.set(key, id);
            vertices.push({ x, y, z, weight, indices: [], neighbors: new Set<number>() });
        }
        vertices[id].indices.push(i);
        byIndex.set(i, id);
    }
    for (let i = 0; i < index.count; i += 3) {
        const a = byIndex.get(index.getX(i)), b = byIndex.get(index.getX(i + 1)), c = byIndex.get(index.getX(i + 2));
        if (a === undefined || b === undefined || c === undefined || a === b || b === c || c === a) continue;
        vertices[a].neighbors.add(b).add(c);
        vertices[b].neighbors.add(a).add(c);
        vertices[c].neighbors.add(a).add(b);
        faces.push([a, b, c]);
    }
    const next = new Float32Array(vertices.length * 3);
    for (let pass = 0; pass < 54; pass++) {
        const factor = pass < 42 ? .42 : pass % 2 === 0 ? .52 : -.50;
        vertices.forEach((point, i) => {
            let x = 0, y = 0, z = 0;
            point.neighbors.forEach(id => {
                x += vertices[id].x; y += vertices[id].y; z += vertices[id].z;
            });
            const count = point.neighbors.size;
            const strength = factor * point.weight;
            next[i * 3] = count ? point.x + (x / count - point.x) * strength : point.x;
            next[i * 3 + 1] = count ? point.y + (y / count - point.y) * strength : point.y;
            next[i * 3 + 2] = count ? point.z + (z / count - point.z) * strength : point.z;
        });
        vertices.forEach((point, i) => {
            if (point.weight <= 0) return;
            point.x = next[i * 3]; point.y = next[i * 3 + 1]; point.z = next[i * 3 + 2];
        });
    }
    // Update local area-weighted normals as well, blending at the patch boundary.
    const sums = new Float32Array(vertices.length * 3);
    for (const [a, b, c] of faces) {
        const p = vertices[a], q = vertices[b], r = vertices[c];
        const ux = q.x - p.x, uy = q.y - p.y, uz = q.z - p.z;
        const vx = r.x - p.x, vy = r.y - p.y, vz = r.z - p.z;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (const id of [a, b, c]) {
            sums[id * 3] += nx; sums[id * 3 + 1] += ny; sums[id * 3 + 2] += nz;
        }
    }
    vertices.forEach((point, i) => {
        if (point.weight <= 0) return;
        const nx = sums[i * 3], ny = sums[i * 3 + 1], nz = sums[i * 3 + 2];
        const length = Math.hypot(nx, ny, nz);
        for (const id of point.indices) {
            position.setXYZ(id, point.x, point.y, point.z);
            if (normal && length > 0) {
                const w = point.weight;
                const x = normal.getX(id) * (1 - w) + nx / length * w;
                const y = normal.getY(id) * (1 - w) + ny / length * w;
                const z = normal.getZ(id) * (1 - w) + nz / length * w;
                const l = Math.hypot(x, y, z) || 1;
                normal.setXYZ(id, x / l, y / l, z / l);
            }
        }
    });
}

// V11: exact cross sections of the fitted V09 frame. Each tube is
// remapped to two linear side-profile edges. Preserve the original depth,
// UV coordinates, welded joints, and the short organic end transitions.
type TubeSection = readonly [number, number, number];
type StraightTube = {
    axis: "x" | "y";
    sections: readonly TubeSection[];
    anchors: readonly [number, number];
    full: readonly [number, number];
    margin: number;
};
const topProfile: readonly TubeSection[] = [
    [-0.300000, 1.082685, 1.130155],
    [-0.275000, 1.090020, 1.134487],
    [-0.250000, 1.095815, 1.138357],
    [-0.225000, 1.100530, 1.141972],
    [-0.200000, 1.104700, 1.145444],
    [-0.175000, 1.108496, 1.148833],
    [-0.150000, 1.112058, 1.152171],
    [-0.125000, 1.115507, 1.155478],
    [-0.100000, 1.118939, 1.158770],
    [-0.075000, 1.122371, 1.162058],
    [-0.050000, 1.125762, 1.165356],
    [-0.025000, 1.129126, 1.168680],
    [0.000000, 1.132480, 1.172050],
    [0.025000, 1.135845, 1.175492],
    [0.050000, 1.139223, 1.179018],
    [0.075000, 1.142586, 1.182606],
    [0.100000, 1.145924, 1.186233],
    [0.125000, 1.149226, 1.189878],
    [0.150000, 1.152479, 1.193524],
    [0.175000, 1.155673, 1.197154],
    [0.200000, 1.158791, 1.200749],
    [0.225000, 1.161815, 1.204287],
    [0.250000, 1.164715, 1.207735],
    [0.275000, 1.167447, 1.211056],
    [0.300000, 1.169881, 1.214649],
    [0.325000, 1.171887, 1.218028],
    [0.350000, 1.173315, 1.221136],
    [0.375000, 1.174077, 1.223833],
    [0.400000, 1.174013, 1.225615],
    [0.425000, 1.161892, 1.225525],
];
const seatProfile: readonly TubeSection[] = [
    [0.575000, -0.204817, -0.156125],
    [0.600000, -0.213942, -0.164372],
    [0.625000, -0.222904, -0.171836],
    [0.650000, -0.232025, -0.178792],
    [0.675000, -0.241302, -0.185508],
    [0.700000, -0.248680, -0.192215],
    [0.725000, -0.255090, -0.199115],
    [0.750000, -0.261764, -0.206322],
    [0.775000, -0.268551, -0.213691],
    [0.800000, -0.275483, -0.221102],
    [0.825000, -0.282575, -0.228521],
    [0.850000, -0.289880, -0.235981],
    [0.875000, -0.298012, -0.243629],
    [0.900000, -0.306145, -0.251517],
    [0.925000, -0.314277, -0.259461],
    [0.950000, -0.323213, -0.267493],
    [0.975000, -0.332641, -0.275713],
    [1.000000, -0.342454, -0.284167],
    [1.025000, -0.352220, -0.292856],
    [1.050000, -0.361667, -0.302253],
    [1.075000, -0.371421, -0.309260],
];
const downProfile: readonly TubeSection[] = [
    [0.550000, -0.052187, 0.062312],
    [0.575000, -0.028962, 0.085035],
    [0.600000, -0.005294, 0.110400],
    [0.625000, 0.018153, 0.134445],
    [0.650000, 0.041600, 0.158490],
    [0.675000, 0.065047, 0.182533],
    [0.700000, 0.088493, 0.206578],
    [0.725000, 0.111940, 0.230622],
    [0.750000, 0.135386, 0.254666],
    [0.775000, 0.158833, 0.278712],
    [0.800000, 0.182279, 0.302756],
    [0.825000, 0.205726, 0.326800],
    [0.850000, 0.229173, 0.350845],
    [0.875000, 0.252618, 0.374888],
    [0.900000, 0.276066, 0.398933],
    [0.925000, 0.299513, 0.422977],
    [0.950000, 0.322960, 0.447022],
    [0.975000, 0.346406, 0.471069],
    [1.000000, 0.368732, 0.494307],
    [1.025000, 0.387428, 0.521073],
    [1.050000, 0.405472, 0.550103],
];
const chainProfile: readonly TubeSection[] = [
    [-0.675000, 0.460933, 0.509142],
    [-0.650000, 0.453041, 0.500968],
    [-0.625000, 0.445759, 0.493345],
    [-0.600000, 0.439170, 0.486463],
    [-0.575000, 0.433444, 0.480414],
    [-0.550000, 0.428322, 0.475157],
    [-0.525000, 0.423653, 0.470234],
    [-0.500000, 0.419270, 0.465619],
    [-0.475000, 0.415073, 0.461280],
    [-0.450000, 0.411022, 0.457170],
    [-0.425000, 0.407073, 0.453288],
    [-0.400000, 0.403171, 0.449657],
    [-0.375000, 0.399275, 0.446297],
    [-0.350000, 0.395326, 0.443251],
    [-0.325000, 0.391370, 0.440617],
    [-0.300000, 0.387508, 0.438546],
    [-0.275000, 0.383723, 0.437042],
    [-0.250000, 0.379986, 0.436010],
    [-0.225000, 0.376307, 0.435309],
    [-0.200000, 0.372663, 0.434846],
];
const stayProfile: readonly TubeSection[] = [
    [-0.680000, 0.548558, 0.592614],
    [-0.660000, 0.570216, 0.613332],
    [-0.640000, 0.591697, 0.633795],
    [-0.620000, 0.612915, 0.654035],
    [-0.600000, 0.633869, 0.673894],
    [-0.580000, 0.654288, 0.693350],
    [-0.560000, 0.674279, 0.712604],
    [-0.540000, 0.694220, 0.731761],
    [-0.520000, 0.714073, 0.750786],
    [-0.500000, 0.733739, 0.769526],
    [-0.480000, 0.753153, 0.787978],
    [-0.460000, 0.772037, 0.806078],
    [-0.440000, 0.790270, 0.823632],
    [-0.420000, 0.807730, 0.840492],
    [-0.400000, 0.823774, 0.856146],
];

const straightFrameTubes: readonly StraightTube[] = [
    { axis: "x", sections: topProfile, anchors: [1, 28], full: [-.275, .400], margin: .045 },
    { axis: "y", sections: seatProfile, anchors: [1, 19], full: [.600, 1.050], margin: .048 },
    { axis: "y", sections: downProfile, anchors: [3, 17], full: [.600, 1.025], margin: .030 },
    { axis: "x", sections: chainProfile, anchors: [0, 18], full: [-.650, -.250], margin: .050 },
    { axis: "x", sections: stayProfile, anchors: [1, 14], full: [-.660, -.420], margin: .033 },
];

function profileEdge(sections: readonly TubeSection[], t: number, axis: 1 | 2) {
    const step = sections[1][0] - sections[0][0];
    const i = Math.max(0, Math.min(sections.length - 2, Math.floor((t - sections[0][0]) / step)));
    const p = sections[i], q = sections[i + 1];
    const prev = sections[Math.max(0, i - 1)], next = sections[Math.min(sections.length - 1, i + 2)];
    const m0 = (q[axis] - prev[axis]) / (q[0] - prev[0]);
    const m1 = (next[axis] - p[axis]) / (next[0] - p[0]);
    return seatJointHermite(t, p[0], q[0], p[axis], q[axis], m0, m1);
}

function straightProfile(tube: StraightTube, t: number, v: number) {
    const { sections, anchors, full, margin } = tube;
    const lo = sections[0][0], hi = sections[sections.length - 1][0];
    if (t <= lo || t >= hi) return undefined;
    const left = profileEdge(sections, t, 1), right = profileEdge(sections, t, 2);
    if (v <= left.value - margin || v >= right.value + margin) return undefined;
    const start = sections[anchors[0]], end = sections[anchors[1]];
    const ls = (end[1] - start[1]) / (end[0] - start[0]);
    const rs = (end[2] - start[2]) / (end[0] - start[0]);
    const l = start[1] + ls * (t - start[0]), r = start[2] + rs * (t - start[0]);
    const width = right.value - left.value;
    const scale = (r - l) / width;
    const scaleSlope = ((rs - ls) - scale * (right.slope - left.slope)) / width;
    const ideal = l + (v - left.value) * scale;
    const idealT = ls - left.slope * scale + (v - left.value) * scaleSlope;

    const a = frontSmooth(lo, full[0], t), b = 1 - frontSmooth(full[1], hi, t);
    const at = frontSlope(lo, full[0], t), bt = -frontSlope(full[1], hi, t);
    // Extend the correction across neighboring vertices near a welded joint;
    // fade only outside the tube envelope to avoid a seam or moving other tubes.
    const dl = v - left.value, dr = v - right.value;
    const c = frontSmooth(-margin, -.003, dl), d = 1 - frontSmooth(.003, margin, dr);
    const cv = frontSlope(-margin, -.003, dl), dv = -frontSlope(.003, margin, dr);
    const w = a * b * c * d;
    const wt = (at * b + a * bt) * c * d - a * b * (cv * left.slope * d + c * dv * right.slope);
    const wv = a * b * (cv * d + c * dv);
    return {
        value: v + w * (ideal - v),
        dt: wt * (ideal - v) + w * idealT,
        dv: 1 + wv * (ideal - v) + w * (scale - 1),
    };
}

function straightenFrameProfile(geometry: BufferGeometry) {
    const positions = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");
    for (let i = 0; i < positions.count; i++) {
        let x = positions.getX(i), y = positions.getY(i);
        let nx = normals?.getX(i) ?? 0, ny = normals?.getY(i) ?? 0;
        const nz = normals?.getZ(i) ?? 0;
        let changed = false;
        for (const tube of straightFrameTubes) {
            const horizontal = tube.axis === "x";
            const m = straightProfile(tube, horizontal ? x : y, horizontal ? y : x);
            if (!m) continue;
            changed = true;
            if (horizontal) {
                y = m.value;
                ny /= m.dv;
                nx -= m.dt * ny;
            } else {
                x = m.value;
                nx /= m.dv;
                ny -= m.dt * nx;
            }
        }
        if (!changed) continue;
        positions.setXYZ(i, x, y, positions.getZ(i));
        if (normals) {
            const length = Math.hypot(nx, ny, nz) || 1;
            normals.setXYZ(i, nx / length, ny / length, nz / length);
        }
    }
}

function calibrateTarmacGeometry(model: Group) {
    const frame = model.getObjectByName("frame");
    if (!frame) return;
    const processed = new Set<import("three").BufferGeometry>();
    frame.traverse(object => {
        if (!(object instanceof Mesh) || processed.has(object.geometry)) return;
        // The original GLB's frame children have identity transforms; their vertex
        // coordinates are all in the same bike space, including the fork and post.
        const positions = object.geometry.getAttribute("position");
        const normals = object.geometry.getAttribute("normal");
        if (!positions || positions.itemSize < 3) return;
        processed.add(object.geometry);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        const containsSeatpost = materials.some(material => material.name === "carbon");
        object.geometry.computeBoundingBox();
        const bounds = object.geometry.boundingBox;
        const isPainted = materials.some(material => material.name === "frame-paint");
        const isMainTriangle = isPainted && !!bounds && bounds.min.x < -.65
            && bounds.max.x > .5 && bounds.max.y > 1.2;
        const isFork = isPainted && !!bounds && bounds.min.x > .4 && bounds.max.x > .7;
        const isHeadset = materials.some(material => material.name === "headset-bearing-seal");

        for (let i = 0; i < positions.count; i++) {
            const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
            const post = containsSeatpost && x < -.2 && y > seatTubeTop;
            const extra = post ? seatpostExtra(y) : 0;
            const fade = frameWeight(y);
            const drop = frameDrop(x);
            const baseX = x + seatpostSlope * extra;
            const baseY = y - drop * fade - extra;
            const clearance = isMainTriangle || isFork || isHeadset
                ? frontFrameCorrection(baseX, baseY, isFork) : undefined;
            const correctedX = clearance?.x ?? baseX;
            const correctedY = clearance?.y ?? baseY;
            const straight = isMainTriangle ? straightenDownTube(correctedX, correctedY) : undefined;
            const tubeX = straight?.x ?? correctedX;
            const seatJoint = isMainTriangle ? fitSeatTubeJoint(tubeX, correctedY) : undefined;
            positions.setXYZ(i, seatJoint?.x ?? tubeX, seatJoint?.y ?? correctedY, z);

            if (normals && i < normals.count) {
                // Transform authored normals by the inverse transpose of the
                // deformation Jacobian, preserving the model's smooth shading/UVs.
                const b = post ? seatpostSlope * seatpostShortening : 0;
                const c = x > -.35 && x < .5 ? -(.043 / .85) * fade : 0;
                const d = 1 - (y > .86 && y < 1.23 ? drop / .37 : 0) - (post ? seatpostShortening : 0);
                const determinant = d - b * c;
                const nx = normals.getX(i), ny = normals.getY(i), nz = normals.getZ(i);
                let tx = (d * nx - c * ny) / determinant;
                let ty = (ny - b * nx) / determinant;
                if (clearance) {
                    const { a, b: cb, c: cc, d: cd } = clearance;
                    const det = a * cd - cb * cc;
                    const nextX = (cd * tx - cc * ty) / det;
                    const nextY = (a * ty - cb * tx) / det;
                    tx = nextX;
                    ty = nextY;
                }
                if (straight) {
                    tx /= straight.a;
                    ty -= straight.b * tx;
                }
                if (seatJoint) {
                    const { a, b: sb, c: sc, d: sd } = seatJoint;
                    const det = a * sd - sb * sc;
                    const nextX = (sd * tx - sc * ty) / det;
                    const nextY = (a * ty - sb * tx) / det;
                    tx = nextX;
                    ty = nextY;
                }
                const length = Math.hypot(tx, ty, nz) || 1;
                normals.setXYZ(i, tx / length, ty / length, nz / length);
            }
        }

        if (isMainTriangle) {
            smoothSeatTubeJoint(object.geometry);
            straightenFrameProfile(object.geometry);
        }
        positions.needsUpdate = true;
        if (normals) normals.needsUpdate = true;
        object.geometry.computeBoundingBox();
        object.geometry.computeBoundingSphere();
    });

    // Shift every selectable variant, not only the default component. This keeps
    // the clamps, rails, stems and cockpit properly seated after any option change.
    model.traverse(object => {
        if (object.name.startsWith("saddle__")) {
            object.position.x += saddleShiftX;
            object.position.y += saddleShiftY;
        }
        if (object.name.startsWith("handlebar__")) {
            object.position.x += handlebarShiftX;
            object.position.y += handlebarShiftY;
        }
    });
}

export function bikeEngravingPoint(kind: BikeKind): Point {
    if (kind === "tarmac-sl9") {
        const point = frontFrameCorrection(.1, tarmacFrameY(.1, 1.176));
        const top = straightProfile(straightFrameTubes[0], point.x, point.y);
        return [point.x, top?.value ?? point.y, .029];
    }
    return kind === "crux-5" ? [.1, 1.138, .029] : [.1, 1.2, .045];
}


type Layout = { mountain: boolean; gravel: boolean; rearX: number; frontX: number; axle: number; saddle: Point; cockpit: Point; focus: Record<PartKind, Point> };
const layouts: Record<BikeKind, Layout> = {
    "demo-11": {
        "mountain": true,
        "gravel": false,
        "rearX": -0.8855000000000001,
        "frontX": 0.8855000000000001,
        "axle": 0.50435,
        "saddle": [
            -0.41965,
            1.28975,
            0
        ],
        "cockpit": [
            0.35805000000000003,
            1.463,
            0
        ],
        "focus": {
            "tire": [
                0.9655,
                0.78435,
                0
            ],
            "wheel": [
                0.8855000000000001,
                0.50435,
                0
            ],
            "handlebar": [
                0.35805000000000003,
                1.463,
                0
            ],
            "saddle": [
                -0.41965,
                1.28975,
                0
            ]
        }
    },
    "tarmac-sl9": {
        "mountain": false,
        "gravel": false,
        "rearX": -0.7400249999999999,
        "frontX": 0.7400249999999999,
        "axle": 0.5037,
        "saddle": [
            -0.460575 + saddleShiftX,
            1.45935 + saddleShiftY,
            0
        ],
        "cockpit": [
            0.577875 + handlebarShiftX,
            1.2972 + handlebarShiftY,
            0
        ],
        "focus": {
            "tire": [
                0.8200249999999999,
                0.7837000000000001,
                0
            ],
            "wheel": [
                0.7400249999999999,
                0.5037,
                0
            ],
            "handlebar": [
                0.577875 + handlebarShiftX,
                1.2972 + handlebarShiftY,
                0
            ],
            "saddle": [
                -0.460575 + saddleShiftX,
                1.45935 + saddleShiftY,
                0
            ]
        }
    },
    "crux-5": {
        "mountain": false,
        "gravel": true,
        "rearX": -0.7555499999999999,
        "frontX": 0.7555499999999999,
        "axle": 0.50715,
        "saddle": [
            -0.45195,
            1.40415,
            0
        ],
        "cockpit": [
            0.52095,
            1.27305,
            0
        ],
        "focus": {
            "tire": [
                0.8355499999999999,
                0.78715,
                0
            ],
            "wheel": [
                0.7555499999999999,
                0.50715,
                0
            ],
            "handlebar": [
                0.52095,
                1.27305,
                0
            ],
            "saddle": [
                -0.45195,
                1.40415,
                0
            ]
        }
    }
};

export function bikeLayout(kind: BikeKind) { return layouts[kind]; }

// Reference-modeled cockpit: three independently selectable, fully 3D variants.
// Keep original frame, wheels and all other option groups. If the separate asset
// cannot load, the original cockpit is still usable rather than breaking the viewer.
async function replaceTarmacCockpit(loader: GLTFLoader, model: Group) {
    try {
        const { scene: cockpit } = await loader.loadAsync(`${import.meta.env.BASE_URL}models/customize/tarmac-cockpit-v2.glb`);
        const names = customizeParts["tarmac-sl9"].handlebar.map(part => `handlebar__${part.id}`);
        if (!names.every(name => cockpit.getObjectByName(name) && model.getObjectByName(name))) return;
        const oldGeometries = new Set<BufferGeometry>();
        const oldMaterials = new Set<import("three").Material>();
        for (const name of names) {
            const previous = model.getObjectByName(name);
            previous?.traverse(object => {
                if (!(object instanceof Mesh)) return;
                oldGeometries.add(object.geometry);
                for (const material of Array.isArray(object.material) ? object.material : [object.material]) oldMaterials.add(material);
            });
            previous?.removeFromParent();
        }
        model.add(cockpit);
        // Do not dispose any material/geometry still shared by another option.
        model.traverse(object => {
            if (!(object instanceof Mesh)) return;
            oldGeometries.delete(object.geometry);
            for (const material of Array.isArray(object.material) ? object.material : [object.material]) oldMaterials.delete(material);
        });
        oldGeometries.forEach(geometry => geometry.dispose());
        oldMaterials.forEach(material => material.dispose());
    } catch {
        // Existing GLB remains a valid offline/fallback configuration.
    }
}

// Actual Cotton sidewalls in the supplied photos have a small contrasting red
// model label. A curved mesh follows the tire surface; switching tires hides it.
function addCottonLabels(model: Group) {
    const tire = model.getObjectByName("tire__cotton-tlr");
    if (!tire) return;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#a80012";
    context.fillRect(0, 0, 512, 128);
    context.strokeStyle = "#e3b258";
    context.lineWidth = 5;
    context.strokeRect(3, 3, 506, 122);
    context.fillStyle = "#f7eee0";
    context.font = "bold 76px Arial, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("COTTON", 256, 66);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    const material = new MeshStandardMaterial({ map: texture, roughness: .78, side: DoubleSide });
    material.name = "cotton-reference-label";
    for (const center of [-.740025, .740025]) {
        for (const side of [-1, 1]) {
            const vertices: number[] = [], uvs: number[] = [], indices: number[] = [];
            for (let index = 0; index <= 32; index++) {
                const u = index / 32;
                const angle = Math.PI / 2 + .16 - .32 * u;
                for (const radius of [.471, .486]) {
                    vertices.push(center + radius * Math.cos(angle), .5037 + radius * Math.sin(angle), side * .01665);
                    uvs.push(side > 0 ? u : 1 - u, radius === .471 ? 0 : 1);
                }
                if (index < 32) {
                    const i = index * 2;
                    indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
                }
            }
            const geometry = new BufferGeometry();
            geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
            geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
            geometry.setIndex(indices);
            geometry.computeVertexNormals();
            const label = new Mesh(geometry, material);
            label.name = "Cotton sidewall model label";
            tire.add(label);
        }
    }
}

// Fine material detail without baking photographs onto the bike's surfaces.
// Surface-space variation is filtered by pixel footprint to avoid moiré far away.
function addTarmacSurfaceDetail(model: Group) {
    const processed = new Set<MeshStandardMaterial>();
    model.traverse(object => {
        if (!(object instanceof Mesh)) return;
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            if (!(material instanceof MeshStandardMaterial) || processed.has(material)) continue;
            const cotton = material.name === "cotton-woven-sidewall";
            const rubber = /tire-rubber|slick-rubber|tread-rubber|textured-shoulder/.test(material.name);
            const carbon = material.name === "carbon";
            if (!cotton && !rubber && !carbon) continue;
            processed.add(material);
            const previous = material.onBeforeCompile;
            material.onBeforeCompile = function (shader, renderer) {
                previous.call(this, shader, renderer);
                shader.vertexShader = shader.vertexShader
                    .replace("#include <common>", "#include <common>\nvarying vec3 vTarmacSurface;")
                    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTarmacSurface = position;");
                shader.fragmentShader = shader.fragmentShader
                    .replace("#include <common>", `#include <common>
                        varying vec3 vTarmacSurface;
                        float tarmacHash(vec3 p) {
                            p = fract(p * .1031);
                            p += dot(p, p.yzx + 33.33);
                            return fract((p.x + p.y) * p.z);
                        }`)
                    .replace("#include <color_fragment>", `#include <color_fragment>
                        vec3 tarmacSample = vTarmacSurface * ${cotton ? "1050.0" : carbon ? "750.0" : "1200.0"};
                        float tarmacFootprint = max(length(dFdx(tarmacSample)), length(dFdy(tarmacSample)));
                        float tarmacDetailFade = 1.0 - smoothstep(.55, 2.3, tarmacFootprint);
                        float tarmacFine = tarmacHash(floor(tarmacSample)) - .5;
                        diffuseColor.rgb *= 1.0 + tarmacFine * ${cotton ? ".13" : carbon ? ".07" : ".10"} * tarmacDetailFade;`);
            };
            material.customProgramCacheKey = () => `tarmac-surface-v2-${material.name}`;
            material.needsUpdate = true;
        }
    });
}

// The 321 GLB combines both wheels by material. Reuse its rear disc at the
// front axle, leaving the separate brake hardware and tire options untouched.
function matchTarmacDiscWheels(model: Group) {
    const pair = model.getObjectByName("wheel__roval-321-disc");
    if (!pair) return;
    const { rearX, frontX, axle } = layouts["tarmac-sl9"];
    // The two rim radii in the source mesh differ slightly.
    const rearY = .50715;
    const scale = .454198 / .457492;
    for (const mesh of [...pair.children]) {
        if (!(mesh instanceof Mesh) || !["carbon", "dark-alloy"].includes(mesh.material.name)) continue;
        const geometry = mesh.geometry as BufferGeometry;
        const index = geometry.getIndex();
        if (!index) continue;
        const positions = geometry.getAttribute("position");
        const rear = Array.from(index.array).filter(i => positions.getX(i) < 0);
        if (!rear.length || rear.length === index.count) continue;
        geometry.setIndex(rear);
        const front = mesh.clone();
        front.scale.set(scale, scale, 1);
        front.position.set(frontX - rearX * scale, axle - rearY * scale, 0);
        pair.add(front);
    }
}

export async function buildBike(kind: BikeKind): Promise<Group> {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}models/customize/${kind}.glb`);
    if (kind === "tarmac-sl9") {
        await replaceTarmacCockpit(loader, gltf.scene);
        calibrateTarmacGeometry(gltf.scene);
        matchTarmacDiscWheels(gltf.scene);
        addCottonLabels(gltf.scene);
        addTarmacSurfaceDetail(gltf.scene);
        const textureLoader = new TextureLoader();
        const maps = await Promise.all([0, 1, 2].map(async i => {
            const map = await textureLoader.loadAsync(`${import.meta.env.BASE_URL}models/customize/tarmac-paint-${i}.jpg`);
            map.flipY = false;
            map.colorSpace = SRGBColorSpace;
            map.anisotropy = 8;
            return map;
        }));
        const embeddedMaps = new Set<Texture>();
        gltf.scene.traverse(o => {
            if (o instanceof Mesh && o.material instanceof MeshStandardMaterial && o.material.name === "frame-paint" && o.material.map) embeddedMaps.add(o.material.map);
        });
        gltf.scene.userData.paintMaps = maps;
        gltf.scene.userData.paintEmbeddedMaps = [...embeddedMaps];
    }
    upgradePaint(gltf.scene);
    return gltf.scene;
}

// Match the lighter studio appearance in the silver and red/white product photos.
// Preserve the GLB's original material/texture on the solid ruby frame.
const tarmacSurfaceLightening: Record<string, { tint: number; reflection: number }> = {
    "cockpit-carbon": { tint: 1.8, reflection: 1.25 },
    "brake-hood-rubber": { tint: 2.9, reflection: 1.22 },
    "wrapped-bar-tape": { tint: 2.4, reflection: 1.18 },
    "brake-lever-carbon": { tint: 1.18, reflection: 1.1 },
};

// Normalize the three upholstery maps in linear color space (measured GLB
// means: Mirror .149, Sitero .140, MIMIC .053). Keep the pores and lattice intact.
const saddleCalibration: Record<string, number> = {
    "mirror-printed-surface-v2": 1,
    "mirror-lattice-v2": 1,
    "sitero-microperforated-cover": 1.06,
    "mimic-microperforated-cover": 2.70,
    "mimic-soft-channel": 1.35,
};

function applySaddleStudioLight(material: MeshStandardMaterial, color: number) {
    const calibration = saddleCalibration[material.name];
    if (calibration === undefined) return false;

    // Calibrate albedo once; thereafter paint changes adjust reflected lighting,
    // not the upholstery color. The frame, rails and other parts are unaffected.
    const lightGain = color === 0 || color === 1 ? 1.45 : 1.0;
    if (!material.userData.saddleStudioLight) {
        material.color.multiplyScalar(calibration);
        const uniform = { value: lightGain };
        material.userData.saddleStudioLight = uniform;
        const previous = material.onBeforeCompile;
        material.onBeforeCompile = function (shader, renderer) {
            previous.call(this, shader, renderer);
            shader.uniforms.saddleStudioGain = uniform;
            shader.fragmentShader = shader.fragmentShader
                .replace("#include <common>", "#include <common>\nuniform float saddleStudioGain;")
                .replace("vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;",
                    "vec3 outgoingLight = (totalDiffuse + totalSpecular) * saddleStudioGain + totalEmissiveRadiance;");
        };
        material.customProgramCacheKey = () => "tarmac-saddle-studio-v1";
        material.needsUpdate = true;
    }
    material.userData.saddleStudioLight.value = lightGain;
    return true;
}

function applyTarmacSurfaceTone(material: MeshStandardMaterial, color: number) {
    const profile = tarmacSurfaceLightening[material.name];
    if (!profile) return;
    // Snapshot once: switching paint/parts repeatedly must never accumulate brightness.
    const original = material.userData.originalSurfaceTone ??= {
        color: material.color.clone(),
        envMapIntensity: material.envMapIntensity,
    };
    const light = color === 0 || color === 1;
    material.color.copy(original.color).multiplyScalar(light ? profile.tint : 1);
    material.envMapIntensity = original.envMapIntensity * (light ? profile.reflection : 1);
}

export function applyBikeOptions(model: Group, kind: BikeKind, color: number, parts: PartVariants) {
    const [base, contrast] = paints[kind][color] ?? paints[kind][0];
    const finish = finishes[kind][color] ?? finishes[kind][0];
    model.traverse(object => {
        if (!(object instanceof Mesh)) return;
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
            if (!(material instanceof MeshStandardMaterial)) continue;
            if (kind === "tarmac-sl9" && !applySaddleStudioLight(material, color)) applyTarmacSurfaceTone(material, color);
            if (material.name === "frame-paint") {
                if (kind === "tarmac-sl9" && model.userData.paintMaps) {
                    material.color.set("#ffffff");
                    material.map = model.userData.paintMaps[color] ?? model.userData.paintMaps[0];
                } else material.color.set(base);
            }
            if (material.name === "frame-accent") material.color.set(kind === "crux-5" ? "#252629" : contrast);
            if (isPaint(material) && material instanceof MeshPhysicalMaterial) {
                material.roughness = finish.roughness;
                material.metalness = finish.metalness;
                material.clearcoat = finish.clearcoat;
                material.clearcoatRoughness = finish.clearcoatRoughness;
                material.envMapIntensity = .95;
                if (material.userData.paintGrain) material.userData.paintGrain.value = finish.grain;
            }
            if (material.name === "carbon") {
                material.metalness = .08;
                material.roughness = .44;
            }
            if (material.name === "tire-rubber" || material.name === "tread-rubber") {
                material.metalness = 0;
                material.roughness = .92;
            }
        }
    });
    for (const part of ["tire", "wheel", "handlebar", "saddle"] as const) {
        const options = customizeParts[kind][part];
        const selected = options.find(option => option.id === parts[part])?.id ?? options[0].id;
        for (const option of options) {
            const node = model.getObjectByName(`${part}__${option.id}`);
            if (node) node.visible = option.id === selected;
        }
    }
}
