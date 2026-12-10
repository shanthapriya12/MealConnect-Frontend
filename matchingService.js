
const LOCATION_DISTANCE = {
  Perundurai: {
    Perundurai: 0,
    Erode: 20,
    Chithode: 25,
  },
  Erode: {
    Perundurai: 20,
    Erode: 0,
    Chithode: 12,
  },
  Chithode: {
    Perundurai: 25,
    Erode: 12,
    Chithode: 0,
  },
};

const isNonVegetarian = (food) => {
  const name = `${food.name} ${food.category}`.toLowerCase();

  return /chicken|mutton|fish|egg|meat|non.?veg/.test(name);
};

const getFoodTypeScore = (food, request) => {
  const requestedType = request.foodType.toLowerCase();
  const foodName = `${food.name} ${food.category}`.toLowerCase();

  if (
    request.preference === "Vegetarian" &&
    isNonVegetarian(food)
  ) {
    return 0;
  }

  if (requestedType === "any") return 100;

  if (
    foodName.includes(requestedType) ||
    food.category.toLowerCase() === requestedType
  ) {
    return 100;
  }

  if (requestedType === "meals" && /rice|biryani|idli|pulao/.test(foodName)) {
    return 85;
  }

  return 35;
};

const getQuantityScore = (food, request) => {
  if (food.quantity >= Number(request.quantity)) return 100;
  if (food.quantity > 0) {
    return (food.quantity / Number(request.quantity)) * 100;
  }
  return 0;
};

const getDistance = (donorLocation, receiverLocation) => {
  return (
    LOCATION_DISTANCE[receiverLocation]?.[donorLocation] ??
    LOCATION_DISTANCE[donorLocation]?.[receiverLocation] ??
    35
  );
};

const getDistanceScore = (distance) => {
  if (distance <= 5) return 100;
  if (distance <= 15) return 90;
  if (distance <= 25) return 75;
  if (distance <= 40) return 55;
  return 30;
};

export function getBestMatches(request, foods) {
  return foods
    .filter(
      (food) =>
        food.status === "Available" &&
        Number(food.quantity) > 0
    )
    .map((food) => {
      const foodScore = getFoodTypeScore(food, request);
      const quantityScore = getQuantityScore(food, request);
      const distance = getDistance(
        food.location,
        request.location
      );
      const distanceScore = getDistanceScore(distance);
      const availabilityScore = 100;
      const timingScore = food.expiry ? 90 : 60;

      const score = Math.round(
        foodScore * 0.30 +
        quantityScore * 0.25 +
        distanceScore * 0.20 +
        availabilityScore * 0.15 +
        timingScore * 0.10
      );

      const reasons = [];

      if (foodScore >= 80) reasons.push("Food type is compatible");
      if (quantityScore === 100) reasons.push("Sufficient quantity available");
      else if (quantityScore > 0) reasons.push("Partial quantity available");
      if (distanceScore >= 75) reasons.push("Located relatively nearby");
      if (availabilityScore === 100) reasons.push("Food is currently available");
      if (timingScore >= 80) reasons.push("Expiry information is available");

      return {
        food,
        score,
        distance,
        reasons,
      };
    })
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score);
}
