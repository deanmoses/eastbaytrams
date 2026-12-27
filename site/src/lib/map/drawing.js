// The arithmetic of the network map: turning a geometry file from maps/network/data/ into what NetworkMap.svelte
// draws. It has no part in tracing streets, which maps/network/build.py does. Nothing here touches the page, so it
// runs the same at build time and in the browser.
//
// A point is [longitude, latitude], as in the geometry files.

const M_PER_DEG = 111_320;
// A degree of longitude is this much shorter than one of latitude, for measuring in metres anywhere in the East Bay.
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
// The end of a line gets a dot only if no other line comes this close, in metres.
const CLEAR = 45;
// Water with one of these in its name is left out: the reservoirs and lakes in the hills. "Lk Merritt" stays.
const INLAND = ['Reservoir', 'Chabot', 'Don Castro', 'Crk'];
// The kinds of line, in the order they are laid down: trains under trams, the Southern Pacific under the Key Route.
export const KINDS = ['sp', 'key', 'tram'];

/**
 * The part of the world a map shows.
 * @param {number[]} frame west, south, east, north
 * @param {number} width in px
 */
export function projection(frame, width) {
	const [west, south, east, north] = frame;
	const squash = Math.cos((((south + north) / 2) * Math.PI) / 180);
	const scale = width / ((east - west) * squash); // px per degree of latitude
	return {
		width,
		height: Math.round((north - south) * scale),
		/** @param {number[]} point */
		xy: ([lon, lat]) => [(lon - west) * squash * scale, (north - lat) * scale]
	};
}

/** @param {number} value */
const fixed = (value) => String(Math.round(value * 10) / 10);

/**
 * SVG path data for a line.
 * @param {number[][]} points
 * @param {(point: number[]) => number[]} xy
 */
export function pathData(points, xy) {
	const out = [];
	let last = '';
	for (const point of points) {
		const [x, y] = xy(point);
		const text = `${fixed(x)} ${fixed(y)}`;
		// Points that land on the same tenth of a pixel add nothing.
		if (text !== last) out.push(text);
		last = text;
	}
	return 'M' + out.join('L');
}

/**
 * The lines of a geometry file, joined back into whole runs.
 *
 * The file holds one line for each street of a run, in the order the run rides them, and then a point for each of
 * the run's real ends. A line that starts where the one before it ended, on the same route, is the same run.
 * @param {{ features: any[] }} geometry
 * @returns {{ route: string, name: string, kind: string, points: number[][] }[]}
 */
export function runs(geometry) {
	/** @type {{ route: string, name: string, kind: string, points: number[][] }[]} */
	const out = [];
	let open = null;
	for (const feature of geometry.features) {
		if (feature.geometry.type !== 'LineString') {
			open = null;
			continue;
		}
		const { route, name, kind } = feature.properties;
		const points = feature.geometry.coordinates;
		const end = open?.points.at(-1);
		if (open && open.route === route && open.kind === kind && end[0] === points[0][0] && end[1] === points[0][1]) {
			open.points.push(...points.slice(1));
		} else {
			open = { route, name, kind, points: [...points] };
			out.push(open);
		}
	}
	return out;
}

/**
 * How far a point is from a line, in metres.
 * @param {number[]} point
 * @param {number[][]} points
 */
export function offLine(point, points) {
	const px = point[0] * M_SQUASH;
	const py = point[1];
	let best = Infinity;
	for (let i = 1; i < points.length; i++) {
		const ax = points[i - 1][0] * M_SQUASH;
		const ay = points[i - 1][1];
		const dx = points[i][0] * M_SQUASH - ax;
		const dy = points[i][1] - ay;
		const along = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1e-18)));
		best = Math.min(best, Math.hypot(px - ax - along * dx, py - ay - along * dy));
	}
	return best * M_PER_DEG;
}

/** @param {number[]} a @param {number[]} b */
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

/**
 * The ends of lines that get a dot: each point of the geometry file, unless another line passes through the spot.
 * A point's own run is the one of its route that starts or ends exactly there.
 * @param {{ features: any[] }} geometry
 * @param {ReturnType<typeof runs>} lines
 * @returns {{ route: string, kind: string, at: number[] }[]}
 */
export function ends(geometry, lines) {
	const out = [];
	for (const feature of geometry.features) {
		if (feature.geometry.type !== 'Point') continue;
		const at = feature.geometry.coordinates;
		const { route, kind } = feature.properties;
		const own = lines.find(
			(line) => line.route === route && (same(line.points[0], at) || same(/** @type {number[]} */ (line.points.at(-1)), at))
		);
		if (lines.every((line) => line === own || offLine(at, line.points) > CLEAR)) out.push({ route, kind, at });
	}
	return out;
}

/**
 * Whether a line is lit. With nothing asked for, every line is.
 * @param {{ route: string, kind: string }} line
 * @param {{ routes?: string[], kinds?: string[] } | undefined} lit
 */
export function isLit(line, lit) {
	if (!lit) return true;
	return (!lit.routes || lit.routes.includes(line.route)) && (!lit.kinds || lit.kinds.includes(line.kind));
}

/**
 * The water inside the frame, as one piece of SVG path data.
 * @param {{ name: string, rings: number[][][] }[]} water the contents of maps/network/data/water.json
 * @param {ReturnType<typeof projection>} view
 */
export function waterPath(water, view) {
	let d = '';
	for (const body of water) {
		if (INLAND.some((word) => body.name.includes(word))) continue;
		const box = body.rings.flat().map(view.xy);
		const xs = box.map(([x]) => x);
		const ys = box.map(([, y]) => y);
		if (Math.max(...xs) < 0 || Math.min(...xs) > view.width) continue;
		if (Math.max(...ys) < 0 || Math.min(...ys) > view.height) continue;
		for (const ring of body.rings) d += pathData(ring, view.xy) + 'Z';
	}
	return d;
}

/**
 * The slope of a street where it passes nearest a point, in degrees clockwise, kept between -90 and 90 so that
 * text set along it reads upright. The street is found among the lines of the geometry file, by today's name.
 * @param {string} street
 * @param {number[]} point
 * @param {{ features: any[] }} geometry
 * @param {ReturnType<typeof projection>} view
 */
export function slopeBeside(street, point, geometry, view) {
	let nearest = Infinity;
	let angle = 0;
	for (const feature of geometry.features) {
		if (feature.geometry.type !== 'LineString' || feature.properties.street !== street) continue;
		const points = feature.geometry.coordinates;
		for (let i = 1; i < points.length; i++) {
			const d = offLine(point, [points[i - 1], points[i]]);
			if (d < nearest) {
				const [ax, ay] = view.xy(points[i - 1]);
				const [bx, by] = view.xy(points[i]);
				nearest = d;
				angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
			}
		}
	}
	if (angle > 90) angle -= 180;
	if (angle <= -90) angle += 180;
	return angle;
}
