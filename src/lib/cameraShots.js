// 35.0.0 · Ποιο πλάνο ταιριάζει στη δράση. roles: { camId: 'wide' | 'close' | playerId }
export function pickCam(cams, roles, focusPid) {
  const online = cams.filter((c) => c.online);
  const by = (role) => online.find((c) => roles[c.camId] === role);
  const hit = (focusPid && (by(focusPid) || by('close'))) || by('wide');
  return hit?.camId || null;
}
