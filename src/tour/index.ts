import { DAY } from "./content/day";
import { missingAnswers, PLACEHOLDER } from "./content/myDay";
import { missingTips } from "./content/tips";
import { WEEK } from "./content/week";
import type { Tour } from "./tourMath";

export const TOURS: readonly Tour[] = [DAY, WEEK];
/** The tour a link asks for: /?tour=day or /?tour=week. Null for the ordinary game. */
export const tourFor = (query: URLSearchParams): Tour | null => TOURS.find((t) => t.id === query.get("tour")) ?? null;

/** Still a draft while any tip on it is not real or the day has unanswered questions. The game says so on every card. */
export const isDraft = (tour: Tour): boolean => {
  const open = missingTips();
  return tour.stops.some((s) => s.tips.some((id) => open.includes(id))) || (tour.id === "day" && missingAnswers().length > 0);
};
export { PLACEHOLDER };
