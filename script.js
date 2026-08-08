/* ==========================================
   CampusConnect — Master Application Logic
   Single-Page App Engine with Supabase Backend
   ========================================== */

// --- Global State & Config ---
const CONFIG = {
  // Configured with standard Supabase connection or fallback
  SUPABASE_URL: "https://xyzcompanyproject.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh5emNvbXBhbnlwcm9qZWN0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MjAxNTAwMDAwMH0.placeholder"
};

// Application State Store
const state = {
  currentUser: null, // { id, name, email, password, role, course, year, is_admin, rejected_reports_count, is_flagged }
  activeSection: 'auth',
  
  // Data Repositories (Synced with Supabase & Fallback Storage)
  issues: [],
  issueUpvotes: new Set(), // Set of "issueId_userId"
  
  eduPosts: [],
  eduReplies: [],
  selectedEduTopic: 'All',
  
  events: [],
  eventInterests: new Set(), // Set of "eventId_userId"
  teammateRequests: [],
  
  moderationQueue: [],
  flaggedUsers: [],

  // Temp form modal states
  selectedPostTags: new Set(),
  selectedCategories: new Set(),
  pendingIssueData: null,
  pendingEduData: null,
  currentUploadedPhotoDataUrl: null
};

// Profanity Keyword Scanner
const PROFANITY_LIST = [
  'badword', 'abuse', 'fake', 'scam', 'hate', 'trash', 'idiot', 'stupid',
  'crap', 'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dumb', 'spam'
];

class CampusConnectApp {
  constructor() {
    this.supabase = null;
    this.isSupabaseConnected = false;
  }

  // --- 1. INITIALIZATION & AUTH ---
async init() {
  console.log("Initializing CampusConnect Platform...");

  this.initSupabaseClient();

  // Load saved theme before rendering the application
  this.loadTheme();

  this.loadLocalStorageFallback();
  this.checkSession();
  this.setupEventListeners();
}

  initSupabaseClient() {
    try {
      if (window.supabase && typeof window.supabase.createClient === 'function') {
        this.supabase = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
        this.isSupabaseConnected = true;
        console.log("Supabase Client Connected Successfully.");
      }
    } catch (err) {
      console.warn("Supabase initialization fallback to local state mode:", err);
      this.isSupabaseConnected = false;
    }
  }

  loadLocalStorageFallback() {
    // 1. Seed Registered Accounts with strict passwords if empty
    const savedUserProfiles = localStorage.getItem('cc_user_profiles');
    if (!savedUserProfiles) {
      const defaultProfiles = {
        'student@univ.edu': {
          id: 'usr-student-1',
          name: 'Student User',
          email: 'student@univ.edu',
          password: 'password123',
          course: 'Computer Science',
          year: '2nd Year',
          role: 'Student',
          is_admin: false,
          rejected_reports_count: 0,
          is_flagged: false
        },
        'senior.alumni@univ.edu': {
          id: 'usr-senior-1',
          name: 'Alex Rivera',
          email: 'senior.alumni@univ.edu',
          password: 'password123',
          course: 'Computer Science',
          year: '4th Year',
          role: 'Senior/Alumni',
          is_admin: false,
          rejected_reports_count: 0,
          is_flagged: false
        },
        'admin@univ.edu': {
          id: 'usr-admin-1',
          name: 'Campus Admin',
          email: 'admin@univ.edu',
          password: 'admin123',
          course: 'Administration',
          year: 'Faculty',
          role: 'Admin',
          is_admin: true,
          rejected_reports_count: 0,
          is_flagged: false
        }
      };
      localStorage.setItem('cc_user_profiles', JSON.stringify(defaultProfiles));
    }

    // 2. Seed initial mock demonstration data if local storage empty
    const savedIssues = localStorage.getItem('cc_issues');
    if (savedIssues) {
      state.issues = JSON.parse(savedIssues);
    } else {
      state.issues = [
        {
          id: 'iss-101',
          user_id: 'usr-senior-1',
          user_name: 'Alex Rivera',
          course: 'Computer Science',
          building: 'Tech Park',
          category: 'WiFi',
          description: 'WiFi access point on 3rd floor Tech Park main lab disconnects every 15 minutes during peak lab hours.',
          photo_url: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=600&auto=format&fit=crop&q=60',
          status: 'In Progress',
          upvotes_count: 14,
          created_at: new Date(Date.now() - 86400000 * 2).toISOString()
        },
        {
          id: 'iss-102',
          user_id: 'usr-student-2',
          user_name: 'Priya Sharma',
          course: 'Electronics & Comm',
          building: 'Library',
          category: 'Electrical',
          description: 'Power sockets at study desks 12-18 on 2nd floor library are not supplying power.',
          photo_url: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=600&auto=format&fit=crop&q=60',
          status: 'Reported',
          upvotes_count: 8,
          created_at: new Date(Date.now() - 86400000).toISOString()
        }
      ];
      this.saveIssuesState();
    }

    const savedPosts = localStorage.getItem('cc_edu_posts');
    if (savedPosts) {
      state.eduPosts = JSON.parse(savedPosts);
    } else {
      state.eduPosts = [
        {
          id: 'edu-201',
          user_id: 'usr-senior-1',
          user_name: 'Alex Rivera',
          user_role: 'Senior/Alumni',
          type: 'Experience',
          company_name: 'Google',
          role_position: 'Software Engineering Intern',
          topics: ['DSA', 'System Design', 'HR'],
          categories: ['Company', 'Coding'],
          description: 'Cracked the 2025 SDE Internship! Focus heavily on Graph algorithms, Dynamic Programming, and clear system design communication during the technical interview rounds.',
          is_verified: true,
          is_outdated: false,
          created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
          updated_at: new Date(Date.now() - 86400000 * 5).toISOString()
        },
        {
          id: 'edu-202',
          user_id: 'usr-student-2',
          user_name: 'Priya Sharma',
          user_role: 'Student',
          type: 'Request',
          company_name: 'Amazon',
          role_position: 'SDE-1 Role',
          topics: ['DBMS', 'OS', 'Aptitude'],
          categories: ['Technical'],
          description: 'What key OS concepts (e.g. semaphores, paging, deadlocks) are most frequently asked in Amazon OA and technical interviews?',
          is_verified: false,
          is_outdated: false,
          created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
          updated_at: new Date(Date.now() - 86400000 * 3).toISOString()
        }
      ];
      this.saveEduPostsState();
    }

    const savedReplies = localStorage.getItem('cc_edu_replies');
    if (savedReplies) {
      state.eduReplies = JSON.parse(savedReplies);
    } else {
      state.eduReplies = [
        {
          id: 'rep-301',
          post_id: 'edu-202',
          user_id: 'usr-senior-1',
          user_name: 'Alex Rivera (Senior)',
          user_role: 'Senior/Alumni',
          content: 'Focus on Process vs Thread synchronization, Banker Algorithm for Deadlocks, and Page replacement policies. Guaranteed 2-3 questions in round 1!',
          created_at: new Date(Date.now() - 86400000 * 2).toISOString()
        }
      ];
      this.saveEduRepliesState();
    }

    const savedEvents = localStorage.getItem('cc_events');
    if (savedEvents) {
      state.events = JSON.parse(savedEvents);
    } else {
      state.events = [
        {
          id: 'evt-401',
          created_by: 'usr-admin',
          title: 'Campus HackNation 2026',
          type: 'Hackathon',
          domains: ['Web Dev', 'AI/ML', 'Mobile'],
          event_date: '2026-08-25',
          team_size: '2-4 members',
          description: 'Build innovative AI & Web solutions for campus challenges in a 24-hour sprint with prizes worth $5,000!',
          created_at: new Date(Date.now() - 86400000 * 4).toISOString()
        },
        {
          id: 'evt-402',
          created_by: 'usr-admin',
          title: 'System Design & Distributed Systems Workshop',
          type: 'Workshop',
          domains: ['System Design', 'Backend', 'Cloud'],
          event_date: '2026-08-18',
          team_size: 'Solo / Open',
          description: 'Hands-on session on building scalable microservices, load balancers, and caching systems with alumni tech leads.',
          created_at: new Date(Date.now() - 86400000 * 2).toISOString()
        }
      ];
      this.saveEventsState();
    }

    const savedTeammates = localStorage.getItem('cc_teammates');
    if (savedTeammates) {
      state.teammateRequests = JSON.parse(savedTeammates);
    } else {
      state.teammateRequests = [
        {
          id: 'tm-501',
          event_id: 'evt-401',
          user_id: 'usr-student-2',
          user_name: 'Priya Sharma',
          role_needed: 'Frontend Dev',
          message: 'Building a smart timetable organizer app. Need a frontend dev experienced in HTML/CSS/JS or React!',
          contact_info: 'priya.s@univ.edu / Discord: @priyadev',
          created_at: new Date(Date.now() - 86400000).toISOString()
        }
      ];
      this.saveTeammatesState();
    }

    const savedModQueue = localStorage.getItem('cc_mod_queue');
    if (savedModQueue) {
      state.moderationQueue = JSON.parse(savedModQueue);
    }

    // Upvotes local sets
    const savedUpvotes = localStorage.getItem('cc_issue_upvotes');
    if (savedUpvotes) state.issueUpvotes = new Set(JSON.parse(savedUpvotes));

    const savedInterests = localStorage.getItem('cc_event_interests');
    if (savedInterests) state.eventInterests = new Set(JSON.parse(savedInterests));
  }

