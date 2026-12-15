import type {
  CampusEvent,
  EduPost,
  EduReply,
  Issue,
  TeammateRequest,
  UserProfile,
} from "@/types/campus";

export function getDefaultUserProfiles(): Record<string, UserProfile> {
  return {
    "student@univ.edu": {
      id: "usr-student-1",
      name: "Student User",
      email: "student@univ.edu",
      password: "password123",
      course: "Computer Science",
      year: "2nd Year",
      role: "Student",
      is_admin: false,
      rejected_reports_count: 0,
      is_flagged: false,
    },
    "senior.alumni@univ.edu": {
      id: "usr-senior-1",
      name: "Alex Rivera",
      email: "senior.alumni@univ.edu",
      password: "password123",
      course: "Computer Science",
      year: "4th Year",
      role: "Senior/Alumni",
      is_admin: false,
      rejected_reports_count: 0,
      is_flagged: false,
    },
    "admin@univ.edu": {
      id: "usr-admin-1",
      name: "Campus Admin",
      email: "admin@univ.edu",
      password: "admin123",
      course: "Administration",
      year: "Faculty",
      role: "Admin",
      is_admin: true,
      rejected_reports_count: 0,
      is_flagged: false,
    },
  };
}

export function getDefaultIssues(): Issue[] {
  return [
    {
      id: "iss-101",
      user_id: "usr-senior-1",
      user_name: "Alex Rivera",
      course: "Computer Science",
      building: "Tech Park",
      category: "WiFi",
      description:
        "WiFi access point on 3rd floor Tech Park main lab disconnects every 15 minutes during peak lab hours.",
      photo_url:
        "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=60",
      status: "In Progress",
      upvotes_count: 14,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: "iss-102",
      user_id: "usr-student-2",
      user_name: "Priya Sharma",
      course: "Electronics & Comm",
      building: "Library",
      category: "Electrical",
      description:
        "Power sockets at study desks 12-18 on 2nd floor library are not supplying power.",
      photo_url:
        "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=600&auto=format&fit=crop&q=60",
      status: "Reported",
      upvotes_count: 8,
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ];
}

export function getDefaultEduPosts(): EduPost[] {
  return [
    {
      id: "edu-201",
      user_id: "usr-senior-1",
      user_name: "Alex Rivera",
      user_role: "Senior/Alumni",
      type: "Experience",
      company_name: "Google",
      role_position: "Software Engineering Intern",
      topics: ["DSA", "System Design", "HR"],
      categories: ["Company", "Coding"],
      description:
        "Cracked the 2025 SDE Internship! Focus heavily on Graph algorithms, Dynamic Programming, and clear system design communication during the technical interview rounds.",
      is_verified: true,
      is_outdated: false,
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
      updated_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      id: "edu-202",
      user_id: "usr-student-2",
      user_name: "Priya Sharma",
      user_role: "Student",
      type: "Request",
      company_name: "Amazon",
      role_position: "SDE-1 Role",
      topics: ["DBMS", "OS", "Aptitude"],
      categories: ["Technical"],
      description:
        "What key OS concepts (e.g. semaphores, paging, deadlocks) are most frequently asked in Amazon OA and technical interviews?",
      is_verified: false,
      is_outdated: false,
      created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
      updated_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ];
}

export function getDefaultEduReplies(): EduReply[] {
  return [
    {
      id: "rep-301",
      post_id: "edu-202",
      user_id: "usr-senior-1",
      user_name: "Alex Rivera (Senior)",
      user_role: "Senior/Alumni",
      content:
        "Focus on Process vs Thread synchronization, Banker Algorithm for Deadlocks, and Page replacement policies. Guaranteed 2-3 questions in round 1!",
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ];
}

export function getDefaultEvents(): CampusEvent[] {
  return [
    {
      id: "evt-401",
      created_by: "usr-admin",
      title: "Campus HackNation 2026",
      type: "Hackathon",
      domains: ["Web Dev", "AI/ML", "Mobile"],
      event_date: "2026-08-25",
      team_size: "2-4 members",
      description:
        "Build innovative AI & Web solutions for campus challenges in a 24-hour sprint with prizes worth $5,000!",
      created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
    {
      id: "evt-402",
      created_by: "usr-admin",
      title: "System Design & Distributed Systems Workshop",
      type: "Workshop",
      domains: ["System Design", "Backend", "Cloud"],
      event_date: "2026-08-18",
      team_size: "Solo / Open",
      description:
        "Hands-on session on building scalable microservices, load balancers, and caching systems with alumni tech leads.",
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
  ];
}

export function getDefaultTeammates(): TeammateRequest[] {
  return [
    {
      id: "tm-501",
      event_id: "evt-401",
      user_id: "usr-student-2",
      user_name: "Priya Sharma",
      role_needed: "Frontend Dev",
      message:
        "Building a smart timetable organizer app. Need a frontend dev experienced in HTML/CSS/JS or React!",
      contact_info: "priya.s@univ.edu / Discord: @priyadev",
      created_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ];
}
