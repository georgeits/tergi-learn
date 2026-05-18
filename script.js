const ADMIN_EMAIL = "giorgijavakhishvili75@gmail.com";
const ADMIN_PASSWORD = "tyqnez-sEwjab-tojpi1nungio267";
const LS_AUTHORS = "mindaAuthors";
const LS_PAYMENTS = "pendingPayments";
// Static-host (GitHub Pages) auth persistence keys.
const LS_USERS = "users";
const LS_CURRENT_USER = "currentUser";
const SUPABASE_URL = "https://gqctcbdhtzlqlqisqzxj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_uhnpDCXo2JB6c2KVXGYivw_Op4h7rQS";

const starterAuthors = [
  ["იაკობ ხუცესი", "შუშანიკის წამება"], ["იოვანე საბანისძე", "აბო თბილელის წამება"],
  ["გიორგი მერჩულე", "გრიგოლ ხანძთელის ცხოვრება"], ["შოთა რუსთაველი", "ვეფხისტყაოსანი"],
  ["სულხან-საბა ორბელიანი", "სიბრძნე სიცრუისა"], ["დავით გურამიშვილი", "დავითიანი"],
  ["ალექსანდრე ჭავჭავაძე", "გოგჩა"], ["გრიგოლ ორბელიანი", "სადღეგრძელო"],
  ["ნიკოლოზ ბარათაშვილი", "ბედი ქართლისა"], ["ილია ჭავჭავაძე", "კაცია-ადამიანი?!"],
  ["აკაკი წერეთელი", "გამზრდელი"], ["ალექსანდრე ყაზბეგი", "ხევისბერი გოჩა"],
  ["ვაჟა-ფშაველა", "სტუმარ-მასპინძელი"], ["დავით კლდიაშვილი", "სამანიშვილის დედინაცვალი"],
  ["ნიკო ლორთქიფანიძე", "შელოცვა რადიოთი"], ["კონსტანტინე გამსახურდია", "დიდოსტატის მარჯვენა"],
  ["მიხეილ ჯავახიშვილი", "ჯაყოს ხიზნები"], ["ლეო ქიაჩელი", "ჰაკი აძბა"],
  ["პოლიკარპე კაკაბაძე", "ყვარყვარე თუთაბერი"], ["გალაკტიონ ტაბიძე", "ლექსები"],
  ["ტიციან ტაბიძე", "ლექსები"], ["პაოლო იაშვილი", "პოეზია"],
  ["გიორგი ლეონიძე", "მარიტა"], ["გურამ რჩეულიშვილი", "ალავერდობა"],
  ["ანა კალანდაძე", "მკვდართა მზე ვარ"], ["ჯემალ ქარჩხაძე", "იგი"],
  ["გურამ დოჩანაშვილი", "კაცი, რომელსაც ლიტერატურა ძლიერ უყვარდა"]
].map(([name, work], index) => ({
  id: `a-${index + 1}`,
  name,
  era: getAuthorEra(index),
  bio: `${name} ქართული ლიტერატურის სასწავლო პროგრამის მნიშვნელოვანი ავტორია.`,
  outline: "საკვანძო თემები: ეპოქა, იდეა, კონფლიქტი, მხატვრული ხერხები და პერსონაჟთა სისტემა.",
  photo: "",
  works: [{
    id: `w-${index + 1}`,
    title: work,
    summary: `${work} - მოკლე, თავებად გააზრებული შინაარსი და გამოცდისთვის მნიშვნელოვანი დეტალები.`,
    analysis: "ანალიზი მოიცავს თემას, იდეას, პრობლემატიკას და ტექსტის მთავარ არგუმენტებს.",
    characters: [{ name: "მთავარი პერსონაჟები", text: "პერსონაჟთა ფუნქცია, ხასიათი და ურთიერთობები ტექსტში." }],
    chapters: [{ title: "თავი 1", text: "ძირითადი მოვლენების მიმოხილვა." }]
  }]
}));

