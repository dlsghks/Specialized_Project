type Coordinates = { latitude: number; longitude: number };

export function dealerDistanceMeters(origin: Coordinates, destination: Coordinates): number {
    const radians = Math.PI / 180;
    const latitudeDelta = (destination.latitude - origin.latitude) * radians;
    const longitudeDelta = (destination.longitude - origin.longitude) * radians;
    const arc = Math.sin(latitudeDelta / 2) ** 2
        + Math.cos(origin.latitude * radians) * Math.cos(destination.latitude * radians) * Math.sin(longitudeDelta / 2) ** 2;

    return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, arc)));
}

export function formatDealerDistance(meters: number): string {
    return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}
