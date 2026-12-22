import { describe, expect, it } from "vitest";
import { clock12, matchBuilding, parseSchedule, scheduleSlots } from "../../shared/scheduleImport";
import { linesOf } from "../../src/core/pdfText";

const NAMES = ["E. Bronson Ingram Studio Art Center", "E. Bronson Ingram College", "Featheringill / Jacobs Hall", "Science and Engineering Building", "Wilson Hall", "Stevenson Center Complex", "Stevenson Center for Mathematics"];

// The shape of a printed YES schedule, as the PDF reader returns it (names are made up).
const PRINT = `Regular Academic Session 01/11/2027 - 04/26/2027
ARTS 1500: Sculpture
01 3.0 hrs Art Studio 8/12 waitlist TR 09:30a - 12:00p E Bronson Ingram Studio Arts 110 Doe, Pat
ARTS 1601: Printmaking: Screen Print and Risograph
01 3.0 hrs Art Studio 6/12 waitlist MW 09:05a - 11:35a E Bronson Ingram Studio Arts 320 Roe, Mark B.
CS 4279: Software Engineering Project
01 3.0 hrs Lecture 32/38 open WF 03:35p - 04:50p Featheringill Hall 132 Poe, Chris J.
https://more.app.vanderbilt.edu/more/GetSchedule!input.action 1/2
ENGM 4500: New Product Design & Development
01 3.0 hrs Lecture 0/12 waitlist M 04:15p - 07:15p Engineering & Science Building Moe, Joe H.
048
https://more.app.vanderbilt.edu/more/GetSchedule!input.action 2/2`;

describe("parseSchedule", () => {
  it("reads every meeting of a printed schedule with its days, times and building", () => {
    expect(parseSchedule(PRINT, NAMES)).toEqual([
      { course: "ARTS 1500", days: "TR", start: 570, end: 720, place: "E Bronson Ingram Studio Arts 110", building: NAMES[0] },
      { course: "ARTS 1601", days: "MW", start: 545, end: 695, place: "E Bronson Ingram Studio Arts 320", building: NAMES[0] },
      { course: "CS 4279", days: "WF", start: 935, end: 1010, place: "Featheringill Hall 132", building: NAMES[2] },
      { course: "ENGM 4500", days: "M", start: 975, end: 1155, place: "Engineering & Science Building", building: NAMES[3] },
    ]);
  });
  it("keeps days in week order and reads 12 pm as noon and 12 am as midnight", () => {
    const [a] = parseSchedule("CS 1101: X\n01 3.0 hrs Lecture 1/2 open FM 12:00a - 12:30p Wilson Hall 2 Poe, A.", NAMES);
    expect(a).toMatchObject({ days: "MF", start: 0, end: 750, building: "Wilson Hall" });
  });
  it("does not take an instructor's last name for a building", () => {
    const [a] = parseSchedule("CS 1101: X\n01 3.0 hrs Lecture 1/2 open M 09:00a - 10:00a Online Wilson, Ann", NAMES);
    expect(a!.building).toBeNull();
  });
  it("skips classes with no time and rows whose end is not after the start", () => {
    expect(parseSchedule("CS 1101: X\n01 3.0 hrs Online 1/2 open TBA Wilson Hall", NAMES)).toEqual([]);
    expect(parseSchedule("CS 1101: X\n01 3.0 hrs Lecture 1/2 open M 10:00a - 09:00a Wilson Hall", NAMES)).toEqual([]);
    expect(parseSchedule("CS 1101: X\n01 3.0 hrs Lecture 1/2 open M 13:00a - 14:00p Wilson Hall", NAMES)).toEqual([]);
  });
  it("finds nothing in text that is not a schedule", () => {
    expect(parseSchedule("Lin, Vince Date of Birth 10/18 Mon Tue Wed 7 am 8 am", NAMES)).toEqual([]);
    expect(parseSchedule("", NAMES)).toEqual([]);
  });
  it("labels a meeting 'Class' when no course title came before it", () => {
    expect(parseSchedule("M 09:00a - 10:00a Wilson Hall", NAMES)[0]!.course).toBe("Class");
  });
});

describe("matchBuilding", () => {
  it("ignores word order, punctuation, plurals and generic words", () => {
    expect(matchBuilding("Engineering & Science Building 048", NAMES)).toBe(NAMES[3]);
    expect(matchBuilding("E Bronson Ingram Studio Arts 110", NAMES)).toBe(NAMES[0]);
    expect(matchBuilding("Jacobs Hall 100", NAMES)).toBe(NAMES[2]);
  });
  it("takes the most specific name and gives up on a tie", () => {
    expect(matchBuilding("Stevenson Center Mathematics 1", NAMES)).toBe(NAMES[6]);
    expect(matchBuilding("Stevenson Center 4327", NAMES)).toBe(NAMES[5]);
    expect(matchBuilding("Wilson 1", [...NAMES, "Wilson Center"])).toBeNull(); // two equally good fits: the player picks
    expect(matchBuilding("Online", NAMES)).toBeNull();
  });
});

describe("scheduleSlots", () => {
  const ok = { course: "CS 1101", days: "MWF", start: 540, end: 590, building: "Wilson Hall" };
  it("keeps good slots and drops malformed ones", () => {
    const bad = [null, 5, "x", { ...ok, days: "X" }, { ...ok, days: "" }, { ...ok, start: 600 }, { ...ok, start: 1.5 }, { ...ok, end: 1441 }, { ...ok, building: "" }, { ...ok, course: 3 }];
    expect(scheduleSlots([ok, ...bad], 30)).toEqual([ok]);
    expect(scheduleSlots("nope", 30)).toEqual([]);
  });
  it("keeps no more than the limit", () => { expect(scheduleSlots([ok, ok, ok], 2)).toHaveLength(2); });
});

describe("linesOf", () => {
  it("joins items that share a line left to right, top of the page first", () => {
    const item = (str: string, x: number, y: number) => ({ str, x, y });
    expect(linesOf([item("Hall", 90, 38), item("TR", 235, 85.4), item("01", 63, 85), item("Featheringill", 10, 38.8), item(" ", 70, 85), item("ARTS 1500:", 66, 95)], 2))
      .toEqual(["ARTS 1500:", "01 TR", "Featheringill Hall"]);
  });
});

describe("clock12", () => {
  it("formats minutes after midnight", () => { expect([clock12(0), clock12(570), clock12(720), clock12(1155)]).toEqual(["12:00 AM", "9:30 AM", "12:00 PM", "7:15 PM"]); });
});