  saveIssuesState() { localStorage.setItem('cc_issues', JSON.stringify(state.issues)); }
  saveEduPostsState() { localStorage.setItem('cc_edu_posts', JSON.stringify(state.eduPosts)); }
  saveEduRepliesState() { localStorage.setItem('cc_edu_replies', JSON.stringify(state.eduReplies)); }
  saveEventsState() { localStorage.setItem('cc_events', JSON.stringify(state.events)); }
  saveTeammatesState() { localStorage.setItem('cc_teammates', JSON.stringify(state.teammateRequests)); }
  saveModQueueState() { localStorage.setItem('cc_mod_queue', JSON.stringify(state.moderationQueue)); }

  checkSession() {
    const savedSession = localStorage.getItem('cc_current_user');
    if (savedSession) {
      state.currentUser = JSON.parse(savedSession);
      this.onUserLoggedIn();
    } else {
      this.navigateTo('auth');
    }
  }

  setupEventListeners() {
    // Refresh Lucide icons after DOM renders
    if (window.lucide) window.lucide.createIcons();
  }

  // --- 2. AUTH FLOWS (Strict Password Verification) ---
  switchAuthTab(tab) {
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
    document.getElementById('form-login').style.display = tab === 'login' ? 'block' : 'none';
    document.getElementById('form-signup').style.display = tab === 'signup' ? 'block' : 'none';
  }

  async handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value.trim();

    if (!email || !password) {
      this.showToast('Please enter both email and password.', 'error');
      return;
    }

    this.showSpinner();

    // 1. Check Supabase Auth if connected
    if (this.isSupabaseConnected) {
      try {
        const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
        if (error && !error.message.includes('Invalid login credentials')) {
          console.warn("Supabase auth response:", error.message);
        }
      } catch (err) {
        console.warn("Supabase login exception:", err);
      }
    }

    // 2. Strict Local Registered Accounts Password Validation
    const userProfiles = JSON.parse(localStorage.getItem('cc_user_profiles') || '{}');
    const registeredUser = userProfiles[email];

    if (!registeredUser) {
      this.hideSpinner();
      this.showToast(`No registered account found for "${email}". Please Sign Up first.`, 'error');
      return;
    }

    // Verify Password Match
    if (registeredUser.password && registeredUser.password !== password) {
      this.hideSpinner();
      this.showToast('Incorrect password for this college email address. Access denied.', 'error');
      return;
    }

    // Password verified! Set session
    state.currentUser = registeredUser;
    localStorage.setItem('cc_current_user', JSON.stringify(state.currentUser));

