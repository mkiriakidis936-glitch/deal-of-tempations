// DEAL OF TEMPATIONS - Achievements / Badges
export const ACHIEVEMENTS = [
  { id: 'pedi_glam_queen', conditionId: 'pajama_top_score', enabled: true, name: 'Βασίλισσα του Πεντικιούρ', icon: '👑', desc: 'Πρώτη θέση σε παρτίδα Πιτζάμες & Πεντικιούρ.' },
  { id: 'saboteur_ghost', conditionId: 'pajama_saboteur', enabled: true, name: 'Φάντασμα του Σαμποτέρ', icon: '😈', desc: 'Ήταν η Μυστική Σαμποτέρ της βραδιάς.' },
  { id: 'most_wanted', conditionId: 'classic_highest_bounty', enabled: true, name: 'Πιο Καταζητούμενη', icon: '⭐', desc: 'Το μεγαλύτερο bounty σε Κλασική παρτίδα.' },
  { id: 'crew_legend', conditionId: 'winning_team', enabled: true, name: 'Θρύλος της Συμμορίας', icon: '🏆', desc: 'Μέλος της νικήτριας ομάδας στον Μαραθώνιο ή στη Σύλληψη & Ληστεία.' },
];

export const ACHIEVEMENTS_SETTING_KEY = 'achievement_definitions';

export function getAchievement(id) {
  return ACHIEVEMENTS.find((a) => a.id === id) || null;
}