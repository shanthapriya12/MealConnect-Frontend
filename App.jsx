import { getRewardLeaderboard } from "./rewardsService.jsx";

 

import { useState, useEffect, useCallback, useRef } from "react";

 

import {

  Leaf, Heart, Users, Truck, LayoutDashboard, Utensils,

  ClipboardList, Package, Award, LogOut, Menu, X,

  Search, MapPin, Clock, Plus, ArrowRight, CheckCircle,

  HandHeart, TrendingUp, User, Trash2,Sparkles,

} from "lucide-react";

 

import { users } from "./dummyData.js";

import {
  clearAuthTokens,
  apiList,
  apiRequest,
  fetchProfile,
  getAccessToken,
  loginWithEmail,
  logoutSession,
  registerAccount,
} from "./api.js";

 

import {

  SmartMatchingPage,

  DonorIncomingRequests,

  MatchingAdminManagement,

} from "./smartMatching.jsx";

import { DeliveryQrScanner, VolunteerDeliveryQr, DemoOrganisationQrScanner } from "./DeliveryQrScanner.jsx";
import { QRCodeSVG } from "qrcode.react";

 

const toAppUser = (profile) => {
  const roles = {
    DONOR: "Donor",
    RECEIVER: "Receiver",
    VOLUNTEER: "Volunteer",
  };

  return {
    id: profile.id,
    name:
      `${profile.first_name || ""} ${profile.last_name || ""}`.trim() ||
      profile.username,
    email: profile.email,
    role: profile.is_staff ? "Admin" : roles[profile.role] || profile.role,
    phone: profile.phone || "",
    username: profile.username,
  };
};

const FOOD_CATEGORY_LABELS = {
  COOKED: "Meals",
  RAW: "Raw",
  PACKAGED: "Packaged",
  BAKERY: "Bakery",
  FRUITS: "Fruits",
  VEGETABLES: "Vegetables",
  OTHER: "Other",
};

const FOOD_STATUS_LABELS = {
  AVAILABLE: "Available",
  RESERVED: "Reserved",
  COLLECTED: "Collected",
  EXPIRED: "Expired",
};

const REQUEST_STATUS_LABELS = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

const DELIVERY_STATUS_LABELS = {
  ASSIGNED: "Assigned",
  ACCEPTED: "Accepted",
  PICKED_UP: "Picked Up",
  IN_TRANSIT: "In Transit",
  DELIVERED: "Completed",
  CANCELLED: "Cancelled",
};

const toAppFood = (food) => ({
  id: food.id,
  name: food.food_name,
  description: food.description,
  category: FOOD_CATEGORY_LABELS[food.category] || food.category,
  quantity: Number(food.quantity),
  unit: food.quantity_unit,
  servings: Number(food.servings),
  donor: food.donor_name,
  location: [food.city, food.state].filter(Boolean).join(", "),
  pickupAddress: food.pickup_address,
  city: food.city,
  state: food.state,
  pincode: food.pincode,
  expiry: food.expiry_time ? new Date(food.expiry_time).toLocaleString() : "—",
  expiryTime: food.expiry_time,
  image: food.image || "https://images.unsplash.com/photo-1547592180-85f173990554?w=700",
  status: FOOD_STATUS_LABELS[food.status] || food.status,
});

const toApiFoodCategory = (category) => ({
  Meals: "COOKED",
  Rice: "COOKED",
  Raw: "RAW",
  Packaged: "PACKAGED",
  Bakery: "BAKERY",
  Fruits: "FRUITS",
  Vegetables: "VEGETABLES",
  Other: "OTHER",
}[category] || "OTHER");

const toAppRequest = (request, foods) => {
  const food = foods.find((item) => item.id === request.food_listing);

  return {
    id: request.id,
    foodId: request.food_listing,
    foodName: request.food_name || food?.name || "Food listing",
    donor: food?.donor || "",
    receiver: request.receiver_name || "Receiver",
    quantity: Number(request.requested_servings),
    additionalRequirements: request.message || "",
    location: food?.location || "",
    status: REQUEST_STATUS_LABELS[request.status] || request.status,
    date: request.created_at ? new Date(request.created_at).toLocaleDateString() : "—",
    volunteer: "Not assigned",
    stockReserved: request.status === "ACCEPTED",
  };
};

const toAppDelivery = (delivery) => {
  const details = delivery.request_details || {};
  return {
    id: delivery.id,
    foodRequestId: delivery.food_request,
    foodName: delivery.food_name,
    receiver: delivery.receiver_name,
    volunteer: delivery.volunteer_name,
    volunteerId: delivery.volunteer,
    volunteerPhone: delivery.volunteer_phone || "",
    quantity: Number(details.requested_servings || 0),
    location: [details.pickup_address, details.city, details.state].filter(Boolean).join(", "),
    status: DELIVERY_STATUS_LABELS[delivery.status] || delivery.status,
    apiStatus: delivery.status,
    liveLocation: delivery.live_location,
    pickupAddress: details.pickup_address || "",
    destinationAddress: details.destination_address || "",
    destination: [details.destination_city, details.destination_state].filter(Boolean).join(", "),
    pickupTime: delivery.pickup_time,
    deliveredTime: delivery.delivered_time,
  };
};

const toAppVolunteer = (volunteer) => ({
  id: volunteer.id,
  name: `${volunteer.first_name || ""} ${volunteer.last_name || ""}`.trim() || volunteer.username,
  username: volunteer.username,
  phone: volunteer.phone,
  city: volunteer.city,
});

const toAppMoneyDonation = (donation) => ({
  id: donation.id,
  donor: donation.donor_name || "",
  amount: Number(donation.amount),
  transactionReference: donation.transaction_reference || "",
  date: donation.created_at ? new Date(donation.created_at).toLocaleString() : "—",
  apiStatus: donation.status,
  status: {
    PENDING: "Pending verification",
    VERIFIED: "Verified",
    REJECTED: "Rejected",
  }[donation.status] || donation.status,
});

