async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    // Browsers will happily cache a GET response — including an error
    // status like 404/410 — and keep serving it from cache on an
    // identical later request even once the underlying data has changed
    // (found via the kampplan share link: a token that briefly 410'd
    // during testing kept 410'ing from cache long after the plan was
    // valid again). Every response here reflects live server state, so
    // none of it should ever be served from the browser's HTTP cache.
    cache: "no-store",
  });
  if (!res.ok) {
    let message = `${method} ${url} failed with ${res.status}`;
    try {
      const body = await res.json();
      if (body && body.error) message = body.error;
    } catch (e) {
      /* response body wasn't JSON */
    }
    throw new Error(message);
  }
  if (res.status === 204) return null;
  return res.json();
}

export function getBootstrap() {
  return request("GET", "/api/bootstrap");
}

export function getAuthStatus() {
  return request("GET", "/api/auth/status");
}

export function setupAccount({ claimCoachId, name, email, password }) {
  return request("POST", "/api/auth/setup", { claimCoachId, name, email, password });
}

export function login({ email, password }) {
  return request("POST", "/api/auth/login", { email, password });
}

export function logout() {
  return request("POST", "/api/auth/logout");
}

export function createTeam(name) {
  return request("POST", "/api/teams", { name });
}

export function renameTeam(id, name) {
  return request("PATCH", `/api/teams/${id}`, { name });
}

// patch: { name?, runLineTypes?: { dash, zig } }
export function updateTeam(id, patch) {
  return request("PATCH", `/api/teams/${id}`, patch);
}

export function deleteTeam(id) {
  return request("DELETE", `/api/teams/${id}`);
}

export function createPlayer({ name, primaryPosition, secondaryPosition, number, email, teamId, skillGroupId }) {
  return request("POST", "/api/players", {
    name,
    primaryPosition,
    secondaryPosition,
    number,
    email,
    teamId,
    skillGroupId,
  });
}

export function updatePlayer(id, patch) {
  return request("PATCH", `/api/players/${id}`, patch);
}

export function deletePlayer(id) {
  return request("DELETE", `/api/players/${id}`);
}

export function createPeriod(label, date) {
  return request("POST", "/api/periods", { label, date });
}

export function renamePeriod(id, label, date) {
  return request("PATCH", `/api/periods/${id}`, { label, date });
}

export function deletePeriod(id) {
  return request("DELETE", `/api/periods/${id}`);
}

export function renameSkill(id, name) {
  return request("PATCH", `/api/skills/${id}`, { name });
}

export function toggleSkill(id, enabled) {
  return request("PATCH", `/api/skills/${id}`, { enabled });
}

export function createSkill({ categoryKey, groupId, name }) {
  return request("POST", "/api/skills", { categoryKey, groupId, name });
}

export function createSkillGroup(name) {
  return request("POST", "/api/skill-groups", { name });
}

export function renameSkillGroup(id, name) {
  return request("PATCH", `/api/skill-groups/${id}`, { name });
}

export function deleteSkillGroup(id) {
  return request("DELETE", `/api/skill-groups/${id}`);
}

export function addSkillToGroup(groupId, skillId) {
  return request("PUT", `/api/skill-groups/${groupId}/skills/${skillId}`);
}

export function removeSkillFromGroup(groupId, skillId) {
  return request("DELETE", `/api/skill-groups/${groupId}/skills/${skillId}`);
}

export function createParticipationLevel({ name, numericValue, expectations }) {
  return request("POST", "/api/participation-levels", { name, numericValue, expectations });
}

export function updateParticipationLevel(id, patch) {
  return request("PATCH", `/api/participation-levels/${id}`, patch);
}

export function deleteParticipationLevel(id) {
  return request("DELETE", `/api/participation-levels/${id}`);
}

export function setScore(playerId, periodId, skillId, value) {
  return request(
    "PUT",
    `/api/players/${playerId}/periods/${periodId}/scores/${skillId}`,
    { value: value === undefined ? null : value }
  );
}

export function setGoal(playerId, periodId, skillId, target, note, focusAreas) {
  return request("PUT", `/api/players/${playerId}/periods/${periodId}/goals/${skillId}`, {
    target,
    note,
    focusAreas,
  });
}

export function setGoalProgress(playerId, periodId, skillId, progress) {
  return request(
    "PATCH",
    `/api/players/${playerId}/periods/${periodId}/goals/${skillId}/progress`,
    { progress }
  );
}

export function removeGoal(playerId, periodId, skillId) {
  return request("DELETE", `/api/players/${playerId}/periods/${periodId}/goals/${skillId}`);
}

