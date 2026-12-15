"use client";

import Link from "next/link";
import {
  AlertTriangle, Bell, Bot, BriefcaseBusiness, ChevronDown, ChevronRight,
  CloudSun, Compass, ExternalLink, FileText, Globe2, Headphones,
  LayoutDashboard, Map, MapPin, Menu, MessageCircle, Route, ShieldCheck,
  Sparkles, Trophy, Users, X, type LucideIcon,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState, type CSSProperties } from "react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger,
} from "@/components/ui/sidebar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { appLinks } from "@/lib/app-links";
import { getInitials, useAuth } from "@/components/auth-context";

const navItems: Array<{ label: string; icon: LucideIcon; href: string }> = [
  { label: "Landing Home", icon: Globe2, href: appLinks.landing },
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Smart Planning", icon: Route, href: appLinks.smartPlanningHome },
  { label: "Safety Center", icon: ShieldCheck, href: appLinks.safetyCenter },
  { label: "Travel Community", icon: Users, href: appLinks.travelCommunity },
  { label: "Nearby Alerts", icon: MapPin, href: `${appLinks.smartPlanningHome}/nearby` },
  { label: "Bookings", icon: BriefcaseBusiness, href: appLinks.smartPlanningHome },
  { label: "Documents", icon: FileText, href: "/dashboard?view=documents" },
  { label: "Leaderboard", icon: Trophy, href: "/leaderboard" },
];

export function BrandMark({ small = false }: { small?: boolean }) {
  return <div className={`brand-mark ${small ? "brand-mark--small" : ""}`} aria-hidden="true"><Compass size={small ? 20 : 26} strokeWidth={2.2} /></div>;
}

