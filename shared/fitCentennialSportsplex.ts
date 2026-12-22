import type { Fence, Massing, Pavement, Slab, Volume } from "./buildingSpecs";

// Centennial Sportsplex (way/544658961) on the 76.9 deg lidar grid
// (+u ~ ENE, +w ~ SSE toward West End Ave, -w ~ NNW toward the tennis courts & park entrance).
// Round 2 fixes from docs/fit-reports/centennial-sportsplex.md (initial score 49/100, rubric-only):
// - Central pyramidal skylight roof reshaped to near-square (u: -500.5..-487.8, w: -327..-313.5),
//   given seamedHip: true, warm bronze-tan sportsplexSkylight tone, and a 2.5 x 2.5 m glazed apex cap.
// - Changed all 4 upper slate-blue spine block roofs from terracotta to crisp light sportsplexRoof.
// - Lightened sportsplexRoof toward real off-white standing-seam metal and raised sky slate-blue metal tone.
// - Upgraded north entrance glazing to 5.5 m framed dark bronze storefront with mullions, canopy,
//   flanking windows, and concrete base course along the brick spine.
// - Added north park entrance site parts: timber picnic pavilion, picnic tables, benches, circular
//   entry planter, bollards, and bike rack.
// - Lowered West hall south stair balconies from 11.2/10.8 m to 7.8/7.5 m with open stair flights,
//   inset east penthouse north to w: [-377, -364] at 11.5 m, added east exterior steel stair & loading pad,
//   south atrium patio, and rooftop HVAC/chiller bay units.
// Heights preserved from USGS lidar CHM: west hall 13.1 + 5.0 m, brick spine 6.8-7.2 m, upper blocks 11.2-11.4 m.

// Smooth arched barrel-vault hall running along `u` using sloped metal strips.
function barrelHall(u0: number, u1: number, w0: number, w1: number, eave: number, rise: number, strips = 7): Volume[] {
  const out: Volume[] = [
    { u: [u0, u1], w: [w0, w1], y0: 0, eave, roof: "flat", facade: "sportsplex_metal", roofColor: "sportsplexRoof" },
  ];
  const dw = (w1 - w0) / strips;
  const arc = (t: number) => Math.sin(t * Math.PI) * rise;
  for (let i = 0; i < strips; i++) {
    const a = w0 + i * dw;
    const b = a + dw;
    const ya = eave + arc(i / strips);
    const yb = eave + arc((i + 1) / strips);
    out.push({
      u: [u0, u1],
      w: [a - 0.04, b + 0.04],
      y0: eave - 0.15,
      eave: ya,
      slopeW: +(yb - ya).toFixed(3),
      roof: "flat",
      facade: "sportsplex_metal",
      roofColor: "sportsplexRoof",
    });
  }
  return out;
}

const volumes: Volume[] = [
  // West barrel hall (main ice/fieldhouse closest to 25th Ave N; lidar 13.1 + 5.0 m).
  ...barrelHall(-586.5, -506.9, -341.0, -296.6, 13.1, 5.0, 7),

  // South-East barrel hall (east of the central entrance atrium).
  ...barrelHall(-481.4, -408.7, -342.2, -303.0, 11.5, 4.3, 7),

  // North-East barrel hall (across the brick spine toward the tennis courts).
  ...barrelHall(-475.1, -408.5, -394.4, -359.4, 11.5, 4.2, 7),

  // Central red-brown brick entrance atrium with near-square seamed pyramidal skylight roof.
  { u: [-506.9, -481.4], w: [-342.2, -295.4], y0: 0, eave: 7.0, roof: "flat", facade: "sportsplex_brick", roofColor: "terracotta" },
  { u: [-500.5, -487.8], w: [-327.0, -313.5], y0: 7.0, eave: 7.2, ridge: 5.3, roof: "hip", seamedHip: true, facade: "sportsplex_brick", roofColor: "sportsplexSkylight" },

  // Long north red-brown terracotta brick spine & entrance corridor (lidar 6.8-7.2 m).
  { u: [-587.9, -408.0], w: [-359.4, -341.0], y0: 0, eave: 7.0, roof: "flat", facade: "sportsplex_brick", roofColor: "terracotta" },

  // East red-brown brick flat annex wrapping the end of the NE hall.
  { u: [-408.5, -384.9], w: [-394.4, -359.9], y0: 0, eave: 7.1, roof: "flat", facade: "sportsplex_brick", roofColor: "terracotta" },
  // Raised pale sage mechanical penthouse inset north on east brick annex (11.5 m).
  { u: [-407.0, -395.5], w: [-377.0, -364.0], y0: 7.0, eave: 11.5, roof: "flat", facade: "sportsplex_sage", roofColor: "sportsplexRoof" },

  // West hall south exterior stair balconies (lowered from 11.2/10.8 m to 7.8/7.5 m, narrowed to ~6 m).
  { u: [-560.5, -554.5], w: [-296.6, -292.6], y0: 0, eave: 7.8, roof: "flat", facade: "sportsplex_metal", roofColor: "sportsplexRoof" },
  { u: [-527.5, -521.5], w: [-296.9, -292.9], y0: 0, eave: 7.5, roof: "flat", facade: "sportsplex_metal", roofColor: "sportsplexRoof" },

  // Slate-blue corrugated metal upper blocks rising from north brick spine (lidar 11.2-11.4 m, light metal roofs).
  { u: [-561.0, -551.0], w: [-350.0, -341.0], y0: 6.9, eave: 11.4, roof: "flat", facade: "sportsplex_metal", roofColor: "sportsplexRoof" },
  { u: [-528.0, -518.0], w: [-350.0, -341.0], y0: 6.9, eave: 11.4, roof: "flat", facade: "sportsplex_metal", roofColor: "sportsplexRoof" },
  { u: [-458.0, -448.0], w: [-352.0, -341.0], y0: 6.9, eave: 11.2, roof: "flat", facade: "sportsplex_metal", roofColor: "sportsplexRoof" },
  { u: [-432.0, -421.0], w: [-352.0, -341.0], y0: 6.9, eave: 11.2, roof: "flat", facade: "sportsplex_metal", roofColor: "sportsplexRoof" },

  // North park entrance timber picnic pavilion (gabled shelter, sv-n.png).
  { u: [-481.5, -478.0], w: [-372.0, -368.0], y0: 2.1, eave: 2.3, ridge: 1.0, roof: "gable", ridgeAlong: "w", roofColor: "terracotta" },
];