export function getSelf(token) {
  return request("GET", `/api/self/${token}`);
}

// One submission for every goal in the period: { [skillId]: 1-10 }.
export function submitSelfEval(token, periodId, progress) {
  return request("POST", `/api/self/${token}/periods/${periodId}/self-eval`, { progress });
}

export function createCoach({ name, email, teamId, password }) {
  return request("POST", "/api/coaches", { name, email, teamId, password });
}

export function updateCoach(id, patch) {
  return request("PATCH", `/api/coaches/${id}`, patch);
}

export function deleteCoach(id) {
  return request("DELETE", `/api/coaches/${id}`);
}

export function createFollowup(playerId, coachId, note) {
  return request("POST", `/api/players/${playerId}/followups`, { coachId, note });
}

export function deleteFollowup(playerId, followupId) {
  return request("DELETE", `/api/players/${playerId}/followups/${followupId}`);
}

export function sendSelfEvalNotifications(playerIds) {
  return request("POST", "/api/notifications/self-eval", { playerIds });
}

export function getMatchPlans() {
  return request("GET", "/api/match-plans");
}

export function getMatchPlan(id) {
  return request("GET", `/api/match-plans/${id}`);
}

export function createMatchPlan(plan) {
  return request("POST", "/api/match-plans", plan);
}

export function updateMatchPlan(id, plan) {
  return request("PATCH", `/api/match-plans/${id}`, plan);
}

export function deleteMatchPlan(id) {
  return request("DELETE", `/api/match-plans/${id}`);
}

export function getMatchStatsSummary() {
  return request("GET", "/api/match-plans/stats-summary");
}

// Every player's per-match tracked stats, for the Kampscore / Statistik charts.
export function getMatchStatsByMatch() {
  return request("GET", "/api/match-plans/stats-matches");
}

export function generateMatchPlanShareLink(id) {
  return request("POST", `/api/match-plans/${id}/share`);
}

export function getMatchPlanShare(token) {
  return request("GET", `/api/kampplan-share/${token}`);
}

export function generateDevelopmentPlan(playerId) {
  return request("POST", `/api/development-plans/${playerId}/generate`);
}

export function getMatchStats(matchPlanId) {
  return request("GET", `/api/match-plans/${matchPlanId}/stats`);
}

// Multipart, not JSON — can't go through request(), which always
// JSON.stringify's the body. The browser sets its own Content-Type (with
// the multipart boundary) for FormData, so none is passed here.
export async function parseMatchStats(matchPlanId, file) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`/api/match-plans/${matchPlanId}/stats/parse`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    let message = `parse failed with ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch (e) {
      /* not JSON */
    }
    throw new Error(message);
  }
  return res.json();
}

export function commitMatchStats(matchPlanId, rows) {
  return request("POST", `/api/match-plans/${matchPlanId}/stats/commit`, { rows });
}

export function deleteMatchStats(matchPlanId) {
  return request("DELETE", `/api/match-plans/${matchPlanId}/stats`);
}

export function getPlayerStats(playerId) {
  return request("GET", `/api/players/${playerId}/stats`);
}

export function getSettings() {
  return request("GET", "/api/settings");
}

export function updateSetting(key, value) {
  return request("PUT", `/api/settings/${key}`, { value });
}

export function getPositionSettings() {
  return request("GET", "/api/position-settings");
}

export function updatePositionSetting(id, patch) {
  return request("PATCH", `/api/position-settings/${id}`, patch);
}

export function setMatchPerformanceScore(planId, playerId, score) {
  return request("PUT", `/api/match-plans/${planId}/performance/${playerId}`, { score });
}

export function saveDevelopmentPlan(playerId, plan) {
  return request("PUT", `/api/development-plans/${playerId}`, plan);
}

export function deleteDevelopmentPlan(playerId) {
  return request("DELETE", `/api/development-plans/${playerId}`);
}

export function getStatisticsViews() {
  return request("GET", "/api/statistics-views");
}

export function saveStatisticsView({ name, config }) {
  return request("POST", "/api/statistics-views", { name, config });
}

export function deleteStatisticsView(id) {
  return request("DELETE", `/api/statistics-views/${id}`);
}

export function getFormations() {
  return request("GET", "/api/formations");
}

export function createFormation({ name, slots }) {
  return request("POST", "/api/formations", { name, slots });
}

export function updateFormation(id, { name, slots }) {
  return request("PUT", `/api/formations/${id}`, { name, slots });
}

export function deleteFormation(id) {
  return request("DELETE", `/api/formations/${id}`);
}