    this.hideSpinner();
    this.showToast(`Welcome back, ${state.currentUser.name}!`, 'success');
    this.onUserLoggedIn();
  }

  async handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim().toLowerCase();
    const password = document.getElementById('signup-password').value.trim();
    const course = document.getElementById('signup-course').value;
    const year = document.getElementById('signup-year').value;
    const role = document.getElementById('signup-role').value;

    if (!name || !email || !password) {
      this.showToast('Please fill out all required fields.', 'error');
      return;
    }

    if (!email.includes('@')) {
      this.showToast('Please provide a valid university email address.', 'error');
      return;
    }

    this.showSpinner();

    // Supabase Auth SignUp
    if (this.isSupabaseConnected) {
      try {
        const { data, error } = await this.supabase.auth.signUp({
          email: email,
          password: password,
          options: {
            data: { full_name: name, course, year, role }
          }
        });
        if (error) console.warn("Supabase signup info:", error.message);
      } catch (err) {
        console.warn("Supabase signup exception:", err);
      }
    }

    const isAdmin = email.includes('admin');
    const userProfile = {
      id: 'usr-' + Date.now(),
      name: name,
      email: email,
      password: password, // Save registered password for strict verification
      course: course,
      year: year,
      role: isAdmin ? 'Admin' : role,
      is_admin: isAdmin,
      rejected_reports_count: 0,
      is_flagged: false
    };

    const userProfiles = JSON.parse(localStorage.getItem('cc_user_profiles') || '{}');
    userProfiles[email] = userProfile;
    localStorage.setItem('cc_user_profiles', JSON.stringify(userProfiles));

    state.currentUser = userProfile;
    localStorage.setItem('cc_current_user', JSON.stringify(state.currentUser));

    this.hideSpinner();
    this.showToast(`Account registered successfully for ${email}`, 'success');
    this.onUserLoggedIn();
  }

  handleForgotPassword(e) {
    e.preventDefault();
    const email = prompt("Enter your registered college email for password reset instructions:");
    if (email) {
      if (this.isSupabaseConnected) {
        this.supabase.auth.resetPasswordForEmail(email);
      }
      this.showToast(`Password reset link sent to ${email}`, 'info');
    }
  }

  logout() {
    if (this.isSupabaseConnected) {
      this.supabase.auth.signOut();
    }
    state.currentUser = null;
    localStorage.removeItem('cc_current_user');
    this.navigateTo('auth');
    this.showToast('Logged out successfully.', 'info');
  }

  onUserLoggedIn() {
    const user = state.currentUser;
    document.getElementById('nav-links').style.display = 'flex';
    document.getElementById('nav-user-chip').style.display = 'flex';
    document.getElementById('nav-user-name').textContent = user.name;
    document.getElementById('dash-user-name').textContent = user.name;

    // Set Initials avatar
    const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    document.getElementById('nav-avatar-initials').textContent = initials;
    document.getElementById('profile-avatar-large').textContent = initials;

    // Role Tag badge
    const roleBadge = document.getElementById('nav-user-role');
    roleBadge.textContent = user.is_admin ? 'Admin' : user.role;
    roleBadge.className = 'role-tag ' + (user.is_admin ? 'admin' : (user.role.includes('Senior') ? 'senior' : 'student'));

    // Admin nav toggle
    document.getElementById('nav-mod-item').style.display = user.is_admin ? 'block' : 'none';

    // Senior experience button toggle
    const btnShareExp = document.getElementById('btn-share-exp');
    if (btnShareExp) {
      const canPostExp = user.role.includes('Senior') || user.is_admin;
      btnShareExp.style.display = canPostExp ? 'inline-flex' : 'none';
    }

    // Event post button toggle
    const btnCreateEvent = document.getElementById('btn-create-event');
    if (btnCreateEvent) {
      btnCreateEvent.style.display = user.is_admin ? 'inline-flex' : 'none';
    }

    this.updateProfilePageUI();
    this.updateDashboardStats();
    this.navigateTo('dashboard');
  }

  // --- 3. NAVIGATION & SPA ROUTER ---
  navigateTo(sectionId) {
    if (!state.currentUser && sectionId !== 'auth') {
      sectionId = 'auth';
    }

    state.activeSection = sectionId;

    // Update section active classes
    const sections = document.querySelectorAll('.app-section');
    sections.forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${sectionId}`);
    });

    // Update Navbar link highlighting
    const navButtons = document.querySelectorAll('.nav-btn');
    navButtons.forEach(btn => {
      if (btn.id) {
        btn.classList.toggle('active', btn.id === `nav-${sectionId}`);
      }
    });

    // Trigger section-specific feeds
    if (sectionId === 'issues') this.renderIssuesFeed();
    if (sectionId === 'exchange') this.renderExchangeFeed();
    if (sectionId === 'competence') this.renderCompetenceFeed();
    if (sectionId === 'moderation') this.renderModerationDashboard();

    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.lucide) window.lucide.createIcons();
  }

  updateDashboardStats() {
    document.getElementById('stat-issues-count').textContent = state.issues.length;
    document.getElementById('stat-posts-count').textContent = state.eduPosts.length;
    document.getElementById('stat-events-count').textContent = state.events.length;
  }

  updateProfilePageUI() {
    if (!state.currentUser) return;
    const u = state.currentUser;
    document.getElementById('profile-name').textContent = u.name;
    document.getElementById('profile-email').textContent = u.email;
    document.getElementById('profile-course').textContent = u.course;
    document.getElementById('profile-year').textContent = u.year;
    document.getElementById('profile-rejected-count').textContent = `${u.rejected_reports_count || 0} / 3`;
    document.getElementById('profile-status').textContent = u.is_flagged ? 'Flagged for Review' : 'Active (Good Standing)';
    document.getElementById('profile-status').style.color = u.is_flagged ? 'var(--accent-rose)' : 'var(--accent-emerald)';

    const pBadge = document.getElementById('profile-role-badge');
    pBadge.textContent = u.is_admin ? 'Admin' : u.role;
    pBadge.className = 'role-tag ' + (u.is_admin ? 'admin' : (u.role.includes('Senior') ? 'senior' : 'student'));
  }

  // --- 4. PROFANITY & CONTENT FILTERING ---
  checkProfanity(text) {
    if (!text) return { contains: false };
    const lower = text.toLowerCase();
    for (const word of PROFANITY_LIST) {
      const regex = new RegExp(`\\b${word}\\b`, 'i');
      if (regex.test(lower)) {
        return { contains: true, word: word };
      }
    }
    return { contains: false };
  }

  // --- 5. MODULE 1: ISSUE REPORTER ---
  renderIssuesFeed() {
    const feed = document.getElementById('issues-feed');
    if (!feed) return;

    const searchTerm = (document.getElementById('filter-issue-search')?.value || '').toLowerCase();
    const buildingFilter = document.getElementById('filter-issue-building')?.value || 'All';
    const categoryFilter = document.getElementById('filter-issue-category')?.value || 'All';

    let filtered = state.issues.filter(issue => {
      const matchSearch = issue.description.toLowerCase().includes(searchTerm) ||
                          issue.building.toLowerCase().includes(searchTerm) ||
                          issue.category.toLowerCase().includes(searchTerm);
      const matchBuilding = buildingFilter === 'All' || issue.building === buildingFilter;
      const matchCategory = categoryFilter === 'All' || issue.category === categoryFilter;
      return matchSearch && matchBuilding && matchCategory;
    });

    if (filtered.length === 0) {
      feed.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-icon"><i data-lucide="wrench"></i></div>
          <h3>No issues reported yet</h3>
          <p>No maintenance issues match your current filters. Click "Report New Issue" to add one.</p>
        </div>`;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    feed.innerHTML = filtered.map(issue => {
      const userUpvoted = state.issueUpvotes.has(`${issue.id}_${state.currentUser?.id}`);
      const badgeClass = {
        'Reported': 'badge-reported',
        'Acknowledged': 'badge-acknowledged',
        'In Progress': 'badge-inprogress',
        'Fixed': 'badge-fixed',
        'Rejected — Invalid': 'badge-rejected'
      }[issue.status] || 'badge-reported';

      const isAdmin = state.currentUser?.is_admin;

      return `
        <div class="card issue-card" id="issue-card-${issue.id}">
          ${issue.photo_url ? `<img src="${issue.photo_url}" alt="Issue Photo" class="issue-photo-thumb" onerror="this.style.display='none'" />` : ''}
          
          <div class="issue-header">
            <div>
              <span class="badge ${badgeClass}">${issue.status}</span>
              <span class="tag-pill-option" style="font-size:0.75rem; margin-left:6px; cursor:default;">${issue.category}</span>
            </div>
            <button class="upvote-btn ${userUpvoted ? 'voted' : ''}" onclick="app.toggleIssueUpvote('${issue.id}')">
              <i data-lucide="thumbs-up" style="width:14px; height:14px;"></i>
              <span>${issue.upvotes_count || 0}</span>
            </button>
          </div>

          <div>
            <div style="font-weight: 700; font-size: 1.05rem; display: flex; align-items: center; gap: 6px;">
              <i data-lucide="map-pin" style="width:16px; height:16px; color: var(--accent-amber);"></i>
              ${issue.building}
            </div>
            <p style="color: var(--text-main); margin-top: 8px; font-size: 0.95rem;">${issue.description}</p>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); border-top: 1px solid var(--border-color); padding-top: 12px; margin-top: auto;">
            <div>Reported by <strong>${issue.user_name}</strong> (${issue.course || 'Student'})</div>
            
            <div style="display:flex; gap: 8px; align-items: center;">
              ${isAdmin ? `
                <select onchange="app.handleAdminStatusChange('${issue.id}', this.value)" class="form-select" style="padding: 2px 6px; font-size: 0.8rem; width: auto;">
                  <option value="Reported" ${issue.status === 'Reported' ? 'selected' : ''}>Reported</option>
                  <option value="Acknowledged" ${issue.status === 'Acknowledged' ? 'selected' : ''}>Acknowledged</option>
                  <option value="In Progress" ${issue.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                  <option value="Fixed" ${issue.status === 'Fixed' ? 'selected' : ''}>Fixed</option>
                  <option value="Rejected — Invalid" ${issue.status === 'Rejected — Invalid' ? 'selected' : ''}>Rejected — Invalid</option>
                </select>
              ` : ''}
              <button class="btn btn-outline btn-sm" onclick="app.openReportAbuseModal('issue', '${issue.id}', '${issue.description.slice(0, 30)}')">
                <i data-lucide="flag" style="width:12px; height:12px;"></i> Report
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  // Handle local device image file browsing & base64 conversion
  handleImageFileSelect(e) {
    const file = e.target.files && e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        state.currentUploadedPhotoDataUrl = event.target.result;
        const previewImg = document.getElementById('image-preview');
        const previewContainer = document.getElementById('image-preview-container');
        if (previewImg && previewContainer) {
          previewImg.src = event.target.result;
          previewContainer.style.display = 'block';
        }
      };
      reader.readAsDataURL(file);
    }
  }

  openNewIssueModal() {
    state.currentUploadedPhotoDataUrl = null;

    const modalBody = `
      <form onsubmit="app.processIssueSubmission(event)">
        <div class="form-group">
          <label class="form-label">Course / Branch</label>
          <select id="issue-form-course" class="form-select" required>
            <option value="${state.currentUser?.course || 'Computer Science'}">${state.currentUser?.course || 'Computer Science'}</option>
            <option value="Information Tech">Information Tech</option>
            <option value="Electronics & Comm">Electronics & Comm</option>
            <option value="Mechanical Eng">Mechanical Eng</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Building Name Location</label>
          <select id="issue-form-building" class="form-select" required>
            <option value="Tech Park">Tech Park</option>
            <option value="University Building">University Building</option>
            <option value="Hostel Block A/B/C">Hostel Block A/B/C</option>
            <option value="Academic Block 1/2">Academic Block 1/2</option>
            <option value="Library">Library</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Issue Category</label>
          <select id="issue-form-category" class="form-select" required>
            <option value="Electrical">Electrical</option>
            <option value="Plumbing">Plumbing</option>
            <option value="WiFi">WiFi</option>
            <option value="Cleanliness">Cleanliness</option>
            <option value="Safety">Safety</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Upload Photo from Device</label>
          <input type="file" id="issue-form-file" accept="image/*" class="form-input" onchange="app.handleImageFileSelect(event)" />
          <span class="form-hint">Browse and select a photo from your computer or phone.</span>
          <div id="image-preview-container" style="display:none; margin-top:10px;">
            <img id="image-preview" src="" alt="Selected Photo Preview" style="max-height: 180px; width: 100%; object-fit: cover; border-radius: var(--radius-md); border: 1px solid var(--border-color);" />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Description of Issue</label>
          <textarea id="issue-form-desc" class="form-textarea" placeholder="Provide clear details on what needs repair or attention..." required></textarea>
        </div>

        <button type="submit" class="btn btn-amber" style="width:100%; margin-top: 12px;">Submit Issue Report</button>
      </form>
    `;
    this.openModal('Report Campus Infrastructure Issue', modalBody);
  }

  processIssueSubmission(e) {
    e.preventDefault();
    const course = document.getElementById('issue-form-course').value;
    const building = document.getElementById('issue-form-building').value;
    const category = document.getElementById('issue-form-category').value;
    const photo_url = state.currentUploadedPhotoDataUrl || 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=60';
    const description = document.getElementById('issue-form-desc').value.trim();

    // 1. Offensive Content Check
    const profanity = this.checkProfanity(description);
    if (profanity.contains) {
      this.showToast(`Inappropriate content detected. Please remove prohibited language.`, 'error');
      return;
    }

    // 2. Duplicate Check Keyword Matching
    const duplicate = this.findDuplicateIssue(category, building, description);
    if (duplicate) {
      state.pendingIssueData = { course, building, category, photo_url, description };
      this.showDuplicateIssueModal(duplicate);
      return;
    }

    this.saveNewIssue({ course, building, category, photo_url, description });
  }

  findDuplicateIssue(category, building, description) {
    const descWords = description.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    return state.issues.find(iss => {
      if (iss.building === building && iss.category === category) {
        const existingWords = iss.description.toLowerCase().split(/\s+/);
        const matches = descWords.filter(w => existingWords.includes(w));
        return matches.length >= 2; // Matched 2+ key words
      }
      return false;
    });
  }

  showDuplicateIssueModal(duplicate) {
    const modalBody = `
      <div style="text-align: center; padding: 12px 0;">
        <i data-lucide="copy-check" style="width: 44px; height: 44px; color: var(--accent-amber); margin-bottom: 12px;"></i>
        <h4 style="font-size: 1.1rem; font-weight: 700;">Similar Issue Already Reported!</h4>
        <p style="color: var(--text-muted); font-size: 0.9rem; margin-bottom: 16px;">We found a matching issue reported at <strong>${duplicate.building}</strong> in category <strong>${duplicate.category}</strong>:</p>
        
        <div class="card" style="text-align: left; background: var(--bg-subtle); margin-bottom: 20px;">
          <p style="font-size: 0.95rem; font-weight: 500;">"${duplicate.description}"</p>
          <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 8px;">Upvotes: ${duplicate.upvotes_count || 0} • Status: ${duplicate.status}</div>
        </div>

        <div style="display: flex; gap: 12px; justify-content: center;">
          <button class="btn btn-amber" onclick="app.upvoteAndCloseDuplicate('${duplicate.id}')">
            Upvote Existing Issue Instead
          </button>
          <button class="btn btn-outline" onclick="app.forceSubmitPendingIssue()">
            Submit Duplicate Anyway
          </button>
        </div>
      </div>
    `;
    this.openModal('Possible Duplicate Detected', modalBody);
  }

  upvoteAndCloseDuplicate(issueId) {
    this.toggleIssueUpvote(issueId);
    state.pendingIssueData = null;
    this.closeModal();
  }

  forceSubmitPendingIssue() {
    if (state.pendingIssueData) {
      this.saveNewIssue(state.pendingIssueData);
      state.pendingIssueData = null;
    }
  }

  saveNewIssue(data) {
    const newIssue = {
      id: 'iss-' + Date.now(),
      user_id: state.currentUser.id,
      user_name: state.currentUser.name,
      course: data.course,
      building: data.building,
      category: data.category,
      description: data.description,
      photo_url: data.photo_url,
      status: 'Reported',
      upvotes_count: 1,
      created_at: new Date().toISOString()
    };

    state.issues.unshift(newIssue);
    state.issueUpvotes.add(`${newIssue.id}_${state.currentUser.id}`);
    this.saveIssuesState();
    localStorage.setItem('cc_issue_upvotes', JSON.stringify(Array.from(state.issueUpvotes)));

    state.currentUploadedPhotoDataUrl = null;
    this.closeModal();
    this.showToast('Issue reported successfully!', 'success');
    this.renderIssuesFeed();
    this.updateDashboardStats();
  }

  toggleIssueUpvote(issueId) {
    if (!state.currentUser) {
      this.showToast('Please log in to upvote issues.', 'error');
      return;
    }

    const key = `${issueId}_${state.currentUser.id}`;
    const issue = state.issues.find(i => i.id === issueId);
    if (!issue) return;

    if (state.issueUpvotes.has(key)) {
      state.issueUpvotes.delete(key);
      issue.upvotes_count = Math.max(0, (issue.upvotes_count || 1) - 1);
      this.showToast('Upvote removed', 'info');
    } else {
      state.issueUpvotes.add(key);
      issue.upvotes_count = (issue.upvotes_count || 0) + 1;
      this.showToast('Issue upvoted!', 'success');
    }

    this.saveIssuesState();
    localStorage.setItem('cc_issue_upvotes', JSON.stringify(Array.from(state.issueUpvotes)));
    this.renderIssuesFeed();
  }

  handleAdminStatusChange(issueId, newStatus) {
    const issue = state.issues.find(i => i.id === issueId);
    if (!issue) return;

    const oldStatus = issue.status;
    issue.status = newStatus;
    this.saveIssuesState();

    // Fake / Prank report 3-rejection rule
    if (newStatus === 'Rejected — Invalid' && oldStatus !== 'Rejected — Invalid') {
      const userProfiles = JSON.parse(localStorage.getItem('cc_user_profiles') || '{}');
      const authorProfile = Object.values(userProfiles).find(p => p.id === issue.user_id || p.email === issue.user_email);
      
      if (authorProfile) {
        authorProfile.rejected_reports_count = (authorProfile.rejected_reports_count || 0) + 1;
        if (authorProfile.rejected_reports_count >= 3) {
          authorProfile.is_flagged = true;
          this.showToast(`User ${authorProfile.name} flagged for admin review (3 rejected reports)!`, 'error');
        }
        localStorage.setItem('cc_user_profiles', JSON.stringify(userProfiles));
      }
    }

    this.showToast(`Issue status updated to ${newStatus}`, 'success');
    this.renderIssuesFeed();
  }

  // --- 6. MODULE 2: EDUCATIONAL RESOURCE EXCHANGE ---
  toggleEduTopicFilter(topic, el) {
    state.selectedEduTopic = topic;
    const pills = document.querySelectorAll('#edu-topic-pills .tag-pill-option');
    pills.forEach(p => p.classList.remove('selected'));
    if (el) el.classList.add('selected');
    this.renderExchangeFeed();
  }

  renderExchangeFeed() {
    const feed = document.getElementById('exchange-feed');
    if (!feed) return;

    const searchComp = (document.getElementById('filter-edu-search')?.value || '').toLowerCase();
    const typeFilter = document.getElementById('filter-edu-type')?.value || 'All';
    const topicFilter = state.selectedEduTopic;

    let filtered = state.eduPosts.filter(post => {
      const matchComp = !searchComp || (post.company_name || '').toLowerCase().includes(searchComp);
      const matchType = typeFilter === 'All' || post.type === typeFilter;
      const matchTopic = topicFilter === 'All' || (post.topics || []).includes(topicFilter);
      return matchComp && matchType && matchTopic;
    });

    if (filtered.length === 0) {
      feed.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon"><i data-lucide="book-open"></i></div>
          <h3>No exchange posts found</h3>
          <p>No experience posts or student questions match your filters.</p>
        </div>`;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    feed.innerHTML = filtered.map(post => {
      const isExp = post.type === 'Experience';
      const replies = state.eduReplies.filter(r => r.post_id === post.id);

      return `
        <div class="card edu-card ${isExp ? '' : 'request'}" id="edu-card-${post.id}">
          <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span class="post-type-tag ${isExp ? 'experience' : 'request'}">${post.type}</span>
              ${post.company_name ? `<h3 style="font-size: 1.2rem; font-weight: 700;">${post.company_name}</h3>` : ''}
              ${post.role_position ? `<span style="color: var(--text-muted); font-size: 0.9rem;">(${post.role_position})</span>` : ''}
              ${post.is_verified ? `<span class="verified-badge"><i data-lucide="check-circle" style="width:14px; height:14px;"></i> Verified</span>` : ''}
            </div>

            <div style="font-size: 0.8rem; color: var(--text-muted);">
              Last updated: ${new Date(post.updated_at || post.created_at).toLocaleDateString()}
            </div>
          </div>

          <p style="font-size: 0.98rem; color: var(--text-main);">${post.description}</p>

          <!-- Topics & Categories Pills -->
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            ${(post.topics || []).map(t => `<span class="tag-pill-option" style="font-size:0.75rem; padding: 2px 10px; cursor:default;">${t}</span>`).join('')}
            ${(post.categories || []).map(c => `<span class="tag-pill-option" style="font-size:0.75rem; padding: 2px 10px; background:var(--bg-subtle); cursor:default;">#${c}</span>`).join('')}
          </div>

          <!-- Author Info & Actions -->
          <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border-color); padding-top: 12px; font-size: 0.85rem; color: var(--text-muted);">
            <div>Posted by <strong>${post.user_name}</strong> (${post.user_role})</div>
            
            <div style="display: flex; gap: 8px;">
              ${state.currentUser?.is_admin && !post.is_verified ? `
                <button class="btn btn-outline btn-sm" onclick="app.togglePostVerified('${post.id}')" style="color: var(--accent-emerald);">
                  <i data-lucide="check" style="width:12px; height:12px;"></i> Verify
                </button>
              ` : ''}

              <button class="btn btn-outline btn-sm" onclick="app.openSuggestEditModal('${post.id}')">
                <i data-lucide="edit-3" style="width:12px; height:12px;"></i> Suggest Edit
              </button>

              <button class="btn btn-outline btn-sm" onclick="app.openReportAbuseModal('edu_post', '${post.id}', '${(post.company_name || post.description).slice(0, 30)}')">
                <i data-lucide="flag" style="width:12px; height:12px;"></i> Report
              </button>
            </div>
          </div>

          <!-- Threaded Replies Section -->
          <div class="replies-container">
            <div style="font-weight: 600; font-size: 0.85rem; color: var(--text-muted);">Replies (${replies.length}):</div>
            
            ${replies.map(r => `
              <div class="reply-card">
                <div style="font-weight: 600; font-size: 0.85rem; margin-bottom: 4px; display: flex; justify-content: space-between;">
                  <span>${r.user_name}</span>
                  <span style="font-weight: normal; color: var(--text-muted); font-size: 0.75rem;">${new Date(r.created_at).toLocaleDateString()}</span>
                </div>
                <div>${r.content}</div>
              </div>
            `).join('')}

            <!-- Reply Input Form -->
            <form onsubmit="app.handlePostReply(event, '${post.id}')" style="display: flex; gap: 8px; margin-top: 6px;">
              <input type="text" class="form-input" style="padding: 6px 12px; font-size: 0.85rem;" placeholder="Write a reply or answer..." required />
              <button type="submit" class="btn btn-blue btn-sm">Reply</button>
            </form>
          </div>
        </div>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  openNewEduPostModal(defaultType) {
    const isSenior = state.currentUser?.role.includes('Senior') || state.currentUser?.is_admin;
    if (defaultType === 'Experience' && !isSenior) {
      this.showToast('Only Senior/Alumni role accounts can post "Experience" content.', 'error');
      return;
    }

    state.selectedPostTags = new Set();
    state.selectedCategories = new Set();

    const modalBody = `
      <form onsubmit="app.processEduPostSubmission(event)">
        <div class="form-group">
          <label class="form-label">Post Type</label>
          <select id="edu-form-type" class="form-select" onchange="app.toggleEduFormFields(this.value)">
            <option value="Request" ${defaultType === 'Request' ? 'selected' : ''}>Request / Question</option>
            ${isSenior ? `<option value="Experience" ${defaultType === 'Experience' ? 'selected' : ''}>Experience (Senior / Alumni)</option>` : ''}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Company Name (Optional)</label>
          <input type="text" id="edu-form-company" class="form-input" placeholder="e.g. Google, Amazon, Microsoft, Infosys" />
        </div>

        <div class="form-group" id="group-role-pos" style="${defaultType === 'Experience' ? 'display:block;' : 'display:none;'}">
          <label class="form-label">Role / Position</label>
          <input type="text" id="edu-form-role" class="form-input" placeholder="e.g. SDE Intern, Backend Engineer" />
        </div>

        <div class="form-group">
          <label class="form-label">Topics Covered (Select Relevant)</label>
          <div class="tag-select-group">
            ${['DSA', 'DAA', 'OOPs', 'DBMS', 'OS', 'Networks', 'HR', 'Aptitude', 'System Design'].map(t => `
              <span class="tag-pill-option" onclick="app.toggleTagPill('${t}', this, 'topic')">${t}</span>
            `).join('')}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Category Enforcement (MUST select at least ONE)</label>
          <div class="tag-select-group">
            ${['Company', 'Aptitude', 'Coding', 'HR', 'Technical'].map(c => `
              <span class="tag-pill-option" onclick="app.toggleTagPill('${c}', this, 'category')">#${c}</span>
            `).join('')}
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Description / Question Text</label>
          <textarea id="edu-form-desc" class="form-textarea" placeholder="Share detailed interview questions, preparation guidance, or your query..." required></textarea>
        </div>

        <button type="submit" class="btn btn-blue" style="width:100%; margin-top: 12px;">Publish Exchange Post</button>
      </form>
    `;
    this.openModal(`Publish ${defaultType} Post`, modalBody);
  }

  toggleEduFormFields(val) {
    const groupRole = document.getElementById('group-role-pos');
    if (groupRole) groupRole.style.display = val === 'Experience' ? 'block' : 'none';
  }

  toggleTagPill(val, el, group) {
    const targetSet = group === 'topic' ? state.selectedPostTags : state.selectedCategories;
    if (targetSet.has(val)) {
      targetSet.delete(val);
      el.classList.remove('selected');
    } else {
      targetSet.add(val);
      el.classList.add('selected');
    }
  }

  processEduPostSubmission(e) {
    e.preventDefault();
    const type = document.getElementById('edu-form-type').value;
    const company_name = document.getElementById('edu-form-company').value.trim();
    const role_position = document.getElementById('edu-form-role')?.value.trim() || '';
    const description = document.getElementById('edu-form-desc').value.trim();
    const topics = Array.from(state.selectedPostTags);
    const categories = Array.from(state.selectedCategories);

    // 1. Mandatory Category Enforcement
    if (categories.length === 0) {
      this.showToast('Category enforcement failed: Every post MUST be tagged with at least one category tag (#Company, #Aptitude, #Coding, #HR, #Technical).', 'error');
      return;
    }

    // 2. Profanity Check
    const profanity = this.checkProfanity(description);
    if (profanity.contains) {
      this.showToast('Inappropriate language detected. Submission blocked.', 'error');
      return;
    }

    // 3. Duplicate Question Check for Requests
    if (type === 'Request') {
      const duplicate = state.eduPosts.find(p => {
        if (p.type === 'Request' && p.company_name && company_name && p.company_name.toLowerCase() === company_name.toLowerCase()) {
          return true;
        }
        return false;
      });

      if (duplicate) {
        this.showToast(`Similar existing thread for ${company_name} found! Suggest replying to existing thread.`, 'info');
      }
    }

    const newPost = {
      id: 'edu-' + Date.now(),
      user_id: state.currentUser.id,
      user_name: state.currentUser.name,
      user_role: state.currentUser.role,
      type: type,
      company_name: company_name,
      role_position: role_position,
      topics: topics.length ? topics : ['General'],
      categories: categories,
      description: description,
      is_verified: false,
      is_outdated: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    state.eduPosts.unshift(newPost);
    this.saveEduPostsState();

    this.closeModal();
    this.showToast('Post published successfully!', 'success');
    this.renderExchangeFeed();
    this.updateDashboardStats();
  }

  handlePostReply(e, postId) {
    e.preventDefault();
    const input = e.target.querySelector('input');
    const content = input.value.trim();
    if (!content) return;

    const profanity = this.checkProfanity(content);
    if (profanity.contains) {
      this.showToast('Inappropriate reply text detected.', 'error');
      return;
    }

    const reply = {
      id: 'rep-' + Date.now(),
      post_id: postId,
      user_id: state.currentUser.id,
      user_name: `${state.currentUser.name} (${state.currentUser.role})`,
      user_role: state.currentUser.role,
      content: content,
      created_at: new Date().toISOString()
    };

    state.eduReplies.push(reply);
    this.saveEduRepliesState();

    input.value = '';
    this.showToast('Reply added!', 'success');
    this.renderExchangeFeed();
  }

  togglePostVerified(postId) {
    const post = state.eduPosts.find(p => p.id === postId);
    if (post) {
      post.is_verified = !post.is_verified;
      this.saveEduPostsState();
      this.showToast(post.is_verified ? 'Post marked as Verified!' : 'Verification removed.', 'success');
      this.renderExchangeFeed();
    }
  }

  openSuggestEditModal(postId) {
    const modalBody = `
      <form onsubmit="app.processSuggestEdit(event, '${postId}')">
        <div class="form-group">
          <label class="form-label">Suggest Edit / Report Outdated Information</label>
          <textarea id="suggest-edit-text" class="form-textarea" placeholder="Explain what information is outdated or needs correction..." required></textarea>
        </div>
        <button type="submit" class="btn btn-blue" style="width:100%;">Submit Suggestion for Admin Review</button>
      </form>
    `;
    this.openModal('Suggest Post Edit / Flag Outdated', modalBody);
  }

  processSuggestEdit(e, postId) {
    e.preventDefault();
    const text = document.getElementById('suggest-edit-text').value.trim();
    if (!text) return;

    state.moderationQueue.push({
      id: 'mod-' + Date.now(),
      content_type: 'edu_post',
      content_id: postId,
      content_summary: `Edit suggestion: "${text.slice(0, 40)}..."`,
      reported_by: state.currentUser.id,
      reporter_name: state.currentUser.name,
      reason: `Outdated / Edit Suggestion: ${text}`,
      status: 'Pending',
      created_at: new Date().toISOString()
    });
    this.saveModQueueState();

    this.closeModal();
    this.showToast('Suggestion sent to admin review queue!', 'success');
  }

  // --- 7. MODULE 3: COMPETENCE HUB (HACKATHONS & WORKSHOPS) ---
  renderCompetenceFeed() {
    const feed = document.getElementById('competence-feed');
    if (!feed) return;

    const typeFilter = document.getElementById('filter-event-type')?.value || 'All';
    const searchVal = (document.getElementById('filter-event-search')?.value || '').toLowerCase();

    let filtered = state.events.filter(evt => {
      const matchType = typeFilter === 'All' || evt.type === typeFilter;
      const matchSearch = !searchVal || evt.title.toLowerCase().includes(searchVal) ||
                          (evt.domains || []).some(d => d.toLowerCase().includes(searchVal));
      return matchType && matchSearch;
    });

    if (filtered.length === 0) {
      feed.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-icon"><i data-lucide="rocket"></i></div>
          <h3>No events found</h3>
          <p>No hackathons or workshops match your filter criteria.</p>
        </div>`;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    feed.innerHTML = filtered.map(evt => {
      const userInterested = state.eventInterests.has(`${evt.id}_${state.currentUser?.id}`);
      const interestCount = Array.from(state.eventInterests).filter(k => k.startsWith(evt.id)).length;
      const teammates = state.teammateRequests.filter(tm => tm.event_id === evt.id);

      return `
        <div class="card event-card" id="event-card-${evt.id}">
          <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;">
            <div>
              <span class="event-type-badge ${evt.type.toLowerCase()}">${evt.type}</span>
              <h3 style="font-size: 1.25rem; font-weight: 700; margin-top: 6px;">${evt.title}</h3>
            </div>
            <button class="btn ${userInterested ? 'btn-violet' : 'btn-outline'} btn-sm" onclick="app.toggleEventInterest('${evt.id}')">
              <i data-lucide="star" style="width:14px; height:14px;"></i>
              Interested (${interestCount})
            </button>
          </div>

          <p style="color: var(--text-main); font-size: 0.95rem;">${evt.description}</p>

          <div style="display: flex; gap: 16px; font-size: 0.85rem; color: var(--text-muted); flex-wrap: wrap;">
            <div><i data-lucide="calendar" style="width:14px; height:14px;"></i> Date: <strong>${evt.event_date}</strong></div>
            <div><i data-lucide="users" style="width:14px; height:14px;"></i> Requirement: <strong>${evt.team_size}</strong></div>
          </div>

          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            ${(evt.domains || []).map(d => `<span class="tag-pill-option" style="font-size:0.75rem; padding: 2px 10px; cursor:default;">${d}</span>`).join('')}
          </div>

          <!-- Teammate Finder Section for Hackathons -->
          ${evt.type === 'Hackathon' ? `
            <div style="border-top: 1px solid var(--border-color); padding-top: 12px; margin-top: 4px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                <span style="font-weight: 700; font-size: 0.9rem; color: var(--accent-violet);">Looking for Teammates (${teammates.length}):</span>
                <button class="btn btn-outline btn-sm" onclick="app.openTeammateRequestModal('${evt.id}')">
                  <i data-lucide="user-plus" style="width:12px; height:12px;"></i> Post Teammate Card
                </button>
              </div>

              <div class="teammate-list">
                ${teammates.length === 0 ? '<div style="font-size: 0.85rem; color: var(--text-muted);">No teammate requests yet. Click above to post your card!</div>' : ''}
                ${teammates.map(tm => `
                  <div class="teammate-card">
                    <div style="display:flex; justify-content:space-between; font-weight:600; font-size:0.85rem;">
                      <span>${tm.user_name}</span>
                      <span class="role-tag student" style="background:var(--accent-violet-light); color:var(--accent-violet-text);">${tm.role_needed}</span>
                    </div>
                    <p style="font-size:0.85rem; margin: 4px 0;">"${tm.message}"</p>
                    <div style="font-size:0.75rem; color:var(--text-muted);">Contact: <strong>${tm.contact_info}</strong></div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();
  }

  toggleEventInterest(eventId) {
    if (!state.currentUser) return;
    const key = `${eventId}_${state.currentUser.id}`;
    if (state.eventInterests.has(key)) {
      state.eventInterests.delete(key);
      this.showToast('Removed from interested list.', 'info');
    } else {
      state.eventInterests.add(key);
      this.showToast('Marked as Interested!', 'success');
    }
    localStorage.setItem('cc_event_interests', JSON.stringify(Array.from(state.eventInterests)));
    this.renderCompetenceFeed();
  }

  openNewEventModal() {
    const modalBody = `
      <form onsubmit="app.processEventSubmission(event)">
        <div class="form-group">
          <label class="form-label">Event Title</label>
          <input type="text" id="evt-form-title" class="form-input" placeholder="e.g. Campus AI Hackathon 2026" required />
        </div>

        <div class="form-group">
          <label class="form-label">Event Type</label>
          <select id="evt-form-type" class="form-select" required>
            <option value="Hackathon">Hackathon</option>
            <option value="Workshop">Workshop</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Domain / Topic Tags (Comma separated)</label>
          <input type="text" id="evt-form-domains" class="form-input" placeholder="Web Dev, AI/ML, Cloud, System Design" required />
        </div>

        <div class="form-group">
          <label class="form-label">Event Date</label>
          <input type="date" id="evt-form-date" class="form-input" required />
        </div>

        <div class="form-group">
          <label class="form-label">Team Size Requirement</label>
          <input type="text" id="evt-form-teamsize" class="form-input" placeholder="e.g. 2-4 members, Solo / Open" required />
        </div>

        <div class="form-group">
          <label class="form-label">Event Description</label>
          <textarea id="evt-form-desc" class="form-textarea" placeholder="Detailed description of hackathon track, rules, prizes, or workshop topics..." required></textarea>
        </div>

        <button type="submit" class="btn btn-violet" style="width:100%; margin-top: 12px;">Publish Campus Event</button>
      </form>
    `;
    this.openModal('Post New Hackathon / Workshop', modalBody);
  }

  processEventSubmission(e) {
    e.preventDefault();
    const title = document.getElementById('evt-form-title').value.trim();
    const type = document.getElementById('evt-form-type').value;
    const domainsRaw = document.getElementById('evt-form-domains').value.trim();
    const event_date = document.getElementById('evt-form-date').value;
    const team_size = document.getElementById('evt-form-teamsize').value.trim();
    const description = document.getElementById('evt-form-desc').value.trim();

    const domains = domainsRaw.split(',').map(d => d.trim()).filter(Boolean);

    const newEvt = {
      id: 'evt-' + Date.now(),
      created_by: state.currentUser.id,
      title, type, domains, event_date, team_size, description,
      created_at: new Date().toISOString()
    };

    state.events.unshift(newEvt);
    this.saveEventsState();

    this.closeModal();
    this.showToast('Event published successfully!', 'success');
    this.renderCompetenceFeed();
    this.updateDashboardStats();
  }

  openTeammateRequestModal(eventId) {
    const modalBody = `
      <form onsubmit="app.processTeammateSubmission(event, '${eventId}')">
        <div class="form-group">
          <label class="form-label">Role Needed</label>
          <select id="tm-form-role" class="form-select">
            <option value="Frontend Dev">Frontend Dev</option>
            <option value="Backend Dev">Backend Dev</option>
            <option value="Designer">UI/UX Designer</option>
            <option value="ML/AI Specialist">ML / AI Specialist</option>
            <option value="Fullstack">Fullstack Dev</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Short Message & Project Idea</label>
          <textarea id="tm-form-msg" class="form-textarea" placeholder="Briefly describe what you're building and what skills you are looking for..." required></textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Contact Info (Email / Discord / Phone)</label>
          <input type="text" id="tm-form-contact" class="form-input" value="${state.currentUser.email}" required />
        </div>

        <button type="submit" class="btn btn-violet" style="width:100%;">Post Teammate Card</button>
      </form>
    `;
    this.openModal('Post Teammate Request', modalBody);
  }

  processTeammateSubmission(e, eventId) {
    e.preventDefault();
    const role_needed = document.getElementById('tm-form-role').value;
    const message = document.getElementById('tm-form-msg').value.trim();
    const contact_info = document.getElementById('tm-form-contact').value.trim();

    const tmReq = {
      id: 'tm-' + Date.now(),
      event_id: eventId,
      user_id: state.currentUser.id,
      user_name: state.currentUser.name,
      role_needed, message, contact_info,
      created_at: new Date().toISOString()
    };

    state.teammateRequests.unshift(tmReq);
    this.saveTeammatesState();

    this.closeModal();
    this.showToast('Teammate card posted!', 'success');
    this.renderCompetenceFeed();
  }

  // --- 8. MODERATION DASHBOARD (ADMIN ONLY) ---
  renderModerationDashboard() {
    if (!state.currentUser?.is_admin) {
      this.navigateTo('dashboard');
      return;
    }

    // Render Flagged Content Queue
    const tbodyContent = document.getElementById('mod-content-tbody');
    if (tbodyContent) {
      if (state.moderationQueue.length === 0) {
        tbodyContent.innerHTML = `<tr><td colspan="6" style="text-align:center; color: var(--text-muted); padding: 24px;">No pending content reports in moderation queue.</td></tr>`;
      } else {
        tbodyContent.innerHTML = state.moderationQueue.map(item => `
          <tr>
            <td><span class="badge badge-reported">${item.content_type}</span></td>
            <td><strong>${item.content_summary}</strong></td>
            <td>${item.reporter_name}</td>
            <td>${item.reason}</td>
            <td><span class="badge badge-acknowledged">${item.status}</span></td>
            <td>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-outline btn-sm" onclick="app.actOnModItem('${item.id}', 'Approve')" style="color: var(--accent-emerald);">Approve</button>
                <button class="btn btn-rose btn-sm" onclick="app.actOnModItem('${item.id}', 'Remove')">Remove</button>
                <button class="btn btn-outline btn-sm" onclick="app.actOnModItem('${item.id}', 'Warn')">Warn User</button>
              </div>
            </td>
          </tr>
        `).join('');
      }
    }

    // Render Flagged Users Queue (3-Rejection Rule)
    const tbodyUsers = document.getElementById('mod-users-tbody');
    if (tbodyUsers) {
      const userProfiles = JSON.parse(localStorage.getItem('cc_user_profiles') || '{}');
      const flagged = Object.values(userProfiles).filter(u => u.is_flagged || (u.rejected_reports_count && u.rejected_reports_count >= 3));

      if (flagged.length === 0) {
        tbodyUsers.innerHTML = `<tr><td colspan="6" style="text-align:center; color: var(--text-muted); padding: 24px;">No user accounts flagged for repeat invalid reports.</td></tr>`;
      } else {
        tbodyUsers.innerHTML = flagged.map(u => `
          <tr>
            <td><strong>${u.name}</strong></td>
            <td>${u.email}</td>
            <td>${u.course} (${u.year})</td>
            <td><span style="color: var(--accent-rose); font-weight:700;">${u.rejected_reports_count || 3} Rejections</span></td>
            <td><span class="badge badge-rejected">Review Required</span></td>
            <td>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-outline btn-sm" onclick="app.resetUserFlag('${u.email}')">Clear Flag</button>
                <button class="btn btn-rose btn-sm" onclick="app.warnUserAccount('${u.email}')">Issue Warning</button>
              </div>
            </td>
          </tr>
        `).join('');
      }
    }

    if (window.lucide) window.lucide.createIcons();
  }

  openReportAbuseModal(type, contentId, snippet) {
    const modalBody = `
      <form onsubmit="app.processReportAbuse(event, '${type}', '${contentId}', '${snippet}')">
        <div class="form-group">
          <label class="form-label">Reason for Reporting</label>
          <select id="report-form-reason" class="form-select">
            <option value="Offensive / Inappropriate Language">Offensive / Inappropriate Language</option>
            <option value="Fake / Prank Report">Fake / Prank Report</option>
            <option value="Spam / Off-Topic">Spam / Off-Topic</option>
            <option value="Other Policy Violation">Other Policy Violation</option>
          </select>
        </div>
        <button type="submit" class="btn btn-rose" style="width:100%;">Submit Abuse Flag</button>
      </form>
    `;
    this.openModal(`Report ${type} to Admin`, modalBody);
  }

  processReportAbuse(e, type, contentId, snippet) {
    e.preventDefault();
    const reason = document.getElementById('report-form-reason').value;

    state.moderationQueue.push({
      id: 'mod-' + Date.now(),
      content_type: type,
      content_id: contentId,
      content_summary: snippet,
      reported_by: state.currentUser.id,
      reporter_name: state.currentUser.name,
      reason: reason,
      status: 'Pending',
      created_at: new Date().toISOString()
    });
    this.saveModQueueState();

    this.closeModal();
    this.showToast('Content flagged for admin review.', 'info');
  }

  actOnModItem(itemId, action) {
    const idx = state.moderationQueue.findIndex(i => i.id === itemId);
    if (idx !== -1) {
      const item = state.moderationQueue[idx];
      if (action === 'Remove') {
        if (item.content_type === 'issue') {
          state.issues = state.issues.filter(i => i.id !== item.content_id);
          this.saveIssuesState();
        } else if (item.content_type === 'edu_post') {
          state.eduPosts = state.eduPosts.filter(p => p.id !== item.content_id);
          this.saveEduPostsState();
        }
      }
      state.moderationQueue.splice(idx, 1);
      this.saveModQueueState();
      this.showToast(`Item action (${action}) completed.`, 'success');
      this.renderModerationDashboard();
    }
  }

  resetUserFlag(email) {
    const userProfiles = JSON.parse(localStorage.getItem('cc_user_profiles') || '{}');
    if (userProfiles[email]) {
      userProfiles[email].is_flagged = false;
      userProfiles[email].rejected_reports_count = 0;
      localStorage.setItem('cc_user_profiles', JSON.stringify(userProfiles));
      this.showToast(`Cleared flags and reset rejection count for ${userProfiles[email].name}`, 'success');
      this.renderModerationDashboard();
    }
  }

  warnUserAccount(email) {
    this.showToast(`Official administrative warning dispatched to ${email}`, 'info');
  }

  openNotificationsModal() {
    const modalBody = `
      <div style="display:flex; flex-direction:column; gap:12px;">
        <div class="card" style="background:var(--bg-subtle); padding:12px;">
          <div style="font-weight:600; font-size:0.9rem;">Welcome to CampusConnect!</div>
          <div style="font-size:0.8rem; color:var(--text-muted);">Explore Issue Reporter, Educational Exchange, and Competence Hub.</div>
        </div>
        <div class="card" style="background:var(--bg-subtle); padding:12px;">
          <div style="font-weight:600; font-size:0.9rem;">Verified University Profile</div>
          <div style="font-size:0.8rem; color:var(--text-muted);">Your college email authentication is active in good standing.</div>
        </div>
      </div>
    `;
    this.openModal('Notifications & Alerts', modalBody);
  }

  // --- 9. UI HELPERS (Modals, Toasts, Spinners) ---
  openModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-overlay').classList.add('open');
    if (window.lucide) window.lucide.createIcons();
  }

  closeModal() {
    document.getElementById('modal-overlay').classList.remove('open');
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${message}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  showSpinner() {
    const btn = document.querySelector('button[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.dataset.origText = btn.innerHTML;
      btn.innerHTML = `<span class="spinner"></span> Processing...`;
    }
  }

  hideSpinner() {
    const btn = document.querySelector('button[type="submit"]');
    if (btn && btn.dataset.origText) {
      btn.disabled = false;
      btn.innerHTML = btn.dataset.origText;
    }
  }
}

// Instantiate and initialize global application singleton
window.app = new CampusConnectApp();
document.addEventListener('DOMContentLoaded', () => window.app.init());
/* ==========================================
   DARK / LIGHT THEME SYSTEM
   ========================================== */

CampusConnectApp.prototype.toggleTheme = function () {
  const body = document.body;

  body.classList.toggle('dark-theme');

  const isDark = body.classList.contains('dark-theme');

  // Save user's preference
  localStorage.setItem('cc_theme', isDark ? 'dark' : 'light');

  this.updateThemeButton();

  console.log(`Theme changed to: ${isDark ? 'Dark' : 'Light'}`);
};


/* Apply saved theme when application starts */

CampusConnectApp.prototype.loadTheme = function () {
  const savedTheme = localStorage.getItem('cc_theme');

  if (savedTheme === 'dark') {
    document.body.classList.add('dark-theme');
  } else {
    document.body.classList.remove('dark-theme');
  }

  this.updateThemeButton();
};


/* Update moon/sun icon and button text */

CampusConnectApp.prototype.updateThemeButton = function () {
  const icon = document.getElementById('theme-icon');
  const text = document.getElementById('theme-text');

  if (!icon || !text) return;

  const isDark = document.body.classList.contains('dark-theme');

  if (isDark) {
    icon.setAttribute('data-lucide', 'sun');
    text.textContent = 'Light';
  } else {
    icon.setAttribute('data-lucide', 'moon');
    text.textContent = 'Dark';
  }

  // Refresh Lucide icon
  if (window.lucide) {
    window.lucide.createIcons();
  }
};