let authors = load(LS_AUTHORS, starterAuthors);
let pendingPayments = load(LS_PAYMENTS, []);
let usersArray = loadUsersArray();
let users = indexUsersByEmail(usersArray);
let session = loadCurrentUser();
let editingAuthorId = null;
let selectedPlan = "premium";
let pendingPaymentPlan = null;
let photoDraft = "";
let authMode = "login";
const supabase = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let useCloudAuthors = false;

const $ = (id) => document.getElementById(id);
const isAdmin = () => session?.email === ADMIN_EMAIL;
const isPremium = () => isAdmin() || users[session?.email]?.plan === "premium";

init();

async function init() {
  bindEvents();
  await initCloudAuthors();
  renderSession();
  renderAuthors();
  renderPayments();
  if (session) switchView(isAdmin() ? "approvals" : "library");
}

function bindEvents() {
  $("menuButton").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.view)));
  document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => closeModal(button.dataset.close)));
  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal(modal.id);
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    document.querySelectorAll(".modal:not(.hidden)").forEach((modal) => closeModal(modal.id));
  });
  $("authButton").addEventListener("click", () => session ? logout() : openAuthModal("login"));
  $("landingLogin").addEventListener("click", () => openAuthModal("login"));
  $("landingRegister").addEventListener("click", () => openAuthModal("register"));
  $("heroRegister").addEventListener("click", () => openAuthModal("register"));
  $("authForm").addEventListener("submit", login);
  $("searchInput").addEventListener("input", renderAuthors);
  $("newAuthorButton").addEventListener("click", () => openAuthorEditor());
  document.querySelectorAll(".subscribe-button").forEach((button) => button.addEventListener("click", () => openPayment(button.dataset.plan)));
  $("payForm").addEventListener("submit", submitPayment);
  $("authorPhoto").addEventListener("change", readAuthorPhoto);
  $("authorForm").addEventListener("submit", saveAuthor);
  $("addChapter").addEventListener("click", () => addChapterField());
  $("addCharacter").addEventListener("click", () => addCharacterField());
  document.querySelectorAll(".landing-subscribe").forEach((button) => button.addEventListener("click", () => openPayment(button.dataset.plan)));
}

function switchView(view) {
  if (view === "approvals" && !isAdmin()) return;
  document.querySelectorAll(".view").forEach((item) => item.classList.add("hidden"));
  $(`${view}View`).classList.remove("hidden");
  document.querySelectorAll(".nav-link").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  $("viewTitle").textContent = { dashboard: "Dashboard", library: "ბიბლიოთეკა", pricing: "ტარიფები", approvals: "გადახდების მართვა" }[view];
  if (window.innerWidth < 900) $("sidebar").classList.remove("open");
}

function renderSession() {
  $("landingShell").classList.toggle("hidden", !!session);
  $("appShell").classList.toggle("hidden", !session);
  $("sidebar").classList.toggle("hidden", !session);
  document.querySelectorAll(".admin-only").forEach((el) => el.classList.toggle("hidden", !isAdmin()));
  $("profileChip").classList.toggle("hidden", !session);
  if (session) {
    const user = users[session.email] || {};
    const displayName = isAdmin() ? "ადმინისტრატორი" : (user.name || session.email);
    $("profileName").textContent = displayName;
    $("profileInitial").textContent = displayName.trim()[0] || "მ";
    $("profilePlan").textContent = isAdmin() ? "ადმინი" : planLabel(user.plan);
  }
  $("authButton").textContent = session ? "გასვლა" : "ავტორიზაცია";
  if (session) switchView(isAdmin() ? "approvals" : "library");
}

