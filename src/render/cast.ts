// The painted cast (art/sprites/puppets/, made by tools/puppets/make.py): each character's pieces and joints.
import leo from '../../art/sprites/puppets/leo.json';
import leoSheet from '../../art/sprites/puppets/leo.webp';
import luna from '../../art/sprites/puppets/luna.json';
import lunaSheet from '../../art/sprites/puppets/luna.webp';
import mittens from '../../art/sprites/puppets/mittens.json';
import mittensSheet from '../../art/sprites/puppets/mittens.webp';
import sammy from '../../art/sprites/puppets/sammy.json';
import sammySheet from '../../art/sprites/puppets/sammy.webp';
import prof from '../../art/sprites/puppets/prof.json';
import profSheet from '../../art/sprites/puppets/prof.webp';
import guard from '../../art/sprites/puppets/guard.json';
import guardSheet from '../../art/sprites/puppets/guard.webp';
import robot from '../../art/sprites/puppets/robot.json';
import robotSheet from '../../art/sprites/puppets/robot.webp';
import nightclaw from '../../art/sprites/puppets/nightclaw.json';
import nightclawSheet from '../../art/sprites/puppets/nightclaw.webp';
import dog from '../../art/sprites/puppets/dog.json';
import dogSheet from '../../art/sprites/puppets/dog.webp';
import sleepySheet from '../../art/sprites/puppets/guard_sleepy.webp';
import captainSheet from '../../art/sprites/puppets/guard_captain.webp';

export type PuppetName =
  | 'leo'
  | 'luna'
  | 'mittens'
  | 'sammy'
  | 'prof'
  | 'guard'
  | 'robot'
  | 'nightclaw'
  | 'dog';

/** A painting cut into pieces that move. Everything is measured in the painting's pixels. */
export interface PuppetData {
  size: number[];
  ground: number;
  bones: string[];
  /** Back to front, then the head and body from behind ("behind"). Each has the mesh's points, where they are on the sheet, its triangles, and bone and weight pairs. */
  layers: { part: string; at: number[]; uv: number[]; tris: number[]; w: number[][] }[];
  /** Hip, knee and ankle, how far the foot is tipped in the painting, and the foot's outline from the ankle. */
  legs: Record<string, { joints: number[][]; foot: number; sole: number[][] }>;
  head: number[];
  tail: number[][];
  cape: number[] | null;
  arms: { joints: number[][]; swing: number }[];
}
interface Cast {
  data: PuppetData;
  tall: number; // height on screen, in game pixels
  load?: [number, number, number]; // the sack on their back: its middle and size, in the painting
  sheets: Record<string, string>; // the painting, and other versions of it
}

export const PUPPETS: Record<PuppetName, Cast> = {
  leo: { data: leo as unknown as PuppetData, tall: 71, load: [240, 215, 85], sheets: { plain: leoSheet } },
  luna: { data: luna as unknown as PuppetData, tall: 70, load: [230, 205, 65], sheets: { plain: lunaSheet } },
  mittens: {
    data: mittens as unknown as PuppetData,
    tall: 69,
    load: [265, 180, 75],
    sheets: { plain: mittensSheet },
  },
  sammy: {
    data: sammy as unknown as PuppetData,
    tall: 69,
    load: [235, 175, 75],
    sheets: { plain: sammySheet },
  },
  prof: { data: prof as unknown as PuppetData, tall: 67, load: [320, 220, 95], sheets: { plain: profSheet } },
  guard: {
    data: guard as unknown as PuppetData,
    tall: 78,
    sheets: { plain: guardSheet, sleepy: sleepySheet, captain: captainSheet },
  },
  robot: { data: robot as unknown as PuppetData, tall: 84, sheets: { plain: robotSheet } },
  nightclaw: { data: nightclaw as unknown as PuppetData, tall: 86, sheets: { plain: nightclawSheet } },
  dog: { data: dog as unknown as PuppetData, tall: 50, sheets: { plain: dogSheet } },
};
