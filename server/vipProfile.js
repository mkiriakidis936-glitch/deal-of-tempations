// 11.2.0 · Το προφίλ (PlayerIntake) μιας εγκεκριμένης VIP αίτησης: ίδιο στην έγκριση από το Admin και στην αυτόματη άνοδο από τη λίστα αναμονής.
export function vipProfileOf(sourceRecord, inv = {}, approvedDate = new Date().toISOString()) {
  const answers = sourceRecord.answers || {};
  return {
    name: String(answers.displayName || sourceRecord.name || '').trim(),
    legalName: sourceRecord.name,
    dotEventId: sourceRecord.dotEventId || inv.dotEventId || '',
    roomCode: sourceRecord.roomCode || inv.roomCode || '',
    eventTitle: sourceRecord.eventTitle || inv.eventTitle || '',
    eventType: sourceRecord.eventType || inv.eventType || '',
    vipGameMode: sourceRecord.gameMode || inv.gameMode || 'classic',
    vipInvitationId: sourceRecord.invitationId,
    vipSubmissionId: sourceRecord.submissionId,
    vipProfile: { displayName: answers.displayName || '', avatar: sourceRecord.avatar || '', consentConfirmed: sourceRecord.consentConfirmed === true, answers: { ...answers, customAnswers: sourceRecord.customAnswers || {}, customAnswerLabels: sourceRecord.customAnswerLabels || {} }, answerLabels: sourceRecord.answerLabels || {} },
    shoeSize: answers.shoeSize || '',
    nailColor: answers.nailColor || '',
    slipperType: answers.slipperType || '',
    pajamaStyle: answers.pajamaType || '',
    preferredModes: [sourceRecord.gameMode || inv.gameMode || 'classic'],
    approved: true,
    approvalStatus: 'approved',
    approvedDate,
    formType: 'vip',
    sourceEntity: 'VIPInvitationSubmission',
    sourceIntakeId: sourceRecord.id,
  };
}