function login(event) {
  event.preventDefault();
  const mode = window.authMode || authMode;
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  const name = $("authName").value.trim();
  if (!email || !password) return toast("შეიყვანე email და პაროლი.");
  // Hardcoded admin bypass (always allowed, independent of stored users).
  if (email === ADMIN_EMAIL) {
    session = { email, role: "admin" };
    saveCurrentUser(session);
    closeModal("authModal");
    renderSession();
    renderAuthors();
    switchView("approvals");
    toast("ადმინის რეჟიმი აქტიურია.");
    return;
  }

  // Refresh users from localStorage on each auth attempt (source of truth).
  usersArray = loadUsersArray();
  users = indexUsersByEmail(usersArray);

  const existingUser = users[email];
  if (mode === "register") {
    if (existingUser) return toast("ეს email უკვე რეგისტრირებულია. გამოიყენე ავტორიზაცია.");
    if (!name) return toast("რეგისტრაციისთვის შეიყვანე სახელი და გვარი.");
    const newUser = {
      firstName: name.split(" ")[0] || "",
      lastName: name.split(" ").slice(1).join(" ").trim() || "",
      name,
      email,
      password,
      plan: "free",
      denied: false,
      startedAt: Date.now()
    };
    usersArray.push(newUser);
    saveUsersArray(usersArray);
    users = indexUsersByEmail(usersArray);
    session = { email, role: "user" };
    saveCurrentUser(session);
  } else {
    // Login mode: email + password must match.
    if (!existingUser || existingUser.password !== password) {
      alert("არასწორი მეილი ან პაროლი");
      return;
    }
    session = { email, role: "user" };
    saveCurrentUser(session);
  }

  closeModal("authModal");
  renderSession();
  renderAuthors();
  switchView(isAdmin() ? "approvals" : "library");
  if (pendingPaymentPlan) {
    const plan = pendingPaymentPlan;
    pendingPaymentPlan = null;
    openPayment(plan);
  }
  toast(users[email]?.denied ? "ქვითრის ხელახლა ატვირთვა" : "სესია წარმატებით გაიხსნა.");
}

function logout() {
  session = null;
  localStorage.removeItem(LS_CURRENT_USER);
  renderSession();
  renderAuthors();
}

function renderAuthors() {
  const query = $("searchInput").value.toLowerCase();
  const grid = $("authorGrid");
  const filtered = authors.filter((author) => JSON.stringify(author).toLowerCase().includes(query));
  grid.innerHTML = filtered.map((author) => `
    <article class="author-card">
      <div class="author-cover">
        ${author.photo ? `<img src="${author.photo}" alt="${author.name}">` : `<div class="cover-fallback">${author.name[0]}</div>`}
        <span class="program-badge">სასწავლო პროგრამა</span>
      </div>
      <div class="author-card-body">
        <h3>${author.name}</h3>
        <p>${author.name === "შოთა რუსთაველი" ? "👑 " : ""}${author.bio}</p>
        <div class="works"><button type="button" data-author-profile="${author.id}"><span>იხილე ნაწარმოებები</span><strong>›</strong></button></div>
      </div>
      ${isAdmin() ? `<button class="edit-btn" data-edit="${author.id}">რედაქტირება</button>` : ""}
    </article>
  `).join("");
  grid.querySelectorAll("[data-author-profile]").forEach((button) => button.addEventListener("click", () => openAuthorProfile(button.dataset.authorProfile)));
  grid.querySelectorAll("[data-edit]").forEach((button) => button.addEventListener("click", () => openAuthorEditor(button.dataset.edit)));
}

function openAuthorProfile(authorId) {
  const author = authors.find((item) => item.id === authorId);
  $("workContent").innerHTML = `
    <div class="author-profile-head">
      <div class="portrait profile-portrait">${author.photo ? `<img src="${author.photo}" alt="${author.name}">` : author.name[0]}</div>
      <div>
        <p class="eyebrow">ბიოგრაფია</p>
        <h2>${author.name}</h2>
      </div>
    </div>
    <p class="profile-bio">${author.bio}</p>
    <div class="profile-section-title">
      <h3>ნაწარმოებების ჩამონათვალი</h3>
    </div>
    <div class="profile-work-list">
      ${author.works.map((work) => `<button type="button" data-profile-work="${work.id}"><span>${work.title}</span><strong>›</strong></button>`).join("")}
    </div>
  `;
  $("workContent").querySelectorAll("[data-profile-work]").forEach((button) => {
    button.addEventListener("click", () => openWork(authorId, button.dataset.profileWork));
  });
  openModal("workModal");
}

