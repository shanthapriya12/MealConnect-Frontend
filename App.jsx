import {

  getUserRewardSummary,

  getRewardLeaderboard,

 } from "./rewardsService.jsx";

 

import { useState, useEffect } from "react";

 

import {

  Leaf, Heart, Users, Truck, LayoutDashboard, Utensils,

  ClipboardList, Package, Award, LogOut, Menu, X,

  Search, MapPin, Clock, Plus, ArrowRight, CheckCircle,

  HandHeart, TrendingUp, Bell, User, ShieldCheck, Trash2,Sparkles,

} from "lucide-react";

 

import { initialFoods, initialRequests, users } from "./dummyData.js";

 

const readData = (key, fallback) => {

  try {

    const saved = localStorage.getItem(key);

    return saved ? JSON.parse(saved) : fallback;

  } catch {

    return fallback;

  }

};

 

import {

  SmartMatchingPage,

  DonorIncomingRequests,

  MatchingAdminManagement,

} from "./smartMatching.jsx";

 

export default function App() {

  const createSmartRequest = (food, details, match) => {

  const duplicate = requests.some(

    (r) =>

      r.foodId === food.id &&

      r.receiver === user.name &&

      ["Pending", "Accepted", "Preparing Food", "Ready for Pickup", "Out for Delivery"].includes(r.status)

  );

 

  if (duplicate) {

    notify("You already have an active request for this food.");

    return;

  }

 

  if (Number(details.quantity) > food.quantity) {

    notify("The available food quantity is insufficient.");

    return;

  }

 

  const newRequest = {

    id: Date.now(),

    foodId: food.id,

    foodName: food.name,

    donor: food.donor,

    receiver: user.name,

    quantity: Number(details.quantity),

    people: Number(details.people),

    location: food.location,

    receiverLocation: details.location,

    foodType: details.foodType,

    preference: details.preference,

    requiredAt: details.requiredAt,

    additionalRequirements: details.additionalRequirements,

    matchScore: match.score,

    matchReasons: match.reasons,

    status: "Pending",

    date: new Date().toLocaleDateString("en-IN"),

    volunteer: "Not assigned",

    stockReserved: false,

  };

 

  setRequests((old) => [newRequest, ...old]);

 

  notify(`Request sent to ${food.donor}!`);

  setPage("my-requests");

};

 

  const [user, setUser] = useState(() => readData("mc_user", null));

  const [foods, setFoods] = useState(() => readData("mc_foods", initialFoods));

  const [requests, setRequests] = useState(() => readData("mc_requests", initialRequests));

  const [page, setPage] = useState("home");

  const [menuOpen, setMenuOpen] = useState(false);

  const [toast, setToast] = useState("");

 

  useEffect(() => {

    localStorage.setItem("mc_foods", JSON.stringify(foods));

  }, [foods]);

 

  useEffect(() => {

    localStorage.setItem("mc_requests", JSON.stringify(requests));

  }, [requests]);

 

  useEffect(() => {

    localStorage.setItem("mc_user", JSON.stringify(user));

  }, [user]);

 

  const notify = (message) => {

    setToast(message);

    setTimeout(() => setToast(""), 2500);

  };

 

  const login = async (email, password) => {

    try {

      const response = await fetch(

        "http://127.0.0.1:8000/api/accounts/login/",

        {

          method: "POST",

          headers: {

            "Content-Type": "application/json",

          },

          body: JSON.stringify({ email, password }),

        }

      );

 

      const data = await response.json();

 

      if (!response.ok) {

        throw new Error(

          data.detail || "Login failed. Please check your email and password."

        );

      }

 

      localStorage.setItem("access", data.access);

      localStorage.setItem("refresh", data.refresh);

 

      const profileResponse = await fetch(

        "http://127.0.0.1:8000/api/accounts/profile/",

        {

          headers: {

            Authorization: `Bearer ${data.access}`,

          },

        }

      );

 

      const profile = await profileResponse.json();

 

      if (!profileResponse.ok) {

        throw new Error("Login succeeded, but the account profile could not be loaded.");

      }

 

      const roleMap = {

        DONOR: "Donor",

        RECEIVER: "Receiver",

        VOLUNTEER: "Volunteer",

      };

 

      const loggedInUser = {

        id: profile.id,

        name:

          `${profile.first_name || ""} ${profile.last_name || ""}`.trim() ||

          profile.username,

        email: profile.email,

        role: roleMap[profile.role] || profile.role,

      };

 

      setUser(loggedInUser);

      setPage("dashboard");

      notify("Welcome to MealConnect!");

    } catch (error) {

      localStorage.removeItem("access");

      localStorage.removeItem("refresh");

      notify(error.message || "Unable to connect to the backend.");

    }

  };

 

  const register = async (form) => {

    try {

      const nameParts = form.name.trim().split(/\s+/);

 

      const response = await fetch(

        "http://127.0.0.1:8000/api/accounts/register/",

        {

          method: "POST",

          headers: {

            "Content-Type": "application/json",

          },

          body: JSON.stringify({

            username: form.username.trim(),

            email: form.email.trim(),

            password: form.password,

            password2: form.password,

            first_name: nameParts[0],

            last_name: nameParts.slice(1).join(" "),

            role: form.role.toUpperCase(),

          }),

        }

      );

 

      const data = await response.json();

 

      if (!response.ok) {

        const firstError = Object.values(data).flat()[0];

        throw new Error(

          firstError || data.detail || "Registration failed. Please check your details."

        );

      }

 

      notify("Account created. Signing you in...");

      await login(form.email.trim(), form.password);

    } catch (error) {

      notify(error.message || "Unable to register.");

    }

  };

 

  const logout = () => {

    setUser(null);

    setPage("home");

    localStorage.removeItem("mc_user");

    localStorage.removeItem("access");

    localStorage.removeItem("refresh");

    notify("Logged out successfully.");

  };

 

  const addFood = (food) => {

    setFoods((old) => [{ ...food, id: Date.now(), status: "Available" }, ...old]);

    notify("Food donation published successfully!");

    setPage("my-donations");

  };

 

  const createRequest = (food, quantity) => {

    if (quantity < 1 || quantity > food.quantity) {

      notify("Please enter a valid quantity.");

      return;

    }

 

    const newRequest = {

      id: Date.now(),

      foodId: food.id,

      foodName: food.name,

      receiver: user.name,

      quantity: Number(quantity),

      location: food.location,

      status: "Pending",

      date: new Date().toLocaleDateString("en-IN"),

      volunteer: "Not assigned",

      stockReserved: true,

    };

 

    setRequests((old) => [newRequest, ...old]);

    setFoods((old) =>

      old.map((f) =>

        f.id === food.id

          ? { ...f, quantity: f.quantity - Number(quantity),

              status: f.quantity - Number(quantity) === 0 ? "Requested" : f.status }

          : f

      )

    );

 

    notify("Food request submitted!");

  };

 

  const updateRequest = (id, status) => {

  const currentRequest = requests.find((r) => r.id === id);

 

  if (!currentRequest) return;

 

  if (status === "Accepted" && !currentRequest.stockReserved) {

    const food = foods.find((f) => f.id === currentRequest.foodId);

 

    if (food && food.quantity < currentRequest.quantity) {

      notify("Not enough food quantity is available now.");

      return;

    }

 

    if (food) {

      setFoods((old) =>

        old.map((f) =>

          f.id === food.id

            ? {

                ...f,

                quantity: f.quantity - currentRequest.quantity,

                status:

                  f.quantity - currentRequest.quantity === 0

                    ? "Requested"

                    : "Available",

              }

            : f

        )

      );

    }

  }

 

  if (status === "Rejected" && currentRequest.stockReserved) {

    setFoods((old) =>

      old.map((f) =>

        f.id === currentRequest.foodId

          ? {

              ...f,

              quantity: f.quantity + currentRequest.quantity,

              status: "Available",

            }

          : f

      )

    );

  }

 

  setRequests((old) =>

    old.map((r) =>

      r.id === id

        ? {

            ...r,

            status,

            stockReserved:

              status === "Accepted"

                ? true

                : status === "Rejected"

                ? false

                : r.stockReserved,

          }

        : r

    )

  );

 

  notify(`Request ${status.toLowerCase()}!`);

};

 

const assignVolunteer = (id, volunteerName) => {

  const task = requests.find((r) => r.id === id);

 

  if (!task) return;

 

  if (task.volunteer !== "Not assigned") {

    notify("This task has already been assigned.");

    return;

  }

 

  setRequests((old) =>

    old.map((r) =>

      r.id === id

        ? { ...r, volunteer: volunteerName }

        : r

    )

  );

 

  notify("Delivery task assigned successfully!");

  setPage("my-tasks");

};

 

  const updateFoodStatus = (id, status) => {

    setFoods((old) =>

      old.map((f) => f.id === id ? { ...f, status } : f)

    );

    notify("Food status updated!");

  };

 

  const deleteFood = (id) => {

    setFoods((old) => old.filter((f) => f.id !== id));

    notify("Food listing removed.");

  };

 

  const navItems = {

    Donor: [

      ["dashboard", "Dashboard", LayoutDashboard],

      ["add-food", "Donate Food", Plus],

      ["my-donations", "My Donations", Utensils],

      ["requests", "Requests", ClipboardList],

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

  ["rewards-admin", "Rewards Management", Award]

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

            <span className="demo-label">● Demo Mode</span>

            <div className="profile-avatar small">{user.name.charAt(0)}</div>

            <b>{user.name}</b>

          </div>

        </header>

 

        <div className="content">

          {page === "dashboard" && (

            <Dashboard user={user} foods={foods} requests={requests} setPage={setPage} />

          )}

 

          {page === "add-food" && user.role === "Donor" && (

            <AddFood onAdd={addFood} />

          )}

 

          {page === "my-donations" && user.role === "Donor" && (

            <MyDonations foods={foods} user={user} onDelete={deleteFood} />

          )}

 

          {page === "browse-food" && user.role === "Receiver" && (

            <BrowseFood foods={foods} onRequest={createRequest} />

          )}

 

          {page === "my-requests" && user.role === "Receiver" && (

            <MyRequests requests={requests} user={user} />

          )}

 

          {page === "tracking" && user.role === "Receiver" && (

            <Tracking requests={requests} user={user} />

          )}

 

          {page === "tasks" && user.role === "Volunteer" && (

            <VolunteerTasks

              requests={requests}

              onAssign={assignVolunteer}

              user={user}

            />

          )}

 

          {page === "my-tasks" && user.role === "Volunteer" && (

            <MyTasks

              requests={requests}

              user={user}

              onUpdate={updateRequest}

            />

          )}

 

          {page === "rewards" && (

            <Rewards user={user} requests={requests} foods={foods} />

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

    user={user}

    onRequest={createSmartRequest}

  />

)}

 

{page === "requests" && user.role === "Donor" && (

  <DonorIncomingRequests

    requests={requests}

    foods={foods}

    user={user}

    onUpdate={updateRequest}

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

 

function Dashboard({ user, foods, requests, setPage }) {

  const donorRequests = requests.filter(r =>

    foods.some(f => f.id === r.foodId && f.donor === user.name)

  );

 

  const myRequests = requests.filter(r => r.receiver === user.name);

 

  const stats = {

    Donor: [

      [Utensils, "Food listings", foods.filter(f => f.donor === user.name).length],

      [ClipboardList, "Requests received", donorRequests.length],

      [CheckCircle, "Completed", donorRequests.filter(r => r.status === "Completed").length],

      [Heart, "Meals listed", foods.filter(f => f.donor === user.name).reduce((a, f) => a + f.quantity, 0)]

    ],

    Receiver: [

      [Utensils, "Available food", foods.filter(f => f.status === "Available" && f.quantity > 0).length],

      [ClipboardList, "My requests", myRequests.length],

      [CheckCircle, "Completed", myRequests.filter(r => r.status === "Completed").length],

      [Heart, "Meals requested", myRequests.reduce((a, r) => a + r.quantity, 0)]

    ],

    Volunteer: [

      [Truck, "Assigned tasks", requests.filter(r => r.volunteer === user.name).length],

      [CheckCircle, "Completed", requests.filter(r => r.volunteer === user.name && r.status === "Completed").length],

      [Clock, "Pending", requests.filter(r => r.volunteer === user.name && r.status !== "Completed").length],

      [Heart, "Community impact", requests.filter(r => r.volunteer === user.name && r.status === "Completed").reduce((a, r) => a + r.quantity, 0)]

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

 

function AddFood({ onAdd }) {

  const [form, setForm] = useState({

    name: "", category: "Meals", quantity: "", unit: "Meals",

    location: "", donor: "", phone: "", expiry: "", image: "",

    description: ""

  });

 

  const change = (e) =>

    setForm({ ...form, [e.target.name]: e.target.value });

 

  const submit = (e) => {

    e.preventDefault();

    if (!form.name.trim() || !form.quantity || Number(form.quantity) <= 0 ||

        !form.location.trim() || !form.expiry.trim()) return;

 

    onAdd({

      ...form,

      quantity: Number(form.quantity),

      image: form.image || "https://images.unsplash.com/photo-1547592180-85f173990554?w=700"

    });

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

 

          <label>Quantity<input type="number" min="1" name="quantity" value={form.quantity} onChange={change} placeholder="Enter quantity" required /></label>

 

          <label>Unit

            <select name="unit" value={form.unit} onChange={change}>

              <option>Meals</option><option>Packets</option><option>Boxes</option><option>Kg</option>

            </select>

          </label>

 

          <label>Pickup location<input name="location" value={form.location} onChange={change} placeholder="Enter location" required /></label>

 

          <label>Donor / Organization name<input name="donor" value={form.donor} onChange={change} placeholder="Organization name" required /></label>

 

          <label>Contact number<input name="phone" value={form.phone} onChange={change} placeholder="Phone number" /></label>

 

          <label>Expiry / Pickup deadline<input name="expiry" value={form.expiry} onChange={change} placeholder="Example: Today, 7 PM" required /></label>

 

          <label className="full-width">Image URL (optional)<input name="image" value={form.image} onChange={change} placeholder="Paste a food image URL" /></label>

 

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

          <b>{food.quantity} <small>{food.unit}</small></b>

        </div>

 

        <p>{food.description}</p>

 

        <div className="food-meta">

          <span><MapPin size={14} /> {food.location}</span>

          <span><User size={14} /> {food.donor}</span>

          <span><Clock size={14} /> {food.expiry}</span>

        </div>

 

        {onRequest && (

          <div className="request-controls">

            <label>Quantity

              <input type="number" min="1" max={food.quantity} value={quantity} onChange={e => setQuantity(Number(e.target.value))} />

            </label>

            <button className="btn btn-primary" disabled={food.quantity < 1 || quantity < 1 || quantity > food.quantity} onClick={() => onRequest(food, quantity)}>

              Request food <ArrowRight size={14} />

            </button>

          </div>

        )}

      </div>

    </article>

  );

}

 

 

// BROWSE FOOD

 

function BrowseFood({ foods, onRequest }) {

  const [search, setSearch] = useState("");

  const [category, setCategory] = useState("All");

 

  const filtered = foods.filter(f =>

    f.quantity > 0 &&

    f.status === "Available" &&

    (category === "All" || f.category === category) &&

    `${f.name} ${f.location} ${f.donor}`.toLowerCase().includes(search.toLowerCase())

  );

 

  return (

    <>

      <Heading title="Discover available food" subtitle="Browse donations shared by restaurants and food donors." />

 

      <div className="filter-bar">

        <div className="search-box"><Search size={17} /><input placeholder="Search food or location..." value={search} onChange={e => setSearch(e.target.value)} /></div>

        <select value={category} onChange={e => setCategory(e.target.value)}>

          {["All", "Meals", "Rice", "Bakery", "Fruits", "Vegetables", "Other"].map(c => <option key={c}>{c}</option>)}

        </select>

        <span>{filtered.length} listings found</span>

      </div>

 

      <div className="food-grid">

        {filtered.map(food => (

          <FoodCard key={food.id} food={food} onRequest={onRequest} />

        ))}

        {filtered.length === 0 && <Empty title="No food found" message="Try another search or category." />}

      </div>

    </>

  );

}

 

 

// DONATIONS LIST

 

function MyDonations({ foods, user, onDelete }) {

  const ownFoods = user.role === "Admin" ? foods : foods.filter(f => f.donor === user.name);

 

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

                <td>{f.quantity} {f.unit}</td>

                <td>{f.location}</td>

                <td>{f.expiry}</td>

                <td><Status value={f.status} /></td>

                <td><button className="delete-btn" onClick={() => onDelete(f.id)}><Trash2 size={15} /> Remove</button></td>

              </tr>

            ))}

          </tbody>

        </table>

        {ownFoods.length === 0 && <Empty title="No donations yet" message="Your published donations will appear here." />}

      </div>

    </>

  );

}

 

 

// REQUEST MANAGEMENT

 

function RequestManagement({ requests, user, onUpdate }) {

  const visible = user.role === "Admin"

    ? requests

    : requests.filter(r => initialFoods.some(f => f.id === r.foodId && f.donor === user.name));

 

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

 

function MyRequests({ requests, user }) {

  const mine = requests.filter(r => r.receiver === user.name);

 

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

        {mine.length === 0 && <Empty title="No requests submitted" message="Browse available food to submit a request." />}

      </div>

    </>

  );

}

 

 

// TRACKING

 

 

function Tracking({ requests, user }) {

  const mine = requests.filter((r) => r.receiver === user.name);

 

  const stages = [

    "Pending",

    "Matched",

    "Accepted",

    "Preparing Food",

    "Ready for Pickup",

    "Out for Delivery",

    "Completed",

  ];

 

  const getStageIndex = (request) => {

    if (request.status === "Rejected") return -1;

 

    if (request.status === "Assigned") return 2;

    if (request.status === "Picked Up") return 4;

 

    if (request.status === "Pending" && request.matchScore) return 1;

 

    return stages.indexOf(request.status);

  };

 

  return (

    <>

      <Heading

        title="Delivery tracking"

        subtitle="Follow the progress of your food requests."

      />

 

      <div className="tracking-list">

        {mine.map((request) => {

          const index = getStageIndex(request);

 

          return (

            <div className="panel" key={request.id}>

              <div className="panel-heading">

                <div>

                  <h3>{request.foodName}</h3>

                  <p>

                    Request #{request.id} · {request.quantity} meals

                  </p>

                </div>

                <Status value={request.status} />

              </div>

 

              {request.status === "Rejected" ? (

                <p className="request-status-note">

                  This request was rejected by the donor.

                </p>

              ) : (

                <div className="timeline tracking-timeline">

                  {stages.map((stage, i) => (

                    <div

                      className={`timeline-step ${

                        index >= i ? "done" : ""

                      }`}

                      key={stage}

                    >

                      <span>

                        {index >= i ? (

                          <CheckCircle size={14} />

                        ) : (

                          i + 1

                        )}

                      </span>

                      <small>{stage}</small>

                    </div>

                  ))}

                </div>

              )}

 

              <div className="tracking-bottom">

                <span>

                  <Truck size={15} />

                  Volunteer: {request.volunteer}

                </span>

                <span>

                  <MapPin size={15} />

                  {request.location}

                </span>

              </div>

            </div>

          );

        })}

 

        {mine.length === 0 && (

          <Empty

            title="Nothing to track"

            message="Your food requests will appear here."

          />

        )}

      </div>

    </>

  );

}

 

 

 

// VOLUNTEER TASKS

 

function VolunteerTasks({ requests, onAssign, user }) {

    const available = requests.filter(

  (r) =>

    (r.status === "Accepted" || r.status === "Pending") &&

    r.volunteer === "Not assigned"

);

 

  return (

    <>

      <Heading title="Available delivery tasks" subtitle="Help connect food donations with their destinations." />

 

      <div className="task-grid">

        {available.map(r => (

          <div className="task-card" key={r.id}>

            <div className="panel-heading"><span className="eyebrow">DELIVERY TASK</span><Status value={r.status} /></div>

            <h3>{r.foodName}</h3>

            <div className="task-info">

              <span><MapPin size={15} /> {r.location}</span>

              <span><Users size={15} /> {r.quantity} meals</span>

              <span><User size={15} /> {r.receiver}</span>

            </div>

            <button className="btn btn-primary btn-full" disabled={r.volunteer !== "Not assigned"} onClick={() => onAssign(r.id, user.name)}>

              {r.volunteer === "Not assigned" ? "Accept delivery task" : `Assigned to ${r.volunteer}`}

            </button>

          </div>

        ))}

        {available.length === 0 && <Empty title="No available tasks" message="Check back for new delivery assignments." />}

      </div>

    </>

  );

}

 

 

// VOLUNTEER DELIVERIES

 

function MyTasks({ requests, user, onUpdate }) {

  const mine = requests.filter(r => r.volunteer === user.name);

 

  return (

    <>

      <Heading title="My deliveries" subtitle="Manage the delivery tasks assigned to you." />

      <div className="task-grid">

        {mine.map(r => (

          <div className="task-card" key={r.id}>

            <Status value={r.status} />

            <h3>{r.foodName}</h3>

            <div className="task-info">

              <span><MapPin size={15} /> {r.location}</span>

              <span><Users size={15} /> {r.quantity} meals</span>

              <span><User size={15} /> {r.receiver}</span>

            </div>

            <select value={r.status} onChange={e => onUpdate(r.id, e.target.value)}>

              {[...new Set([r.status, "Assigned", "Picked Up", "Completed"])].map(

  (s) => (

    <option key={s} value={s}>

      {s}

    </option>

  )

)}

            </select>

          </div>

        ))}

        {mine.length === 0 && <Empty title="No deliveries assigned" message="Find a task from Available Tasks." />}

      </div>

    </>

  );

}

 

 

// REWARDS

 

// REWARDS DASHBOARD

 

function Rewards({ user, requests, foods }) {

  const summary = getUserRewardSummary(user, requests, foods);

 

  const allUsers = [...users, user].filter(

    (person, index, array) =>

      array.findIndex((item) => item.name === person.name) === index

  );

 

  const leaderboard = getRewardLeaderboard(

    allUsers,

    requests,

    foods,

    user.role

  );

 

  const myRank =

    leaderboard.findIndex((person) => person.name === user.name) + 1;

 

  const achievements = [

    {

      title: "First Contribution",

      description: "Complete your first activity.",

      unlocked: summary.completed.length >= 1,

      icon: "🌱",

    },

    {

      title: "Community Supporter",

      description: "Contribute 50 meals.",

      unlocked: summary.meals >= 50,

      icon: "🤝",

    },

    {

      title: "Food Hero",

      description: "Contribute 100 meals.",

      unlocked: summary.meals >= 100,

      icon: "🏅",

    },

    {

      title: "Impact Champion",

      description: "Contribute 500 meals.",

      unlocked: summary.meals >= 500,

      icon: "🏆",

    },

    {

      title: "Consistency Star",

      description: "Complete 10 activities.",

      unlocked: summary.completed.length >= 10,

      icon: "⭐",

    },

  ];

 

  return (

    <>

      <Heading

        title="Rewards & Recognition"

        subtitle="Every contribution creates a meaningful impact."

      />

 

      <div className="reward-hero">

        <div>

          <span className="eyebrow">YOUR TOTAL POINTS</span>

          <div className="points-number">

            {summary.points} <span>PTS</span>

          </div>

          <p>

            {user.role === "Receiver"

              ? "Your completed food requests and community impact."

              : "Earn 10 points for every meal in a completed activity."}

          </p>

        </div>

        <Award size={75} />

      </div>

 

      <div className="stats-grid">

        <StatCard

          icon={CheckCircle}

          label="Completed activities"

          value={summary.completed.length}

          description="Successfully completed"

        />

        <StatCard

          icon={Heart}

          label="Meals impacted"

          value={summary.meals}

          description="Meals contributed"

        />

        <StatCard

          icon={Award}

          label="Your level"

          value={summary.level}

          description="Based on earned points"

        />

        <StatCard

          icon={TrendingUp}

          label="Leaderboard rank"

          value={myRank ? `#${myRank}` : "—"}

          description={`${user.role} leaderboard`}

        />

      </div>

 

      <section className="panel reward-section">

        <div className="panel-heading">

          <div>

            <h3>Achievements & Badges</h3>

            <p>Milestones you have unlocked</p>

          </div>

          <Award size={22} />

        </div>

 

        <div className="achievement-grid">

          {achievements.map((item) => (

            <div

              className={`achievement-card ${

                item.unlocked ? "unlocked" : "locked"

              }`}

              key={item.title}

            >

              <span className="achievement-icon">{item.icon}</span>

              <h4>{item.title}</h4>

              <p>{item.description}</p>

              <span>

                {item.unlocked ? "✓ Unlocked" : "Not unlocked yet"}

              </span>

            </div>

          ))}

        </div>

      </section>

 

      <section className="panel reward-section">

        <div className="panel-heading">

          <div>

            <h3>{user.role} Leaderboard</h3>

            <p>Top contributors in this category</p>

          </div>

          <TrendingUp size={22} />

        </div>

 

        <div className="leaderboard-list">

          {leaderboard.slice(0, 10).map((person, index) => (

            <div

              className={`leaderboard-row ${

                person.name === user.name ? "my-leaderboard-row" : ""

              }`}

              key={person.id || person.name}

            >

              <strong className="leaderboard-rank">

                {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`}

              </strong>

 

              <div className="leaderboard-avatar">

                {person.name.charAt(0).toUpperCase()}

              </div>

 

              <div className="leaderboard-person">

                <b>{person.name}</b>

                <small>{person.level} Contributor</small>

              </div>

 

              <strong>{person.points} PTS</strong>

            </div>

          ))}

 

          {leaderboard.length === 0 && (

            <Empty

              title="No rankings yet"

              message="Complete activities to appear on the leaderboard."

            />

          )}

        </div>

      </section>

 

      <section className="panel reward-section">

        <h3>Contribution History</h3>

 

        {summary.completed.map((request) => (

          <div className="activity-row" key={request.id}>

            <span className="activity-icon">

              <CheckCircle size={17} />

            </span>

 

            <div>

              <b>{request.foodName}</b>

              <small>

                {request.quantity} meals · {request.date}

              </small>

            </div>

 

            <strong>+{Number(request.quantity) * 10} PTS</strong>

          </div>

        ))}

 

        {summary.completed.length === 0 && (

          <Empty

            title="No completed activities"

            message="Your completed contributions will appear here."

          />

        )}

      </section>

 

      <p className="reward-disclaimer">

        Points and achievements are demonstration values. They are not

        redeemable for money or physical rewards.

      </p>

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