export default function App() {

  const createSmartRequest = (food, details) =>
    createRequest(food, details.quantity, details.additionalRequirements);
  const [user, setUser] = useState(null);

  const [foods, setFoods] = useState([]);

  const [requests, setRequests] = useState([]);

  const [deliveries, setDeliveries] = useState([]);

  const [volunteers, setVolunteers] = useState([]);

  const [dataLoading, setDataLoading] = useState(false);

  const [dataError, setDataError] = useState("");

  const [moneyDonations, setMoneyDonations] = useState([]);

  const [moneyDonationSummary, setMoneyDonationSummary] = useState(null);

  const [rewardSummary, setRewardSummary] = useState(null);

  const [rewardHistory, setRewardHistory] = useState([]);

  const [page, setPage] = useState("home");

  const [menuOpen, setMenuOpen] = useState(false);

  const [toast, setToast] = useState("");

 

  const refreshRoleData = useCallback(async (activeUser) => {
    if (!activeUser) return;
    setDataLoading(true);
    setDataError("");

    try {
      const foodPath = activeUser.role === "Donor" ? "food/my-listings/" : "food/";
      const requestPath = activeUser.role === "Donor"
        ? "orders/donor-requests/"
        : activeUser.role === "Receiver"
          ? "orders/my-requests/"
          : null;
      const isDonor = activeUser.role === "Donor";
      const isAdmin = activeUser.role === "Admin";
      const [foodRows, requestRows, deliveryRows, volunteerRows, donationRows, donationSummaryData, rewardSummaryData, rewardRows] = await Promise.all([
        apiList(foodPath),
        requestPath ? apiList(requestPath) : Promise.resolve([]),
        apiList("deliveries/my-deliveries/"),
        isDonor ? apiList("accounts/volunteers/") : Promise.resolve([]),
        isDonor ? apiList("donations/my-donations/") : isAdmin ? apiList("donations/admin/") : Promise.resolve([]),
        isDonor ? apiRequest("donations/summary/") : Promise.resolve(null),
        isDonor ? apiRequest("rewards/summary/") : Promise.resolve(null),
        isDonor ? apiList("rewards/history/") : Promise.resolve([]),
      ]);
      const appFoods = foodRows.map(toAppFood);
      setFoods(appFoods);
      setRequests(requestRows.map((request) => toAppRequest(request, appFoods)));
      setDeliveries(deliveryRows.map(toAppDelivery));
      setVolunteers(volunteerRows.map(toAppVolunteer));
      setMoneyDonations(donationRows.map(toAppMoneyDonation));
      setMoneyDonationSummary(donationSummaryData);
      setRewardSummary(rewardSummaryData);
      setRewardHistory(rewardRows);
    } catch (error) {
      setDataError(error.message || "Unable to load your MealConnect data.");
    } finally {
      setDataLoading(false);
    }
  }, [setDataLoading, setDataError, setFoods, setRequests, setDeliveries, setVolunteers, setMoneyDonations, setMoneyDonationSummary, setRewardSummary, setRewardHistory]);

  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      if (!getAccessToken()) return;

      try {
        const profile = await fetchProfile();
        if (!cancelled) {
          const activeUser = toAppUser(profile);
          setUser(activeUser);
          setPage("dashboard");
          await refreshRoleData(activeUser);
        }
      } catch {
        clearAuthTokens();
      }
    };

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, [refreshRoleData]);

  const hasInTransitDelivery = deliveries.some((delivery) => delivery.apiStatus === "IN_TRANSIT");
  useEffect(() => {
    if (page !== "my-tasks" || user?.role !== "Volunteer" || !hasInTransitDelivery) return undefined;
    const interval = window.setInterval(() => refreshRoleData(user), 15000);
    return () => window.clearInterval(interval);
  }, [page, user, hasInTransitDelivery, refreshRoleData]);
  const hasActiveDelivery = deliveries.some((delivery) => ["ASSIGNED", "ACCEPTED", "PICKED_UP", "IN_TRANSIT"].includes(delivery.apiStatus));
  useEffect(() => {
    if (page !== "tracking" || !["Donor", "Receiver"].includes(user?.role) || !hasActiveDelivery) return undefined;
    const interval = window.setInterval(() => refreshRoleData(user), 15000);
    return () => window.clearInterval(interval);
  }, [page, user, hasActiveDelivery, refreshRoleData]);

 

  const notify = (message) => {

    setToast(message);

    setTimeout(() => setToast(""), 2500);

  };

  const login = async (email, password) => {
    try {
      await loginWithEmail(email, password);
      const profile = await fetchProfile();
      const activeUser = toAppUser(profile);
      setUser(activeUser);
      setPage("dashboard");
      await refreshRoleData(activeUser);
      notify("Welcome to MealConnect!");
    } catch (error) {
      clearAuthTokens();
      notify(error.message || "Unable to connect to the backend.");
    }
  };

  const register = async (form) => {
    try {
      const nameParts = form.name.trim().split(/\s+/);
      await registerAccount({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        password2: form.password,
        first_name: nameParts[0],
        last_name: nameParts.slice(1).join(" "),
        role: form.role.toUpperCase(),
      });

      notify("Account created. Signing you in...");
      await login(form.email.trim(), form.password);
    } catch (error) {
      notify(error.message || "Unable to register.");
    }
  };

  const logout = async () => {
    try {
      await logoutSession();
    } catch {
      clearAuthTokens();
    }
    setUser(null);
    setPage("home");
    setFoods([]);
    setRequests([]);
    setDeliveries([]);
    setVolunteers([]);
    setMoneyDonations([]);
    setMoneyDonationSummary(null);
    setRewardSummary(null);
    setRewardHistory([]);
    notify("Logged out successfully.");
  };

 

  const addFood = async (food) => {
    try {
      const body = new FormData();
      body.append("food_name", food.name.trim());
      body.append("description", food.description || "");
      body.append("category", toApiFoodCategory(food.category));
      body.append("quantity", String(food.quantity));
      body.append("quantity_unit", food.unit.toLowerCase());
      body.append("servings", String(food.servings));
      body.append("prepared_at", new Date(food.preparedAt).toISOString());
      body.append("expiry_time", new Date(food.expiry).toISOString());
      body.append("pickup_address", food.location.trim());
      body.append("city", food.city.trim());
      body.append("state", food.state.trim());
      body.append("pincode", food.pincode.trim());
      if (food.image) body.append("image", food.image);

      await apiRequest("food/", { method: "POST", body });
      setPage("my-donations");
      await refreshRoleData(user);
      notify("Food donation published successfully!");
    } catch (error) {
      notify(error.message || "Unable to publish this food donation.");
    }
  };
  const addMoneyDonation = async (amount, transactionReference) => {
    if (!amount || Number(amount) <= 0) {
      notify("Please enter a valid donation amount.");
      return false;
    }

    try {
      await apiRequest("donations/create/", {
        method: "POST",
        body: {
          amount: Number(amount),
          transaction_reference: transactionReference.trim(),
        },
      });
      await refreshRoleData(user);
      notify("Donation record submitted as pending verification. Payment is not verified by this form.");
      return true;
    } catch (error) {
      notify(error.message || "Unable to record this money donation.");
      return false;
    }
  };
  const createRequest = async (food, servings, message = "") => {
    if (!Number.isInteger(Number(servings)) || Number(servings) < 1 || Number(servings) > food.servings) {
      notify("Please enter a valid number of servings.");
      return;
    }

    try {
      await apiRequest("orders/create/", {
        method: "POST",
        body: {
          food_listing: food.id,
          requested_servings: Number(servings),
          message: message || "",
        },
      });
      await refreshRoleData(user);
      notify("Food request submitted!");
    } catch (error) {
      notify(error.message || "Unable to submit your food request.");
    }
  };
  const updateDeliveryLocation = async (deliveryId, latitude, longitude) => {
    try {
      await apiRequest("deliveries/" + deliveryId + "/update-location/", {
        method: "POST",
        body: { latitude, longitude },
      });
      return true;
    } catch (error) {
      console.error(error.message || "Unable to share the delivery location.");
      return false;
    }
  };

  const confirmDelivery = async (token) => {
    try {
      await apiRequest("deliveries/confirm-receipt/", {
        method: "POST",
        body: { token },
      });
      await refreshRoleData(user);
      notify("Delivery confirmed successfully.");
      return true;
    } catch (error) {
      notify(error.message || "Unable to verify this delivery QR code.");
      return false;
    }
  };
  const updateRequest = async (id, decision) => {
    const apiDecision = decision === "Accepted" ? "ACCEPTED" : "REJECTED";

    try {
      await apiRequest("orders/donor-requests/" + id + "/decision/", {
        method: "POST",
        body: { decision: apiDecision },
      });
      await refreshRoleData(user);
      notify("Request " + decision.toLowerCase() + "!");
    } catch (error) {
      notify(error.message || "Unable to update this request.");
    }
  };
  const assignVolunteer = async (foodRequestId, volunteerId) => {
    try {
      await apiRequest("deliveries/assign/", {
        method: "POST",
        body: { food_request: foodRequestId, volunteer: volunteerId },
      });
      await refreshRoleData(user);
      notify("Delivery task assigned successfully!");
    } catch (error) {
      notify(error.message || "Unable to assign this volunteer.");
    }
  };

  const updateDeliveryStatus = async (deliveryId, nextStatus) => {
    const apiStatuses = {
      Accepted: "ACCEPTED",
      "Picked Up": "PICKED_UP",
      "In Transit": "IN_TRANSIT",
    };
    const apiStatus = apiStatuses[nextStatus];
    if (!apiStatus) return;

    try {
      await apiRequest("deliveries/" + deliveryId + "/update-status/", {
        method: "POST",
        body: { status: apiStatus },
      });
      await refreshRoleData(user);
      notify("Delivery status updated.");
    } catch (error) {
      notify(error.message || "Unable to update delivery status.");
    }
  };
  const verifyDonation = async (id, status) => {
    try {
      await apiRequest(`donations/verify/${id}/`, { method: "PATCH", body: { status } });
      await refreshRoleData(user);
      notify(`Donation ${status.toLowerCase()}.`);
    } catch (error) {
      notify(error.message || "Unable to verify this donation.");
    }
  };
  const deleteFood = async (id) => {
    try {
      await apiRequest("food/" + id + "/", { method: "DELETE" });
      await refreshRoleData(user);
      notify("Food listing removed.");
    } catch (error) {
      notify(error.message || "Unable to remove this food listing.");
    }
  };
  const navItems = {

    Donor: [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["add-food", "Donate Food", Plus],
  ["my-donations", "My Donations", Utensils],
  ["money-donation", "Donate Money", Heart],
  ["requests", "Requests", ClipboardList],
  ["tracking", "Track Deliveries", Truck],
  ["rewards", "My Impact", Award]
],

    

    Receiver: [

      ["dashboard", "Dashboard", LayoutDashboard],

      ["smart-matching", "Smart Donor Matching", Sparkles],

      ["browse-food", "Browse Food", Utensils],

      ["my-requests", "My Requests", ClipboardList],

      ["tracking", "Track Requests", Truck],

      ["rewards", "My Impact", Award]

    ],

 

    Admin: [

  ["dashboard", "Dashboard", LayoutDashboard],

  ["all-food", "Food Listings", Utensils],

  ["all-requests", "All Requests", ClipboardList],

  ["matching-admin", "Smart Matching", Sparkles],

  ["users", "Users", Users],

  ["reports", "Impact Reports", TrendingUp],

  ["rewards-admin", "Rewards Management", Award],

  ["transactions", "Transactions", ClipboardList]

     ],

 

    Volunteer: [

      ["dashboard", "Dashboard", LayoutDashboard],

      ["tasks", "Available Tasks", ClipboardList],

      ["my-tasks", "My Deliveries", Truck],

      ["rewards", "My Impact", Award]

    ]

  };

 

  if (!user) {

    if (page === "login") {

      return (

        <Auth

          mode="login"

          onLogin={login}

          onSwitch={() => setPage("register")}

          onHome={() => setPage("home")}

          notify={notify}

          toast={toast}

        />

      );

    }

 

    if (page === "register") {

      return (

        <Auth

          mode="register"

          onRegister={register}

          onSwitch={() => setPage("login")}

          onHome={() => setPage("home")}

          notify={notify}

          toast={toast}

        />

      );

    }

 

    return (

      <Home

        onLogin={() => setPage("login")}

        onRegister={() => setPage("register")}

      />

    );

  }

 

  return (

    <div className="app-shell">

      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>

        <div className="side-brand">

          <Brand />

          <button className="mobile-close" onClick={() => setMenuOpen(false)}>

            <X size={20} />

          </button>

        </div>

 

        <div className="side-profile">

          <div className="profile-avatar">{user.name.charAt(0)}</div>

          <div>

            <b>{user.name}</b>

            <span>{user.role} Account</span>

          </div>

        </div>

 

        <small className="nav-heading">WORKSPACE</small>

 

        <nav className="side-nav">

          {navItems[user.role].map(([id, label, Icon]) => (

            <button

              key={id}

              className={page === id ? "nav-active" : ""}

              onClick={() => {

                setPage(id);

                setMenuOpen(false);

              }}

            >

              <Icon size={18} />

              {label}

            </button>

          ))}

        </nav>

 

        <div className="sidebar-bottom">

          <div className="help-box">

            <Heart size={20} />

            <b>Making a difference</b>

            <p>Every meal shared creates a better tomorrow.</p>

          </div>

          <button className="logout-btn" onClick={logout}>

            <LogOut size={17} /> Sign out

          </button>

        </div>

      </aside>

 

      <main className="main-area">

        <header className="topbar">

          <button className="mobile-menu" onClick={() => setMenuOpen(true)}>

            <Menu />

          </button>

          <span>Workspace / <b>{page.replace("-", " ")}</b></span>

          <div className="top-user">
            <div className="profile-avatar small">{user.name.charAt(0)}</div>

            <b>{user.name}</b>

          </div>

        </header>

 

        <div className="content" aria-busy={dataLoading}>
          {dataLoading && <p role="status">Loading your MealConnect data…</p>}
          {dataError && (
            <div className="panel" role="alert">
              <p>{dataError}</p>
              <button className="btn btn-outline" onClick={() => refreshRoleData(user)}>Retry</button>
            </div>
          )}

          {page === "dashboard" && (

            <Dashboard user={user} foods={foods} requests={requests} deliveries={deliveries} setPage={setPage} />

          )}

 

          {page === "add-food" && user.role === "Donor" && (

            <AddFood onAdd={addFood} user={user} />

          )}


          {page === "money-donation" && user.role === "Donor" && (
  <MoneyDonation
    donations={moneyDonations}
    summary={moneyDonationSummary}
    onDonate={addMoneyDonation}
  />
)}

          {page === "transactions" && user.role === "Admin" && (
            <AdminTransactions donations={moneyDonations} onVerify={verifyDonation} />
          )}

 

          {page === "my-donations" && user.role === "Donor" && (

            <MyDonations foods={foods} user={user} onDelete={deleteFood} loading={dataLoading} />

          )}

 

          {page === "browse-food" && user.role === "Receiver" && (

            <BrowseFood foods={foods} onRequest={createRequest} loading={dataLoading} />

          )}

 

          {page === "my-requests" && user.role === "Receiver" && (

            <MyRequests requests={requests} loading={dataLoading} />

          )}

 

          {page === "tracking" && user.role === "Receiver" && (
            <Tracking requests={requests} deliveries={deliveries} onConfirmDelivery={confirmDelivery} />

          )}
          {page === "tracking" && user.role === "Donor" && (
            <Tracking requests={requests} deliveries={deliveries} onConfirmDelivery={confirmDelivery} donorView />
          )}

 

          {page === "tasks" && user.role === "Volunteer" && (
            <VolunteerTasks deliveries={deliveries} onAccept={updateDeliveryStatus} />
          )}
          {page === "my-tasks" && user.role === "Volunteer" && (
            <MyTasks
              key={user.id}
              deliveries={deliveries}
              onUpdate={updateDeliveryStatus}
              onLocationUpdate={updateDeliveryLocation}
            />
          )}
          {page === "rewards" && (

            <Rewards
              user={user}
              requests={requests}
              deliveries={deliveries}
              rewardSummary={rewardSummary}
              rewardHistory={rewardHistory}
            />

          )}

 

          {page === "all-food" && user.role === "Admin" && (

            <MyDonations foods={foods} user={user} onDelete={deleteFood} />

          )}

 

          {page === "all-requests" && user.role === "Admin" && (

            <RequestManagement

              requests={requests}

              user={user}

              onUpdate={updateRequest}

            />

          )}

 

          {page === "users" && user.role === "Admin" && (

            <UsersPage />

          )}

 

          {page === "reports" && user.role === "Admin" && (

            <Reports foods={foods} requests={requests} />

          )}

 

          {page === "rewards-admin" && user.role === "Admin" && (

  <RewardsAdmin

    users={[...users, user]}

    requests={requests}

    foods={foods}

  />

)}

 

          {page === "smart-matching" && user.role === "Receiver" && (

  <SmartMatchingPage

    foods={foods}

    onRequest={createSmartRequest}

  />

)}

 

          {page === "requests" && user.role === "Donor" && (
            <DonorIncomingRequests
              requests={requests}
              onUpdate={updateRequest}
              deliveries={deliveries}
              volunteers={volunteers}
              onAssign={assignVolunteer}
            />
          )}
{page === "matching-admin" && user.role === "Admin" && (

  <MatchingAdminManagement

    requests={requests}

    foods={foods}

  />

)}

        </div>

      </main>

 

      {menuOpen && (

        <div className="mobile-overlay" onClick={() => setMenuOpen(false)} />

      )}

 

      {toast && <div className="toast"><CheckCircle size={17} /> {toast}</div>}

    </div>

  );

}

 

 

