import styled from "@emotion/styled";

/** Size of the map's coordinate space. Route spots are percents of this. */
export const HGSS_MAP_WIDTH = 504;
export const HGSS_MAP_HEIGHT = 236;
/** Size of one grid square of the in-game map, in map coordinates */
export const HGSS_MAP_GRID = 12;

type Point = [number, number];
type Box = [x: number, y: number, width: number, height: number];

// A schematic of Johto (left) and Kanto (right), in map coordinates.
const ROADS: Point[][] = [
  // Johto
  [
    [84, 90],
    [84, 70],
    [133, 70],
  ],
  [
    [133, 70],
    [228, 70],
  ],
  [
    [177, 37],
    [177, 70],
  ],
  [
    [228, 70],
    [228, 132],
    [214, 132],
    [214, 158],
  ],
  // Route 37 drops straight down from Ecruteak City onto Route 36
  [
    [128, 76],
    [128, 94],
  ],
  [
    [116, 94],
    [158, 94],
  ],
  [
    [116, 94],
    [116, 184],
    [135, 184],
  ],
  [
    [135, 184],
    [155, 184],
    [155, 107],
  ],
  [
    [159, 102],
    [190, 102],
    [190, 158],
  ],
  [
    [184, 158],
    [286, 158],
    [286, 104],
  ],
  [
    [250, 104],
    [328, 104],
  ],
  [
    [286, 86],
    [286, 104],
  ],
  // Kanto
  [
    [334, 48],
    [334, 138],
  ],
  [
    [334, 46],
    [430, 46],
  ],
  [
    [442, 40],
    [442, 17],
    [482, 17],
  ],
  // Route 5 runs under its marker, left of center between Cerulean and Saffron
  [
    [432, 52],
    [432, 92],
  ],
  // Route 6 sits left of center between Saffron and Vermilion
  [
    [432, 100],
    [432, 135],
  ],
  [
    [400, 94],
    [478, 94],
  ],
  // Route 12 ends with the Route 13/14 elbow nearly touching Vermilion City
  [
    [436, 56],
    [478, 56],
    [478, 150],
    [452, 150],
    [452, 173],
    [400, 173],
  ],
  [
    [436, 130],
    [478, 130],
  ],
  [
    [400, 104],
    [373, 104],
    [373, 173],
    [400, 173],
  ],
];

// Routes 47 and 48 are two units wide. Route 48 covers the whole bottom side
// of the Safari Zone Gate, and the upper half of Route 47 meets the bottom
// half of Cianwood City.
const LAND_AREAS: Point[][] = [
  [
    [7, 114],
    [26, 114],
    [26, 136],
    [44, 136],
    [44, 155],
    [7, 155],
  ],
];

// Sea routes drawn as filled areas: Routes 40 and 41, from Olivine City
// down to Cianwood City. The lower part is twice as tall as a road.
const WATER_AREAS: Point[][] = [
  [
    [62, 100],
    [80, 100],
    [80, 110],
    [74, 110],
    [74, 148],
    [46, 148],
    [46, 126],
    [62, 126],
  ],
];

const WATER: Point[][] = [
  [
    [334, 138],
    [334, 199],
    [396, 199],
    [396, 176],
  ],
];

// Towns are whole multiples of a 12-unit grid square, except that a side one
// square long is drawn 25% longer around the same center
const TOWN_GRID = HGSS_MAP_GRID;
// Radius of every green circle: 75% of half a grid square
const SPOT_RADIUS = (TOWN_GRID / 2) * 0.75;

const TOWNS: Box[] = [
  // Johto
  [38.5, 124, 15, 24],
  [76, 88, 24, 24],
  [110, 52, 24, 24],
  // Mahogany Town, centered where Route 43 meets Routes 42 and 44
  [169.5, 62.5, 15, 15],
  [220, 54, 24, 24],
  [147, 86, 24, 24],
  [88, 124, 36, 24],
  [123, 177.5, 24, 15],
  [172, 150.5, 24, 15],
  [230.5, 150.5, 15, 15],
  // Kanto
  [316, 88, 24, 24],
  // Pewter City's bottom half lines up with Cerulean City's top half
  [328, 28, 24, 24],
  [326.5, 130.5, 15, 15],
  [326.5, 191.5, 15, 15],
  [424, 40, 24, 24],
  [424, 76, 24, 24],
  [424, 122, 24, 24],
  // Celadon City's top half lines up with Saffron City's bottom half
  [388, 88, 24, 24],
  // Lavender Town, centered on Route 8
  [470.5, 86.5, 15, 15],
  [388, 156, 24, 24],
];