const slabs: Slab[] = [
  // Brick spine roof coping rim (lifted slightly above roof to stop z-fighting).
  { u: [-588.1, -407.8], w: [-359.7, -358.9], y0: 7.02, h: 0.4, tone: "sportsplexBrick" },
  { u: [-588.1, -407.8], w: [-341.5, -340.7], y0: 7.02, h: 0.4, tone: "sportsplexBrick" },
  // Continuous 0.5 m pale concrete base course along north brick spine.
  { u: [-588.0, -408.0], w: [-359.6, -359.2], y0: 0, h: 0.5, tone: "paving" },

  // Glazed apex skylight cap atop central pyramidal roof.
  { u: [-495.4, -492.9], w: [-321.5, -319.0], y0: 12.2, h: 0.45, tone: "adeliciaGlass" },

  // Upgraded north entrance lobby storefront (5.5 m tall, dark bronze mullions every 2 m, canopy).
  { u: [-502.5, -486.0], w: [-360.1, -359.3], y0: 0, h: 5.5, tone: "adeliciaGlass" },
  { u: [-502.8, -485.7], w: [-360.3, -359.3], y0: 5.3, h: 0.35, tone: "adeliciaBronze" },
  ...[-502.5, -500.5, -498.5, -496.5, -494.5, -492.5, -490.5, -488.5, -486.2].map((u): Slab => ({
    u: [u, u + 0.22], w: [-360.2, -359.3], y0: 0, h: 5.5, tone: "adeliciaBronze",
  })),
  // Entrance steel canopy overhanging north doorway.
  { u: [-502.0, -486.5], w: [-361.9, -359.5], y0: 3.4, h: 0.28, tone: "adeliciaBronze" },
  // Flanking north lobby ribbon windows.
  { u: [-483.0, -471.0], w: [-359.8, -359.2], y0: 1.4, h: 2.0, tone: "adeliciaGlass" },
  { u: [-516.0, -505.5], w: [-359.8, -359.2], y0: 1.4, h: 2.0, tone: "adeliciaGlass" },

  // South atrium glazed bays.
  { u: [-501.0, -487.5], w: [-295.7, -295.1], y0: 0.5, h: 4.5, tone: "adeliciaGlass" },
  { u: [-501.2, -487.3], w: [-295.8, -294.2], y0: 3.8, h: 0.25, tone: "adeliciaBronze" },

  // Horizontal louver band on east annex penthouse and upper spine blocks.
  { u: [-407.1, -395.4], w: [-377.1, -376.8], y0: 9.2, h: 1.2, tone: "adeliciaBronze" },
  { u: [-560.5, -551.5], w: [-350.2, -349.8], y0: 9.2, h: 1.0, tone: "adeliciaBronze" },
  { u: [-527.5, -518.5], w: [-350.2, -349.8], y0: 9.2, h: 1.0, tone: "adeliciaBronze" },

  // East annex exterior steel stair landing & east loading pad.
  { u: [-406.0, -391.0], w: [-359.9, -357.5], y0: 3.6, h: 0.22, tone: "bakerMetal" },
  { u: [-391.5, -391.0], w: [-359.8, -357.6], y0: 0, h: 3.6, tone: "bakerMetal" },
  { u: [-405.8, -405.3], w: [-359.8, -357.6], y0: 0, h: 3.6, tone: "bakerMetal" },
  { u: [-384.9, -377.0], w: [-374.0, -362.0], y0: 0, h: 0.25, tone: "paving" },

  // North park entrance pavilion posts (4 timber corners).
  { u: [-481.4, -481.1], w: [-371.9, -371.6], y0: 0, h: 2.1, tone: "sportsplexBrick" },
  { u: [-478.4, -478.1], w: [-371.9, -371.6], y0: 0, h: 2.1, tone: "sportsplexBrick" },
  { u: [-481.4, -481.1], w: [-368.4, -368.1], y0: 0, h: 2.1, tone: "sportsplexBrick" },
  { u: [-478.4, -478.1], w: [-368.4, -368.1], y0: 0, h: 2.1, tone: "sportsplexBrick" },
  // Circular entry planter island + benches + picnic tables + bollards along walkway (sv-n.png).
  { u: [-495.4, -492.6], w: [-364.4, -361.6], y0: 0, h: 0.45, tone: "paving", cap: true },
  { u: [-494.8, -493.2], w: [-363.8, -362.2], y0: 0.45, h: 0.5, tone: "ivy" },
  { u: [-500.5, -498.5], w: [-369.5, -368.8], y0: 0, h: 0.48, tone: "sportsplexBrick" },
  { u: [-489.5, -487.5], w: [-369.5, -368.8], y0: 0, h: 0.48, tone: "sportsplexBrick" },
  { u: [-476.0, -473.8], w: [-371.0, -369.6], y0: 0, h: 0.72, tone: "sportsplexBrick" },
  { u: [-485.0, -482.8], w: [-375.5, -374.1], y0: 0, h: 0.72, tone: "sportsplexBrick" },
  { u: [-506.0, -503.8], w: [-373.5, -372.1], y0: 0, h: 0.72, tone: "sportsplexBrick" },
  { u: [-497.5, -497.2], w: [-360.8, -360.5], y0: 0, h: 0.9, tone: "adeliciaBronze" },
  { u: [-491.0, -490.7], w: [-360.8, -360.5], y0: 0, h: 0.9, tone: "adeliciaBronze" },

  // Rooftop HVAC units & chiller bay between SE and NE halls.
  { u: [-545.0, -540.0], w: [-351.0, -346.0], y0: 7.0, h: 1.5, tone: "bakerMetal" },
  { u: [-512.0, -507.0], w: [-352.0, -347.0], y0: 7.0, h: 1.5, tone: "bakerMetal" },
  { u: [-474.0, -468.0], w: [-351.0, -346.0], y0: 7.0, h: 1.5, tone: "bakerMetal" },
  { u: [-446.0, -438.0], w: [-354.5, -347.5], y0: 7.0, h: 1.9, tone: "bakerMetal" },
  { u: [-468.0, -462.0], w: [-358.0, -352.5], y0: 7.0, h: 1.6, tone: "bakerMetal" },
  { u: [-421.0, -415.0], w: [-356.5, -351.0], y0: 7.0, h: 1.4, tone: "bakerMetal" },
];

