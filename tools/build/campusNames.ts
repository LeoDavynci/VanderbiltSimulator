// Centennial Park names as the park and Google Maps use them: OSM has none, an old one or a typo.
const PARK_NAMES: Record<string, string> = {
  "way/490448840": "Croquet Cafe", "way/469868216": "Centennial Park Bandshell", "way/633664647": "Centennial Park Pavilion",
  "way/544658963": "Centennial Performing Arts Studios", "way/544658964": "Centennial Art Center", "way/633663546": "Lake Watauga Gazebo",
};

// 21st and Grand as Google Maps and the storefronts name them (docs/twenty-grand.md): OSM has none, or the tenant before.
const MIDTOWN_NAMES: Record<string, string> = {
  "way/558056296": "Vanderbilt Square", "way/558056295": "Subway and Dunkin'", "way/558056307": "308 21st Avenue South", "way/558056299": "Helen's Hot Chicken",
  "way/592153803": "Twenty & Grand Apartments", "way/558056300": "19th & Grand", "way/837306581": "Disciples Divinity House", "way/837306822": "Giovanni Ristorante",
};

// Residence 7 is still labelled with its former use in the OSM snapshot.
// Use the same campus directory name in search, entrance prompts and specs.
export function campusName(id: string, name?: string): string | undefined {
  if (PARK_NAMES[id]) return PARK_NAMES[id];
  if (MIDTOWN_NAMES[id]) return MIDTOWN_NAMES[id];
  // IMG_6104 shows the current tenant on the 200A pediment.
  if (id === "way/544597220") return "Phi Delta Theta House";
  // The sports records and the bookstore wing carry no name in OSM.
  if (id === "way/649567381") return "Hawkins Field";
  if (id === "way/1053160442") return "Vanderbilt Bookstore";
  if (id === "way/187083441") return "First Bank Stadium";
  return id === "way/544597159" ? "Center for Student Wellbeing" : name;
}
