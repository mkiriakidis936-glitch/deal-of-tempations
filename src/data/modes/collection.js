// 32.4.0 · Release 3.0 Beta 4 · 🃏 Κάρτες-συλλογή: κάθε δοκιμασία που ολοκληρώνεται (νίκη) ξεκλειδώνει την κάρτα της
// στο κινητό. Όποια μαζέψει ολόκληρη σειρά παίρνει μπόνους.
export const SERIES_BONUS = { points: 5 };
export const SERIES = [
  { id: 'bare', icon: '👟', title: 'Ξυπόλητες', cards: ['shoe', 'sock', 'flipflops', 'nightsock'] },
  { id: 'ties', icon: '🪢', title: 'Δεσίματα', cards: ['cuffs', 'feettie', 'toetie', 'hogtie', 'x_double', 'x_eagle'] },
  { id: 'balance', icon: '🩰', title: 'Ισορροπία', cards: ['onefoot', 'tiptoe', 'bounddance', 'x_tiptoe', 'x_frog', 'x_suspense', 'x_tpose'] },
  { id: 'tickle', icon: '🪶', title: 'Γαργάλημα', cards: ['tickle', 'x_gauntlet', 'x_chairzap', 'x_chair'] },
  { id: 'special', icon: '🎭', title: 'Ειδικές', cards: ['mask', 'x_silence', 'x_oath', 'x_wire', 'x_prison'] },
  { id: 'team', icon: '👥', title: 'Ομαδικές', cards: ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8'] },
  { id: 'newties', icon: '🪢', title: 'Νέα Δεσίματα', cards: ["nc_tie_elbows_back", "nc_tie_same_side", "nc_tie_collar_wrists", "nc_tie_knees_scissor", "nc_tie_sleeve_lock", "nc_tie_bar_wrists", "nc_tie_chest_cross", "nc_tie_ankles_eight", "nc_tie_foot_wrist", "nc_tie_waist_bind", "nc_tie_pair_toes", "nc_tie_rope_cage"] }, // 11.7.0
  { id: 'newposes', icon: '🧘', title: 'Νέες Στάσεις', cards: ["nc_pose_sofa_bridge", "nc_pose_wall_hug", "nc_pose_scorpion_side", "nc_pose_wall_sit_bind", "nc_pose_one_leg_strap", "nc_pose_mirror_pair", "nc_pose_kneel_anchor", "nc_pose_tiptoe_tower", "nc_pose_reverse_chair", "nc_pose_floor_cross", "nc_pose_twin_pillar", "nc_pose_hogtie_lock"] }, // 11.7.0
  { id: 'newcmds', icon: '📜', title: 'Νέες Εντολές', cards: ["nc_cmd_autopilot", "nc_cmd_mute_voice", "nc_cmd_stage_guard", "nc_cmd_force_swap", "nc_cmd_double_submit", "nc_cmd_last_word", "nc_cmd_instant_exec", "nc_cmd_loot_handover", "nc_cmd_assign_tie", "nc_cmd_spotlight_q", "nc_cmd_freeze_clock", "nc_cmd_final_sign"] }, // 11.7.0
  { id: 'hard', icon: '⛓️', title: 'Σκληρά Δεσίματα 18+', cards: ["nc_ext_strict_hogtie", "nc_ext_box_tie", "nc_ext_spreader", "nc_ext_knees_chest", "nc_ext_collar_leash", "nc_ext_gag_blind", "nc_ext_tape", "nc_ext_ring_gag", "nc_ext_total", "nc_ext_strip_tie", "nc_ext_wall_tie", "nc_ext_relay", "nc_ext_keyholder", "nc_ext_double_bond"] }, // 11.7.0
];
export const seriesOfCard = (id) => SERIES.find((s) => s.cards.includes(id)) || null;