// BRAND COMPONENT

 

function Brand() {

  return (

    <div className="brand">

      <span className="brand-icon"><Leaf size={21} /></span>

      <span>Meal<span>Connect</span></span>

    </div>

  );

}

 

 

// LANDING PAGE

 

function Home({ onLogin, onRegister }) {

  return (

    <>

      <header className="public-nav">

        <Brand />

        <nav>

          <a href="#how">How it works</a>

          <a href="#mission">Our mission</a>

          <a href="#roles">Join us</a>

        </nav>

        <div className="nav-actions">

          <button className="btn btn-outline" onClick={onLogin}>Login</button>

          <button className="btn btn-primary" onClick={onRegister}>Get Started</button>

        </div>

      </header>

 

      <section className="hero">

        <div className="hero-copy">

          <span className="eyebrow">● FOOD SHARING. COMMUNITY CARING.</span>

          <h1>Good food deserves a <em>second chance.</em></h1>

          <p>

            Connecting food donors with people in need.

            Together, we can reduce food waste and make sure

            good food reaches the right people.

          </p>

          <div className="hero-actions">

            <button className="btn btn-primary btn-large" onClick={onRegister}>

              Start sharing <ArrowRight size={17} />

            </button>

            <button className="btn btn-outline btn-large" onClick={onLogin}>

              Explore platform

            </button>

          </div>

          <div className="hero-note">

            <Users size={20} />

            <span><b>One community.</b> A meaningful difference.</span>

          </div>

        </div>

 

        <div className="hero-image">

          <img

            src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1000"

            alt="Fresh prepared food"

          />

          <div className="image-caption">

            <HandHeart size={19} />

            <span>Share food. Spread kindness.</span>

          </div>

        </div>

      </section>

 

      <section className="impact-strip">

        <div><strong>500+</strong><span>Meals shared</span></div>

        <div><strong>120+</strong><span>Food donors</span></div>

        <div><strong>80+</strong><span>Community partners</span></div>

        <div><strong>50+</strong><span>Volunteers</span></div>

      </section>

 

      <section id="how" className="public-section">

        <div className="section-heading">

          <span className="eyebrow">HOW IT WORKS</span>

          <h2>Four steps. <em>One purpose.</em></h2>

          <p>A simple process to connect surplus food with those who need it.</p>

        </div>

 

        <div className="steps-grid">

          {[

            [Utensils, "Donate food", "Donors list their available surplus food."],

            [Search, "Discover food", "Receivers browse nearby available donations."],

            [Truck, "Arrange pickup", "Volunteers help collect and deliver food."],

            [Heart, "Make an impact", "Good food reaches people who need it."]

          ].map(([Icon, title, description], i) => (

            <div className="step-card" key={title}>

              <span className="step-number">0{i + 1}</span>

              <Icon size={27} />

              <h3>{title}</h3>

              <p>{description}</p>

            </div>

          ))}

        </div>

      </section>

 

      <section id="mission" className="mission-band">

        <div>

          <span className="eyebrow">OUR MISSION</span>

          <h2>Less waste. <em>More care.</em></h2>

        </div>

        <p>

          MealConnect brings donors, receivers and volunteers together

          through a shared mission: reducing food waste and supporting

          communities.

        </p>

        <HandHeart size={55} />

      </section>

 

      <section id="roles" className="public-section">

        <div className="section-heading">

          <span className="eyebrow">BE PART OF THE CHANGE</span>

          <h2>Everyone has a <em>role.</em></h2>

        </div>

        <div className="role-grid">

          {[

            [Utensils, "Food Donors", "Restaurants, hotels and individuals can share surplus food."],

            [Heart, "Food Receivers", "NGOs and community organisations can request food."],

            [Truck, "Volunteers", "Help collect and deliver food to the right destinations."]

          ].map(([Icon, title, desc]) => (

            <div className="role-card" key={title}>

              <Icon size={30} />

              <h3>{title}</h3>

              <p>{desc}</p>

              <button onClick={onRegister}>Join the community <ArrowRight size={15} /></button>

            </div>

          ))}

        </div>

      </section>

 

      <footer className="footer">

        <Brand />

        <span>© 2026 MealConnect. Sharing food, spreading hope.</span>

      </footer>

    </>

  );

}

 

 

