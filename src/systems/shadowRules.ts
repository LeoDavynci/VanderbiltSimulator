// Tree shadows use simple proxies, buildings one merged proxy per chunk. Draw-only roof detail and distant props stay out of the shadow pass.
// Everything here stands still, so the map can be reused. The player gets a soft shadow from the ground shader instead (LampPoolPlugin).
const CASTER = /^(buildingShadow_|treeShadow_|benchL0_|street_(post|rack_0|shrub_0)|lamp_\w+_0$|conditionOfMan(Stone)?$|basketballHoop$|buttrickStatue(Pedestal)?$)/;
const RECEIVER = /(_terrain$|^paths_|^buildings_|^treeL0_|^coniferL[01]_)/;

export const isShadowCaster = (name: string): boolean => CASTER.test(name);
export const isShadowReceiver = (name: string): boolean =>
  (CASTER.test(name) && !/^(treeShadow_|buildingShadow_)/.test(name)) || RECEIVER.test(name);
