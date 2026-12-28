// 15.2.0 · Ποιο 3D αντικείμενο δείχνει κάθε ποινή (PDF «Version 15», σελ. 3, 9–10, 21).
// Μόνο εμφάνιση: οι ποινές, οι κανόνες και οι τροχοί δεν αλλάζουν.
// mode: 'on' = μπαίνει (χειροπέδες κλείνουν, σχοινί σφίγγει, σαγιονάρες φοριούνται) · 'off' = βγαίνει (παπούτσι/κάλτσα αφαιρούνται)
// side: 'L' | 'R' για αριστερό/δεξί παπούτσι ή κάλτσα · night: κάλτσες «μέσα στον ύπνο».

export const PROP_KINDS = ['cuffs', 'rope', 'flipflops', 'shoe', 'sock', 'shot', 'ice', 'mask', 'feather', 'tray', 'dance', 'chair', 'sofa', 'bed'];
// Τα 5 «μεγάλα» αντικείμενα ποινής με πλήρες μοντέλο και animation (τα υπόλοιπα είναι σύμβολα τροχών).
export const MAIN_PROPS = ['cuffs', 'rope', 'flipflops', 'shoe', 'sock'];

export const PROP_LABEL = {
  cuffs: 'Μεταλλικές χειροπέδες', rope: 'Σχοινί', flipflops: 'Σαγιονάρες', shoe: 'Παπούτσι', sock: 'Κάλτσα',
  shot: 'Σφηνάκι', ice: 'Παγάκι', mask: 'Μάσκα ύπνου / μαντήλα', feather: 'Γαργάλημα', tray: 'Σερβίρισμα', dance: 'Χορός',
  chair: 'Καρέκλα', sofa: 'Καναπές', bed: 'Κρεβάτι',
};

const WHEEL_PROP = {
  // 20.0.0 · 4ος Τροχός — Η Σουίτα
  w4_hogtie_rug: { kind: 'rope', mode: 'on' }, w4_backtoback: { kind: 'rope', mode: 'on' }, w4_ankles_heels: { kind: 'rope', mode: 'on' },
  w4_wrists_ribbon: { kind: 'rope', mode: 'on' }, w4_hogtie_sofa: { kind: 'sofa', mode: 'on' }, w4_chair_heels: { kind: 'chair', mode: 'on' },
  w4_tickle_feather: { kind: 'feather', mode: 'on' }, w4_tickle_brush: { kind: 'feather', mode: 'on' }, w4_tickle_group: { kind: 'feather', mode: 'on' },
  w4_tickle_chair: { kind: 'chair', mode: 'on' }, w4_tickle_hogtie: { kind: 'feather', mode: 'on' },
  w4_cuffs_pair: { kind: 'cuffs', mode: 'on' }, w4_cuffs_flipflops: { kind: 'flipflops', mode: 'on' }, w4_cuffs_arrest: { kind: 'cuffs', mode: 'on' },
  w4_cuffs_sofa: { kind: 'cuffs', mode: 'on' }, w4_cuffs_ankle: { kind: 'cuffs', mode: 'on' }, w4_swap: { kind: 'shoe', mode: 'off', side: 'L' },
  w4_souvla: { kind: 'rope', mode: 'on' }, // 32.9.2 · σούβλα
  w4_xcross: { kind: 'rope', mode: 'on' }, w4_suspension: { kind: 'rope', mode: 'on' }, w4_armsup_spreader: { kind: 'rope', mode: 'on' }, w4_frogtie: { kind: 'rope', mode: 'on' }, w4_mermaid: { kind: 'rope', mode: 'on' }, w4_barre_tiptoe: { kind: 'rope', mode: 'on' }, w4_foot_stocks: { kind: 'rope', mode: 'on' }, w4_crosslegged: { kind: 'rope', mode: 'on' }, w4_ladder: { kind: 'rope', mode: 'on' }, w4_backtoback_floor: { kind: 'rope', mode: 'on' }, // 25.0.1 · νέες στάσεις
  w1_shoeL: { kind: 'shoe', mode: 'off', side: 'L' },
  w1_shoeR: { kind: 'shoe', mode: 'off', side: 'R' },
  w1_sockL: { kind: 'sock', mode: 'off', side: 'L' },
  w1_sockR: { kind: 'sock', mode: 'off', side: 'R' },
  w1_barefoot: { kind: 'shoe', mode: 'off' },
  w1_shot: { kind: 'shot', mode: 'on' },
  w1_ice: { kind: 'ice', mode: 'on' },
  w1_mask: { kind: 'mask', mode: 'on' },
  w1_sleepsocks: { kind: 'sock', mode: 'off', night: true },
  w2_cuffs: { kind: 'cuffs', mode: 'on' },
  w2_feet: { kind: 'rope', mode: 'on' },
  w2_feettoes: { kind: 'rope', mode: 'on' },
  w2_tiptoe: { kind: 'rope', mode: 'on' },
  w2_hogtie: { kind: 'rope', mode: 'on' },
  w2_chair: { kind: 'chair', mode: 'on' },
  w2_sofa: { kind: 'sofa', mode: 'on' },
  w2_bed: { kind: 'bed', mode: 'on' },
  w3_tickle_arms: { kind: 'feather', mode: 'on' },
  w3_tickle_feet: { kind: 'feather', mode: 'on' },
  w3_tickle_both: { kind: 'feather', mode: 'on' },
  w3_tickle_tiptoe: { kind: 'feather', mode: 'on' },
  w3_tickle_hogtie: { kind: 'feather', mode: 'on' },
  w3_serve: { kind: 'tray', mode: 'on' },
  w3_bounddance: { kind: 'dance', mode: 'on' },
  w3_onefoot: { kind: 'dance', mode: 'on' },
};

