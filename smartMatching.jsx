
import { useState } from "react";
import {
  Search,
  MapPin,
  Clock,
  Users,
  Utensils,
  CheckCircle,
  XCircle,
  Sparkles,
  Truck,
} from "lucide-react";

import { getBestMatches } from "./matchingService.js";
function PageHeading({ title, subtitle }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">MEALCONNECT SMART MATCHING</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}

function MatchBadge({ score }) {
  return (
    <span className={`match-badge ${score >= 90 ? "best" : ""}`}>
      {score}% Match
    </span>
  );
}

export function SmartMatchingPage({
  foods,
  onRequest,
}) {
  const [form, setForm] = useState({
    foodType: "Meals",
    quantity: 10,
    people: 25,
    preference: "Vegetarian",
    location: "Perundurai",
    requiredAt: "",
    additionalRequirements: "",
  });

  const [matches, setMatches] = useState([]);
  const [searched, setSearched] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const change = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const findMatches = (e) => {
    e.preventDefault();

    if (
      !form.quantity ||
      Number(form.quantity) < 1 ||
      !form.people ||
      Number(form.people) < 1 ||
      !form.location ||
      !form.requiredAt
    ) {
      alert("Please complete all required fields.");
      return;
    }

    const results = getBestMatches(form, foods);

    setMatches(results);
    setSearched(true);
  };

  const availableFoods = foods.filter((food) => {
    const matchesSearch =
      food.name.toLowerCase().includes(search.toLowerCase()) ||
      food.donor.toLowerCase().includes(search.toLowerCase()) ||
      food.location.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All" || food.category === category;

    return (
      food.status === "Available" &&
      food.quantity > 0 &&
      matchesSearch &&
      matchesCategory
    );
  });

  return (
    <>
      <PageHeading
        title="Smart Donor Matching"
        subtitle="Tell us what your organisation needs. MealConnect will find suitable food donations."
      />

      <section className="matching-form-panel">
        <div className="matching-form-heading">
          <div className="matching-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <h2>Find your best food donor</h2>
            <p>Enter your requirements to discover suitable donations.</p>
          </div>
        </div>

        <form onSubmit={findMatches} className="form-grid">
          <label>
            Required food type
            <select
              name="foodType"
              value={form.foodType}
              onChange={change}
            >
              <option value="Meals">Meals</option>
              <option value="Rice">Rice</option>
              <option value="Bakery">Bakery</option>
              <option value="Fruits">Fruits</option>
              <option value="Vegetables">Vegetables</option>
              <option value="Any">Any food type</option>
            </select>
          </label>

          <label>
            Required quantity
            <input
              type="number"
              name="quantity"
              min="1"
              value={form.quantity}
              onChange={change}
              required
            />
          </label>

          <label>
            Number of people to serve
            <input
              type="number"
              name="people"
              min="1"
              value={form.people}
              onChange={change}
              required
            />
          </label>

          <label>
            Food preference
            <select
              name="preference"
              value={form.preference}
              onChange={change}
            >
              <option>Vegetarian</option>
              <option>Non-Vegetarian</option>
              <option>Any</option>
            </select>
          </label>

          <label>
            Your location
            <select
              name="location"
              value={form.location}
              onChange={change}
            >
              <option>Perundurai</option>
              <option>Erode</option>
              <option>Chithode</option>
            </select>
          </label>

          <label>
            Required date and time
            <input
              type="datetime-local"
              name="requiredAt"
              value={form.requiredAt}
              onChange={change}
              required
            />
          </label>

          <label className="full-width">
            Additional requirements
            <textarea
              name="additionalRequirements"
              value={form.additionalRequirements}
              onChange={change}
              placeholder="Enter any special requirements..."
            />
          </label>

          <div className="full-width matching-submit">
            <button className="btn btn-primary btn-large" type="submit">
              <Sparkles size={17} />
              Find Best Donor
            </button>
          </div>
        </form>
      </section>

      {searched && (
        <section className="matching-results">
          <div className="section-title-row">
            <div>
              <span className="eyebrow">MATCHING RESULTS</span>
              <h2>Recommended food donations</h2>
              <p>
                {matches.length} suitable listings found for your request.
              </p>
            </div>
          </div>

          {matches.length === 0 ? (
            <div className="panel">
              <h3>No suitable donations found</h3>
              <p>Try changing your food type, quantity or location.</p>
            </div>
          ) : (
            <div className="match-grid">
              {matches.slice(0, 3).map((match, index) => (
                <div
                  className={`match-card ${index === 0 ? "top-match" : ""}`}
                  key={match.food.id}
                >
                  {index === 0 && (
                    <div className="best-match-label">
                      <Sparkles size={14} /> BEST MATCH
                    </div>
                  )}

                  <div className="match-card-image">
                    <img
                      src={match.food.image}
                      alt={match.food.name}
                    />
                    <MatchBadge score={match.score} />
                  </div>

                  <div className="match-card-content">
                    <h3>{match.food.name}</h3>
                    <p className="match-donor">
                      Donated by <b>{match.food.donor}</b>
                    </p>

                    <div className="match-details">
                      <span>
                        <Utensils size={15} />
                        {match.food.quantity} {match.food.unit}
                      </span>
                      <span>
                        <MapPin size={15} />
                        {match.food.location}
                      </span>
                      <span>
                        <Clock size={15} />
                        {match.food.expiry}
                      </span>
                      <span>
                        <Truck size={15} />
                        Approx. {match.distance} km
                      </span>
                    </div>

                    <div className="match-reasons">
                      <b>Why this donor is recommended</b>
                      {match.reasons.map((reason) => (
                        <span key={reason}>
                          <CheckCircle size={13} />
                          {reason}
                        </span>
                      ))}
                    </div>

                    <button
                      className="btn btn-primary btn-full"
                      disabled={match.food.quantity < Number(form.quantity)}
                      onClick={() =>
                        onRequest(match.food, form, match)
                      }
                    >
                      Request This Food
                    </button>

                    {match.food.quantity < Number(form.quantity) && (
                      <small className="form-hint">
                        Not enough quantity for the full request.
                      </small>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="available-food-section">
        <div className="section-title-row">
          <div>
            <span className="eyebrow">EXPLORE DONATIONS</span>
            <h2>All available food</h2>
          </div>
        </div>

        <div className="filter-bar">
          <div className="search-box">
            <Search size={17} />
            <input
              placeholder="Search food, donor or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {["All", "Meals", "Rice", "Bakery", "Fruits", "Vegetables"].map(
              (item) => (
                <option key={item}>{item}</option>
              )
            )}
          </select>
        </div>

        <div className="food-grid">
          {availableFoods.map((food) => (
            <div className="food-card" key={food.id}>
              <div className="food-image">
                <img src={food.image} alt={food.name} />
                <span className="food-available">Available</span>
              </div>

              <div className="food-body">
                <h3>{food.name}</h3>
                <p>{food.description}</p>

                <div className="food-meta">
                  <span><Users size={14} /> {food.quantity} {food.unit}</span>
                  <span><MapPin size={14} /> {food.location}</span>
                  <span><Clock size={14} /> {food.expiry}</span>
                </div>

                <button
                  className="btn btn-primary btn-full"
                  onClick={() => {
                    setForm((old) => ({
                      ...old,
                      foodType: food.category,
                    }));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  Use in matching request
                </button>
              </div>
            </div>
          ))}
        </div>

        {availableFoods.length === 0 && (
          <p>No available food listings match your search.</p>
        )}
      </section>
    </>
  );
}


// DONOR INCOMING REQUESTS

export function DonorIncomingRequests({
  requests,
  onUpdate,
  deliveries = [],
  volunteers = [],
  onAssign,
}) {
  const [selectedVolunteers, setSelectedVolunteers] = useState({});

  return (
    <>
      <PageHeading
        title="Incoming food requests"
        subtitle="Review receiver requests, make decisions, and assign volunteers."
      />
      <div className="request-list">
        {requests.map((request) => {
          const delivery = deliveries.find((item) => item.foodRequestId === request.id);
          const canAssign = request.status === "Accepted" &&
            (!delivery || delivery.apiStatus === "CANCELLED");

          return (
            <div className="panel incoming-request" key={request.id}>
              <div className="incoming-request-top">
                <div>
                  <span className="eyebrow">REQUEST #{request.id}</span>
                  <h3>{request.foodName}</h3>
                  <p>Requested by {request.receiver}</p>
                </div>
                <span className={"status status-" + request.status.toLowerCase().replaceAll(" ", "-")}>
                  {request.status}
                </span>
              </div>
              <div className="request-detail-grid">
                <span><Utensils size={15} /> Servings: {request.quantity}</span>
                <span><MapPin size={15} /> Pickup: {request.location || "See donation listing"}</span>
                <span><Clock size={15} /> Requested: {request.date}</span>
              </div>
              {request.additionalRequirements && (
                <p className="request-extra">Receiver note: {request.additionalRequirements}</p>
              )}
              {request.status === "Pending" && (
                <div className="action-pair">
                  <button className="approve-btn" onClick={() => onUpdate(request.id, "Accepted")}>
                    <CheckCircle size={14} /> Accept
                  </button>
                  <button className="reject-btn" onClick={() => onUpdate(request.id, "Rejected")}>
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              )}
              {canAssign && (
                <div className="action-pair">
                  <label>
                    Assign volunteer
                    <select
                      value={selectedVolunteers[request.id] || ""}
                      onChange={(event) => setSelectedVolunteers((current) => ({
                        ...current,
                        [request.id]: event.target.value,
                      }))}
                    >
                      <option value="">Choose a volunteer</option>
                      {volunteers.map((volunteer) => (
                        <option value={volunteer.id} key={volunteer.id}>
                          {volunteer.name}{volunteer.city ? " · " + volunteer.city : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="btn btn-primary"
                    disabled={!selectedVolunteers[request.id]}
                    onClick={() => onAssign(request.id, Number(selectedVolunteers[request.id]))}
                  >
                    Assign delivery
                  </button>
                  {volunteers.length === 0 && <p>No active volunteers are available yet.</p>}
                </div>
              )}
              {delivery && delivery.apiStatus !== "CANCELLED" && (
                <p className="request-status-note">
                  Delivery {delivery.status.toLowerCase()} · Volunteer: {delivery.volunteer}
                </p>
              )}
            </div>
          );
        })}
        {requests.length === 0 && (
          <div className="panel">
            <h3>No incoming requests</h3>
            <p>New receiver requests will appear here.</p>
          </div>
        )}
      </div>
    </>
  );
}

// ADMIN MATCHING MANAGEMENT

export function MatchingAdminManagement({ requests, foods }) {
  const matched = requests.filter((r) => r.matchScore);
  const pending = requests.filter((r) => r.status === "Pending");
  const accepted = requests.filter((r) => r.status === "Accepted");
  const rejected = requests.filter((r) => r.status === "Rejected");
  const completed = requests.filter((r) => r.status === "Completed");

  const stats = [
    ["Total requests", requests.length],
    ["Matched requests", matched.length],
    ["Pending requests", pending.length],
    ["Accepted requests", accepted.length],
    ["Rejected requests", rejected.length],
    ["Completed donations", completed.length],
  ];

  return (
    <>
      <PageHeading
        title="Smart Matching Management"
        subtitle="Monitor donor recommendations and receiver request activity."
      />

      <div className="stats-grid">
        {stats.map(([label, value]) => (
          <div className="stat-card" key={label}>
            <span>{label}</span>
            <h2>{value}</h2>
            <small>Current demonstration data</small>
          </div>
        ))}
      </div>

      <div className="table-panel">
        <table>
          <thead>
            <tr>
              <th>Food</th>
              <th>Donor</th>
              <th>Receiver</th>
              <th>Quantity</th>
              <th>Match score</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {requests.map((request) => {
              const food = foods.find((f) => f.id === request.foodId);

              return (
                <tr key={request.id}>
                  <td>{request.foodName}</td>
                  <td>{request.donor || food?.donor || "—"}</td>
                  <td>{request.receiver}</td>
                  <td>{request.quantity}</td>
                  <td>
                    {request.matchScore
                      ? `${request.matchScore}%`
                      : "Manual request"}
                  </td>
                  <td>{request.status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
