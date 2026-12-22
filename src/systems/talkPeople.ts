// Everyone you can talk to behind one numbering: students as the crowd counts them, professors after PROFESSOR_FROM by roster id.
import { PROFESSOR_ROSTER } from "../../shared/professorRoster";
import { studentSpeaker } from "../npc/dialogMath";
import type { Crowd } from "./crowd";
import type { Professors } from "./professors";
import type { TalkPeople } from "./talk";

export const PROFESSOR_FROM = 100_000;

export function talkPeople(crowd: Pick<Crowd, "talkTarget" | "headAt" | "faceTo" | "actor">, professors: Pick<Professors, "talkTarget" | "headAt" | "faceTo" | "actor">, indoors: () => boolean): TalkPeople {
  const at = { x: 0, y: 0, z: 0 };
  const headAt: TalkPeople["headAt"] = (i, out) => (i >= PROFESSOR_FROM ? professors.headAt(i - PROFESSOR_FROM, out) : !indoors() && crowd.headAt(i, out));
  return {
    headAt,
    talkTarget(x, y, z, range, view, skip = -1) {
      const student = indoors() ? -1 : crowd.talkTarget(x, y, z, range, view, skip); // the crowd is out on the paths, behind the wall
      const id = professors.talkTarget(x, y, z, range, view, skip - PROFESSOR_FROM);
      if (id < 0) return student;
      if (student < 0) return id + PROFESSOR_FROM;
      const far = (i: number): number => (headAt(i, at) ? Math.hypot(at.x - x, at.z - z) : Infinity);
      return far(student) < far(id + PROFESSOR_FROM) ? student : id + PROFESSOR_FROM;
    },
    faceTo: (i, x, z, sec) => (i >= PROFESSOR_FROM ? professors.faceTo(i - PROFESSOR_FROM, x, z) : crowd.faceTo(i, x, z, sec)),
    actor: (i) => (i >= PROFESSOR_FROM ? professors.actor(i - PROFESSOR_FROM) : crowd.actor(i)),
    who(i) {
      if (i < PROFESSOR_FROM) return studentSpeaker(i);
      const p = PROFESSOR_ROSTER.find((e) => e.id === i - PROFESSOR_FROM)!;
      return { label: `${p.displayName}, ${p.department}`, department: p.dialogueDepartment };
    },
  };
}
