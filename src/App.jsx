import { useState, useEffect, useCallback } from "react";

const DEFAULT_SCHOOL_BLOCKS = [
  { id: "s1", time: "5:30 – 7:00am", title: "Morning Web3 session", desc: "One specific task. Ethernaut level, PoC exploit, or audit report section.", color: "#1D9E75", bg: "#E1F5EE", darkBg: "#04342C", tag: "90 min · hardest first", isWeb3: true, enabled: true },
  { id: "s2", time: "7:00 – 8:00am", title: "Morning routine + food", desc: "Eat. No phone. Let the morning session consolidate.", color: "#BA7517", bg: "#FAEEDA", darkBg: "#412402", tag: "rest", isWeb3: false, enabled: true },
  { id: "s3", time: "8:00am – 2:00pm", title: "Classes", desc: "Full presence. Connect CS topics to Web3 concepts.", color: "#7F77DD", bg: "#EEEDFE", darkBg: "#26215C", tag: "school", isWeb3: false, enabled: true },
  { id: "s4", time: "2:00 – 3:00pm", title: "Decompress + food", desc: "Real break. 20 min max on phone.", color: "#BA7517", bg: "#FAEEDA", darkBg: "#412402", tag: "recovery", isWeb3: false, enabled: true },
  { id: "s5", time: "3:00 – 4:00pm", title: "Trading (time-boxed)", desc: "1 hour hard stop. Close the charts when timer ends.", color: "#BA7517", bg: "#FAEEDA", darkBg: "#412402", tag: "1 hour max", isWeb3: false, enabled: true },
  { id: "s6", time: "4:00 – 5:30pm", title: "Evening Web3 session", desc: "Review morning + light reading + build something.", color: "#378ADD", bg: "#E6F1FB", darkBg: "#042C53", tag: "90 min · build & review", isWeb3: true, enabled: true },
  { id: "s7", time: "5:30 – 9:30pm", title: "Free time / assignments", desc: "School work, social, dinner. Brain off.", color: "#888780", bg: "#F1EFE8", darkBg: "#2C2C2A", tag: "life", isWeb3: false, enabled: true },
  { id: "s8", time: "9:30pm – 5:30am", title: "Sleep — 8 hours", desc: "Phone outside room. Non-negotiable.", color: "#5F5E5A", bg: "#F1EFE8", darkBg: "#2C2C2A", tag: "non-negotiable", isWeb3: false, enabled: true },
];

const DEFAULT_SIWES_BLOCKS = [
  { id: "w1", time: "5:30 – 7:30am", title: "Morning Web3 deep work", desc: "2 hours. One task written last night. Phone silent, one tab open.", color: "#1D9E75", bg: "#E1F5EE", darkBg: "#04342C", tag: "2 hrs · most important block", isWeb3: true, enabled: true },
  { id: "w2", time: "7:30 – 8:30am", title: "Get ready + commute", desc: "Security podcasts or review notes while commuting.", color: "#888780", bg: "#F1EFE8", darkBg: "#2C2C2A", tag: "transition", isWeb3: false, enabled: true },
  { id: "w3", time: "8:30am – 4:30pm", title: "SIWES placement", desc: "Be the best intern. Ask for security/backend tasks. Full presence.", color: "#7F77DD", bg: "#EEEDFE", darkBg: "#26215C", tag: "placement", isWeb3: false, enabled: true },
  { id: "w4", time: "4:30 – 5:30pm", title: "Decompress", desc: "Walk, eat, 30 min no screens. Switching from execution to learning mode.", color: "#BA7517", bg: "#FAEEDA", darkBg: "#412402", tag: "buffer", isWeb3: false, enabled: true },
  { id: "w5", time: "5:30 – 6:30pm", title: "Trading (time-boxed)", desc: "1 hour. Set alarm. Close app when it goes off.", color: "#BA7517", bg: "#FAEEDA", darkBg: "#412402", tag: "1 hour max", isWeb3: false, enabled: true },
  { id: "w6", time: "6:30 – 8:30pm", title: "Evening Web3 session", desc: "Build and write. PoC code, blog post, CTF challenge.", color: "#378ADD", bg: "#E6F1FB", darkBg: "#042C53", tag: "2 hrs · build & write", isWeb3: true, enabled: true },
  { id: "w7", time: "8:30 – 9:30pm", title: "Wind down", desc: "Write tomorrow's one task. Eat. No new technical content.", color: "#888780", bg: "#F1EFE8", darkBg: "#2C2C2A", tag: "prep tomorrow", isWeb3: false, enabled: true },
  { id: "w8", time: "9:30pm – 5:30am", title: "Sleep — 8 hours", desc: "Phone outside. SIWES days are long. A rested brain beats an exhausted one.", color: "#5F5E5A", bg: "#F1EFE8", darkBg: "#2C2C2A", tag: "non-negotiable", isWeb3: false, enabled: true },
];

