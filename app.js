const STORAGE_KEY = "onex_mvp_state_v1";
const SUPABASE_URL = "https://rjrfhgccrjrnicaplnfu.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_pkIY23QadFHUsBZg4fXR4w_w-TUAXqq";
const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const defaultState = {
  loggedIn: false,
  user: {
    id: "10500",
    name: "مناضل آياز",
    balance: 430512747784,
    bio: "أهلاً بكم في عالم ONEX الصوتي"
  },
  rooms: [
    { id: "10800", title: "test0 — سهرة وموسيقى", host: "حسين الموسوي", listeners: 24, mics: 8 },
    { id: "20410", title: "مجلس الشباب والسالفة", host: "علي الكاظمي", listeners: 41, mics: 8 },
    { id: "30920", title: "تحديات فزعة والهدايا", host: "نور الهدى", listeners: 19, mics: 8 }
  ],
  activeRoom: null,
  selectedMics: [],
  agents: [
    { name: "وكيل الشحن الرسمي — بغداد", code: "AG-101" },
    { name: "وكيل النقاط والهدايا — البصرة", code: "AG-204" }
  ],
  transactions: [
    { label: "رصيد افتتاحي للمحفظة", amount: "+430,512,747,784" }
  ],
  posts: [
    { author: "محمد (ID: 113711)", text: "أجواء الغرف الصوتية اليوم ممتازة، منو جاهز لجولة فزعة؟", likes: 4 }
  ],
  messages: [
    { sender: "محمد", text: "هلا حسين، جاهز للغرفة الصوتية؟" }
  ],
  tracks: [
    { title: "إيقاع هادئ للغرفة — Track 01", duration: "03:45" },
    { title: "جلسة سمر وموسيقى — Track 02", duration: "04:12" },
    { title: "حماس التحديات — Track 03", duration: "02:58" }
  ],
  currentTrackIndex: 0,
  isPlayingMusic: false,
  game: {
    score: 0,
    round: 0,
    maxRounds: 3,
    timerId: null
  }
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    return { ...structuredClone(defaultState), ...JSON.parse(raw) };
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatNum(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function showView(viewId) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  const target = document.getElementById(viewId);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.target === viewId);
  });

  if (viewId === "view-admin") {
    renderAdminRooms();
  }
}

function renderAll() {
  const authScreen = document.getElementById("auth-screen");
  const mainShell = document.getElementById("main-shell");

  if (!state.loggedIn) {
    authScreen.classList.add("active");
    mainShell.classList.add("hidden");
    return;
  }

  authScreen.classList.remove("active");
  mainShell.classList.remove("hidden");

  const firstChar = (state.user.name || "ح").trim().charAt(0);
  document.getElementById("top-avatar").textContent = firstChar;
  document.getElementById("profile-avatar").textContent = firstChar;
  document.getElementById("top-username").textContent = state.user.name;
  document.getElementById("profile-name").textContent = state.user.name;
  document.getElementById("top-userid").textContent = `ID: ${state.user.id}`;
  document.getElementById("profile-id").textContent = `ONEX ID: ${state.user.id} • المستوى 1`;
  document.getElementById("edit-bio").value = state.user.bio || "";

  const formattedBalance = formatNum(state.user.balance);
  document.getElementById("top-balance").textContent = formattedBalance;
  document.getElementById("wallet-balance").textContent = formattedBalance;

  renderRooms();
  renderRoomStage();
  renderWalletLists();
  renderPosts();
  renderChat();
  renderMusic();
  renderGameStats();
  renderAdminRooms();
}

function renderRooms() {
  const container = document.getElementById("rooms-list");
  container.innerHTML = "";
  state.rooms.forEach(room => {
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `
      <div>
        <div class="card-title">${room.title}</div>
        <div class="card-sub">المضيف: ${room.host} • ID: ${room.id} • ${room.listeners} مستمع</div>
      </div>
      <button class="btn-gold">دخول</button>
    `;
    item.querySelector("button").addEventListener("click", () => {
      state.activeRoom = room;
      state.selectedMics = [];
      saveState();
      renderRoomStage();
    });
    container.appendChild(item);
  });
}

