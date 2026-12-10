
export const initialFoods = [
  {
    id: 1,
    name: "Chicken Biryani",
    category: "Rice",
    quantity: 20,
    unit: "Meals",
    location: "Perundurai",
    donor: "Green Leaf Restaurant",
    phone: "9876543210",
    expiry: "Today, 8:00 PM",
    status: "Available",
    image: "https://images.unsplash.com/photo-1563379091339-03246963d51a?w=700",
    description: "Freshly prepared chicken biryani, packed hygienically."
  },
  {
    id: 2,
    name: "Vegetable Meals",
    category: "Meals",
    quantity: 30,
    unit: "Meals",
    location: "Erode",
    donor: "Annapoorna Hotel",
    phone: "9876543211",
    expiry: "Today, 7:00 PM",
    status: "Available",
    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=700",
    description: "Nutritious vegetarian meals with rice and vegetables."
  },
  {
    id: 3,
    name: "Fresh Bread",
    category: "Bakery",
    quantity: 25,
    unit: "Packets",
    location: "Chithode",
    donor: "Daily Bakes",
    phone: "9876543212",
    expiry: "Today, 9:00 PM",
    status: "Available",
    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=700",
    description: "Fresh bread packets available for collection."
  },
  {
    id: 4,
    name: "Fruit Boxes",
    category: "Fruits",
    quantity: 15,
    unit: "Boxes",
    location: "Perundurai",
    donor: "Fresh Mart",
    phone: "9876543213",
    expiry: "Tomorrow, 10:00 AM",
    status: "Available",
    image: "https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=700",
    description: "Fresh seasonal fruits packed in boxes."
  },
  {
    id: 5,
    name: "Idli and Sambar",
    category: "Meals",
    quantity: 40,
    unit: "Meals",
    location: "Erode",
    donor: "Sri Krishna Hotel",
    phone: "9876543214",
    expiry: "Today, 6:00 PM",
    status: "Available",
    image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=700",
    description: "Fresh idli with sambar for distribution."
  },
  {
    id: 6,
    name: "Vegetable Pulao",
    category: "Rice",
    quantity: 18,
    unit: "Meals",
    location: "Perundurai",
    donor: "Food Corner",
    phone: "9876543215",
    expiry: "Today, 8:30 PM",
    status: "Available",
    image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=700",
    description: "Fresh vegetable pulao, ready for pickup."
  }
];

export const initialRequests = [
  {
    id: 101,
    foodId: 1,
    foodName: "Chicken Biryani",
    receiver: "Helping Hands NGO",
    quantity: 10,
    location: "Perundurai",
    status: "Pending",
    date: "30 Nov 2026",
    volunteer: "Not assigned"
  },
  {
    id: 102,
    foodId: 2,
    foodName: "Vegetable Meals",
    receiver: "Hope Foundation",
    quantity: 15,
    location: "Erode",
    status: "Accepted",
    date: "30 Nov 2026",
    volunteer: "Arun Kumar"
  }
];

export const users = [
  { id: 1, name: "Green Leaf Restaurant", role: "Donor", email: "donor@mealconnect.demo" },
  { id: 2, name: "Helping Hands NGO", role: "Receiver", email: "receiver@mealconnect.demo" },
  { id: 3, name: "Arun Kumar", role: "Volunteer", email: "volunteer@mealconnect.demo" },
  { id: 4, name: "Administrator", role: "Admin", email: "admin@mealconnect.demo" }
];