const TRIAL_PROP = {
  shoe: { kind: 'shoe', mode: 'off' },
  sock: { kind: 'sock', mode: 'off' },
  flipflops: { kind: 'flipflops', mode: 'on' },
  cuffs: { kind: 'cuffs', mode: 'on' },
  feettie: { kind: 'rope', mode: 'on' },
  toetie: { kind: 'rope', mode: 'on' },
  hogtie: { kind: 'rope', mode: 'on' },
  tiptoe: { kind: 'rope', mode: 'on' },
  bounddance: { kind: 'cuffs', mode: 'on' },
  onefoot: { kind: 'dance', mode: 'on' },
  tickle: { kind: 'feather', mode: 'on' },
  mask: { kind: 'mask', mode: 'on' },
  nightsock: { kind: 'sock', mode: 'off', night: true },
  // 24.2.0 · Έξτρα δοκιμασίες
  x_tpose: { kind: 'rope', mode: 'on' }, x_tiptoe: { kind: 'rope', mode: 'on' }, x_chair: { kind: 'chair', mode: 'on' },
  x_double: { kind: 'rope', mode: 'on' }, x_gauntlet: { kind: 'ice', mode: 'on' }, x_frog: { kind: 'rope', mode: 'on' },
  x_silence: { kind: 'mask', mode: 'on' }, x_chairzap: { kind: 'feather', mode: 'on' }, x_eagle: { kind: 'rope', mode: 'on' },
  x_oath: { kind: 'shot', mode: 'on' }, x_suspense: { kind: 'feather', mode: 'on' }, x_wire: { kind: 'chair', mode: 'on' },
  x_prison: { kind: 'cuffs', mode: 'on' },
  // 11.7.0 · νέες κάρτες
  "nc_tie_elbows_back": { kind: 'rope', mode: 'on' },
  "nc_tie_same_side": { kind: 'rope', mode: 'on' },
  "nc_tie_collar_wrists": { kind: 'cuffs', mode: 'on' },
  "nc_tie_knees_scissor": { kind: 'rope', mode: 'on' },
  "nc_tie_sleeve_lock": { kind: 'rope', mode: 'on' },
  "nc_tie_bar_wrists": { kind: 'rope', mode: 'on' },
  "nc_tie_chest_cross": { kind: 'rope', mode: 'on' },
  "nc_tie_ankles_eight": { kind: 'rope', mode: 'on' },
  "nc_tie_foot_wrist": { kind: 'rope', mode: 'on' },
  "nc_tie_waist_bind": { kind: 'rope', mode: 'on' },
  "nc_tie_pair_toes": { kind: 'rope', mode: 'on' },
  "nc_tie_rope_cage": { kind: 'rope', mode: 'on' },
  "nc_pose_sofa_bridge": { kind: 'rope', mode: 'on' },
  "nc_pose_wall_hug": { kind: 'rope', mode: 'on' },
  "nc_pose_scorpion_side": { kind: 'rope', mode: 'on' },
  "nc_pose_wall_sit_bind": { kind: 'chair', mode: 'on' },
  "nc_pose_one_leg_strap": { kind: 'rope', mode: 'on' },
  "nc_pose_mirror_pair": { kind: 'rope', mode: 'on' },
  "nc_pose_kneel_anchor": { kind: 'rope', mode: 'on' },
  "nc_pose_tiptoe_tower": { kind: 'rope', mode: 'on' },
  "nc_pose_reverse_chair": { kind: 'chair', mode: 'on' },
  "nc_pose_floor_cross": { kind: 'rope', mode: 'on' },
  "nc_pose_twin_pillar": { kind: 'rope', mode: 'on' },
  "nc_pose_hogtie_lock": { kind: 'rope', mode: 'on' },
  "nc_cmd_autopilot": { kind: 'rope', mode: 'on' },
  "nc_cmd_mute_voice": { kind: 'mask', mode: 'on' },
  "nc_cmd_stage_guard": { kind: 'chair', mode: 'on' },
  "nc_cmd_force_swap": { kind: 'rope', mode: 'on' },
  "nc_cmd_double_submit": { kind: 'rope', mode: 'on' },
  "nc_cmd_last_word": { kind: 'chair', mode: 'on' },
  "nc_cmd_instant_exec": { kind: 'cuffs', mode: 'on' },
  "nc_cmd_loot_handover": { kind: 'shot', mode: 'on' },
  "nc_cmd_assign_tie": { kind: 'rope', mode: 'on' },
  "nc_cmd_spotlight_q": { kind: 'chair', mode: 'on' },
  "nc_cmd_freeze_clock": { kind: 'rope', mode: 'on' },
  "nc_cmd_final_sign": { kind: 'rope', mode: 'on' },
  "nc_ext_strict_hogtie": { kind: 'rope', mode: 'on' },
  "nc_ext_box_tie": { kind: 'rope', mode: 'on' },
  "nc_ext_spreader": { kind: 'rope', mode: 'on' },
  "nc_ext_knees_chest": { kind: 'rope', mode: 'on' },
  "nc_ext_collar_leash": { kind: 'cuffs', mode: 'on' },
  "nc_ext_gag_blind": { kind: 'mask', mode: 'on' },
  "nc_ext_tape": { kind: 'rope', mode: 'on' },
  "nc_ext_ring_gag": { kind: 'mask', mode: 'on' },
  "nc_ext_total": { kind: 'rope', mode: 'on' },
  "nc_ext_strip_tie": { kind: 'rope', mode: 'on' },
  "nc_ext_wall_tie": { kind: 'rope', mode: 'on' },
  "nc_ext_relay": { kind: 'rope', mode: 'on' },
  "nc_ext_keyholder": { kind: 'cuffs', mode: 'on' },
  "nc_ext_double_bond": { kind: 'rope', mode: 'on' },
};

// Κόκκινη ένδειξη σε ποινή/ένταλμα/2ο Τροχό, χρυσή στα υπόλοιπα (PDF: «κόκκινη/χρυσή ένδειξη»).
const toneFor = (kind, wheelId) => (wheelId === 2 || kind === 'cuffs' || kind === 'rope' ? 'red' : 'gold');

export function propForWheelItem(itemId, wheelId = null) {
  const p = WHEEL_PROP[itemId];
  return p ? { ...p, tone: toneFor(p.kind, wheelId ?? Number(String(itemId).slice(1, 2))) } : null;
}
export function propForTrial(trialId) {
  const p = TRIAL_PROP[trialId];
  return p ? { ...p, tone: toneFor(p.kind, null) } : null;
}
export const allWheelPropIds = () => Object.keys(WHEEL_PROP);
export const allTrialPropIds = () => Object.keys(TRIAL_PROP);