function openWork(authorId, workId) {
  const author = authors.find((item) => item.id === authorId);
  const work = author.works.find((item) => item.id === workId);
  const locked = !isPremium();
  $("workContent").innerHTML = `
    <p class="eyebrow">${author.name}</p>
    <h2>${work.title}</h2>
    <div class="tabs">
      <button class="tab active" data-tab="summary">შინაარსი</button>
      <button class="tab" data-tab="analysis">გეგმა</button>
      <button class="tab" data-tab="characters">დახასიათება</button>
    </div>
    <div class="tab-panel" id="tabPanel"></div>
    ${locked ? `<div class="lock-layer"><strong>პრემიუმ კონტენტი დაბლოკილია</strong><button class="btn btn-primary" id="unlockNow">გადახდა</button></div>` : ""}
  `;
  const renderTab = (tab) => {
    const content = {
      summary: `<p>${work.summary}</p><div class="chapter-list">${work.chapters.map((c) => `<article><h4>${c.title}</h4><p>${c.text}</p></article>`).join("")}</div>`,
      analysis: `<p>${work.analysis}</p>`,
      characters: work.characters.map((c) => `<article><h4>${c.name}</h4><p>${c.text}</p></article>`).join(""),
    }[tab];
    $("tabPanel").innerHTML = `<div class="${locked ? "blurred" : ""}">${content}</div>`;
  };
  renderTab("summary");
  document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    renderTab(tab.dataset.tab);
  }));
  if (locked) $("unlockNow").addEventListener("click", () => openPayment("premium"));
  openModal("workModal");
}

function openPayment(plan) {
  selectedPlan = plan;
  if (!session) {
    pendingPaymentPlan = plan;
    openAuthModal("login");
    toast("გთხოვთ, ჯერ გაიაროთ ავტორიზაცია.");
    return;
  }
  $("payStatus").textContent = users[session.email]?.denied ? "ქვითრის ხელახლა ატვირთვა" : "";
  $("payInstruction").textContent = `${planLabel(selectedPlan)} პაკეტისთვის დარიცხეთ ${planPrice(selectedPlan)} ლარი და ატვირთეთ ქვითრის სქრინშოთი.`;
  $("payForm").reset();
  openModal("payModal");
}

function submitPayment(event) {
  event.preventDefault();
  const file = $("receiptFile").files[0];
  const reader = new FileReader();
  reader.onload = () => {
    pendingPayments.unshift({
      id: crypto.randomUUID(),
      email: session.email,
      senderName: $("senderName").value.trim(),
      senderPhone: $("senderPhone").value.trim(),
      plan: selectedPlan,
      amount: planPrice(selectedPlan),
      screenshot: reader.result,
      status: "pending",
      submittedAt: Date.now()
    });
    save(LS_PAYMENTS, pendingPayments);
    $("payStatus").textContent = "გადახდა დამუშავების პროცესშია. ადმინისტრატორისგან დასტურს მიიღებთ მალე.";
    renderPayments();
  };
  reader.readAsDataURL(file);
}

