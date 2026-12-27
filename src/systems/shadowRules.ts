// Tree shadows use simple proxies, buildings one merged proxy per chunk. Draw-only roof detail and distant props stay out of the shadow pass.
// Everything here stands still, so the map can be reused. The player gets a soft shadow from the ground shader instead (LampPoolPlugin).
const CASTER = /^(buildingShadow_|treeShadow_|propShadow_|conditionOfMan(Stone)?$|basketballHoop$|buttrickStatue(Pedestal)?$|christmasTree(Core)?$|testLot_(brick|concrete|wood|steel|roof|tank|slab))/;
/** Props drawn only on screen, whose shadows still have to be there when the camera turns: InstanceSet gives them a shadow twin all around. */
const PROP = /^(benchL0_|street_(post|rack_0|shrub_0)|lamp_\w+_0$)/;
/** Hyper redraws its shadow maps all the time, so whatever moves and every prop may join in. */
const HYPER = /^(crowd_|avatarBodyMesh$|(sedan|hatch|suv|pickup|van|fsae)Body$|(car|fsae|bike|scooter)Wheel$|(bike|scooter)Frame$|bikeCrank$|scooter$|playerHeli_|signal(Pole|Arm|Head)$|walkSignal$|stopSign$|signPost$|roadSigns$|bench$|lawnChair$|snowman$|ball$|park_(?!jet|plates|edging)|cylinderInPrism$|alumniBronze$|ascensionStatue$|ingramStatue$|(plant|beta)Gate$|peabodyBridge(Signs|Deck|Piers|Trusses)$|street_rack|street_kissamRack|goldenSquirrel$|rabbit$|falcon$|ambientSquirrel_|stuntRamps$)/;
const RECEIVER = /(_terrain$|^paths_|^buildings_|^treeL0_|^coniferL[01]_)/;

export const needsShadowTwin = (name: string): boolean => PROP.test(name);
export const isShadowCaster = (name: string, hyper = false): boolean => CASTER.test(name) || (hyper && HYPER.test(name));
export const isShadowReceiver = (name: string, hyper = false): boolean =>
  (hyper && HYPER.test(name)) || PROP.test(name) || (CASTER.test(name) && !/^(tree|building|prop)Shadow_/.test(name)) || RECEIVER.test(name);