// LOGIN AND REGISTER

 

function Auth({ mode, onLogin, onRegister, onSwitch, onHome, notify, toast }) {

  const [form, setForm] = useState({

    name: "",

    username: "",

    email: "",

    password: "",

    role: "Donor",

  });

 

  const change = (e) =>

    setForm({ ...form, [e.target.name]: e.target.value });

 

  const submit = (e) => {

    e.preventDefault();

 

    if (!form.email.trim() || !form.password) {

      notify("Please fill all required fields.");

      return;

    }

 

    if (mode === "login") {

      onLogin(form.email.trim(), form.password);

    } else {

      if (!form.name.trim() || !form.username.trim()) {

        notify("Please enter your full name and username.");

        return;

      }

      onRegister(form);

    }

  };

 

  return (

    <div className="auth-page">

      <div className="auth-brand"><button onClick={onHome}><Brand /></button></div>

      <div className="auth-card">

        <div className="auth-icon"><Leaf size={27} /></div>

        <span className="eyebrow">WELCOME TO MEALCONNECT</span>

        <h1>{mode === "login" ? "Welcome back!" : "Join our community"}</h1>

        <p>

          {mode === "login"

            ? "Sign in to continue your food-sharing journey."

            : "Create an account and become part of the change."}

        </p>

 

        <form onSubmit={submit}>

          {mode === "register" && (

            <>

              <label>

                Full name

                <input

                  name="name"

                  value={form.name}

                  onChange={change}

                  placeholder="Enter your full name"

                  required

                />

              </label>

 

              <label>

                Username

                <input

                  name="username"

                  value={form.username}

                  onChange={change}

                  placeholder="Choose a username"

                  required

                />

              </label>

            </>

          )}

 

          <label>

            Email address

            <input

              name="email"

              type="email"

              value={form.email}

              onChange={change}

              placeholder="Enter your email"

              required

            />

          </label>

 

          <label>

            Password

            <input

              name="password"

              type="password"

              value={form.password}

              onChange={change}

              placeholder="Enter password"

              required

            />

          </label>

 

          {mode === "register" && (

            <label>

              Select your role

              <select name="role" value={form.role} onChange={change}>

                <option value="Donor">Donor</option>

                <option value="Receiver">Receiver</option>

                <option value="Volunteer">Volunteer</option>

              </select>

            </label>

          )}

 

          <button className="btn btn-primary btn-full" type="submit">

            {mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={16} />

          </button>

        </form>

 

        <p className="auth-switch">

          {mode === "login" ? "New to MealConnect?" : "Already have an account?"}

          <button type="button" onClick={onSwitch}>

            {mode === "login" ? " Create account" : " Sign in"}

          </button>

        </p>

      </div>

      {toast && <div className="toast">{toast}</div>}

    </div>

  );

}

 

 

// PAGE HEADING

 

function Heading({ title, subtitle, action }) {

  return (

    <div className="page-heading">

      <div>

        <span className="eyebrow">MEALCONNECT WORKSPACE</span>

        <h1>{title}</h1>

        <p>{subtitle}</p>

      </div>

      {action}

    </div>

  );

}

 

 

// STATISTICS CARD

 

function StatCard({ icon: Icon, label, value, description }) {

  return (

    <div className="stat-card">

      <div className="stat-icon"><Icon size={20} /></div>

      <span>{label}</span>

      <h2>{value}</h2>

      <small>{description}</small>

    </div>

  );

}

 

 

// DASHBOARD

 

function Dashboard({ user, foods, requests, deliveries, setPage }) {

  const donorRequests = requests;

  const myRequests = requests;

  const stats = {

    Donor: [

      [Utensils, "Food listings", foods.length],

      [ClipboardList, "Requests received", donorRequests.length],

      [CheckCircle, "Completed", donorRequests.filter(r => r.status === "Completed").length],

      [Heart, "Meals listed", foods.reduce((a, f) => a + f.servings, 0)]

    ],

    Receiver: [

      [Utensils, "Available food", foods.filter(f => f.status === "Available" && f.servings > 0).length],

      [ClipboardList, "My requests", myRequests.length],

      [CheckCircle, "Completed", myRequests.filter(r => r.status === "Completed").length],

      [Heart, "Meals requested", myRequests.reduce((a, r) => a + r.quantity, 0)]

    ],

    Volunteer: [
      [Truck, "Assigned tasks", deliveries.filter(d => !["DELIVERED", "CANCELLED"].includes(d.apiStatus)).length],
      [CheckCircle, "Completed", deliveries.filter(d => d.apiStatus === "DELIVERED").length],
      [Clock, "Pending", deliveries.filter(d => ["ASSIGNED", "ACCEPTED", "PICKED_UP"].includes(d.apiStatus)).length],
      [Heart, "Community impact", deliveries.filter(d => d.apiStatus === "DELIVERED").reduce((a, d) => a + d.quantity, 0)]
    ],
    Admin: [

      [Utensils, "Food listings", foods.length],

      [ClipboardList, "Total requests", requests.length],

      [Users, "Registered users", users.length],

      [CheckCircle, "Completed", requests.filter(r => r.status === "Completed").length]

    ]

  };

 

  const descriptions = {

    Donor: ["Your published listings", "Requests for your food", "Successfully fulfilled", "Available meal quantity"],

    Receiver: ["Current available listings", "Your submitted requests", "Successfully received", "Total quantity requested"],

    Volunteer: ["Your delivery assignments", "Completed deliveries", "Tasks in progress", "Meals delivered"],

    Admin: ["Across the platform", "Across all users", "Demo user accounts", "Fulfilled requests"]

  };

 

  return (

    <>

      <Heading

        title={`Welcome, ${user.name.split(" ")[0]}!`}

        subtitle="Here's what's happening in your MealConnect workspace today."

      />

 

      <div className="stats-grid">

        {stats[user.role].map(([Icon, label, value], i) => (

          <StatCard key={label} icon={Icon} label={label} value={value} description={descriptions[user.role][i]} />

        ))}

      </div>

 

      <div className="dashboard-grid">

        <section className="panel">

          <div className="panel-heading">

            <div>

              <h3>Recent activity</h3>

              <p>Your latest platform updates</p>

            </div>

            <Clock size={19} />

          </div>

 

          {requests.slice(0, 5).map(r => (

            <div className="activity-row" key={r.id}>

              <span className="activity-icon"><Utensils size={17} /></span>

              <div>

                <b>{r.foodName}</b>

                <small>{r.receiver} · {r.quantity} meals</small>

              </div>

              <Status value={r.status} />

            </div>

          ))}

 

          {requests.length === 0 && <p>No recent activities.</p>}

        </section>

 

        <section className="panel impact-panel">

          <HandHeart size={25} />

          <h3>Your community impact</h3>

          <div className="impact-number">

            {requests.filter(r => r.status === "Completed").reduce((a, r) => a + r.quantity, 0)}

          </div>

          <p>Meals marked as successfully delivered across the platform.</p>

          <div className="progress">

            <span style={{ width: `${Math.min(100, requests.filter(r => r.status === "Completed").length * 10)}%` }} />

          </div>

          <button className="text-action" onClick={() => setPage("rewards")}>

            View your impact <ArrowRight size={15} />

          </button>

        </section>

      </div>

 

      <section className="quick-section">

        <h3>Quick actions</h3>

        <div className="quick-grid">

          {(user.role === "Donor"

            ? [["add-food", "Donate surplus food", Plus], ["my-donations", "View donations", Package], ["requests", "Manage requests", ClipboardList]]

            : user.role === "Receiver"

            ? [["browse-food", "Find available food", Search], ["my-requests", "View my requests", ClipboardList], ["tracking", "Track deliveries", Truck]]

            : user.role === "Volunteer"

            ? [["tasks", "Find delivery tasks", Search], ["my-tasks", "My deliveries", Truck], ["rewards", "View impact", Award]]

            : [["all-food", "Manage food", Utensils], ["all-requests", "Manage requests", ClipboardList], ["reports", "View reports", TrendingUp]]

          ).map(([id, label, Icon]) => (

            <button className="quick-card" key={id} onClick={() => setPage(id)}>

              <Icon size={19} /><b>{label}</b><ArrowRight size={15} />

            </button>

          ))}

        </div>

      </section>

    </>

  );

}

 

 

// STATUS LABEL

 

function Status({ value }) {

  return (

    <span className={`status status-${value.toLowerCase().replaceAll(" ", "-")}`}>

      {value}

    </span>

  );

}

 

 

// ADD FOOD FORM

 

function AddFood({ onAdd, user }) {
  const [form, setForm] = useState({
    name: "",
    category: "Meals",
    quantity: "",
    unit: "Kg",
    servings: "",
    location: "",
    city: "",
    state: "",
    pincode: "",
    preparedAt: "",
    expiry: "",
    image: null,
    description: "",
  });

  const change = (event) => {
    const { name, value, files } = event.target;
    setForm((current) => ({
      ...current,
      [name]: files ? files[0] || null : value,
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.quantity || !form.servings ||
        !form.location.trim() || !form.city.trim() || !form.state.trim() ||
        !form.pincode.trim() || !form.preparedAt || !form.expiry) return;

    onAdd({ ...form, quantity: Number(form.quantity), servings: Number(form.servings) });
  };

  return (
    <>
      <Heading title="Donate surplus food" subtitle="Share your available food with someone who needs it." />
      <div className="form-panel">
        <h3>Food donation details</h3>
        <p>Provide accurate information to help receivers find your donation.</p>
        <form className="form-grid" onSubmit={submit}>
          <label>Food name<input name="name" value={form.name} onChange={change} placeholder="Example: Vegetable meals" required /></label>
          <label>Food category
            <select name="category" value={form.category} onChange={change}>
              <option>Meals</option><option>Rice</option><option>Bakery</option><option>Fruits</option><option>Vegetables</option><option>Other</option>
            </select>
          </label>
          <label>Quantity<input type="number" min="0.01" step="0.01" name="quantity" value={form.quantity} onChange={change} placeholder="Enter physical quantity" required /></label>
          <label>Unit
            <select name="unit" value={form.unit} onChange={change}>
              <option>Kg</option><option>Meals</option><option>Packets</option><option>Boxes</option>
            </select>
          </label>
          <label>Available servings<input type="number" min="1" step="1" name="servings" value={form.servings} onChange={change} placeholder="Number of servings" required /></label>
          <label>Pickup address<input name="location" value={form.location} onChange={change} placeholder="Street address or pickup details" required /></label>
          <label>City<input name="city" value={form.city} onChange={change} placeholder="City" required /></label>
          <label>State<input name="state" value={form.state} onChange={change} placeholder="State" required /></label>
          <label>PIN code<input name="pincode" value={form.pincode} onChange={change} placeholder="PIN code" required /></label>
          <label>Prepared at<input type="datetime-local" name="preparedAt" value={form.preparedAt} onChange={change} required /></label>
          <label>Expiry time<input type="datetime-local" name="expiry" value={form.expiry} onChange={change} required /></label>
          <label>Donor<input value={user.name} readOnly /></label>
          <label>Contact number<input value={user.phone || "Add a phone number in your profile"} readOnly /></label>
          <label className="full-width">Food image (optional)<input type="file" name="image" accept="image/*" onChange={change} /></label>
          <label className="full-width">Food description<textarea name="description" value={form.description} onChange={change} placeholder="Describe the food and its condition..." /></label>
          <div className="form-actions full-width">
            <button type="submit" className="btn btn-primary"><Plus size={17} /> Publish donation</button>
          </div>
        </form>
      </div>
    </>
  );
}

// FOOD CARD

 

function FoodCard({ food, onRequest }) {

  const [quantity, setQuantity] = useState(1);

 

  return (

    <article className="food-card">

      <div className="food-image">

        <img src={food.image} alt={food.name} />

        <span className="food-category">{food.category}</span>

        <span className="food-available">● Available</span>

      </div>

 

      <div className="food-body">

        <div className="food-title-row">

          <h3>{food.name}</h3>

          <b>{food.servings} <small>servings</small></b>
          <small>{food.quantity} {food.unit}</small>

        </div>

 

        <p>{food.description}</p>

 

        <div className="food-meta">

          <span><MapPin size={14} /> {food.location}</span>

          <span><User size={14} /> {food.donor}</span>

          <span><Clock size={14} /> {food.expiry}</span>

        </div>

 

        {onRequest && (

          <div className="request-controls">

            <label>Servings requested

              <input type="number" min="1" max={food.servings} value={quantity} onChange={e => setQuantity(Number(e.target.value))} />

            </label>

            <button className="btn btn-primary" disabled={food.servings < 1 || quantity < 1 || quantity > food.servings} onClick={() => onRequest(food, quantity)}>

              Request food <ArrowRight size={14} />

            </button>

          </div>

        )}

      </div>

    </article>

  );

}

 

 

// BROWSE FOOD

 

function BrowseFood({ foods, onRequest, loading }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = foods.filter((food) => {
    const categoryMatches = category === "All" ||
      food.category === category ||
      (category === "Rice" && food.category === "Meals" && food.name.toLowerCase().includes("rice"));
    const searchMatches = `${food.name} ${food.description} ${food.location} ${food.donor}`
      .toLowerCase()
      .includes(search.toLowerCase());

    return food.servings > 0 && food.status === "Available" && categoryMatches && searchMatches;
  });

  return (
    <>
      <Heading title="Discover available food" subtitle="Browse donations shared by restaurants and food donors." />
      <div className="filter-bar">
        <div className="search-box">
          <Search size={17} />
          <input
            placeholder="Search food or location..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          {["All", "Meals", "Rice", "Bakery", "Fruits", "Vegetables", "Other"].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <span>{filtered.length} listings found</span>
      </div>
      <div className="food-grid">
        {filtered.map((food) => (
          <FoodCard key={food.id} food={food} onRequest={onRequest} />
        ))}
        {loading && <p role="status">Loading available food…</p>}
        {!loading && filtered.length === 0 && (
          <Empty title="No food found" message="Try another search or category." />
        )}
      </div>
    </>
  );
}

// DONATIONS LIST

 

function MyDonations({ foods, user, onDelete, loading }) {

  const ownFoods = foods;

 

  return (

    <>

      <Heading title={user.role === "Admin" ? "All food listings" : "My donations"} subtitle="Manage the food listings published on MealConnect." />

 

      <div className="table-panel">

        <table>

          <thead><tr><th>Food</th><th>Quantity</th><th>Location</th><th>Expiry</th><th>Status</th><th>Action</th></tr></thead>

          <tbody>

            {ownFoods.map(f => (

              <tr key={f.id}>

                <td><b>{f.name}</b><small>{f.donor}</small></td>

                <td>{f.quantity} {f.unit}<small>{f.servings} servings</small></td>

                <td>{f.location}</td>

                <td>{f.expiry}</td>

                <td><Status value={f.status} /></td>

                <td><button className="delete-btn" onClick={() => onDelete(f.id)}><Trash2 size={15} /> Remove</button></td>

              </tr>

            ))}

          </tbody>

        </table>

        {loading && <p role="status">Loading your food listings…</p>}
        {!loading && ownFoods.length === 0 && <Empty title="No donations yet" message="Your published donations will appear here." />}

      </div>

    </>

  );

}

 

 

// REQUEST MANAGEMENT

 

function RequestManagement({ requests, user, onUpdate }) {

  const visible = user.role === "Admin"

    ? requests

    : requests;

 

  return (

    <>

      <Heading title={user.role === "Admin" ? "All food requests" : "Donation requests"} subtitle="Review and manage food requests submitted by receivers." />

 

      <div className="table-panel">

        <table>

          <thead><tr><th>Food</th><th>Receiver</th><th>Quantity</th><th>Location</th><th>Volunteer</th><th>Status</th><th>Action</th></tr></thead>

          <tbody>

            {visible.map(r => (

              <tr key={r.id}>

                <td><b>{r.foodName}</b><small>{r.date}</small></td>

                <td>{r.receiver}</td>

                <td>{r.quantity}</td>

                <td>{r.location}</td>

                <td>{r.volunteer}</td>

                <td><Status value={r.status} /></td>

                <td>

                  {r.status === "Pending" ? (

                    <div className="action-pair">

                      <button className="approve-btn" onClick={() => onUpdate(r.id, "Accepted")}>Accept</button>

                      <button className="reject-btn" onClick={() => onUpdate(r.id, "Rejected")}>Reject</button>

                    </div>

                  ) : <span>—</span>}

                </td>

              </tr>

            ))}

          </tbody>

        </table>

        {visible.length === 0 && <Empty title="No requests yet" message="New requests will appear here." />}

      </div>

    </>

  );

}

 

 

// MY REQUESTS

 

function MyRequests({ requests, loading }) {

  const mine = requests;

 

  return (

    <>

      <Heading title="My food requests" subtitle="View the status of the food you have requested." />

      <div className="table-panel">

        <table>

          <thead><tr><th>Food</th><th>Quantity</th><th>Location</th><th>Date</th><th>Volunteer</th><th>Status</th></tr></thead>

          <tbody>

            {mine.map(r => (

              <tr key={r.id}>

                <td><b>{r.foodName}</b></td><td>{r.quantity}</td><td>{r.location}</td><td>{r.date}</td><td>{r.volunteer}</td><td><Status value={r.status} /></td>

              </tr>

            ))}

          </tbody>

        </table>

        {loading && <p role="status">Loading your requests…</p>}
        {!loading && mine.length === 0 && <Empty title="No requests submitted" message="Browse available food to submit a request." />}

      </div>

    </>

  );

}

 

 

// TRACKING

 

 

function ReceiverLiveLocation({ deliveryId, destinationAddress = "", destination = "" }) {
  const [location, setLocation] = useState(null);
  const [message, setMessage] = useState("Checking for a shared volunteer location…");

  useEffect(() => {
    let active = true;
    const loadLocation = async () => {
      try {
        const result = await apiRequest("deliveries/" + deliveryId + "/live-location/");
        if (active) {
          setLocation(result.location);
          setMessage("");
        }
      } catch {
        if (active) {
          setLocation(null);
          setMessage("The volunteer has not shared a live location yet.");
        }
      }
    };

    loadLocation();
    const interval = window.setInterval(loadLocation, 15000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [deliveryId]);

  if (!location) return <p role="status">{message}</p>;

  return (
    <div className="live-location-panel">
      <h4><MapPin size={17} /> Volunteer live location</h4>
      <p>Latitude: {location.latitude}</p>
      <p>Longitude: {location.longitude}</p>
      <p>Last updated: {new Date(location.updated_at).toLocaleTimeString()}</p>
      <a
        href={"https://www.google.com/maps?q=" + location.latitude + "," + location.longitude}
        target="_blank"
        rel="noreferrer"
      >
        View on map
      </a>
      {(destinationAddress || destination) && (
        <a
          href={`https://www.google.com/maps/dir/?api=1&origin=${location.latitude},${location.longitude}&destination=${encodeURIComponent([destinationAddress, destination].filter(Boolean).join(", "))}`}
          target="_blank"
          rel="noreferrer"
        >
          View route to receiver
        </a>
      )}
    </div>
  );
}


function Tracking({ requests, deliveries, onConfirmDelivery, donorView = false }) {
  const stages = ["Pending", "Accepted", "Assigned", "Picked Up", "In Transit", "Completed"];

  const getStageIndex = (request, delivery) => {
    if (request.status === "Rejected" || request.status === "Cancelled") return -1;
    if (!delivery) return request.status === "Accepted" ? 1 : 0;
    if (delivery.apiStatus === "ASSIGNED") return 2;
    if (delivery.apiStatus === "ACCEPTED") return 2;
    if (delivery.apiStatus === "PICKED_UP") return 3;
    if (delivery.apiStatus === "IN_TRANSIT") return 4;
    if (delivery.apiStatus === "DELIVERED") return 5;
    return request.status === "Accepted" ? 1 : 0;
  };

  return (
    <>
      <Heading title={donorView ? "Live donation tracking" : "Delivery tracking"} subtitle="Follow delivery progress and the volunteer's latest shared location." />
      <div className="tracking-list">
        {requests.map((request) => {
          const delivery = deliveries.find((item) => item.foodRequestId === request.id);
          const stageIndex = getStageIndex(request, delivery);
          const terminalStatus = ["Rejected", "Cancelled"].includes(request.status);

          return (
            <div className="panel" key={request.id}>
              <div className="panel-heading">
                <div>
                  <h3>{request.foodName}</h3>
                  <p>Request #{request.id} · {request.quantity} servings</p>
                </div>
                <Status value={delivery?.status || request.status} />
              </div>

              {terminalStatus ? (
                <p className="request-status-note">This request is {request.status.toLowerCase()}.</p>
              ) : (
                <div className="timeline tracking-timeline">
                  {stages.map((stage, index) => (
                    <div className={"timeline-step " + (stageIndex >= index ? "done" : "")} key={stage}>
                      <span>{stageIndex >= index ? <CheckCircle size={14} /> : index + 1}</span>
                      <small>{stage}</small>
                    </div>
                  ))}
                </div>
              )}

              <div className="tracking-bottom">
                <span><Truck size={15} /> Volunteer: {delivery?.volunteer || "Not assigned"}{delivery?.volunteerPhone ? ` · ${delivery.volunteerPhone}` : ""}</span>
                <span><MapPin size={15} /> {request.location}</span>
                {delivery?.destinationAddress && <span><MapPin size={15} /> Destination: {delivery.destinationAddress}{delivery.destination ? `, ${delivery.destination}` : ""}</span>}
              </div>

              {delivery && ["ASSIGNED", "ACCEPTED", "PICKED_UP", "IN_TRANSIT"].includes(delivery.apiStatus) && (
                <ReceiverLiveLocation deliveryId={delivery.id} destinationAddress={delivery.destinationAddress} destination={delivery.destination} />
              )}

              {delivery?.apiStatus === "IN_TRANSIT" && !donorView && (
                <DeliveryQrScanner onScan={onConfirmDelivery} />
              )}
            </div>
          );
        })}
        {requests.length === 0 && (
            <Empty title="Nothing to track" message={donorView ? "Deliveries for your accepted donations will appear here." : "Your food requests will appear here."} />
        )}
      </div>
    </>
  );
}

// VOLUNTEER TASKS

 

function VolunteerTasks({ deliveries, onAccept }) {
  const available = deliveries.filter((delivery) => delivery.apiStatus === "ASSIGNED");

  return (
    <>
      <Heading title="Assigned delivery tasks" subtitle="Accept a delivery assigned to you by a donor." />
      <div className="task-grid">
        {available.map((delivery) => (
          <div className="task-card" key={delivery.id}>
            <Status value={delivery.status} />
            <h3>{delivery.foodName}</h3>
            <div className="task-info">
              <span><MapPin size={15} /> {delivery.location || "Pickup location provided by donor"}</span>
              <span><Users size={15} /> {delivery.quantity} servings</span>
              <span><User size={15} /> Receiver: {delivery.receiver}</span>
            </div>
            <button className="btn btn-primary btn-full" onClick={() => onAccept(delivery.id, "Accepted")}>
              Accept delivery
            </button>
          </div>
        ))}
        {available.length === 0 && (
          <Empty title="No assigned tasks to accept" message="New assignments from donors will appear here." />
        )}
      </div>
    </>
  );
}


// VOLUNTEER DELIVERIES

function MyTasks({ deliveries, onUpdate, onLocationUpdate }) {
  const [locationState, setLocationState] = useState({});
  const locationUpdateRef = useRef(onLocationUpdate);
  const lastLocationSentRef = useRef({});
  useEffect(() => { locationUpdateRef.current = onLocationUpdate; }, [onLocationUpdate]);

  const activeDeliveryIds = deliveries.filter((delivery) => ["ACCEPTED", "PICKED_UP", "IN_TRANSIT"].includes(delivery.apiStatus)).map((delivery) => delivery.id);
  const activeDeliveryKey = activeDeliveryIds.join(",");
  useEffect(() => {
    const currentDeliveryIds = activeDeliveryKey ? activeDeliveryKey.split(",") : [];
    if (currentDeliveryIds.length === 0) return undefined;
    if (!navigator.geolocation) {
      currentDeliveryIds.forEach((deliveryId) => setLocationState((old) => ({
        ...old,
        [deliveryId]: "Live location is not supported by this browser.",
      })));
      return undefined;
    }
    const watchers = currentDeliveryIds.map((deliveryId) => {
      setLocationState((old) => ({ ...old, [deliveryId]: "Requesting location permission…" }));
      return navigator.geolocation.watchPosition(
        ({ coords }) => {
          if (Date.now() - (lastLocationSentRef.current[deliveryId] || 0) < 15000) return;
          lastLocationSentRef.current[deliveryId] = Date.now();
          setLocationState((old) => ({ ...old, [deliveryId]: "Sharing live location" }));
          Promise.resolve(locationUpdateRef.current(deliveryId, coords.latitude, coords.longitude)).then((saved) => {
            if (!saved) setLocationState((old) => ({ ...old, [deliveryId]: "Location update failed. Check your connection and try again." }));
          });
        },
        (error) => {
          const message = error.code === error.PERMISSION_DENIED
            ? "Location permission denied. Enable it in your browser to share live location."
            : error.code === error.TIMEOUT
              ? "Location request timed out. Retrying while delivery remains active."
              : "Current location is unavailable. Retrying while delivery remains active.";
          setLocationState((old) => ({ ...old, [deliveryId]: message }));
        },
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
      );
    });
    return () => watchers.forEach((watchId) => navigator.geolocation.clearWatch(watchId));
  }, [activeDeliveryKey]);

  const shareLocation = (deliveryId) => {
    if (!navigator.geolocation) {
      alert("Location is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        Promise.resolve(onLocationUpdate(
          deliveryId,
          position.coords.latitude,
          position.coords.longitude
        )).then((saved) => setLocationState((old) => ({
          ...old,
          [deliveryId]: saved ? "Current location shared." : "Location update failed. Check your connection and try again.",
        })));
      },
      (error) => setLocationState((old) => ({ ...old, [deliveryId]: error.code === error.PERMISSION_DENIED ? "Location permission denied." : error.code === error.TIMEOUT ? "Location request timed out." : "Location is unavailable." })),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <>
      <Heading title="My deliveries" subtitle="Manage assigned deliveries and view completed delivery history." />
      <div className="task-grid">
        {deliveries.map((delivery) => (
          <div className="task-card" key={delivery.id}>
            <Status value={delivery.status} />
            <h3>{delivery.foodName}</h3>
            <div className="task-info">
              <span><MapPin size={15} /> {delivery.location || "Pickup location provided by donor"}</span>
              <span><Users size={15} /> {delivery.quantity} servings</span>
              <span><User size={15} /> Receiver: {delivery.receiver}</span>
            </div>
            {delivery.apiStatus === "ACCEPTED" && (
              <button className="btn btn-primary btn-full" onClick={() => onUpdate(delivery.id, "Picked Up")}>
                Mark food picked up
              </button>
            )}
            {delivery.apiStatus === "PICKED_UP" && (
              <button className="btn btn-primary btn-full" onClick={() => onUpdate(delivery.id, "In Transit")}>
                Start delivery
              </button>
            )}
            {delivery.apiStatus === "IN_TRANSIT" && (
              <>
                <p role="status">In transit. Show the receiver this QR code to confirm delivery.</p>
                <VolunteerDeliveryQr deliveryId={delivery.id} />
              </>
            )}
            {["ACCEPTED", "PICKED_UP", "IN_TRANSIT"].includes(delivery.apiStatus) && (
              <>
                <button className="btn btn-outline btn-full" type="button" onClick={() => shareLocation(delivery.id)}>
                  <MapPin size={16} /> Share Current Location
                </button>
                {delivery.liveLocation && (
                  <p className="location-update-note">
                    <CheckCircle size={15} /> Live location is available to the receiver.
                  </p>
                )}
              </>
            )}
            {delivery.apiStatus === "DELIVERED" && (
              <p>Delivery completed {delivery.deliveredTime && "on " + new Date(delivery.deliveredTime).toLocaleString()}.</p>
            )}
          </div>
        ))}
        {deliveries.length === 0 && (
          <Empty title="No deliveries assigned" message="Donors will assign delivery tasks to you here." />
        )}
      </div>
    </>
  );
}

// REWARDS

 

// REWARDS DASHBOARD

 

function Rewards({ user, requests, deliveries, rewardSummary, rewardHistory }) {
  const completedRequests = requests.filter((request) => request.status === "Completed");
  const completedDeliveries = deliveries.filter((delivery) => delivery.apiStatus === "DELIVERED");
  const completedActivities = user.role === "Donor" ? rewardHistory.length :
    user.role === "Receiver" ? completedRequests.length : completedDeliveries.length;
  const meals = user.role === "Receiver"
    ? completedRequests.reduce((total, request) => total + request.quantity, 0)
    : completedDeliveries.reduce((total, delivery) => total + delivery.quantity, 0);
  const points = user.role === "Donor" ? Number(rewardSummary?.total_points || 0) : 0;
  const level = points >= 5000 ? "Platinum" : points >= 2000 ? "Gold" : points >= 500 ? "Silver" : "Starter";

  const achievements = [
    { title: "First Contribution", description: "Complete your first activity.", unlocked: completedActivities >= 1, icon: "🌱" },
    { title: "Community Supporter", description: "Contribute 50 meals.", unlocked: meals >= 50, icon: "🤝" },
    { title: "Food Hero", description: "Contribute 100 meals.", unlocked: meals >= 100, icon: "🏅" },
    { title: "Impact Champion", description: "Contribute 500 meals.", unlocked: meals >= 500, icon: "🏆" },
    { title: "Consistency Star", description: "Complete 10 activities.", unlocked: completedActivities >= 10, icon: "⭐" },
  ];

  const history = user.role === "Donor"
    ? rewardHistory.map((item) => ({
        id: item.id,
        name: item.food_name || item.description,
        detail: new Date(item.created_at).toLocaleDateString(),
        points: item.points,
      }))
    : user.role === "Receiver"
      ? completedRequests.map((item) => ({
          id: item.id,
          name: item.foodName,
          detail: item.quantity + " servings · " + item.date,
          points: null,
        }))
      : completedDeliveries.map((item) => ({
          id: item.id,
          name: item.foodName,
          detail: item.quantity + " servings delivered",
          points: null,
        }));

  return (
    <>
      <Heading title="Rewards & Recognition" subtitle="Your contribution history and community impact from completed API records." />
      <div className="reward-hero">
        <div>
          <span className="eyebrow">{user.role === "Donor" ? "BACKEND REWARD POINTS" : "COMPLETED ACTIVITIES"}</span>
          <div className="points-number">
            {user.role === "Donor" ? points : completedActivities}
            <span>{user.role === "Donor" ? " PTS" : " activities"}</span>
          </div>
          <p>{user.role === "Donor" && rewardSummary?.certificate_eligible
            ? "You are eligible for a contribution certificate."
            : user.role === "Donor"
              ? "Points are loaded from your verified backend reward history."
              : "Impact is calculated from your completed food requests or deliveries."}</p>
        </div>
        <Award size={75} />
      </div>

      <div className="stats-grid">
        <StatCard icon={CheckCircle} label="Completed activities" value={completedActivities} description="Loaded from backend history" />
        <StatCard icon={Heart} label="Meals impacted" value={meals} description="Servings in completed requests or deliveries" />
        <StatCard icon={Award} label="Your level" value={user.role === "Donor" ? level : "Impact contributor"} description={user.role === "Donor" ? "Based on backend reward points" : "Based on completed activity"} />
        <StatCard icon={TrendingUp} label="Reward points" value={user.role === "Donor" ? points : "Not tracked"} description={user.role === "Donor" ? "From donor reward summary" : "No points endpoint exists for this role"} />
      </div>

      <section className="panel reward-section">
        <div className="panel-heading">
          <div><h3>Achievements & Badges</h3><p>Milestones calculated from completed backend activity</p></div>
          <Award size={22} />
        </div>
        <div className="achievement-grid">
          {achievements.map((item) => (
            <div className={"achievement-card " + (item.unlocked ? "unlocked" : "locked")} key={item.title}>
              <span className="achievement-icon">{item.icon}</span>
              <h4>{item.title}</h4>
              <p>{item.description}</p>
              <span>{item.unlocked ? "✓ Unlocked" : "Not unlocked yet"}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel reward-section">
        <h3>Contribution History</h3>
        {history.map((item) => (
          <div className="activity-row" key={item.id}>
            <span className="activity-icon"><CheckCircle size={17} /></span>
            <div><b>{item.name}</b><small>{item.detail}</small></div>
            {item.points !== null && <strong>+{item.points} PTS</strong>}
          </div>
        ))}
        {history.length === 0 && (
          <Empty title="No completed activities" message="Completed requests, deliveries, and reward transactions will appear here." />
        )}
      </section>

      {user.role === "Donor" && rewardSummary && (
        <p className="reward-disclaimer">
          {rewardSummary.certificate_eligible
            ? "Your account meets the backend certificate eligibility threshold."
            : "Backend rewards are not redeemable for cash or physical goods."}
        </p>
      )}
    </>
  );
}

// ADMIN REWARDS MANAGEMENT

 

function RewardsAdmin({ users, requests, foods }) {

  const donors = getRewardLeaderboard(

    users, requests, foods, "Donor"

  );

 

  const volunteers = getRewardLeaderboard(

    users, requests, foods, "Volunteer"

  );

 

  const totalPoints = [...donors, ...volunteers].reduce(

    (total, person) => total + person.points,

    0

  );

 

  const completedActivities = requests.filter(

    (request) => request.status === "Completed"

  ).length;

 

  return (

    <>

      <Heading

        title="Rewards Management"

        subtitle="Monitor donor and volunteer recognition across MealConnect."

      />

 

      <div className="stats-grid">

        <StatCard

          icon={Award}

          label="Total points"

          value={totalPoints}

          description="Across donors and volunteers"

        />

 

        <StatCard

          icon={Users}

          label="Recognised users"

          value={[...donors, ...volunteers].filter(

            (person) => person.points > 0

          ).length}

          description="Users with earned points"

        />

 

        <StatCard

          icon={CheckCircle}

          label="Completed activities"

          value={completedActivities}

          description="Verified completed requests"

        />

 

        <StatCard

          icon={Heart}

          label="Meals contributed"

          value={[...donors].reduce(

            (total, person) => total + person.meals,

            0

          )}

          description="Donor contribution total"

        />

      </div>

 

      <section className="panel reward-section">

        <h3>Donor Leaderboard</h3>

 

        {donors.map((person, index) => (

          <div className="leaderboard-row" key={person.id || person.name}>

            <strong>#{index + 1}</strong>

            <div className="leaderboard-avatar">

              {person.name.charAt(0)}

            </div>

            <div className="leaderboard-person">

              <b>{person.name}</b>

              <small>{person.meals} meals contributed</small>

            </div>

            <strong>{person.points} PTS</strong>

          </div>

        ))}

      </section>

 

      <section className="panel reward-section">

        <h3>Volunteer Leaderboard</h3>

 

        {volunteers.map((person, index) => (

          <div className="leaderboard-row" key={person.id || person.name}>

            <strong>#{index + 1}</strong>

            <div className="leaderboard-avatar">

              {person.name.charAt(0)}

            </div>

            <div className="leaderboard-person">

              <b>{person.name}</b>

              <small>{person.completed.length} deliveries completed</small>

            </div>

            <strong>{person.points} PTS</strong>

          </div>

        ))}

      </section>

 

      <section className="panel reward-section">

        <h3>Achievement Rules</h3>

        <p>These are the current automatic achievement milestones.</p>

 

        <div className="achievement-grid">

          <div className="achievement-card unlocked">

            <span className="achievement-icon">🌱</span>

            <h4>First Contribution</h4>

            <p>1 completed activity</p>

          </div>

 

          <div className="achievement-card unlocked">

            <span className="achievement-icon">🤝</span>

            <h4>Community Supporter</h4>

            <p>50 meals contributed</p>

          </div>

 

          <div className="achievement-card unlocked">

            <span className="achievement-icon">🏅</span>

            <h4>Food Hero</h4>

            <p>100 meals contributed</p>

          </div>

 

          <div className="achievement-card unlocked">

            <span className="achievement-icon">🏆</span>

            <h4>Impact Champion</h4>

            <p>500 meals contributed</p>

          </div>

        </div>

      </section>

    </>

  );

}

 

// USERS

 

function UsersPage() {

  return (

    <>

      <Heading title="Platform users" subtitle="View the sample accounts available in this demonstration." />

      <div className="table-panel">

        <table>

          <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Account</th></tr></thead>

          <tbody>

            {users.map(u => (

              <tr key={u.id}>

                <td><b>{u.name}</b></td>

                <td>{u.email}</td>

                <td>{u.role}</td>

                <td><Status value="Active" /></td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </>

  );

}

 

 

// ADMIN REPORTS

 

function Reports({ foods, requests }) {

  const totalMeals = foods.reduce((a, f) => a + f.quantity, 0);

  const completed = requests.filter(r => r.status === "Completed");

  const delivered = completed.reduce((a, r) => a + r.quantity, 0);

 

  return (

    <>

      <Heading title="Impact reports" subtitle="Monitor the food-sharing activity across the platform." />

 

      <div className="stats-grid">

        <StatCard icon={Utensils} label="Food listings" value={foods.length} description="Published listings" />

        <StatCard icon={Heart} label="Available quantity" value={totalMeals} description="Current listed quantity" />

        <StatCard icon={ClipboardList} label="Total requests" value={requests.length} description="All submitted requests" />

        <StatCard icon={CheckCircle} label="Meals delivered" value={delivered} description="Completed requests" />

      </div>

 

      <section className="panel">

        <h3>Request status overview</h3>

        {["Pending", "Accepted", "Assigned", "Picked Up", "Completed", "Rejected"].map(status => (

          <div className="report-row" key={status}>

            <span>{status}</span>

            <b>{requests.filter(r => r.status === status).length}</b>

          </div>

        ))}

      </section>

    </>

  );

}

 

 

// EMPTY STATE

 

function Empty({ title, message }) {

  return (

    <div className="empty-state">

      <Package size={30} />

      <h3>{title}</h3>

      <p>{message}</p>

    </div>

  );

}



// MONEY DONATION

function AdminTransactions({ donations, onVerify }) {
  return (
    <>
      <Heading title="Transaction verification" subtitle="Review donation records and save an administrator verification decision." />
      <section className="panel">
        {donations.length === 0 ? (
          <Empty title="No transaction records" message="Donation records will appear here when submitted." />
        ) : donations.map((donation) => (
          <div className="activity-row" key={donation.id}>
            <div>
              <b>₹{donation.amount.toLocaleString("en-IN")}</b>
              <small>Donation #{donation.id} · {donation.date}</small>
              {donation.donor && <small>Donor: {donation.donor}</small>}
              {donation.transactionReference && <small>Reference: {donation.transactionReference}</small>}
              <small>Status: {donation.status}</small>
            </div>
            {donation.apiStatus === "PENDING" && (
              <div className="button-row">
                <button className="btn btn-primary" onClick={() => onVerify(donation.id, "VERIFIED")}>Mark verified</button>
                <button className="btn btn-outline" onClick={() => onVerify(donation.id, "REJECTED")}>Mark failed</button>
              </div>
            )}
          </div>
        ))}
      </section>
    </>
  );
}

function MoneyDonation({ donations, summary, onDonate }) {
  const [amount, setAmount] = useState("");
  const [transactionReference, setTransactionReference] = useState("");
  const [saving, setSaving] = useState(false);

  const submitDonation = async (event) => {
    event.preventDefault();
    setSaving(true);
    const saved = await onDonate(amount, transactionReference);
    if (saved) {
      setAmount("");
      setTransactionReference("");
    }
    setSaving(false);
  };

  return (
    <>
      <Heading
        title="Donate Money"
        subtitle="Record a contribution to MealConnect. Payment verification is handled separately."
      />

      <div className="panel money-donation-panel">
        <div className="money-donation-info">
          <Heart size={35} />
          <h3>Make a contribution</h3>
          <p>Your contribution can support food distribution and community activities.</p>
          <p><strong>Payment is not processed by this form.</strong> Donation records remain pending until an administrator verifies them.</p>
        </div>

        <form onSubmit={submitDonation}>
          <label>
            Donation Amount (₹)
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Enter amount"
              required
            />
          </label>

          <div className="donation-amount-options">
            {[100, 200, 500, 1000].map((value) => (
              <button type="button" key={value} onClick={() => setAmount(String(value))}>
                ₹{value}
              </button>
            ))}
          </div>

          <label>
            Transaction reference (optional)
            <input
              value={transactionReference}
              onChange={(event) => setTransactionReference(event.target.value)}
              maxLength={100}
              placeholder="Enter UPI or bank reference"
            />
          </label>

          <button className="btn btn-primary btn-full" type="submit" disabled={saving}>
            {saving ? "Saving record…" : "Record donation details"}
          </button>
        </form>

        <div className="demo-qr-section">
          <h3>Organisation QR</h3>
          <p><strong>DEMO ONLY — This QR cannot initiate a real payment.</strong></p>
          <QRCodeSVG value="MEALCONNECT_DEMO_ORGANISATION_INFO_ONLY_V1" size={220} level="M" title="MealConnect demo information QR code" />
          <DemoOrganisationQrScanner />
          <p>
            This QR contains demonstration information only and cannot initiate a payment. This application does not automatically receive payment confirmation.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard icon={Heart} label="Recorded donations" value={summary?.total_donations ?? 0} description="Saved on the backend" />
        <StatCard icon={CheckCircle} label="Verified amount" value={"₹" + Number(summary?.verified_amount ?? 0).toLocaleString("en-IN")} description="Administrator verified" />
        <StatCard icon={Clock} label="Pending verification" value={summary?.pending_count ?? 0} description="Awaiting review" />
      </div>

      <section className="panel">
        <h3>My Money Donation History</h3>
        {donations.length === 0 ? (
          <Empty title="No donations yet" message="Backend donation records will appear here." />
        ) : (
          donations.map((donation) => (
            <div className="activity-row" key={donation.id}>
              <div>
                <b>₹{donation.amount.toLocaleString("en-IN")}</b>
                <small>{donation.date}</small>
                {donation.transactionReference && <small>Reference: {donation.transactionReference}</small>}
              </div>
              <span className="demo-label">{donation.status}</span>
            </div>
          ))
        )}
      </section>
    </>
  );
}
