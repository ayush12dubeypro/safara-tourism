"use client";

import Link from "next/link";
import { Award, ChevronLeft, Crown, Medal, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { SafaraSidebar } from "@/components/safara-dashboard";
import { getInitials, useAuth } from "@/components/auth-context";
import type { CSSProperties } from "react";

const leaders = [
  { rank: 1, name: "Ananya Sharma", points: 2840, trips: 31 },
  { rank: 2, name: "Rohan Verma", points: 2460, trips: 27 },
  { rank: 3, name: "Meera Nair", points: 2195, trips: 24 },
];

export default function LeaderboardPage() {
  const { user } = useAuth();
  const currentUser = { rank: 4, name: user.name, points: 1250, trips: 12 };
  const standings = [...leaders, currentUser, { rank: 5, name: "Kabir Singh", points: 1120, trips: 11 }];

  return (
    <SidebarProvider style={{ "--sidebar-width": "236px" } as CSSProperties}>
      <SafaraSidebar active="Leaderboard" />
      <SidebarInset className="dashboard-shell leaderboard-shell">
        <header className="profile-header">
          <div className="profile-header-title"><SidebarTrigger className="mobile-menu" /><Link href="/dashboard" className="back-link"><ChevronLeft size={17}/> Dashboard</Link><span /><div><h1>Traveller Leaderboard</h1><p>Earn safety points, travel responsibly and climb the SAFARA rankings</p></div></div>
        </header>
        <main className="leaderboard-main">
          <section className="leaderboard-hero panel">
            <div><span><Sparkles size={15}/> Your current standing</span><h2>Keep exploring, {user.name}</h2><p>You are only 871 points away from the top three.</p></div>
            <div className="leaderboard-rank"><small>YOUR RANK</small><strong>#4</strong><span>1,250 safety points</span></div>
          </section>

          <section className="leaderboard-highlights">
            <article className="panel"><Trophy/><span><small>Safety points</small><strong>1,250</strong></span></article>
            <article className="panel"><ShieldCheck/><span><small>Safe check-ins</small><strong>48</strong></span></article>
            <article className="panel"><Award/><span><small>Badges earned</small><strong>7</strong></span></article>
          </section>

          <section className="panel standings-panel">
            <div className="panel-heading"><h3>Top SAFARA Travellers</h3><span className="leaderboard-season">September season</span></div>
            <div className="standings-list">
              {standings.map((traveller) => {
                const isCurrentUser = traveller.name === user.name;
                return <article className={isCurrentUser ? "standing-row standing-row--you" : "standing-row"} key={`${traveller.rank}-${traveller.name}`}>
                  <span className={`standing-rank standing-rank--${traveller.rank}`}>{traveller.rank === 1 ? <Crown/> : traveller.rank <= 3 ? <Medal/> : `#${traveller.rank}`}</span>
                  <span className="standing-avatar">{getInitials(traveller.name)}</span>
                  <span className="standing-name"><strong>{traveller.name}{isCurrentUser && <em>You</em>}</strong><small>{traveller.trips} completed trips</small></span>
                  <span className="standing-points"><strong>{traveller.points.toLocaleString()}</strong><small>points</small></span>
                </article>;
              })}
            </div>
          </section>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
