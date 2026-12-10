const POINTS_PER_MEAL = 10;

export function getUserRewardSummary(person, requests, foods) {
  const completed = requests.filter((request) => {
    if (request.status !== "Completed") return false;

    if (person.role === "Donor") {
      const food = foods.find((f) => f.id === request.foodId);
      return request.donor === person.name || food?.donor === person.name;
    }

    if (person.role === "Volunteer") {
      return request.volunteer === person.name;
    }

    return false;
  });

  const meals = completed.reduce(
    (total, request) => total + Number(request.quantity || 0),
    0
  );

  const points = meals * POINTS_PER_MEAL;

  const badges = [];

  if (completed.length >= 1) badges.push("First Contribution");
  if (meals >= 50) badges.push("Community Supporter");
  if (meals >= 100) badges.push("Food Hero");
  if (meals >= 500) badges.push("Impact Champion");
  if (completed.length >= 10) badges.push("Consistency Star");

  const level =
    points >= 5000 ? "Platinum" :
    points >= 2000 ? "Gold" :
    points >= 500 ? "Silver" : "Starter";

  return { completed, meals, points, badges, level };
}

export function getRewardLeaderboard(users, requests, foods, role) {
  return users
    .filter((person) => person.role === role)
    .map((person) => ({
      ...person,
      ...getUserRewardSummary(person, requests, foods),
    }))
    .sort((a, b) => b.points - a.points);
}