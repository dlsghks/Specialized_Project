type Framing = readonly [scale: number, x: number, y: number];

// Side-view silhouette bounds, normalized against the Tarmac SL9 card in a 3:2 image slot.
const frames: Readonly<Partial<Record<string, readonly [Framing, Framing | null]>>> = {
    "4293533": [[1.001, -0.0, -0.21], null],
    "4293955": [[0.921, -0.0, -0.0], [0.896, 0.0, -0.0]],
    "4294829": [[0.887, -0.0, 0.0], [0.896, 0.0, 0.34]],
    "4293534": [[1.008, -0.0, -0.0], [0.983, -0.0, 0.37]],
    "4293529": [[1.008, -0.0, -0.0], [0.983, -0.0, 0.37]],
    "roubaix-sl8-comp": [[0.806, -0.0, 0.25], [0.86, 0.11, 0.16]],
    "allez-sport": [[0.806, -0.0, -0.0], [0.856, -0.0, -0.0]],
    "stumpjumper": [[0.93, -0.0, -0.0], [0.932, -0.0, 0.17]],
    "jett-20": [[0.806, -0.0, 0.25], [0.814, -0.0, 0.31]],
    "jett-24": [[0.806, -0.0, 0.17], null],
    "hotwalk": [[0.958, 0.0, 0.3], [0.961, -0.0, 0.19]],
    "4223512": [[0.939, -0.0, -0.0], null],
    "4263610": [[0.921, -0.0, 0.29], null],
    "sirrus-x": [[0.806, -0.0, -0.0], null],
    "turbo-vado": [[0.939, -0.0, -0.0], null],
    "4221563": [[1.343, 0.0, 0.28], null],
    "4221542": [[1.343, 0.0, 0.28], null],
    "4221532": [[1.343, 0.0, 0.28], null],
    "4221796": [[1.343, 0.0, 0.28], null],
    "4292996": [[1.343, 0.0, -0.0], null],
};

export function catalogBikeTransform(id: string, fallback = false) {
    const frame = frames[id];
    if (!frame) return undefined;

    const [scale, x, y] = (fallback && frame[1]) || frame[0];
    return `translate(${x}%, ${y}%) scale(${scale})`;
}