// Lakes, forests, caves and other places off the roads
const LANDMARKS: Box[] = [
  [160, 10, 35, 27],
  // Safari Zone Gate, square
  [7, 101, 19, 19],
  // National Park, level with the Battle Frontier, its bottom-right corner
  // just over the Route 35/36 elbow
  [105, 82, 12, 12],
  // Battle Frontier, west of Olivine City. Only the bottom half of its right
  // side touches Olivine, and it stays clear of Route 39.
  [64, 82, 12, 12],
  [283, 90, 6, 21],
];

// Landmarks drawn on top of the towns
const TOP_LANDMARKS: Box[] = [
  // Ruins of Alph, right below Route 36, right beside Route 32, and over
  // Violet City's corner
  [139, 99, 11, 26],
];

const LANDMARK_DOTS: Point[] = [
  // Mt. Moon, halfway between Routes 3 and 4
  [382, 46],
  // Diglett's Cave and Viridian Forest touch on Route 2 below Pewter City,
  // level with Rock Tunnel and the Power Plant
  [334, 56],
  [334, 65],
  // Rock Tunnel in the bend between Routes 9 and 10, with the Power Plant
  // right below it
  [478, 56],
  [478, 65],
  // Right below Blackthorn City
  [228, 82.5],
  // Indigo Plateau, right above Victory Road
  [286, 85.5],
  // Mt. Silver, centered on the end of Route 28
  [250, 104],
  [190, 102],
  // Dark Cave, in the left elbow between Routes 45 and 46, just above
  // the Route 46 marker
  [214, 132],
  [262, 158],
  [155, 169.5],
  [116, 185],
  [370, 199],
  // Whirl Islands, in the bottom-right corner of Route 41
  [68, 142],
  // Diglett's Cave's Route 11 entrance, right beside Vermilion City
  [452.5, 130],
];

// Places inside a town, each filling one corner grid square of it
const TOWN_SPOTS: Point[] = [
  // Cerulean City
  [430, 46],
  // Ecruteak City
  [116, 58],
  [128, 58],
  // Blackthorn City (Ice Path)
  [238, 60],
  // Violet City
  [165, 92],
  // Olivine City
  [94, 106],
  // Fuchsia City
  [394, 162],
  // Azalea Town
  [141, 185],
];

const toPoints = (points: Point[]) =>
  points.map(([x, y]) => `${x},${y}`).join(" ");

/** A closed path through the points, with each corner rounded off */
const toRoundedPath = (points: Point[], radius: number) =>
  points
    .map((point, index) => {
      const prev = points[(index + points.length - 1) % points.length];
      const next = points[(index + 1) % points.length];
      const toward = (target: Point): Point => {
        const dx = target[0] - point[0];
        const dy = target[1] - point[1];
        const length = Math.hypot(dx, dy);
        const step = Math.min(radius, length / 2) / length;
        return [point[0] + dx * step, point[1] + dy * step];
      };
      const [startX, startY] = toward(prev);
      const [endX, endY] = toward(next);
      const command = index === 0 ? "M" : "L";
      return `${command}${startX},${startY} Q${point[0]},${point[1]} ${endX},${endY}`;
    })
    .join(" ") + " Z";

