"use client";

import React from "react";
import {
  Bell,
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Rocket,
  ShieldAlert,
  User,
  Wrench,
} from "lucide-react";
import type { AppSection, UserProfile } from "@/types/campus";

interface NavbarProps {
  currentUser: UserProfile | null;
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenNotifications: () => void;
  onLogout: () => void;
}

export function getUserInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function getRoleTagClass(user: UserProfile): string {
  if (user.is_admin) return "admin";
  if (user.role.includes("Senior")) return "senior";
  return "student";
}

export function Navbar({
  currentUser,
  activeSection,
  onNavigate,
  onOpenNotifications,
  onLogout,
}: NavbarProps) {
  return (
    <header className="navbar" id="main-navbar">
      <div className="container navbar-inner">
        <button
          type="button"
          className="brand-logo"
          id="logo-link"
          onClick={() => onNavigate(currentUser ? "dashboard" : "auth")}
        >
          <GraduationCap />
          <span>CampusConnect</span>
          <span className="brand-badge">Hub</span>
        </button>

        {currentUser && (
          <ul className="nav-links" id="nav-links">
            <li>
              <button
                type="button"
                className={`nav-btn ${activeSection === "dashboard" ? "active" : ""}`}
                id="nav-home"
                onClick={() => onNavigate("dashboard")}
              >
                <LayoutDashboard size={18} /> Home
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-btn ${activeSection === "issues" ? "active" : ""}`}
                id="nav-issues"
                onClick={() => onNavigate("issues")}
              >
                <Wrench size={18} /> Issues
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-btn ${activeSection === "exchange" ? "active" : ""}`}
                id="nav-exchange"
                onClick={() => onNavigate("exchange")}
              >
                <BookOpen size={18} /> Exchange
              </button>
            </li>
            <li>
              <button
                type="button"
                className={`nav-btn ${activeSection === "competence" ? "active" : ""}`}
                id="nav-competence"
                onClick={() => onNavigate("competence")}
              >
                <Rocket size={18} /> Competence
              </button>
            </li>
            {currentUser.is_admin && (
              <li id="nav-mod-item">
                <button
                  type="button"
                  className={`nav-btn ${activeSection === "moderation" ? "active" : ""}`}
                  id="nav-moderation"
                  onClick={() => onNavigate("moderation")}
                >
                  <ShieldAlert size={18} /> Moderation
                </button>
              </li>
            )}
          </ul>
        )}

        {currentUser && (
          <div className="user-profile-badge" id="nav-user-chip">
            <div className="user-avatar" id="nav-avatar-initials">
              {getUserInitials(currentUser.name)}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span id="nav-user-name" style={{ fontWeight: 600 }}>
                {currentUser.name}
              </span>
              <span
                id="nav-user-role"
                className={`role-tag ${getRoleTagClass(currentUser)}`}
              >
                {currentUser.is_admin ? "Admin" : currentUser.role}
              </span>
            </div>
            <button
              type="button"
              className="nav-btn"
              id="nav-notifications-btn"
              title="Notifications"
              onClick={onOpenNotifications}
              style={{ padding: "6px" }}
            >
              <Bell size={18} />
            </button>
            <button
              type="button"
              className={`nav-btn ${activeSection === "profile" ? "active" : ""}`}
              id="nav-profile-btn"
              title="My Profile"
              onClick={() => onNavigate("profile")}
              style={{ padding: "6px" }}
            >
              <User size={18} />
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              id="nav-logout-btn"
              onClick={onLogout}
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