const TODAY = new Date().toISOString().slice(0, 10);
const getWeekDates = () => {
  const dates = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
};
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const storage = {
  get: (key) => { const value = localStorage.getItem(key); return value ? { value } : null; },
  set: (key, value) => { localStorage.setItem(key, value); }
};

export default function App() {
  const [mode, setMode] = useState("school");
  const [schoolBlocks, setSchoolBlocks] = useState(DEFAULT_SCHOOL_BLOCKS);
  const [siwesBlocks, setSiwesBlocks] = useState(DEFAULT_SIWES_BLOCKS);
  const [blocks, setBlocks] = useState({});
  const [notes, setNotes] = useState({});
  const [tomorrowTask, setTomorrowTask] = useState("");
  const [tomorrowTasks, setTomorrowTasks] = useState([]);
  const [streak, setStreak] = useState({ current: 0, longest: 0 });
  const [weekData, setWeekData] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [celebrateId, setCelebrateId] = useState(null);
  const [editingBlock, setEditingBlock] = useState(null);
  const [showCustomize, setShowCustomize] = useState(false);

  useEffect(() => {
    setDarkMode(window.matchMedia("(prefers-color-scheme: dark)").matches);
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const savedSchool = storage.get("school-blocks");
      if (savedSchool) setSchoolBlocks(JSON.parse(savedSchool.value));
      const savedSiwes = storage.get("siwes-blocks");
      if (savedSiwes) setSiwesBlocks(JSON.parse(savedSiwes.value));
      const modeRes = storage.get("tracker-mode");
      if (modeRes) setMode(modeRes.value);
    } catch(e) {}
    try {
      const dayRes = storage.get(`day-${TODAY}`);
      if (dayRes) {
        const d = JSON.parse(dayRes.value);
        setBlocks(d.blocks || {});
        setNotes(d.notes || {});
        setTomorrowTask(d.tomorrowTask || "");
      }
    } catch(e) {}
    try {
      const streakRes = storage.get("tracker-streak");
      if (streakRes) setStreak(JSON.parse(streakRes.value));
    } catch(e) {}
    try {
      const tasksRes = storage.get("tomorrow-tasks");
      if (tasksRes) {
        const savedTasks = JSON.parse(tasksRes.value);
        setTomorrowTasks(savedTasks.filter(t => t.date >= TODAY));
      }
    } catch(e) {}
    const wd = {};
    const dates = getWeekDates();
    for (const date of dates) {
      try {
        const r = storage.get(`day-${date}`);
        if (r) { const d = JSON.parse(r.value); wd[date] = d.web3Done || false; }
        else wd[date] = false;
      } catch(e) { wd[date] = false; }
    }
    setWeekData(wd);
    setLoaded(true);
  };

  const saveDay = useCallback(async (newBlocks, newNotes, newTomorrow, currentMode) => {
    const currentBlocks = currentMode === "school" ? schoolBlocks : siwesBlocks;
    const enabledBlocks = currentBlocks.filter(b => b.enabled !== false);
    const web3Blocks = enabledBlocks.filter(b => b.isWeb3).map(b => b.id);
    const web3Done = web3Blocks.length > 0 ? web3Blocks.every(id => newBlocks[id]) : true;
    try {
      storage.set(`day-${TODAY}`, JSON.stringify({ blocks: newBlocks, notes: newNotes, tomorrowTask: newTomorrow, web3Done }));
    } catch(e) {}
    setWeekData(prev => ({ ...prev, [TODAY]: web3Done }));
    if (web3Done && web3Blocks.length > 0) {
      try {
        const streakRes = storage.get("tracker-streak");
        const prev = streakRes ? JSON.parse(streakRes.value) : { current: 0, longest: 0, lastDate: null };
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        const yStr = yesterday.toISOString().slice(0, 10);
        const newCurrent = prev.lastDate === yStr || prev.lastDate === TODAY ? prev.current + (prev.lastDate !== TODAY ? 1 : 0) : 1;
        const newStreak = { current: newCurrent, longest: Math.max(newCurrent, prev.longest), lastDate: TODAY };
        storage.set("tracker-streak", JSON.stringify(newStreak));
        setStreak(newStreak);
      } catch(e) {}
    }
  }, [schoolBlocks, siwesBlocks]);

  const toggleBlock = async (id) => {
    const newBlocks = { ...blocks, [id]: !blocks[id] };
    setBlocks(newBlocks);
    if (!blocks[id]) {
      setCelebrateId(id);
      setTimeout(() => setCelebrateId(null), 600);
    }
    await saveDay(newBlocks, notes, tomorrowTask, mode);
  };

  const updateNote = async (id, val) => {
    const newNotes = { ...notes, [id]: val };
    setNotes(newNotes);
    await saveDay(blocks, newNotes, tomorrowTask, mode);
  };

  const updateTomorrow = async (val) => {
    setTomorrowTask(val);
    await saveDay(blocks, notes, val, mode);
  };

  const switchMode = async (m) => {
    setMode(m);
    try { storage.set("tracker-mode", m); } catch(e) {}
  };

  const updateBlockTime = (blockId, newTime, isSchool) => {
    if (isSchool) {
      const updated = schoolBlocks.map(b => b.id === blockId ? { ...b, time: newTime } : b);
      setSchoolBlocks(updated);
      storage.set("school-blocks", JSON.stringify(updated));
    } else {
      const updated = siwesBlocks.map(b => b.id === blockId ? { ...b, time: newTime } : b);
      setSiwesBlocks(updated);
      storage.set("siwes-blocks", JSON.stringify(updated));
    }
    setEditingBlock(null);
  };

  const toggleBlockEnabled = (blockId, isSchool) => {
    if (isSchool) {
      const updated = schoolBlocks.map(b => b.id === blockId ? { ...b, enabled: b.enabled === false ? true : false } : b);
      setSchoolBlocks(updated);
      storage.set("school-blocks", JSON.stringify(updated));
    } else {
      const updated = siwesBlocks.map(b => b.id === blockId ? { ...b, enabled: b.enabled === false ? true : false } : b);
      setSiwesBlocks(updated);
      storage.set("siwes-blocks", JSON.stringify(updated));
    }
  };

  const addTomorrowTask = (taskText) => {
    if (!taskText.trim()) return;
    const newTask = {
      id: Date.now(),
      text: taskText,
      date: new Date().toISOString().slice(0, 10)
    };
    const updated = [...tomorrowTasks, newTask];
    setTomorrowTasks(updated);
    storage.set("tomorrow-tasks", JSON.stringify(updated));
  };

  const deleteTomorrowTask = (id) => {
    const updated = tomorrowTasks.filter(t => t.id !== id);
    setTomorrowTasks(updated);
    storage.set("tomorrow-tasks", JSON.stringify(updated));
  };

  const currentBlocks = (mode === "school" ? schoolBlocks : siwesBlocks).filter(b => b.enabled !== false);
  const allBlocks = mode === "school" ? schoolBlocks : siwesBlocks;
  const web3Blocks = currentBlocks.filter(b => b.isWeb3);
  const web3Done = web3Blocks.filter(b => blocks[b.id]).length;
  const web3Total = web3Blocks.length;
  const allDone = currentBlocks.filter(b => blocks[b.id]).length;
  const weekDates = getWeekDates();

  const c = {
    bg: darkMode ? "#0d1117" : "#ffffff",
    card: darkMode ? "#161b22" : "#ffffff",
    card2: darkMode ? "#1e2633" : "#f8f9fa",
    border: darkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
    text: darkMode ? "#e2e8f0" : "#0f172a",
    muted: darkMode ? "#94a3b8" : "#64748b",
    faint: darkMode ? "#4a5568" : "#94a3b8",
  };

  if (!loaded) return (
    <div style={{ padding: "40px", textAlign: "center", fontFamily: "monospace", color: c.muted, fontSize: 13 }}>
      loading your tracker...
    </div>
  );

  return (
    <div style={{ fontFamily: "'JetBrains Mono', 'Fira Code', monospace", background: "transparent", maxWidth: 680, margin: "0 auto", padding: "0 0 24px" }}>

      <div style={{ background: c.card, border: `0.5px solid ${c.border}`, borderRadius: 12, padding: "16px 20px", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 10, color: c.faint, letterSpacing: "0.1em", marginBottom: 3 }}>
              {new Date().toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}
            </div>
            <div style={{ fontSize: 16, fontWeight: 700, color: c.text }}>Daily tracker</div>
          </div>
          <button onClick={() => setDarkMode(!darkMode)} style={{ background: "transparent", border: `0.5px solid ${c.border}`, borderRadius: 8, padding: "6px 12px", fontSize: 14, cursor: "pointer", color: c.text }}>
            {darkMode ? "☀️" : "🌙"}
          </button>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: streak.current > 0 ? "#1D9E75" : c.faint }}>{streak.current}</div>
            <div style={{ fontSize: 10, color: c.faint }}>day streak</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
          <div style={{ background: c.card2, borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#1D9E75" }}>{web3Done}/{web3Total}</div>
            <div style={{ fontSize: 9, color: c.faint }}>web3 blocks done</div>
          </div>
          <div style={{ background: c.card2, borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: c.text }}>{allDone}/{currentBlocks.length}</div>
            <div style={{ fontSize: 9, color: c.faint }}>total blocks</div>
          </div>
          <div style={{ background: c.card2, borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#BA7517" }}>{streak.longest}</div>
            <div style={{ fontSize: 9, color: c.faint }}>longest streak</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          {weekDates.map(date => {
            const d = new Date(date);
            const isToday = date === TODAY;
            const done = weekData[date];
            return (
              <div key={date} style={{ flex: 1, textAlign: "center" }}>
                <div style={{ fontSize: 9, color: isToday ? "#1D9E75" : c.faint, marginBottom: 4, fontWeight: isToday ? 700 : 400 }}>
                  {DAY_LABELS[d.getDay()]}
                </div>
                <div style={{ width: "100%", aspectRatio: "1", borderRadius: 6, background: done ? "#1D9E75" : isToday ? c.card2 : c.card2, border: isToday ? `1.5px solid #1D9E75` : `0.5px solid ${c.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>
                  {done ? <span style={{ color: "#fff" }}>✓</span> : isToday ? <span style={{ color: "#1D9E75", fontSize: 8 }}>●</span> : ""}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        {["school", "siwes"].map(m => (
          <button key={m} onClick={() => switchMode(m)} style={{ flex: 1, padding: "9px 12px", borderRadius: 8, border: `0.5px solid ${mode === m ? "#1D9E75" : c.border}`, background: mode === m ? darkMode ? "#04342C" : "#E1F5EE" : "transparent", color: mode === m ? "#1D9E75" : c.muted, cursor: "pointer", fontFamily: "monospace", fontSize: 12, fontWeight: mode === m ? 700 : 400 }}>
            {m === "school" ? "School day" : "SIWES day"}
          </button>
        ))}
        <button onClick={() => setShowCustomize(!showCustomize)} style={{ padding: "9px 12px", borderRadius: 8, border: `0.5px solid ${c.border}`, background: "transparent", color: c.text, cursor: "pointer", fontSize: 12 }}>
          ⚙️ Customize
        </button>
      </div>

      {showCustomize && (
        <div style={{ background: c.card2, border: `0.5px solid ${c.border}`, borderRadius: 12, padding: "16px", marginBottom: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: c.text, marginBottom: 12 }}>✏️ Edit Blocks</div>
          {allBlocks.map(block => (
            <div key={block.id} style={{ marginBottom: 12, padding: "10px", background: c.card, borderRadius: 8, border: `0.5px solid ${c.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <button onClick={() => toggleBlockEnabled(block.id, mode === "school")} style={{ padding: "4px 8px", fontSize: 10, borderRadius: 4, background: block.enabled === false ? "#e74c3c" : "#1D9E75", color: "#fff", border: "none", cursor: "pointer" }}>
                  {block.enabled === false ? "Disabled" : "Enabled"}
                </button>
                <div style={{ fontSize: 12, fontWeight: 600, color: c.text, flex: 1 }}>{block.title}</div>
                {editingBlock === block.id ? (
                  <button onClick={() => setEditingBlock(null)} style={{ fontSize: 10, cursor: "pointer" }}>Cancel</button>
                ) : (
                  <button onClick={() => setEditingBlock(block.id)} style={{ fontSize: 10, cursor: "pointer" }}>✏️ Edit Time</button>
                )}
              </div>
              {editingBlock === block.id ? (
                <div>
                  <input type="text" defaultValue={block.time} onBlur={(e) => updateBlockTime(block.id, e.target.value, mode === "school")} onKeyPress={(e) => e.key === "Enter" && updateBlockTime(block.id, e.target.value, mode === "school")} style={{ width: "100%", padding: "6px", fontSize: 11, borderRadius: 4, border: `0.5px solid ${c.border}`, background: c.card, color: c.text }} />
                  <div style={{ fontSize: 9, color: c.faint, marginTop: 4 }}>Format: 9:00 – 11:00am</div>
                </div>
              ) : (
                <div style={{ fontSize: 11, color: c.muted }}>{block.time || "No time set"}</div>
              )}
              <div style={{ fontSize: 10, color: c.faint, marginTop: 4 }}>{block.desc}</div>
            </div>
          ))}
          <div style={{ fontSize: 11, color: c.faint, marginTop: 8, textAlign: "center" }}>
            💡 Tip: Disable blocks you don't need today (like Classes on holidays!)
          </div>
        </div>
      )}

      <div style={{ marginBottom: 10 }}>
        {currentBlocks.map((block) => {
          const done = blocks[block.id];
          const celebrating = celebrateId === block.id;
          const bg = darkMode ? block.darkBg : block.bg;
          return (
            <div key={block.id} style={{ display: "flex", gap: 10, marginBottom: 8, alignItems: "flex-start" }}>
              <div style={{ minWidth: 72, paddingTop: 12 }}>
                <div style={{ fontSize: 9, color: c.faint, lineHeight: 1.4 }}>{block.time.replace("–", "-")}</div>
              </div>
              <div style={{ flex: 1, background: done ? (darkMode ? "#04342C" : "#E1F5EE") : bg, border: `0.5px solid ${done ? "#1D9E75" : c.border}`, borderLeft: `3px solid ${block.color}`, borderRadius: "0 8px 8px 0", padding: "10px 14px", transition: "all 0.2s", transform: celebrating ? "scale(1.01)" : "scale(1)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <button onClick={() => toggleBlock(block.id)} style={{ width: 20, height: 20, borderRadius: 5, border: `1.5px solid ${done ? "#1D9E75" : c.border}`, background: done ? "#1D9E75" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {done && <span style={{ color: "#fff", fontSize: 11, lineHeight: 1 }}>✓</span>}
                  </button>
                  <div style={{ fontSize: 12, fontWeight: 600, color: done ? "#1D9E75" : c.text, textDecoration: done ? "line-through" : "none" }}>{block.title}</div>
                </div>
                <div style={{ fontSize: 11, color: done ? "#1D9E75" : c.muted, lineHeight: 1.5, marginLeft: 30, fontFamily: "sans-serif", marginBottom: 6 }}>{block.desc}</div>
                <div style={{ marginLeft: 30 }}>
                  <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 20, background: darkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)", color: block.color }}>{block.tag}</span>
                </div>
                {block.isWeb3 && (
                  <div style={{ marginLeft: 30, marginTop: 8 }}>
                    <input
                      placeholder="what did you complete? (e.g. Ethernaut level 4 done)"
                      value={notes[block.id] || ""}
                      onChange={e => updateNote(block.id, e.target.value)}
                      style={{ width: "100%", fontSize: 11, padding: "6px 10px", borderRadius: 6, border: `0.5px solid ${c.border}`, background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)", color: c.text, fontFamily: "sans-serif", outline: "none" }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ background: c.card, border: `0.5px solid ${c.border}`, borderRadius: 12, padding: "14px 18px", marginBottom: 10 }}>
        <div style={{ fontSize: 10, color: c.faint, letterSpacing: "0.1em", marginBottom: 8 }}>TOMORROW'S ONE TASK</div>
        <input
          placeholder="e.g. Complete Ethernaut level 5 and write 3 sentences about it"
          value={tomorrowTask}
          onChange={e => updateTomorrow(e.target.value)}
          style={{ width: "100%", fontSize: 12, padding: "9px 12px", borderRadius: 8, border: `0.5px solid ${c.border}`, background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)", color: c.text, fontFamily: "sans-serif", outline: "none", boxSizing: "border-box" }}
        />
      </div>

      <div style={{ background: c.card, border: `0.5px solid ${c.border}`, borderRadius: 12, padding: "14px 18px", marginBottom: 10 }}>
        <div style={{ fontSize: 10, color: c.faint, letterSpacing: "0.1em", marginBottom: 8 }}>
          📅 REMINDERS FOR TOMORROW
        </div>
        
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input
            id="newReminderInput"
            placeholder="e.g., Finish Ethernaut level 5, Submit report..."
            onKeyPress={(e) => {
              if (e.key === "Enter") {
                addTomorrowTask(e.target.value);
                e.target.value = "";
              }
            }}
            style={{ flex: 1, fontSize: 12, padding: "8px 12px", borderRadius: 6, border: `0.5px solid ${c.border}`, background: darkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)", color: c.text, outline: "none" }}
          />
          <button 
            onClick={() => {
              const input = document.getElementById("newReminderInput");
              if (input.value) {
                addTomorrowTask(input.value);
                input.value = "";
              }
            }}
            style={{ padding: "8px 16px", fontSize: 12, borderRadius: 6, background: "#1D9E75", color: "#fff", border: "none", cursor: "pointer" }}
          >
            + Add
          </button>
        </div>
        
        {tomorrowTasks.length === 0 ? (
          <div style={{ fontSize: 11, color: c.faint, textAlign: "center", padding: "16px" }}>
            No reminders yet. Add tasks you need to remember for tomorrow!
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {tomorrowTasks.map(task => (
              <div key={task.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", background: c.card2, borderRadius: 8, border: `0.5px solid ${c.border}` }}>
                <div style={{ fontSize: 12, color: c.text }}>• {task.text}</div>
                <button onClick={() => deleteTomorrowTask(task.id)} style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 14, color: c.muted }}>✖</button>
              </div>
            ))}
          </div>
        )}
        
        <div style={{ fontSize: 10, color: c.faint, marginTop: 10, textAlign: "center" }}>
          💡 These will show up tomorrow as your reminders
        </div>
      </div>

      <div style={{ background: c.card2, border: `0.5px solid ${c.border}`, borderRadius: 10, padding: "12px 16px" }}>
        <div style={{ fontSize: 10, color: c.faint, letterSpacing: "0.1em", marginBottom: 8 }}>ADHD RULES</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {[
            ["25 min on, 5 off", "One Pomodoro at a time. Phone face-down."],
            ["Track completions", "Log what you finished, not hours spent."],
            ["20 min = not zero", "Bad day? 20 min still counts. Don't break the chain."],
            ["1 tab open", "Close everything except what you're working on."],
          ].map(([title, desc]) => (
            <div key={title} style={{ background: c.card, borderRadius: 8, border: `0.5px solid ${c.border}`, padding: "9px 11px" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: c.text, marginBottom: 3 }}>{title}</div>
              <div style={{ fontSize: 10, color: c.muted, fontFamily: "sans-serif", lineHeight: 1.4 }}>{desc}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}