const Svg = styled.svg({
  display: "block",
  width: "100%",
  height: "auto",
  borderRadius: 8,
  background: "var(--ant-color-fill-tertiary)",
  "& .road-edge, & .water-edge": {
    fill: "none",
    stroke: "var(--ant-color-text-tertiary)",
    strokeWidth: 10,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  },
  "& .road": {
    fill: "none",
    stroke: "var(--ant-color-bg-container)",
    strokeWidth: 7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  },
  "& .water": {
    fill: "none",
    stroke: "var(--ant-color-info-border)",
    strokeWidth: 7,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  },
  "& .land-area": {
    fill: "var(--ant-color-bg-container)",
    stroke: "var(--ant-color-text-tertiary)",
    strokeWidth: 1.5,
  },
  "& .water-area": {
    fill: "var(--ant-color-info-border)",
    stroke: "var(--ant-color-text-tertiary)",
    strokeWidth: 1.5,
    strokeLinejoin: "round",
  },
  "& .town": {
    fill: "var(--ant-color-error-border)",
    stroke: "var(--ant-color-text-tertiary)",
    strokeWidth: 1.5,
  },
  "& .landmark": {
    fill: "var(--ant-color-success-border)",
    stroke: "var(--ant-color-text-tertiary)",
    strokeWidth: 1.5,
  },
  "& .route": {
    fill: "var(--ant-color-warning-border)",
    stroke: "var(--ant-color-text-tertiary)",
    strokeWidth: 1.5,
  },
  "& .route-label": {
    fill: "var(--ant-color-text)",
    fontSize: 9,
    fontWeight: 700,
    textAnchor: "middle",
    dominantBaseline: "central",
  },
});

type RouteCircle = {
  key: string;
  label: string;
  /** Center as a percent of the map */
  x: number;
  y: number;
};

type Props = {
  routes: RouteCircle[];
  /** Radius of a route circle as a percent of the map width */
  routeRadius: number;
  title: string;
};

/** A vector map of Johto and Kanto with a numbered circle per route */
export const HgssRoamerMapArt = ({ routes, routeRadius, title }: Props) => {
  const radius = (routeRadius / 100) * HGSS_MAP_WIDTH;
  return (
    <Svg
      viewBox={`0 0 ${HGSS_MAP_WIDTH} ${HGSS_MAP_HEIGHT}`}
      role="img"
      aria-label={title}
    >
      {WATER.map((points, index) => (
        <polyline
          key={`water-edge-${index}`}
          className="water-edge"
          points={toPoints(points)}
        />
      ))}
      {ROADS.map((points, index) => (
        <polyline
          key={`road-edge-${index}`}
          className="road-edge"
          points={toPoints(points)}
        />
      ))}
      {LAND_AREAS.map((points, index) => (
        <path
          key={`land-area-${index}`}
          className="land-area"
          d={toRoundedPath(points, 4)}
        />
      ))}
      {WATER.map((points, index) => (
        <polyline
          key={`water-${index}`}
          className="water"
          points={toPoints(points)}
        />
      ))}
      {ROADS.map((points, index) => (
        <polyline
          key={`road-${index}`}
          className="road"
          points={toPoints(points)}
        />
      ))}
      {WATER_AREAS.map((points, index) => (
        <path
          key={`water-area-${index}`}
          className="water-area"
          d={toRoundedPath(points, 4)}
        />
      ))}
      {LANDMARKS.map(([x, y, width, height], index) => (
        <rect
          key={`landmark-${index}`}
          className="landmark"
          x={x}
          y={y}
          width={width}
          height={height}
          rx={4}
        />
      ))}
      {TOWNS.map(([x, y, width, height], index) => (
        <rect
          key={`town-${index}`}
          className="town"
          x={x}
          y={y}
          width={width}
          height={height}
          rx={4}
        />
      ))}
      {TOP_LANDMARKS.map(([x, y, width, height], index) => (
        <rect
          key={`top-landmark-${index}`}
          className="landmark"
          x={x}
          y={y}
          width={width}
          height={height}
          rx={4}
        />
      ))}
      {LANDMARK_DOTS.map(([x, y], index) => (
        <circle
          key={`dot-${index}`}
          className="landmark"
          cx={x}
          cy={y}
          r={SPOT_RADIUS}
        />
      ))}
      {TOWN_SPOTS.map(([x, y], index) => (
        <circle
          key={`town-spot-${index}`}
          className="landmark"
          cx={x}
          cy={y}
          r={SPOT_RADIUS}
        />
      ))}
      {routes.map((route) => {
        const cx = (route.x / 100) * HGSS_MAP_WIDTH;
        const cy = (route.y / 100) * HGSS_MAP_HEIGHT;
        return (
          <g key={route.key}>
            <circle className="route" cx={cx} cy={cy} r={radius} />
            <text className="route-label" x={cx} y={cy}>
              {route.label}
            </text>
          </g>
        );
      })}
    </Svg>
  );
};