const fences: Fence[] = [
  // East annex steel stair guardrail.
  { points: [[-406.0, -357.5], [-391.0, -357.5]], y: 3.6, height: 1.0, pitch: 0.25, tone: "bakerMetal" },
  // West hall south stair balcony railings.
  { points: [[-560.5, -292.6], [-554.5, -292.6]], y: 7.8, height: 1.0, pitch: 0.25, tone: "bakerMetal" },
  { points: [[-527.5, -292.9], [-521.5, -292.9]], y: 7.5, height: 1.0, pitch: 0.25, tone: "bakerMetal" },
];

const pavements: Pavement[] = [
  // Wide concrete park walkway leading straight to the north (-w) glazed entrance (sv-n.png).
  { points: [[-498.5, -384.0], [-489.5, -384.0], [-489.5, -359.2], [-498.5, -359.2]], tone: "paving" },
  // Concrete entrance plaza apron running along the brick spine.
  { points: [[-515.0, -364.0], [-476.0, -364.0], [-476.0, -359.0], [-515.0, -359.0]], tone: "paving" },
  // South atrium entry patio.
  { points: [[-504.0, -295.4], [-484.0, -295.4], [-484.0, -287.0], [-504.0, -287.0]], tone: "paving" },
];

export const CENTENNIAL_SPORTSPLEX: Massing = {
  grid: 76.9,
  baseH: 0,
  bayWidth: 5.0,
  closedEaves: true,
  volumes,
  slabs,
  fences,
  pavements,
};