function renderAdminRooms() {
  const container = document.getElementById("admin-rooms-list");
  if (!container) return;
  container.innerHTML = "";

  if (!state.rooms.length) {
    container.innerHTML = `<div class="card-sub">لا توجد غرف حالياً.</div>`;
    return;
  }

  state.rooms.forEach((room, idx) => {
    const item = document.createElement("div");
    item.className = "list-item";
    item.innerHTML = `
      <div>
        <div class="card-title">${room.title}</div>
        <div class="card-sub">المضيف: ${room.host} • ID: ${room.id}</div>
      </div>
      <button class="btn-danger-sm">حذف</button>
    `;
    item.querySelector("button").addEventListener("click", () => {
      if (state.activeRoom && state.activeRoom.id === room.id) {
        state.activeRoom = null;
        state.selectedMics = [];
      }
      state.rooms.splice(idx, 1);
      saveState();
      renderRooms();
      renderRoomStage();
      renderAdminRooms();
    });
    container.appendChild(item);
  });
}

function renderRoomStage() {
  const panel = document.getElementById("active-room-panel");
  if (!state.activeRoom) {
    panel.classList.add("hidden");
    return;
  }

  panel.classList.remove("hidden");
  document.getElementById("stage-room-title").textContent = state.activeRoom.title;
  document.getElementById("stage-room-meta").textContent =
    `ROOM ID: ${state.activeRoom.id} • ${state.activeRoom.mics} مايكات تفاعلية`;

  const micsGrid = document.getElementById("mics-grid");
  micsGrid.innerHTML = "";

  for (let i = 1; i <= state.activeRoom.mics; i++) {
    const isTaken = state.selectedMics.includes(i);
    const slot = document.createElement("div");
    slot.className = `mic-slot ${isTaken ? "active-mic" : ""}`;
    slot.textContent = isTaken ? `مايك ${i} (أنت)` : `مايك ${i} (فارغ)`;
    slot.addEventListener("click", () => {
      if (isTaken) {
        state.selectedMics = state.selectedMics.filter(m => m !== i);
      } else {
        state.selectedMics.push(i);
      }
      saveState();
      renderRoomStage();
    });
    micsGrid.appendChild(slot);
  }
}

function renderWalletLists() {
  const agentsEl = document.getElementById("agents-list");
  agentsEl.innerHTML = "";
  state.agents.forEach(a => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `
      <div>
        <div class="card-title">${a.name}</div>
        <div class="card-sub">رمز الوكيل: ${a.code}</div>
      </div>
      <span class="badge-gold">معتمد</span>
    `;
    agentsEl.appendChild(row);
  });

  const txEl = document.getElementById("tx-list");
  txEl.innerHTML = "";
  state.transactions.forEach(tx => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `
      <span class="card-sub">${tx.label}</span>
      <strong>${tx.amount}</strong>
    `;
    txEl.appendChild(row);
  });
}

