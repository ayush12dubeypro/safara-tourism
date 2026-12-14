"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Bell, Camera, ChevronLeft, KeyRound, LockKeyhole, Mail, MapPin, Navigation, Phone, Save, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Switch } from "@/components/ui/switch";
import { SafaraSidebar } from "@/components/safara-dashboard";
import { getInitials, useAuth } from "@/components/auth-context";

const authApi = (process.env.NEXT_PUBLIC_AUTH_API_URL?.trim() || "http://localhost:5179").replace(/\/+$/, "");
const PROFILE_STORAGE_KEY = "safara_profile_v1";

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const [saved, setSaved] = useState(false);
  const [gpsStatus, setGpsStatus] = useState("");
  const [fullName, setFullName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [homeLocation, setHomeLocation] = useState(user.homeLocation || "");
  const [emergencyContactName, setEmergencyContactName] = useState(user.emergencyContactName || "");
  const [emergencyPhone, setEmergencyPhone] = useState(user.emergencyPhone || "");
  const [bloodGroup, setBloodGroup] = useState(user.bloodGroup || "");
  const [medicalNote, setMedicalNote] = useState(user.medicalNote || "");

  const detectCurrentCity = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("GPS unavailable");
      return;
    }
    setGpsStatus("Detecting...");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
          const data = await res.json();
          const addr = data?.address || {};
          const city = addr.city || addr.town || addr.suburb || addr.state_district || "Mumbai";
          const state = addr.state || "Maharashtra";
          setHomeLocation(state ? `${city}, ${state}` : city);
          setGpsStatus("GPS updated");
        } catch {
          setHomeLocation(`${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`);
          setGpsStatus("Coords set");
        }
      },
      () => {
        setGpsStatus("GPS blocked");
        setHomeLocation((prev) => prev || "Mumbai, Maharashtra");
      },
      { timeout: 6000 },
    );
  };

  useEffect(() => {
    let cached: Record<string, string> = {};
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) cached = JSON.parse(raw);
    } catch { /* ignore storage restrictions */ }

    setFullName(user.name || cached.fullName || "");
    setEmail(user.email || cached.email || "");
    setPhone(user.phone || cached.phone || "");
    setEmergencyContactName(user.emergencyContactName || cached.emergencyContactName || "");
    setEmergencyPhone(user.emergencyPhone || cached.emergencyPhone || "");
    setBloodGroup(user.bloodGroup || cached.bloodGroup || "");
    setMedicalNote(user.medicalNote || cached.medicalNote || "");

    const existingHome = user.homeLocation || cached.homeLocation || "";
    if (existingHome) {
      setHomeLocation(existingHome);
    } else {
      detectCurrentCity();
    }
  }, [user]);

  const handleSave = async () => {
    const profilePayload = {
      name: fullName,
      fullName,
      email,
      phone,
      homeLocation: homeLocation || "Mumbai, Maharashtra",
      emergencyContactName,
      emergencyPhone,
      bloodGroup,
      medicalNote,
    };
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profilePayload));
    } catch { /* ignore */ }
    if (!user.isGuest) {
      await fetch(`${authApi}/api/auth/profile`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profilePayload),
      }).catch(() => {});
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2400);
  };

  const completionFields = [
    fullName.trim(),
    email.trim(),
    phone.trim(),
    homeLocation.trim(),
    emergencyContactName.trim(),
    emergencyPhone.trim(),
    bloodGroup.trim(),
  ];
  const filledCount = completionFields.filter(Boolean).length;
  const completionPct = Math.round((filledCount / completionFields.length) * 100);
  const earnedRewardPoints = completionPct === 100 ? 150 : filledCount * 20;
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completionPct / 100);
  const initials = getInitials(fullName || user.name);

  return (
    <SidebarProvider style={{ "--sidebar-width": "236px" } as CSSProperties}>
      <SafaraSidebar active="" />
      <SidebarInset className="dashboard-shell profile-shell">
        <header className="profile-header">
          <div className="profile-header-title"><SidebarTrigger className="mobile-menu" /><Link href="/dashboard" className="back-link"><ChevronLeft size={17}/> Dashboard</Link><span /><div><h1>Profile &amp; Settings</h1><p>Manage your personal information, safety details and preferences</p></div></div>
          <button className="button button-primary" onClick={() => void handleSave()}><Save size={16}/>{saved ? "Saved" : "Save Changes"}</button>
        </header>
        <main className="profile-main">
          {saved && <div className="save-banner" role="status"><ShieldCheck size={17}/> Your profile and emergency details have been saved.</div>}
          <section className="profile-summary panel">
            <div className="profile-photo-wrap" style={{ position: "relative", width: 88, height: 88, display: "grid", placeItems: "center" }}>
              <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden="true" style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
                <circle cx="44" cy="44" r={ringRadius} fill="none" stroke="#e2e8f0" strokeWidth="6" />
                <circle
                  cx="44"
                  cy="44"
                  r={ringRadius}
                  fill="none"
                  stroke={completionPct === 100 ? "#10b981" : "#2563eb"}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: "stroke-dashoffset 0.35s ease" }}
                />
              </svg>
              <div className="profile-photo" style={{ width: 64, height: 64 }}>{initials}</div>
              <span
                style={{
                  position: "absolute",
                  bottom: -4,
                  left: "50%",
                  transform: "translateX(-50%)",
                  background: completionPct === 100 ? "#059669" : "#1d4ed8",
                  color: "#fff",
                  fontSize: 10,
                  fontWeight: 800,
                  padding: "2px 7px",
                  borderRadius: 99,
                  border: "2px solid #fff",
                }}
              >
                {completionPct}%
              </span>
              <button aria-label="Change profile picture"><Camera size={14}/></button>
            </div>
            <div className="profile-summary-copy"><h2>{fullName || user.name}</h2><p><Mail size={14}/> {email || "Guest mode (Sign in to sync across devices)"}</p><span><ShieldCheck size={13}/> {completionPct === 100 ? "Safety Profile 100% Verified · +150 Safety Points Unlocked" : `Profile ${completionPct}% complete · ${earnedRewardPoints}/150 Safety Points`}</span></div>
            <button className="button button-outline"><Trash2 size={15}/> Remove Photo</button>
          </section>
          <section className="panel settings-panel" style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 13 }}>Profile Completion: {completionPct}% ({filledCount}/{completionFields.length} fields)</strong>
              <span style={{ fontSize: 12, fontWeight: 700, color: completionPct === 100 ? "#059669" : "#b45309", background: completionPct === 100 ? "#ecfdf5" : "#fffbeb", border: "1px solid currentColor", padding: "3px 10px", borderRadius: 99 }}>
                {completionPct === 100 ? "Reward Unlocked: +150 SAFARA Safety Points!" : `Fill ${completionFields.length - filledCount} more to unlock +150 Safety Points`}
              </span>
            </div>
            <div style={{ height: 10, width: "100%", borderRadius: 99, background: "#e2e8f0", overflow: "hidden" }} aria-label={`Profile completion ${completionPct} percent`}>
              <div style={{ height: "100%", width: `${completionPct}%`, background: completionPct === 100 ? "#10b981" : "#2563eb", transition: "width 0.3s ease" }} />
            </div>
          </section>
          <div className="profile-grid">
            <section className="panel settings-panel">
              <div className="settings-heading"><UserRound/><div><h3>Personal Information</h3><p>Auto-filled from your account &amp; live GPS location</p></div></div>
              <div className="form-grid">
                <label><span>Full name</span><input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" /></label>
                <label><span>Email address</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
                <label><span>Phone number</span><div className="input-icon"><Phone/><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" /></div></label>
                <label>
                  <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span>Home location</span>
                    <button
                      type="button"
                      onClick={detectCurrentCity}
                      style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700, color: "#0f766e", cursor: "pointer", background: "none", border: 0, padding: 0 }}
                    >
                      <Navigation size={11} /> {gpsStatus || "Detect GPS"}
                    </button>
                  </span>
                  <div className="input-icon"><MapPin/><input value={homeLocation} onChange={(e) => setHomeLocation(e.target.value)} placeholder="Mumbai, Maharashtra" /></div>
                </label>
              </div>
            </section>
            <section className="panel settings-panel">
              <div className="settings-heading"><ShieldCheck/><div><h3>Emergency Information</h3><p>Used only when you activate safety assistance</p></div></div>
              <div className="form-grid">
                <label><span>Primary emergency contact name</span><input value={emergencyContactName} onChange={(e) => setEmergencyContactName(e.target.value)} placeholder="Family / Friend Name" /></label>
                <label><span>Alternate / family contact phone</span><input value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} placeholder="+91 98111 22334" /></label>
                <label>
                  <span>Blood group</span>
                  <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                    <option value="">Select blood group</option>
                    <option value="O+">O+</option><option value="O-">O-</option>
                    <option value="A+">A+</option><option value="A-">A-</option>
                    <option value="B+">B+</option><option value="B-">B-</option>
                    <option value="AB+">AB+</option><option value="AB-">AB-</option>
                  </select>
                </label>
                <label><span>Medical note / allergies</span><input value={medicalNote} onChange={(e) => setMedicalNote(e.target.value)} placeholder="Enter allergies or medical notes (optional)" /></label>
              </div>
            </section>
            <section className="panel settings-panel">
              <div className="settings-heading"><LockKeyhole/><div><h3>Security &amp; Privacy</h3><p>Protect your SAFARA account and travel data</p></div></div>
              <div className="preference-list">
                <div><span><KeyRound/><span><strong>Password</strong><small>Managed securely via SAFARA Auth</small></span></span><button className="text-button">Change</button></div>
                <div><span><ShieldCheck/><span><strong>Two-step verification</strong><small>Add an extra layer of protection</small></span></span><Switch defaultChecked /></div>
                <div><span><MapPin/><span><strong>Location sharing</strong><small>Share during active trips and emergencies</small></span></span><Switch defaultChecked /></div>
              </div>
            </section>
            <section className="panel settings-panel">
              <div className="settings-heading"><Bell/><div><h3>Notifications</h3><p>Choose the updates you want to receive</p></div></div>
              <div className="preference-list">
                <div><span><Bell/><span><strong>Safety alerts</strong><small>Critical updates near your location</small></span></span><Switch defaultChecked /></div>
                <div><span><Mail/><span><strong>Trip reminders</strong><small>Planning and check-in reminders</small></span></span><Switch defaultChecked /></div>
                <div><span><UserRound/><span><strong>Community updates</strong><small>Replies and trusted traveler activity</small></span></span><Switch /></div>
              </div>
            </section>
          </div>
          <section className="danger-zone panel"><div><h3>Sign out of SAFARA</h3><p>You can sign in again at any time. Your saved trips will remain secure.</p></div><button onClick={() => void signOut()}>Sign Out</button></section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