function renderPayments() {
  const list = $("paymentsList");
  if (!list) return;
  const pending = pendingPayments.filter((payment) => payment.status === "pending");
  const pendingHtml = pending.length ? pending.map((payment) => `
    <article class="payment-card">
      <a href="${payment.screenshot}" target="_blank" rel="noopener"><img src="${payment.screenshot}" alt="ქვითარი"></a>
      <div>
        <h3>${payment.senderName}</h3>
        <p>მეილი: ${payment.email}</p>
        <p>პაკეტი: ${planLabel(payment.plan)} - ${payment.amount || planPrice(payment.plan)} ლარი</p>
        <p>ტელეფონი: ${payment.senderPhone || "არ არის მითითებული"}</p>
        <p>პაროლი: ${users[payment.email]?.password || "არ არის"}</p>
      </div>
      <div class="payment-actions">
        <button class="btn btn-primary" data-accept="${payment.id}">დადასტურება</button>
        <button class="btn btn-outline" data-deny="${payment.id}">უარყოფა</button>
      </div>
    </article>
  `).join("") : `<p class="empty">მოლოდინში გადახდა არ არის.</p>`;

  const acceptedPayments = pendingPayments.filter((payment) => payment.status === "accepted");
  const acceptedHtml = acceptedPayments.length ? acceptedPayments.map((payment) => `
      <article class="account-card">
        <a href="${payment.screenshot}" target="_blank" rel="noopener"><img src="${payment.screenshot}" alt="ქვითარი"></a>
        <div>
          <h3>${payment.senderName || payment.email}</h3>
          <p>მეილი: ${payment.email}</p>
          <p>პაროლი: ${users[payment.email]?.password || "არ არის"}</p>
          <p>ტელეფონი: ${payment.senderPhone || "არ არის მითითებული"}</p>
          <p>პაკეტი: ${planLabel(payment.plan)} - ${payment.amount || planPrice(payment.plan)} ლარი</p>
          <p>სარგებლობის დღეები: ${daysSince(payment.acceptedAt)} დღე</p>
        </div>
        <div class="payment-actions">
          <button class="btn btn-outline" data-stop-access="${payment.email}">წვდომის შეწყვეტა</button>
        </div>
      </article>
    `).join("") : `<p class="empty">დადასტურებული მომხმარებლები ჯერ არ არის.</p>`;

  list.innerHTML = `
    <section>
      <h3 class="approvals-title">მოლოდინში გადახდები</h3>
      ${pendingHtml}
    </section>
    <section>
      <h3 class="approvals-title">დადასტურებული წვდომები</h3>
      ${acceptedHtml}
    </section>
  `;
  list.querySelectorAll("[data-accept]").forEach((b) => b.addEventListener("click", () => decidePayment(b.dataset.accept, true)));
  list.querySelectorAll("[data-deny]").forEach((b) => b.addEventListener("click", () => decidePayment(b.dataset.deny, false)));
  list.querySelectorAll("[data-stop-access]").forEach((b) => b.addEventListener("click", () => stopAccess(b.dataset.stopAccess)));
}

function decidePayment(id, accepted) {
  const payment = pendingPayments.find((item) => item.id === id);
  payment.status = accepted ? "accepted" : "denied";
  // Keep users array as the persisted source of truth.
  usersArray = loadUsersArray();
  users = indexUsersByEmail(usersArray);
  const existingUser = users[payment.email] || {};
  const updatedUser = {
    ...existingUser,
    email: payment.email,
    name: payment.senderName || existingUser.name || payment.email,
    plan: accepted ? payment.plan : "free",
    denied: !accepted,
    senderName: payment.senderName || existingUser.senderName || "",
    senderPhone: payment.senderPhone || existingUser.senderPhone || "",
    startedAt: accepted ? (existingUser.startedAt || Date.now()) : existingUser.startedAt
  };
  usersArray = usersArray.map((u) => u.email === payment.email ? { ...u, ...updatedUser } : u);
  if (!usersArray.some((u) => u.email === payment.email)) usersArray.push(updatedUser);
  saveUsersArray(usersArray);
  users = indexUsersByEmail(usersArray);
  if (accepted) payment.acceptedAt = payment.acceptedAt || Date.now();
  save(LS_PAYMENTS, pendingPayments);
  renderPayments();
  toast(accepted ? "მომხმარებელი Premium-ზე განახლდა." : "ქვითრის ხელახლა ატვირთვა");
}

function stopAccess(email) {
  usersArray = loadUsersArray();
  users = indexUsersByEmail(usersArray);
  const existingUser = users[email];
  if (!existingUser) return;
  const updatedUser = { ...existingUser, plan: "free", denied: true };
  usersArray = usersArray.map((u) => u.email === email ? { ...u, ...updatedUser } : u);
  saveUsersArray(usersArray);
  users = indexUsersByEmail(usersArray);
  renderPayments();
  toast("წვდომა შეწყდა.");
}

