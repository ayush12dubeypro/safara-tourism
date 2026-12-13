"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { Bell, Camera, ChevronLeft, KeyRound, LockKeyhole, Mail, MapPin, Phone, Save, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Switch } from "@/components/ui/switch";
import { SafaraSidebar } from "@/components/safara-dashboard";
import { getInitials, useAuth } from "@/components/auth-context";

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const [saved, setSaved] = useState(false);
  const initials = getInitials(user.name);
  return (
    <SidebarProvider style={{ "--sidebar-width": "236px" } as CSSProperties}>
      <SafaraSidebar active="" />
      <SidebarInset className="dashboard-shell profile-shell">
        <header className="profile-header">
          <div className="profile-header-title"><SidebarTrigger className="mobile-menu" /><Link href="/dashboard" className="back-link"><ChevronLeft size={17}/> Dashboard</Link><span /><div><h1>Profile &amp; Settings</h1><p>Manage your personal information, safety details and preferences</p></div></div>
          <button className="button button-primary" onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2400); }}><Save size={16}/>{saved ? "Saved" : "Save Changes"}</button>
        </header>
        <main className="profile-main">
          {saved && <div className="save-banner" role="status"><ShieldCheck size={17}/> Your profile changes have been saved.</div>}
          <section className="profile-summary panel">
            <div className="profile-photo-wrap"><div className="profile-photo">{initials}</div><button aria-label="Change profile picture"><Camera size={16}/></button></div>
            <div className="profile-summary-copy"><h2>{user.name}</h2><p><Mail size={14}/> {user.email}</p><span><ShieldCheck size={13}/> Safety profile verified</span></div>
            <button className="button button-outline"><Trash2 size={15}/> Remove Photo</button>
          </section>
          <div className="profile-grid">
            <section className="panel settings-panel">
              <div className="settings-heading"><UserRound/><div><h3>Personal Information</h3><p>Details used across your SAFARA account</p></div></div>
              <div className="form-grid">
                <label><span>Full name</span><input defaultValue={user.name} /></label>
                <label><span>Email address</span><input type="email" defaultValue={user.email} /></label>
                <label><span>Phone number</span><div className="input-icon"><Phone/><input defaultValue="+91 98765 43210" /></div></label>
                <label><span>Home location</span><div className="input-icon"><MapPin/><input defaultValue="Pune, Maharashtra" /></div></label>
              </div>
            </section>
            <section className="panel settings-panel">
              <div className="settings-heading"><ShieldCheck/><div><h3>Emergency Information</h3><p>Used only when you activate safety assistance</p></div></div>
              <div className="form-grid">
                <label><span>Primary emergency contact</span><input defaultValue="Riya Jaiswal" /></label>
                <label><span>Contact phone</span><input defaultValue="+91 98220 55512" /></label>
                <label><span>Blood group</span><select defaultValue="B+"><option>B+</option><option>A+</option><option>O+</option><option>AB+</option></select></label>
                <label><span>Medical note</span><input placeholder="No known allergies" /></label>
              </div>
            </section>
            <section className="panel settings-panel">
              <div className="settings-heading"><LockKeyhole/><div><h3>Security &amp; Privacy</h3><p>Protect your SAFARA account and travel data</p></div></div>
              <div className="preference-list">
                <div><span><KeyRound/><span><strong>Password</strong><small>Last changed 3 months ago</small></span></span><button className="text-button">Change</button></div>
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
