// Where the camera stands for each page. ta, tr, ty: what it looks at (direction from the middle, distance, height).
// side: more room where a title stands beside the subject. py: sy on a narrow screen.
// az, el: from where. size: how much of the world fits in the height of the stage. sx, sy: where the subject stands, from the middle of the free space.
import { SPOT } from "./terrain";
export type Pose = { ta: number; tr: number; ty: number; az: number; el: number; size: number; sx: number; sy: number; wide?: number; side?: number; py?: number; gap?: [number, number, number]; seal?: number; build?: number; at?: "me"; pace?: number };
const P = SPOT.people, K = SPOT.kpis, G = SPOT.goals, L = SPOT.promises, p = (o: Partial<Pose>): Pose => ({ ta: 0, tr: 0, ty: 3.6, az: 0, el: .26, size: 20, sx: .14, sy: .04, py: .17, side: 1, ...o });
export const poses: Record<string, Pose> = {
  gate: p({ az: -.5, el: .2, size: 17, ty: 4, sx: .2, build: 110, pace: .7 }),
  home: p({ az: .1, el: .3, size: 21.5, ty: 3.4, sx: .13, sy: .0, wide: 1.45, py: .13 }),
  today: p({ at: "me", ty: 1.1, az: .2, el: .2, size: 7.4, sx: .15, sy: .1, wide: .9 }),
  plan: p({ az: .1, el: .17, size: 17, ty: 5.6, sx: .08, sy: .05, gap: [.55, .55, .55], wide: 1, py: .05 }),
  people: p({ ta: P.a, tr: P.r, ty: .85, az: P.a * .9, el: .2, size: 4.4, sx: .19, sy: .02, wide: 2.1, side: 1.5 }),
  person: p({ ta: P.a, tr: P.r, ty: .75, az: -.12, el: .12, size: 2.6, sx: .24, sy: .05, wide: 1.5, side: 1.7, py: .13 }),
  kpis: p({ ta: K.a + .05, tr: K.r, ty: 1.15, az: K.a * .8, el: .17, size: 4.2, sx: .2, sy: .01, wide: 1.9, side: 1.5 }),
  promises: p({ ta: L.a, tr: L.r, ty: 2, az: L.a + .75, el: .05, size: 6, sx: .16, sy: .02, wide: 1 }),
  results: p({ az: .3, el: 1.42, size: 24, ty: 2, sx: .2, sy: .05, wide: 1 }),
  skills: p({ ta: P.a, tr: P.r - 1, ty: 1.1, az: -1.9, el: .3, size: 7, sx: .2 }),
  leave: p({ ta: -.5, tr: 6, ty: 5.5, az: -1.25, el: .07, size: 15, sx: .2, sy: .12 }),
  health: p({ ta: P.a, tr: P.r, ty: .9, az: -.1, el: .55, size: 7.5, sx: .18 }),
  insights: p({ az: -.5, el: 1.05, size: 17, ty: 4, sx: .2 }),
  wrap: p({ at: "me", ty: 1.2, az: -.7, el: .34, size: 9, sx: .2 }),
  lead: p({ ty: 8.6, az: -.35, el: .1, size: 8.5, sx: .22, sy: .08 }),
  reports: p({ ta: K.a, tr: K.r - 3, ty: 2, az: 1.9, el: .3, size: 10, sx: .2 }),
  year: p({ ta: Math.PI, tr: 14, ty: 5, az: -.3, el: .13, size: 26, sx: .2, sy: .02 }),
  first: p({ ta: .1, tr: 11, ty: .7, az: .5, el: .22, size: 6, sx: .18 }),
  keys: p({ ta: -.3, tr: 10, ty: 1.4, az: -.9, el: .2, size: 8, sx: .2 }),
  learn: p({ ta: .6, tr: 8, ty: 3, az: 1.2, el: .4, size: 10, sx: .2 }),
  role: p({ ty: 9.4, az: .7, el: .22, size: 6, sx: .22, sy: .1 }),
  me: p({ at: "me", ty: .6, az: .5, el: .12, size: 3.4, sx: .22, wide: .8 }),
  words: p({ ta: L.a, tr: L.r, ty: 1.9, az: L.a - .3, el: .1, size: 7, sx: .2 }),
  settings: p({ az: .9, el: .5, size: 21, ty: 3, sx: .2 }),
  goals: p({ ta: G.a, tr: G.r, ty: .9, az: G.a * .9, el: .24, size: 4.4, sx: .18, sy: .08 }),
  // the front page, one after another
  f0: p({ az: -.42, el: .17, size: 17.5, ty: 4.2, sx: .2, sy: .06 }),
  f1: p({ ta: .1, tr: 10.5, ty: 1, az: .35, el: .17, size: 6.5, sx: .2, sy: .06 }),
  f2: p({ ta: .2, tr: 5, ty: 3.6, az: -.5, el: .3, size: 8.5, sx: -.2, sy: .02 }),
  f3: p({ ta: K.a, tr: K.r, ty: 1.1, az: K.a * .7, el: .2, size: 5, sx: .22, sy: .04 }),
  f4: p({ ta: P.a, tr: P.r, ty: .9, az: P.a * .7, el: .22, size: 5, sx: -.2, sy: .04 }),
  f5: p({ az: .4, el: 1.5, size: 25, ty: 2, sx: .2, sy: 0, seal: 1 }),
  f6: p({ ty: 7.2, az: .5, el: .05, size: 13, sx: .18, sy: .14 })
};
