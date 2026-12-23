// 팀 초대: 링크를 만들고, 받은 사람이 수락하면 같은 메모함을 함께 쓴다.
export function createInvite(teamId, email) {
  return { teamId, email, status: 'pending' };
}

export function acceptInvite(invite, userId) {
  return { ...invite, status: 'accepted', userId };
}
