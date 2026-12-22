// Residence 7 is still labelled with its former use in the OSM snapshot.
// Use the same campus directory name in search, entrance prompts and specs.
export function campusName(id: string, name?: string): string | undefined {
  // IMG_6104 shows the current tenant on the 200A pediment.
  if (id === "way/544597220") return "Phi Delta Theta House";
  if (id === "way/187083441") return "First Bank Stadium";
  return id === "way/544597159" ? "Center for Student Wellbeing" : name;
}