function planLabel(plan) {
  return plan === "premium" ? "პრემიუმ" : "საბაზისო";
}

function planPrice(plan) {
  return plan === "premium" ? 10 : 5;
}

function openAuthorEditor(id = null) {
  editingAuthorId = id;
  const author = id ? authors.find((item) => item.id === id) : { name: "", bio: "", outline: "", photo: "", works: [{ title: "", summary: "", analysis: "", chapters: [], characters: [] }] };
  photoDraft = author.photo || "";
  $("editTitle").textContent = id ? "ავტორის რედაქტირება" : "ახალი ავტორი";
  $("authorName").value = author.name;
  $("authorBio").value = author.bio;
  $("authorOutline").value = author.outline;
  $("chapterEditor").innerHTML = "";
  $("characterEditor").innerHTML = "";
  (author.works[0].chapters.length ? author.works[0].chapters : [{ title: "", text: "" }]).forEach(addChapterField);
  (author.works[0].characters.length ? author.works[0].characters : [{ name: "", text: "" }]).forEach(addCharacterField);
  openModal("editModal");
}

function addChapterField(chapter = { title: "", text: "" }) {
  const row = document.createElement("div");
  row.className = "repeat-row";
  row.innerHTML = `<input placeholder="თავის სათაური" value="${chapter.title || ""}"><textarea placeholder="შინაარსი">${chapter.text || ""}</textarea><button type="button">წაშლა</button>`;
  row.querySelector("button").addEventListener("click", () => row.remove());
  $("chapterEditor").appendChild(row);
}

function addCharacterField(character = { name: "", text: "" }) {
  const row = document.createElement("div");
  row.className = "repeat-row";
  row.innerHTML = `<input placeholder="პერსონაჟი" value="${character.name || ""}"><textarea placeholder="დახასიათება">${character.text || ""}</textarea><button type="button">წაშლა</button>`;
  row.querySelector("button").addEventListener("click", () => row.remove());
  $("characterEditor").appendChild(row);
}

function readAuthorPhoto() {
  const file = $("authorPhoto").files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => photoDraft = reader.result;
  reader.readAsDataURL(file);
}

function saveAuthor(event) {
  event.preventDefault();
  const chapters = [...$("chapterEditor").children].map((row) => ({ title: row.querySelector("input").value, text: row.querySelector("textarea").value }));
  const characters = [...$("characterEditor").children].map((row) => ({ name: row.querySelector("input").value, text: row.querySelector("textarea").value }));
  const data = {
    id: editingAuthorId || crypto.randomUUID(),
    name: $("authorName").value,
    bio: $("authorBio").value,
    outline: $("authorOutline").value,
    photo: photoDraft,
    works: [{ id: "w-1", title: $("authorOutline").value.split("\n")[0] || "ნაწარმოები", summary: "განახლებული შინაარსი.", analysis: $("authorOutline").value, chapters, characters }]
  };
  authors = editingAuthorId ? authors.map((item) => item.id === editingAuthorId ? data : item) : [data, ...authors];
  save(LS_AUTHORS, authors);
  syncAuthorToCloud(data);
  closeModal("editModal");
  renderAuthors();
}

function openModal(id) {
  document.querySelectorAll(".modal").forEach((modal) => {
    modal.classList.toggle("hidden", modal.id !== id);
  });
}
function closeModal(id) { $(id).classList.add("hidden"); }
function load(key, fallback) { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2600);
}

function openAuthModal(mode) {
  authMode = mode;
  window.authMode = mode;
  $("authForm").reset();
  $("authNameLabel").classList.toggle("hidden", mode !== "register");
  $("authName").required = mode === "register";
  $("authSubmit").textContent = mode === "register" ? "რეგისტრაცია" : "შესვლა";
  $("authHint").textContent = mode === "register"
    ? "ახალი ანგარიშის შესაქმნელად შეავსე email და პაროლი."
    : "თუ ანგარიში არ გაქვს, ჯერ რეგისტრაცია გაიარე.";
  openModal("authModal");
}

