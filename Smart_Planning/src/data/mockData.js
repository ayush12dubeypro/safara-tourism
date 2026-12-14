export const popularDestinations = {
  trains: [
    { id: 1, name: "New Delhi", code: "NDLS", state: "Delhi", count: 256, type: "Trains", image: "/assets/images/dest_1.png", bakedText: true },
    { id: 2, name: "Goa", code: "MAO", state: "Goa", count: 656, type: "Trains", image: "/assets/images/dest_2.png", bakedText: true },
    { id: 3, name: "Chennai", code: "MAS", state: "Tamil Nadu", count: 231, type: "Trains", image: "/assets/images/dest_3.png", bakedText: true },
    { id: 4, name: "Mumbai", code: "MMCT", state: "Maharashtra", count: 345, type: "Trains", image: "/assets/images/dest_4.png", bakedText: true },
    { id: 5, name: "Kolkata", code: "HWH", state: "West Bengal", count: 253, type: "Trains", image: "/assets/images/dest_5.png", bakedText: true },
    { id: 6, name: "Jaipur", code: "JP", state: "Rajasthan", count: 184, type: "Trains", image: "/assets/destinations/jaipur.webp" },
    { id: 7, name: "Kochi / Kerala", code: "ERS", state: "Kerala", count: 142, type: "Trains", image: "/assets/destinations/kerala.webp" },
    { id: 8, name: "Manali (via Joginder)", code: "CDG", state: "Himachal Pradesh", count: 96, type: "Trains", image: "/assets/destinations/manali.webp" },
  ],
  flights: [
    { id: 1, name: "Dubai", code: "DXB", state: "UAE", count: 231, type: "Flights", image: "/assets/destinations/dubai.jpg" },
    { id: 2, name: "Bangkok", code: "BKK", state: "Thailand", count: 132, type: "Flights", image: "/assets/destinations/bangkok.jpg" },
    { id: 3, name: "Hong Kong", code: "HKG", state: "China", count: 89, type: "Flights", image: "/assets/destinations/hongkong.jpg" },
    { id: 4, name: "Macao", code: "MFM", state: "China", count: 96, type: "Flights", image: "/assets/destinations/macau.jpg" },
    { id: 5, name: "London", code: "LHR", state: "UK", count: 153, type: "Flights", image: "/assets/destinations/london.jpg" },
    { id: 6, name: "Singapore", code: "SIN", state: "Singapore", count: 178, type: "Flights", image: "/assets/destinations/singapore.jpg" },
    { id: 7, name: "Goa", code: "GOI", state: "India", count: 245, type: "Flights", image: "/assets/destinations/goa.webp" },
    { id: 8, name: "New Delhi", code: "DEL", state: "India", count: 410, type: "Flights", image: "/assets/destinations/delhi.webp" },
    { id: 9, name: "Srinagar Kashmir", code: "SXR", state: "India", count: 112, type: "Flights", image: "/assets/destinations/kashmir.webp" },
    { id: 10, name: "Leh Ladakh", code: "IXL", state: "India", count: 84, type: "Flights", image: "/assets/destinations/ladakh.webp" },
  ],
  bus: [
    { id: 1, name: "Manali", code: "MANALI", state: "Himachal Pradesh", count: 190, type: "Buses", image: "/assets/destinations/manali.webp" },
    { id: 2, name: "Jaipur", code: "JAIPUR", state: "Rajasthan", count: 310, type: "Buses", image: "/assets/destinations/jaipur.webp" },
    { id: 3, name: "Goa", code: "GOA", state: "Goa", count: 275, type: "Buses", image: "/assets/destinations/goa.webp" },
    { id: 4, name: "Mumbai", code: "MUMBAI", state: "Maharashtra", count: 420, type: "Buses", image: "/assets/destinations/mumbai.webp" },
    { id: 5, name: "New Delhi", code: "DELHI", state: "Delhi", count: 380, type: "Buses", image: "/assets/destinations/delhi.webp" },
    { id: 6, name: "Kerala", code: "KOCHI", state: "Kerala", count: 165, type: "Buses", image: "/assets/destinations/kerala.webp" },
  ],
  hotels: [
    { id: 1, name: "Goa Resorts", city: "Goa", state: "Coastal Stay", count: 420, type: "Hotels", image: "/assets/destinations/goa.webp" },
    { id: 2, name: "Jaipur Palaces", city: "Jaipur", state: "Heritage Stay", count: 315, type: "Hotels", image: "/assets/destinations/jaipur.webp" },
    { id: 3, name: "Mumbai Seafront", city: "Mumbai", state: "Luxury & Business", count: 510, type: "Hotels", image: "/assets/destinations/mumbai.webp" },
    { id: 4, name: "Manali Cottages", city: "Manali", state: "Mountain Views", count: 230, type: "Hotels", image: "/assets/destinations/manali.webp" },
    { id: 5, name: "Dubai Skyline", city: "Dubai", state: "UAE", count: 340, type: "Hotels", image: "/assets/destinations/dubai.jpg" },
    { id: 6, name: "Bangkok Riverside", city: "Bangkok", state: "Thailand", count: 280, type: "Hotels", image: "/assets/destinations/bangkok.jpg" },
    { id: 7, name: "Kashmir Houseboats", city: "Srinagar", state: "Jammu & Kashmir", count: 145, type: "Hotels", image: "/assets/destinations/kashmir.webp" },
    { id: 8, name: "Singapore Marina", city: "Singapore", state: "Singapore", count: 260, type: "Hotels", image: "/assets/destinations/singapore.jpg" },
  ],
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
  { id: 3, title: "Metro Ticket", icon: "Train", to: "/metro-ticket" },
  { id: 4, title: "Order Food On Train", icon: "Utensils", to: "/order-food" },
  { id: 5, title: "Train by Name/No.", icon: "Search", to: "/trains/results" },
  { id: 6, title: "Seat Availability", icon: "Armchair", to: "/seat-availability" },
  { id: 7, title: "Tatkal Reservation", icon: "Clock", to: "/trains/results?quota=TQ" },
  { id: 8, title: "Travel Planning", icon: "Map", to: "/travel-planning" }
];