export function SafaraSidebar({ active = "Dashboard" }: { active?: string }) {
  return (
    <Sidebar collapsible="offcanvas" className="safara-sidebar">
      <SidebarHeader className="sidebar-brand">
        <Link href="/dashboard" className="brand-lockup" aria-label="SAFARA dashboard">
          <BrandMark />
          <span><strong>SAFARA</strong><small>Smart Planning &amp; Safety</small></span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="sidebar-nav-wrap">
        <SidebarMenu className="sidebar-menu">
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = item.label === active;
            return (
              <SidebarMenuItem key={item.label}>
                <SidebarMenuButton asChild isActive={selected} tooltip={item.label} className="safara-nav-item">
                  <Link href={item.href} aria-current={selected ? "page" : undefined}><Icon /><span>{item.label}</span></Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter className="sidebar-footer">
        <div className="support-card">
          <div className="support-icon"><Headphones size={20} /></div>
          <div><strong>Need help?</strong><p>Our support team is<br />available 24/7</p></div>
          <a href="mailto:support@safara.app">Contact Support <ExternalLink size={13} /></a>
        </div>
        <p className="sidebar-version">SAFARA v1.0.0</p>
      </SidebarFooter>
    </Sidebar>
  );
}

/* Retained markup reference from the original static header.
function LegacyHeader() {
  return (
    <header className="dashboard-header">
      <div className="header-title-wrap">
        <SidebarTrigger className="mobile-menu" aria-label="Open navigation"><Menu /></SidebarTrigger>
        <div><h1>Namaste, Pradeep <span aria-hidden="true">🙏</span></h1><p>Here&apos;s your travel safety overview</p></div>
      </div>
      <div className="header-actions">
        <Select defaultValue="english">
          <SelectTrigger className="language-select" aria-label="Select language"><Globe2 size={16} /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="english">English</SelectItem><SelectItem value="hindi">हिन्दी</SelectItem>
            <SelectItem value="marathi">मराठी</SelectItem><SelectItem value="tamil">தமிழ்</SelectItem><SelectItem value="bengali">বাংলা</SelectItem>
          </SelectContent>
        </Select>
        <Link href={appLinks.safetyCenter} className="button button-outline"><ShieldCheck size={17} /> Safety Center</Link>
        <Link href={appLinks.smartPlanningPlanner} className="button button-primary"><Map size={17} /> Plan a Trip</Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><button className="icon-button notification-button" aria-label="Notifications"><Bell size={19} /><span className="notification-badge">3</span></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="notification-menu">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel><DropdownMenuSeparator />
            <DropdownMenuItem><AlertTriangle /> Heavy rain near Manali</DropdownMenuItem>
            <DropdownMenuItem><ShieldCheck /> Safety check-in completed</DropdownMenuItem>
            <DropdownMenuItem><Trophy /> You earned 50 safety points</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><button className="profile-button" aria-label="Open profile options"><span className="avatar">PJ</span><span className="profile-name">Pradeep Jaiswal</span><ChevronDown size={16} /></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>My account</DropdownMenuLabel><DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/profile">Profile &amp; settings</Link></DropdownMenuItem>
            <DropdownMenuItem>Privacy</DropdownMenuItem><DropdownMenuItem>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

*/
function Header() {
  const { user, signOut } = useAuth();
  const initials = getInitials(user.name);
  const [completionPct, setCompletionPct] = useState(() => {
    const fields = [
      user.name?.trim(),
      user.email?.trim(),
      user.phone?.trim(),
      user.homeLocation?.trim(),
      user.emergencyContactName?.trim(),
      user.emergencyPhone?.trim(),
      user.bloodGroup?.trim(),
    ];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  });

  useEffect(() => {
    let cached: Record<string, string> = {};
    try {
      const raw = window.localStorage.getItem("safara_profile_v1");
      if (raw) cached = JSON.parse(raw);
    } catch { /* ignore */ }
    const fields = [
      (user.name || cached.fullName || cached.name || "").trim(),
      (user.email || cached.email || "").trim(),
      (user.phone || cached.phone || "").trim(),
      (user.homeLocation || cached.homeLocation || "").trim(),
      (user.emergencyContactName || cached.emergencyContactName || "").trim(),
      (user.emergencyPhone || cached.emergencyPhone || "").trim(),
      (user.bloodGroup || cached.bloodGroup || "").trim(),
    ];
    setCompletionPct(Math.round((fields.filter(Boolean).length / fields.length) * 100));
  }, [user]);

  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completionPct / 100);

  return (
    <header className="dashboard-header">
      <div className="header-title-wrap">
        <SidebarTrigger className="mobile-menu" aria-label="Open navigation"><Menu /></SidebarTrigger>
        <div><h1>Welcome to SAFARA, {user.name}!</h1><p>Here&apos;s your travel safety overview</p></div>
      </div>
      <div className="header-actions">
        <Select defaultValue="english">
          <SelectTrigger className="language-select" aria-label="Select language"><Globe2 size={16} /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="english">English</SelectItem><SelectItem value="hindi">Hindi</SelectItem>
            <SelectItem value="marathi">Marathi</SelectItem><SelectItem value="tamil">Tamil</SelectItem><SelectItem value="bengali">Bengali</SelectItem>
          </SelectContent>
        </Select>
        <Link href={appLinks.safetyCenter} className="button button-outline"><ShieldCheck size={17} /> Safety Center</Link>
        <Link href={appLinks.smartPlanningPlanner} className="button button-primary"><Map size={17} /> Plan a Trip</Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><button className="icon-button notification-button" aria-label="Notifications"><Bell size={19} /><span className="notification-badge">3</span></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="notification-menu">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel><DropdownMenuSeparator />
            <DropdownMenuItem><AlertTriangle /> Heavy rain near Manali</DropdownMenuItem>
            <DropdownMenuItem><ShieldCheck /> Safety check-in completed</DropdownMenuItem>
            <DropdownMenuItem><Trophy /> You earned 50 safety points</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="profile-button" aria-label="Open profile options">
              <span style={{ position: "relative", width: 44, height: 44, display: "grid", placeItems: "center", flexShrink: 0 }}>
                <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
                  <circle cx="22" cy="22" r={ringRadius} fill="none" stroke="#dbeafe" strokeWidth="3.5" />
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke={completionPct === 100 ? "#10b981" : "#2563eb"}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    style={{ transition: "stroke-dashoffset 0.35s ease" }}
                  />
                </svg>
                <span className="avatar" style={{ width: 32, height: 32, fontSize: 12 }}>{initials}</span>
                <span
                  style={{
                    position: "absolute",
                    bottom: -4,
                    left: "50%",
                    transform: "translateX(-50%)",
                    background: completionPct === 100 ? "#059669" : "#1d4ed8",
                    color: "#fff",
                    fontSize: 9,
                    fontWeight: 800,
                    lineHeight: 1,
                    padding: "2px 4px",
                    borderRadius: 999,
                    border: "1.5px solid #fff",
                  }}
                >
                  {completionPct}%
                </span>
              </span>
              <span className="profile-name">{user.name}</span>
              <ChevronDown size={16} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>My account ({completionPct}% complete)</DropdownMenuLabel><DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/profile">Profile &amp; settings ({completionPct}%)</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/profile">Privacy</Link></DropdownMenuItem>
            <DropdownMenuItem onClick={() => void signOut()}>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function Hero({ locationLabel }: { locationLabel: string }) {
  return (
    <section className="travel-hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <span className="hero-kicker"><Sparkles size={14} /> Your journey, protected</span>
        <h2 id="hero-title">Explore confidently.<br />Travel safely.</h2>
        <p>Plan smarter journeys with<br />real-time safety intelligence.</p>
        <Link className="button button-primary hero-button" href={appLinks.smartPlanningPlanner}>Plan New Trip <ChevronRight size={17} /></Link>
      </div>
      <div className="hero-location"><MapPin size={14} /> {locationLabel}</div>
    </section>
  );
}

const safetyMetrics = [
  { value: "Low", label: "Risk Level", tone: "green" }, { value: "2", label: "Live Alerts", tone: "orange" },
  { value: "5", label: "Trusted Contacts", tone: "blue" }, { value: "12", label: "Safe Places", tone: "purple" },
];

function SafetyStatus({ activeLoc, userPhone }: { activeLoc: ActiveLocation; userPhone?: string }) {
  const digits = String(userPhone || "").replace(/[^\d]/g, "");
  const trackText = encodeURIComponent(
    `SAFARA Live Location Share: I am near ${activeLoc.full} (https://maps.google.com/?q=${activeLoc.lat.toFixed(5)},${activeLoc.lon.toFixed(5)}).`,
  );
  const whatsappHref = digits ? `https://wa.me/${digits}?text=${trackText}` : `https://wa.me/?text=${trackText}`;
  const smsHref = digits ? `sms:+${digits}?body=${trackText}` : `sms:?body=${trackText}`;
  return (
    <section className="panel safety-panel">
      <div className="panel-heading"><h3>Safety Status</h3><span className="live-dot">LIVE</span></div>
      <div className="safe-state"><div className="safe-shield"><ShieldCheck size={39} /></div><div><strong>Safe</strong><p><MapPin size={13} /> {activeLoc.full}</p></div></div>
      <div className="metric-grid">{safetyMetrics.map((metric) => <div className={`metric-card metric-card--${metric.tone}`} key={metric.label}><span>{metric.value}</span><small>{metric.label}</small></div>)}</div>
      <div style={{ display: "flex", gap: 8, marginTop: 10, padding: "0 16px 12px" }}>
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" style={{ flex: 1, textAlign: "center", fontSize: 11, fontWeight: 700, padding: "7px 8px", borderRadius: 8, background: "#16a34a", color: "#fff", textDecoration: "none" }}>WhatsApp Live Track</a>
        <a href={smsHref} style={{ flex: 1, textAlign: "center", fontSize: 11, fontWeight: 700, padding: "7px 8px", borderRadius: 8, background: "#0f172a", color: "#fff", textDecoration: "none" }}>SMS Live Location</a>
      </div>
    </section>
  );
}

function CurrentTrip() {
  return (
    <section className="panel trip-panel">
      <div className="panel-heading"><h3>Current Trip</h3></div>
      <div className="empty-trip-art"><MapPin size={34} /><span className="trip-pin-dot" /></div>
      <h4>No active trip</h4><p>Start planning your next adventure</p>
      <Link href={appLinks.smartPlanningPlanner} className="button button-primary compact-button">Plan New Trip <ChevronRight size={15} /></Link>
    </section>
  );
}

const WEATHER_CITIES = [
  { name: "Mumbai", full: "Mumbai, Maharashtra", lat: 19.076, lon: 72.8777 },
  { name: "New Delhi", full: "New Delhi, Delhi", lat: 28.6139, lon: 77.209 },
  { name: "Amaravati", full: "Amaravati, Andhra Pradesh", lat: 16.5062, lon: 80.648 },
  { name: "Itanagar", full: "Itanagar, Arunachal Pradesh", lat: 27.0844, lon: 93.6053 },
  { name: "Guwahati", full: "Guwahati, Assam", lat: 26.1445, lon: 91.7362 },
  { name: "Patna", full: "Patna, Bihar", lat: 25.5941, lon: 85.1376 },
  { name: "Raipur", full: "Raipur, Chhattisgarh", lat: 21.2514, lon: 81.6296 },
  { name: "Panaji", full: "Panaji, Goa", lat: 15.4909, lon: 73.8278 },
  { name: "Ahmedabad", full: "Ahmedabad, Gujarat", lat: 23.0225, lon: 72.5714 },
  { name: "Gurugram", full: "Gurugram, Haryana", lat: 28.4595, lon: 77.0266 },
  { name: "Shimla", full: "Shimla, Himachal Pradesh", lat: 31.1048, lon: 77.1734 },
  { name: "Ranchi", full: "Ranchi, Jharkhand", lat: 23.3441, lon: 85.3096 },
  { name: "Bengaluru", full: "Bengaluru, Karnataka", lat: 12.9716, lon: 77.5946 },
  { name: "Kochi", full: "Kochi, Kerala", lat: 9.9312, lon: 76.2673 },
  { name: "Bhopal", full: "Bhopal, Madhya Pradesh", lat: 23.2599, lon: 77.4126 },
  { name: "Imphal", full: "Imphal, Manipur", lat: 24.817, lon: 93.9368 },
  { name: "Shillong", full: "Shillong, Meghalaya", lat: 25.5788, lon: 91.8933 },
  { name: "Aizawl", full: "Aizawl, Mizoram", lat: 23.7271, lon: 92.7176 },
  { name: "Kohima", full: "Kohima, Nagaland", lat: 25.6751, lon: 94.1086 },
  { name: "Bhubaneswar", full: "Bhubaneswar, Odisha", lat: 20.2961, lon: 85.8245 },
  { name: "Amritsar", full: "Amritsar, Punjab", lat: 31.634, lon: 74.8723 },
  { name: "Jaipur", full: "Jaipur, Rajasthan", lat: 26.9124, lon: 75.7873 },
  { name: "Gangtok", full: "Gangtok, Sikkim", lat: 27.3389, lon: 88.6065 },
  { name: "Chennai", full: "Chennai, Tamil Nadu", lat: 13.0827, lon: 80.2707 },
  { name: "Hyderabad", full: "Hyderabad, Telangana", lat: 17.385, lon: 78.4867 },
  { name: "Agartala", full: "Agartala, Tripura", lat: 23.8315, lon: 91.2868 },
  { name: "Lucknow", full: "Lucknow, Uttar Pradesh", lat: 26.8467, lon: 80.9462 },
  { name: "Dehradun", full: "Dehradun, Uttarakhand", lat: 30.3165, lon: 78.0322 },
  { name: "Kolkata", full: "Kolkata, West Bengal", lat: 22.5726, lon: 88.3639 },
  { name: "Port Blair", full: "Port Blair, Andaman & Nicobar", lat: 11.6234, lon: 92.7265 },
  { name: "Chandigarh", full: "Chandigarh, Chandigarh", lat: 30.7333, lon: 76.7794 },
  { name: "Daman", full: "Daman, Dadra & Nagar Haveli & Daman & Diu", lat: 20.3974, lon: 72.8328 },
  { name: "Srinagar", full: "Srinagar, Jammu & Kashmir", lat: 34.0837, lon: 74.7973 },
  { name: "Leh", full: "Leh, Ladakh", lat: 34.1526, lon: 77.5771 },
  { name: "Kavaratti", full: "Kavaratti, Lakshadweep", lat: 10.5593, lon: 72.6358 },
  { name: "Puducherry", full: "Puducherry, Puducherry", lat: 11.9416, lon: 79.8083 },
];

interface ActiveLocation {
  name: string;
  full: string;
  lat: number;
  lon: number;
  source: "gps" | "selected";
}

function Weather({
  activeLoc,
  onSelectCity,
  onDetectGps,
  gpsStatus,
}: {
  activeLoc: ActiveLocation;
  onSelectCity: (cityName: string) => void;
  onDetectGps: () => void;
  gpsStatus: string;
}) {
  const [live, setLive] = useState<{ temp: number | string; humidity: number | string; wind: number | string; condition: string }>({
    temp: "—",
    humidity: "—",
    wind: "—",
    condition: "Loading live...",
  });
  const todayLabel = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  useEffect(() => {
    let active = true;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${activeLoc.lat}&longitude=${activeLoc.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation&timezone=Asia/Kolkata`)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.current) return;
        const rain = Number(data.current.precipitation || 0);
        setLive({
          temp: Math.round(Number(data.current.temperature_2m ?? 26)),
          humidity: Math.round(Number(data.current.relative_humidity_2m ?? 60)),
          wind: Math.round(Number(data.current.wind_speed_10m ?? 8)),
          condition: `${rain > 0 ? "Light Rain" : "Clear / Mild"} · ${activeLoc.source === "gps" ? "Live GPS" : "Live"}`,
        });
      })
      .catch(() => {
        if (active) setLive((prev) => ({ ...prev, condition: "Weather unavailable" }));
      });
    return () => { active = false; };
  }, [activeLoc.lat, activeLoc.lon, activeLoc.source]);

  return (
    <section className="panel weather-panel">
      <div className="weather-top">
        <div>
          <select
            aria-label="Weather city"
            value={activeLoc.source === "gps" ? "__gps__" : activeLoc.name}
            onChange={(e) => {
              if (e.target.value !== "__gps__") onSelectCity(e.target.value);
            }}
            style={{ fontWeight: 700, fontSize: 18, background: "transparent", border: 0, cursor: "pointer" }}
          >
            {activeLoc.source === "gps" && (
              <option value="__gps__" style={{ color: "#0f172a" }}>{activeLoc.name} (GPS)</option>
            )}
            {WEATHER_CITIES.map((c) => <option key={c.name} value={c.name} style={{ color: "#0f172a" }}>{c.full}</option>)}
          </select>
          <p>{todayLabel}</p>
        </div>
        <CloudSun size={49} />
      </div>
      <div className="weather-temp">{live.temp}<span>°C</span></div>
      <p className="weather-condition">{live.condition}</p>
      <div className="weather-details"><span><strong>{live.humidity}%</strong> Humidity</span><span><strong>{live.wind} km/h</strong> Wind</span></div>
      <div className="weather-coordinates" style={{ justifyContent: "space-between", width: "100%" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <MapPin size={14} /> {activeLoc.lat.toFixed(4)}° N, {activeLoc.lon.toFixed(4)}° E
        </span>
        <button
          type="button"
          onClick={onDetectGps}
          style={{ border: "1px solid currentColor", borderRadius: 999, padding: "2px 8px", fontSize: 11, background: "transparent", color: "inherit", cursor: "pointer" }}
        >
          {gpsStatus || "Use GPS"}
        </button>
      </div>
    </section>
  );
}

const quickActions: Array<{ title: string; copy: string; icon: LucideIcon; tone: string; href: string }> = [
  { title: "Smart Planning", copy: "Plan safe & smart itineraries", icon: Route, tone: "green", href: appLinks.smartPlanningHome },
  { title: "Nearby Alerts", copy: "Stations, food, places & danger zones", icon: MapPin, href: `${appLinks.smartPlanningHome}/nearby`, tone: "purple" },
  { title: "Safety Center", copy: "Alerts, SOS & safety tools", icon: ShieldCheck, tone: "orange", href: appLinks.safetyCenter },
  { title: "Travel Community", copy: "Connect & share experiences", icon: Users, tone: "blue", href: appLinks.travelCommunity },
  { title: "Leaderboard", copy: "Earn points & climb ranks", icon: Trophy, tone: "purple", href: "/leaderboard" },
];

function QuickActions() {
  return (
    <section className="panel quick-panel"><div className="panel-heading"><h3>Quick Actions</h3></div>
      <div className="quick-grid">{quickActions.map(({ title, copy, icon: Icon, tone, href }) => <Link href={href} className={`quick-card quick-card--${tone}`} key={title}><span className="quick-icon"><Icon size={22} /></span><span><strong>{title}</strong><small>{copy}</small></span><ChevronRight className="quick-arrow" size={18} /></Link>)}</div>
    </section>
  );
}

function TravelStats() {
  const [period, setPeriod] = useState("six");
  const isYear = period === "year";
  const points = isYear
    ? [[48,155],[176,130],[312,108],[441,88],[570,62],[694,28]]
    : [[48,145],[176,122],[312,91],[441,112],[570,78],[694,39]];
  const labels = isYear ? ["Q1","Q2","Q3","Q4","Now","Goal"] : ["Dec","Jan","Feb","Mar","Apr","May"];
  const linePath = `M${points.map(([x, y]) => `${x},${y}`).join(" L")}`;
  return (
    <section className="panel stats-panel">
      <div className="panel-heading"><h3>Your Travel Stats</h3><Select value={period} onValueChange={setPeriod}><SelectTrigger className="period-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="six">Last 6 months</SelectItem><SelectItem value="year">This year</SelectItem></SelectContent></Select></div>
      <div className="stats-row"><div><strong>{isYear ? "19" : "12"}</strong><span>Trips</span></div><div><strong>{isYear ? "44" : "28"}</strong><span>Places Explored</span></div><div><strong>{isYear ? "9" : "6"}</strong><span>Regions Visited</span></div><div><strong>{isYear ? "2,180" : "1,250"}</strong><span>Safety Points</span></div></div>
      <div className="chart-wrap" aria-label="Trips over selected period">
        <svg viewBox="0 0 720 188" role="img"><defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#30a75a" stopOpacity=".24"/><stop offset="1" stopColor="#30a75a" stopOpacity=".02"/></linearGradient></defs>
          {[30,72,114,156].map((y) => <line key={y} x1="38" y1={y} x2="700" y2={y} className="chart-gridline" />)}
          <path d={`${linePath} L694,168 L48,168 Z`} fill="url(#chartFill)" />
          <path d={linePath} className="chart-line" />
          {points.map(([x,y]) => <circle key={x} cx={x} cy={y} r="4.5" className="chart-dot" />)}
          {points.map(([x], idx) => <text key={labels[idx]} x={x} y="185" textAnchor="middle" className="chart-label">{labels[idx]}</text>)}
        </svg>
      </div>
    </section>
  );
}

const alerts = [
  { title: "Heavy Rain Alert", place: "Manali, Himachal Pradesh", time: "10 mins ago", level: "Moderate", tone: "orange" },
  { title: "Landslide Warning", place: "Near Solang Valley, Manali", time: "1 hour ago", level: "High", tone: "red" },
  { title: "Traffic Jam Reported", place: "NH-3, Manali Highway", time: "2 hours ago", level: "Moderate", tone: "orange" },
];

function RecentAlerts() {
  return (
    <section className="panel alerts-panel"><div className="panel-heading"><h3>Recent Alerts</h3><Link href="/dashboard?view=alerts">View All <ChevronRight size={15} /></Link></div>
      <div className="alert-list">{alerts.map((alert) => <article className="alert-row" key={alert.title}><span className={`alert-icon alert-icon--${alert.tone}`}><AlertTriangle size={18} /></span><div className="alert-copy"><strong>{alert.title}</strong><p><MapPin size={12} /> {alert.place}</p></div><div className="alert-meta"><time>{alert.time}</time><span className={`severity severity--${alert.tone}`}>{alert.level}</span></div></article>)}</div>
    </section>
  );
}

const DashboardAssistantPanel = lazy(() => import("@/components/dashboard-assistant-panel"));

function ChatAssistant() {
  const [open, setOpen] = useState(false);
  return (
    <div className="chat-wrap">
      {open && (
        <Suspense fallback={null}>
          <DashboardAssistantPanel onClose={() => setOpen(false)} />
        </Suspense>
      )}
      <button type="button" className="chat-button" onClick={() => setOpen((v) => !v)} aria-label="Open SAFARA assistant">
        <MessageCircle size={24} />
      </button>
    </div>
  );
}

export default function SafaraDashboard() {
  const { user } = useAuth();
  const [activeLoc, setActiveLoc] = useState<ActiveLocation>({
    ...WEATHER_CITIES[0],
    source: "selected",
  });
  const [gpsStatus, setGpsStatus] = useState("Use GPS");

  const detectGpsLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("No GPS");
      return;
    }
    setGpsStatus("Locating...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setActiveLoc({ name: "My Location", full: `${lat.toFixed(2)}° N, ${lon.toFixed(2)}° E`, lat, lon, source: "gps" });
        setGpsStatus("GPS Live");
        fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`)
          .then((res) => res.json())
          .then((data) => {
            const addr = data?.address || {};
            const city = addr.city || addr.town || addr.village || addr.state_district || "My Location";
            const state = addr.state || "";
            setActiveLoc({ name: city, full: state ? `${city}, ${state}` : city, lat, lon, source: "gps" });
          })
          .catch(() => { /* keep coordinate label */ });
      },
      () => {
        setGpsStatus("Pick City");
      },
      { timeout: 6000 },
    );
  };

  useEffect(() => {
    detectGpsLocation();
  }, []);

  const handleSelectCity = (cityName: string) => {
    const found = WEATHER_CITIES.find((c) => c.name === cityName);
    if (found) {
      setActiveLoc({ ...found, source: "selected" });
      setGpsStatus("Use GPS");
    }
  };

  return (
    <SidebarProvider style={{ "--sidebar-width": "236px" } as CSSProperties}>
      <SafaraSidebar />
      <SidebarInset className="dashboard-shell">
        <Header />
        <main className="dashboard-main">
          <Hero locationLabel={activeLoc.full} />
          <div className="overview-grid">
            <SafetyStatus activeLoc={activeLoc} userPhone={user.phone} />
            <CurrentTrip />
            <Weather activeLoc={activeLoc} onSelectCity={handleSelectCity} onDetectGps={detectGpsLocation} gpsStatus={gpsStatus} />
          </div>
          <QuickActions />
          <div className="bottom-grid"><TravelStats /><RecentAlerts /></div>
          <footer className="dashboard-footer"><span>© 2026 SAFARA. Travel informed. Travel safe.</span><span><Link href="/profile">Privacy</Link><Link href="/dashboard?view=help">Help Center</Link></span></footer>
        </main>
        <ChatAssistant />
      </SidebarInset>
    </SidebarProvider>
  );
}