function loadUsersArray() {
  // Optional migration from older object-based storage if present.
  const legacy = localStorage.getItem("mindaUsers");
  if (legacy && !localStorage.getItem(LS_USERS)) {
    try {
      const obj = JSON.parse(legacy) || {};
      const arr = Object.entries(obj).map(([email, u]) => ({
        email,
        password: u.password || "",
        name: u.name || u.senderName || "",
        plan: u.plan || "free",
        denied: !!u.denied,
        startedAt: u.startedAt || Date.now(),
        senderName: u.senderName || "",
        senderPhone: u.senderPhone || ""
      }));
      localStorage.setItem(LS_USERS, JSON.stringify(arr));
    } catch {
      // ignore
    }
  }
  const raw = localStorage.getItem(LS_USERS);
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsersArray(arr) {
  localStorage.setItem(LS_USERS, JSON.stringify(arr));
}

function indexUsersByEmail(arr) {
  return arr.reduce((acc, user) => {
    if (user?.email) acc[user.email] = user;
    return acc;
  }, {});
}

function loadCurrentUser() {
  const raw = localStorage.getItem(LS_CURRENT_USER);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed?.email) return null;
    return { email: parsed.email, role: parsed.role || (parsed.email === ADMIN_EMAIL ? "admin" : "user") };
  } catch {
    return null;
  }
}

function saveCurrentUser(user) {
  localStorage.setItem(LS_CURRENT_USER, JSON.stringify(user));
}

function daysSince(timestamp) {
  if (!timestamp) return 0;
  const dayMs = 24 * 60 * 60 * 1000;
  return Math.max(0, Math.floor((Date.now() - timestamp) / dayMs));
}

async function initCloudAuthors() {
  if (!supabase) return;
  try {
    const { data, error } = await supabase
      .from("authors")
      .select("id,name,bio,outline,photo,works")
      .order("name", { ascending: true });
    if (error) throw error;
    if (Array.isArray(data) && data.length) {
      authors = data.map(normalizeCloudAuthor);
      save(LS_AUTHORS, authors);
    } else {
      await supabase.from("authors").upsert(authors.map(toCloudAuthor), { onConflict: "id" });
    }
    useCloudAuthors = true;
    subscribeAuthorRealtime();
  } catch (err) {
    console.error("Supabase sync unavailable:", err?.message || err);
    toast("Cloud sync ვერ ჩაიტვირთა. ლოკალური რეჟიმი აქტიურია.");
  }
}

function subscribeAuthorRealtime() {
  if (!supabase) return;
  supabase
    .channel("authors-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "authors" }, async () => {
      const { data } = await supabase.from("authors").select("id,name,bio,outline,photo,works").order("name", { ascending: true });
      if (Array.isArray(data)) {
        authors = data.map(normalizeCloudAuthor);
        save(LS_AUTHORS, authors);
        renderAuthors();
      }
    })
    .subscribe();
}

async function syncAuthorToCloud(author) {
  if (!useCloudAuthors || !supabase) return;
  const { error } = await supabase.from("authors").upsert(toCloudAuthor(author), { onConflict: "id" });
  if (error) toast("Cloud განახლება ვერ მოხდა.");
}

function toCloudAuthor(author) {
  return {
    id: author.id,
    name: author.name,
    bio: author.bio,
    outline: author.outline,
    photo: author.photo || "",
    works: author.works || []
  };
}

function normalizeCloudAuthor(author) {
  return {
    id: author.id,
    name: author.name,
    era: author.era || "",
    bio: author.bio || "",
    outline: author.outline || "",
    photo: author.photo || "",
    works: Array.isArray(author.works) && author.works.length ? author.works : [{
      id: `w-${author.id}`,
      title: "ნაწარმოები",
      summary: "",
      analysis: "",
      characters: [],
      chapters: []
    }]
  };
}

function getAuthorEra(index) {
  if (index <= 2) return "V-X საუკუნეები";
  if (index <= 5) return "XI-XVIII საუკუნეები";
  if (index <= 13) return "XIX საუკუნე";
  return "XX საუკუნე";
}