function renderPosts() {
  const list = document.getElementById("posts-list");
  list.innerHTML = "";
  state.posts.forEach((p, idx) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-title">${p.author}</div>
      <p class="subtitle" style="margin:8px 0">${p.text}</p>
      <button class="btn-secondary like-btn">إعجاب (${p.likes})</button>
    `;
    card.querySelector(".like-btn").addEventListener("click", () => {
      state.posts[idx].likes += 1;
      saveState();
      renderPosts();
    });
    list.appendChild(card);
  });
}

function renderChat() {
  const box = document.getElementById("chat-box");
  box.innerHTML = "";
  state.messages.forEach(m => {
    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    bubble.innerHTML = `<strong>${m.sender}:</strong> ${m.text}`;
    box.appendChild(bubble);
  });
  box.scrollTop = box.scrollHeight;
}

function renderMusic() {
  const track = state.tracks[state.currentTrackIndex] || state.tracks[0];
  document.getElementById("now-playing-title").textContent = track.title;
  document.getElementById("now-playing-sub").textContent =
    state.isPlayingMusic ? `قيد التشغيل الآن (${track.duration})` : `متوقف • المدة ${track.duration}`;
  document.getElementById("toggle-play-btn").textContent =
    state.isPlayingMusic ? "إيقاف مؤقت" : "تشغيل في الروم";

  const list = document.getElementById("tracks-list");
  list.innerHTML = "";
  state.tracks.forEach((t, idx) => {
    const row = document.createElement("div");
    row.className = "list-item";
    row.innerHTML = `
      <div>
        <div class="card-title">${t.title}</div>
        <div class="card-sub">المدة: ${t.duration}</div>
      </div>
      <button class="btn-gold">اختيار</button>
    `;
    row.querySelector("button").addEventListener("click", () => {
      state.currentTrackIndex = idx;
      state.isPlayingMusic = true;
      saveState();
      renderMusic();
    });
    list.appendChild(row);
  });
}

function renderGameStats() {
  document.getElementById("game-score").textContent = state.game.score;
  document.getElementById("game-round").textContent = `${state.game.round} / ${state.game.maxRounds}`;
}

/* الأحداث */
document.getElementById("login-btn").addEventListener("click", () => {
  const idVal = document.getElementById("login-id").value.trim() || "10500";
  const nameVal = document.getElementById("login-name").value.trim() || "حسين الموسوي";
  state.user.id = idVal;
  state.user.name = nameVal;
  state.loggedIn = true;
  saveState();
  renderAll();
  showView("view-rooms");
});

document.getElementById("logout-btn").addEventListener("click", () => {
  state.loggedIn = false;
  saveState();
  renderAll();
});

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => showView(btn.dataset.target));
});

document.querySelectorAll("[data-jump]").forEach(el => {
  el.addEventListener("click", () => {
    const map = {
      wallet: "view-wallet",
      game: "view-game",
      music: "view-music",
      messages: "view-messages",
      rooms: "view-rooms",
      profile: "view-profile",
      admin: "view-admin"
    };
    if (map[el.dataset.jump]) showView(map[el.dataset.jump]);
  });
});

document.getElementById("open-admin-btn").addEventListener("click", () => {
  showView("view-admin");
});

document.getElementById("admin-add-points-btn").addEventListener("click", () => {
  const targetId = document.getElementById("admin-target-id").value.trim() || state.user.id;
  const amt = Number(document.getElementById("admin-points-amount").value);
  const statusEl = document.getElementById("admin-points-status");

  if (!amt || isNaN(amt)) {
    statusEl.style.color = "#fca5a5";
    statusEl.textContent = "أدخل عدد نقاط صحيح.";
    return;
  }

  state.user.balance = Number(state.user.balance || 0) + amt;
  state.transactions.unshift({
    label: `شحن أدمن إلى ID: ${targetId}`,
    amount: `${amt >= 0 ? "+" : ""}${formatNum(amt)}`
  });
  statusEl.style.color = "#22c55e";
  statusEl.textContent = `تمت إضافة ${formatNum(amt)} نقطة إلى ID: ${targetId}.`;
  saveState();
  renderAll();
});

document.getElementById("admin-set-points-btn").addEventListener("click", () => {
  const targetId = document.getElementById("admin-target-id").value.trim() || state.user.id;
  const amt = Number(document.getElementById("admin-points-amount").value);
  const statusEl = document.getElementById("admin-points-status");

  if (isNaN(amt) || amt < 0) {
    statusEl.style.color = "#fca5a5";
    statusEl.textContent = "أدخل رصيداً صفرياً أو موجباً صحيحاً.";
    return;
  }

  state.user.balance = amt;
  state.transactions.unshift({
    label: `تعيين رصيد أدمن لـ ID: ${targetId}`,
    amount: formatNum(amt)
  });
  statusEl.style.color = "#22c55e";
  statusEl.textContent = `تم تعيين الرصيد إلى ${formatNum(amt)} نقطة لـ ID: ${targetId}.`;
  saveState();
  renderAll();
});

document.getElementById("admin-add-room-btn").addEventListener("click", () => {
  const title = document.getElementById("admin-room-title").value.trim();
  const host = document.getElementById("admin-room-host").value.trim() || state.user.name;
  const id = document.getElementById("admin-room-id").value.trim() || String(Math.floor(10000 + Math.random() * 89999));
  const statusEl = document.getElementById("admin-room-status");

  if (!title) {
    statusEl.style.color = "#fca5a5";
    statusEl.textContent = "اكتب اسم الغرفة أولاً.";
    return;
  }

  state.rooms.unshift({
    id,
    title,
    host,
    listeners: 1,
    mics: 8
  });

  document.getElementById("admin-room-title").value = "";
  document.getElementById("admin-room-id").value = "";
  statusEl.style.color = "#22c55e";
  statusEl.textContent = `تمت إضافة غرفة "${title}" بنجاح.`;
  saveState();
  renderRooms();
  renderAdminRooms();
});

document.getElementById("claim-reward-btn").addEventListener("click", () => {
  state.user.balance += 5000;
  state.transactions.unshift({ label: "مكافأة يومية", amount: "+5,000" });
  saveState();
  renderAll();
});

document.getElementById("leave-room-btn").addEventListener("click", () => {
  state.activeRoom = null;
  state.selectedMics = [];
  saveState();
  renderRoomStage();
});

document.getElementById("send-gift-btn").addEventListener("click", () => {
  if (!state.activeRoom) return;
  if (state.user.balance < 500) return;
  state.user.balance -= 500;
  state.transactions.unshift({ label: `هدية داخل غرفة ${state.activeRoom.title}`, amount: "-500" });
  saveState();
  renderAll();
});

document.getElementById("transfer-btn").addEventListener("click", () => {
  const toId = document.getElementById("transfer-to-id").value.trim();
  const amt = Number(document.getElementById("transfer-amount").value);
  const statusEl = document.getElementById("transfer-status");

  if (!toId || !amt || amt <= 0) {
    statusEl.style.color = "#fca5a5";
    statusEl.textContent = "أدخل ID صحيح وعدد نقاط أكبر من صفر.";
    return;
  }
  if (amt > state.user.balance) {
    statusEl.style.color = "#fca5a5";
    statusEl.textContent = "الرصيد غير كافٍ لإتمام التحويل.";
    return;
  }

  state.user.balance -= amt;
  state.transactions.unshift({ label: `تحويل إلى ID: ${toId}`, amount: `-${formatNum(amt)}` });
  document.getElementById("transfer-to-id").value = "";
  document.getElementById("transfer-amount").value = "";
  statusEl.style.color = "#22c55e";
  statusEl.textContent = `تم تحويل ${formatNum(amt)} نقطة بنجاح إلى ID: ${toId}`;
  saveState();
  renderAll();
});

document.getElementById("add-post-btn").addEventListener("click", () => {
  const input = document.getElementById("post-input");
  const text = input.value.trim();
  if (!text) return;
  state.posts.unshift({
    author: `${state.user.name} (ID: ${state.user.id})`,
    text,
    likes: 0
  });
  input.value = "";
  saveState();
  renderPosts();
});

document.getElementById("send-msg-btn").addEventListener("click", () => {
  const input = document.getElementById("chat-input");
  const text = input.value.trim();
  if (!text) return;
  state.messages.push({ sender: state.user.name, text });
  input.value = "";
  saveState();
  renderChat();
});

document.getElementById("toggle-play-btn").addEventListener("click", () => {
  state.isPlayingMusic = !state.isPlayingMusic;
  saveState();
  renderMusic();
});

const targetBtn = document.getElementById("game-target-btn");
const startGameBtn = document.getElementById("game-start-btn");
const arena = document.getElementById("game-arena");

function spawnTarget() {
  const maxX = Math.max(20, arena.clientWidth - 110);
  const maxY = Math.max(20, arena.clientHeight - 50);
  targetBtn.style.left = `${Math.floor(Math.random() * maxX)}px`;
  targetBtn.style.top = `${Math.floor(Math.random() * maxY)}px`;
  targetBtn.classList.remove("hidden");
}

startGameBtn.addEventListener("click", () => {
  state.game.score = 0;
  state.game.round = 1;
  startGameBtn.classList.add("hidden");
  renderGameStats();
  spawnTarget();
});

targetBtn.addEventListener("click", () => {
  state.game.score += 250;
  state.user.balance += 250;
  state.transactions.unshift({ label: "جائزة لعبة فزعة", amount: "+250" });
  targetBtn.classList.add("hidden");

  if (state.game.round < state.game.maxRounds) {
    state.game.round += 1;
    renderGameStats();
    renderAll();
    setTimeout(spawnTarget, 500);
  } else {
    renderGameStats();
    renderAll();
    startGameBtn.textContent = "لعب جولة جديدة";
    startGameBtn.classList.remove("hidden");
  }
});

document.getElementById("save-profile-btn").addEventListener("click", () => {
  state.user.bio = document.getElementById("edit-bio").value.trim();
  saveState();
  renderAll();
  const st = document.getElementById("profile-status");
  st.textContent = "تم حفظ بيانات الملف الشخصي.";
});

renderAll();
