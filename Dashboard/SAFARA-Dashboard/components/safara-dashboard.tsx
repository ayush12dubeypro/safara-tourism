"use client";

import Link from "next/link";
import {
  AlertTriangle, Bell, Bot, BriefcaseBusiness, ChevronDown, ChevronRight,
  CloudSun, Compass, ExternalLink, FileText, Globe2, Headphones,
  LayoutDashboard, Map, MapPin, Menu, MessageCircle, Route, ShieldCheck,
  Sparkles, Trophy, Users, X, type LucideIcon,
} from "lucide-react";
import { useState, type CSSProperties } from "react";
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
  { label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { label: "Smart Planning", icon: Route, href: appLinks.smartPlanningHome },
  { label: "Safety Center", icon: ShieldCheck, href: appLinks.safetyCenter },
  { label: "Travel Community", icon: Users, href: appLinks.travelCommunity },
  { label: "Bookings", icon: BriefcaseBusiness, href: "/dashboard?view=bookings" },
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
          <DropdownMenuTrigger asChild><button className="profile-button" aria-label="Open profile options"><span className="avatar">{initials}</span><span className="profile-name">{user.name}</span><ChevronDown size={16} /></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>My account</DropdownMenuLabel><DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/profile">Profile &amp; settings</Link></DropdownMenuItem>
            <DropdownMenuItem>Privacy</DropdownMenuItem><DropdownMenuItem onClick={() => void signOut()}>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="travel-hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <span className="hero-kicker"><Sparkles size={14} /> Your journey, protected</span>
        <h2 id="hero-title">Explore confidently.<br />Travel safely.</h2>
        <p>Plan smarter journeys with<br />real-time safety intelligence.</p>
        <Link className="button button-primary hero-button" href={appLinks.smartPlanningPlanner}>Plan New Trip <ChevronRight size={17} /></Link>
      </div>
      <div className="hero-location"><MapPin size={14} /> Manali, Himachal Pradesh</div>
    </section>
  );
}

const safetyMetrics = [
  { value: "Low", label: "Risk Level", tone: "green" }, { value: "2", label: "Live Alerts", tone: "orange" },
  { value: "5", label: "Trusted Contacts", tone: "blue" }, { value: "12", label: "Safe Places", tone: "purple" },
];

function SafetyStatus() {
  return (
    <section className="panel safety-panel">
      <div className="panel-heading"><h3>Safety Status</h3><span className="live-dot">LIVE</span></div>
      <div className="safe-state"><div className="safe-shield"><ShieldCheck size={39} /></div><div><strong>Safe</strong><p><MapPin size={13} /> Manali, Himachal Pradesh</p></div></div>
      <div className="metric-grid">{safetyMetrics.map((metric) => <div className={`metric-card metric-card--${metric.tone}`} key={metric.label}><span>{metric.value}</span><small>{metric.label}</small></div>)}</div>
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

function Weather() {
  return (
    <section className="panel weather-panel">
      <div className="weather-top"><div><h3>Manali</h3><p>Thursday, 27 August</p></div><CloudSun size={49} /></div>
      <div className="weather-temp">18<span>°C</span></div><p className="weather-condition">Partly Cloudy</p>
      <div className="weather-details"><span><strong>62%</strong> Humidity</span><span><strong>8 km/h</strong> Wind</span></div>
      <div className="weather-coordinates"><MapPin size={14} /> 32.2396° N, 77.1887° E</div>
    </section>
  );
}

const quickActions: Array<{ title: string; copy: string; icon: LucideIcon; tone: string; href: string }> = [
  { title: "Smart Planning", copy: "Plan safe & smart itineraries", icon: Route, tone: "green", href: appLinks.smartPlanningHome },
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
  return (
    <section className="panel stats-panel">
      <div className="panel-heading"><h3>Your Travel Stats</h3><Select defaultValue="six"><SelectTrigger className="period-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="six">Last 6 months</SelectItem><SelectItem value="year">This year</SelectItem></SelectContent></Select></div>
      <div className="stats-row"><div><strong>12</strong><span>Trips</span></div><div><strong>28</strong><span>Places Explored</span></div><div><strong>6</strong><span>Regions Visited</span></div><div><strong>1,250</strong><span>Safety Points</span></div></div>
      <div className="chart-wrap" aria-label="Trips over the last six months">
        <svg viewBox="0 0 720 188" role="img"><defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#30a75a" stopOpacity=".24"/><stop offset="1" stopColor="#30a75a" stopOpacity=".02"/></linearGradient></defs>
          {[30,72,114,156].map((y) => <line key={y} x1="38" y1={y} x2="700" y2={y} className="chart-gridline" />)}
          <path d="M48,145 C106,137 129,116 176,122 C225,128 250,79 312,91 C369,102 393,120 441,112 C493,104 522,69 570,78 C621,87 641,31 694,39 L694,168 L48,168 Z" fill="url(#chartFill)" />
          <path d="M48,145 C106,137 129,116 176,122 C225,128 250,79 312,91 C369,102 393,120 441,112 C493,104 522,69 570,78 C621,87 641,31 694,39" className="chart-line" />
          {[[48,145],[176,122],[312,91],[441,112],[570,78],[694,39]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="4.5" className="chart-dot" />)}
          {[[48,"Dec"],[176,"Jan"],[312,"Feb"],[441,"Mar"],[570,"Apr"],[694,"May"]].map(([x,label]) => <text key={String(label)} x={Number(x)} y="185" textAnchor="middle" className="chart-label">{label}</text>)}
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

function ChatAssistant() {
  const [open, setOpen] = useState(false);
  return <div className="chat-wrap">{open && <div className="chat-card" role="dialog" aria-label="SAFARA travel assistant"><div className="chat-head"><span><Bot size={18}/> SAFARA Assistant</span><button onClick={() => setOpen(false)} aria-label="Close assistant"><X size={17}/></button></div><div className="chat-body"><span className="bot-bubble">Namaste! I can help you plan safely or understand nearby alerts.</span><button>Check my safety status</button><button>Plan a safe route</button></div></div>}<button className="chat-button" onClick={() => setOpen(!open)} aria-label="Open SAFARA assistant"><MessageCircle size={24}/></button></div>;
}

export default function SafaraDashboard() {
  return (
    <SidebarProvider style={{ "--sidebar-width": "236px" } as CSSProperties}>
      <SafaraSidebar />
      <SidebarInset className="dashboard-shell">
        <Header />
        <main className="dashboard-main"><Hero /><div className="overview-grid"><SafetyStatus /><CurrentTrip /><Weather /></div><QuickActions /><div className="bottom-grid"><TravelStats /><RecentAlerts /></div><footer className="dashboard-footer"><span>© 2026 SAFARA. Travel informed. Travel safe.</span><span><Link href="/profile">Privacy</Link><Link href="/dashboard?view=help">Help Center</Link></span></footer></main>
        <ChatAssistant />
      </SidebarInset>
    </SidebarProvider>
  );
}
