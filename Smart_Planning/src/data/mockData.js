export const popularDestinations = {
  trains: [
    { id: 1, name: "New Delhi", state: "Delhi", count: 256, type: "Trains", image: "/assets/images/dest_1.png" },
    { id: 2, name: "Goa", state: "Delhi", count: 656, type: "Trains", image: "/assets/images/dest_2.png" },
    { id: 3, name: "Chennai", state: "Delhi", count: 231, type: "Trains", image: "/assets/images/dest_3.png" },
    { id: 4, name: "Mumbai", state: "Delhi", count: 345, type: "Trains", image: "/assets/images/dest_4.png" },
    { id: 5, name: "Kolkata", state: "Delhi", count: 253, type: "Trains", image: "/assets/images/dest_5.png" }
  ],
  flights: [
    { id: 1, name: "Dubai", state: "UAE", count: 231, type: "Flights", image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&q=80&w=400&h=500" },
    { id: 2, name: "Bangkok", state: "Thailand", count: 132, type: "Flights", image: "https://images.unsplash.com/photo-1508009603885-24740263f458?auto=format&fit=crop&q=80&w=400&h=500" },
    { id: 3, name: "Hong Kong", state: "China", count: 89, type: "Flights", image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=400&h=500" },
    { id: 4, name: "Macao", state: "China", count: 96, type: "Flights", image: "https://images.unsplash.com/photo-1555627255-667798782a20?auto=format&fit=crop&q=80&w=400&h=500" },
    { id: 5, name: "London", state: "UK", count: 153, type: "Flights", image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&q=80&w=400&h=500" }
  ],
  bus: [
    // Add placeholders if bus has destinations
  ],
  hotels: [
    { id: 1, name: "The Taj skyline, Dubai", location: "Downtown Burj Khalifa Street Dubai, 8489", rating: 8.9, reviews: "1.5k", price: "₹3,647", image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=400&h=300" },
    { id: 2, name: "The Taj skyline, Dubai", location: "Downtown Burj Khalifa Street Dubai, 8489", rating: 8.9, reviews: "1.5k", price: "₹3,647", image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&q=80&w=400&h=300" },
    { id: 3, name: "The Taj skyline, Dubai", location: "Downtown Burj Khalifa Street Dubai, 8489", rating: 8.9, reviews: "1.5k", price: "₹3,647", image: "https://images.unsplash.com/photo-1542314831-c6a420325142?auto=format&fit=crop&q=80&w=400&h=300" },
  ]
};

export const offers = [
  { id: 1, title: "Flat 45% Off", subtitle: "on Hotel bookings", code: "FLAT45", bg: "bg-teal-100", image: "hotel_offer" },
  { id: 2, title: "Flat 15% Off", subtitle: "On domestic Hotels with HSBC credit card + interest free EMI", bank: "HSBC", bg: "bg-purple-100" },
  { id: 3, title: "Flat ₹700 Off", subtitle: "On domestic Hotels with HDFC credit card + interest free EMI", bank: "HDFC BANK", bg: "bg-red-100" },
  { id: 4, title: "Flat 15% Off", subtitle: "On domestic Hotels with HSBC credit card + interest free EMI", bank: "HSBC", bg: "bg-blue-100" },
];

export const quickLinks = [
  { id: 1, title: "Running Status", icon: "Activity", to: "/train-status" },
  { id: 2, title: "PNR Status", icon: "Ticket", to: "/pnr-status" },
  { id: 3, title: "Metro Ticket", icon: "Train", to: "/help" },
  { id: 4, title: "Order Food On Train", icon: "Utensils", to: "/help" },
  { id: 5, title: "Train by Name/No.", icon: "Search", to: "/trains/results" },
  { id: 6, title: "Seat Availability", icon: "Armchair", to: "/seat-availability" },
  { id: 7, title: "Tatkal Reservation", icon: "Clock", to: "/trains/results?quota=TQ" },
  { id: 8, title: "Travel Planning", icon: "Map", to: "/travel-planning" }
];
