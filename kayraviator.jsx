import { useState, useEffect, useRef, useCallback } from "react";

const STARTING_BALANCE = 300;
const MAX_RELOADS = 2;
const RELOAD_AMOUNT = 100;
const MAX_ROUNDS = 20;
const MIN_BALANCE = 5;

const HIDDEN_TIER = { min: -250, max: 0, name: "Serdar Ortaç", emoji: "🎤", color: "#ec4899", barColor: "#be185d", desc: "Harika. Negatif bitirdin. Efsane." };

const TIERS = [
  { min: 0,    max: 250,        name: "Erdem Karagöz",              emoji: "🪑", color: "#64748b", barColor: "#334155", desc: "Sıradan bir yolculuk..." },
  { min: 250,  max: 400,        name: "Herhangi Bir Kumarbaz",       emoji: "🎲", color: "#94a3b8", barColor: "#475569", desc: "En azından denedin." },
  { min: 400,  max: 650,        name: "İbo Aslan Dağıstan'da",       emoji: "🐻", color: "#f59e0b", barColor: "#d97706", desc: "Dağlarda hayatta kaldın." },
  { min: 650,  max: 950,        name: "İddia Baronu",                emoji: "👑", color: "#a78bfa", barColor: "#7c3aed", desc: "Baron rütbesine ulaştın!" },
  { min: 950,  max: 1200,       name: "Ben Mehmet Şefim S*kerim Ha!",emoji: "🔥", color: "#f97316", barColor: "#ea580c", desc: "Kimse durduramaz seni." },
  { min: 1200, max: Infinity,   name: "Oyunu İcad Eden Adam",        emoji: "🏆", color: "#ffd700", barColor: "#f59e0b", desc: "Efsane. Söyleyecek söz yok." },
];

function getTier(score) {
  if (score < 0) return -1;
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (score >= TIERS[i].min) return i;
  }
  return 0;
}
function getTierData(idx) {
  if (idx === -1) return HIDDEN_TIER;
  return TIERS[Math.max(0, Math.min(idx, TIERS.length - 1))];
}

function generateCrashPoint() {
  const r = Math.random();
  if (r < 0.05) return +(0.5 + Math.random() * 0.4).toFixed(2);
  if (r < 0.55) return +(1.1 + Math.random() * 1.4).toFixed(2);
  if (r < 0.80) return +(2.5 + Math.random() * 2.5).toFixed(2);
  if (r < 0.95) return +(5 + Math.random() * 10).toFixed(2);
  return +(15 + Math.random() * 35).toFixed(2);
}
function timeToPos(elapsed) {
  return {
    x: Math.min(88, 8 + elapsed * 12),
    y: Math.max(5, 75 - Math.pow(elapsed, 1.1) * 12),
  };
}
function rollCashoutLuck() {
  const r = Math.random();
  if (r < 0.55) return "instant";
  if (r < 0.90) return "delayed";
  return "crash";
}

// ── Taunt Overlay ─────────────────────────────────────────────────────────────
function TauntOverlay({ text, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div style={{ position:"fixed",inset:0,zIndex:50,background:"rgba(0,0,0,0.78)",display:"flex",alignItems:"center",justifyContent:"center",pointerEvents:"none" }}>
      <div style={{ padding:"20px 28px",maxWidth:320,textAlign:"center",border:"1px solid rgba(239,68,68,0.4)",borderRadius:16,background:"rgba(0,0,0,0.6)",boxShadow:"0 0 40px rgba(239,68,68,0.25)",animation:"popIn 0.4s cubic-bezier(0.34,1.56,0.64,1)" }}>
        <div style={{ fontSize:11,color:"#ef4444",letterSpacing:3,textTransform:"uppercase",marginBottom:10,opacity:0.7 }}>uyarı</div>
        <div style={{ fontSize:19,fontWeight:"900",color:"#ef4444",lineHeight:1.4,textShadow:"0 0 20px rgba(239,68,68,0.5)" }}>"{text}"</div>
      </div>
    </div>
  );
}

// ── End Screen ────────────────────────────────────────────────────────────────
function EndScreen({ finalBalance, creditsPenalty, onRestart }) {
  const effectiveScore = finalBalance - creditsPenalty;
  const tierIdx = getTier(effectiveScore);
  const tier = getTierData(tierIdx);
  const isHidden = tierIdx === -1;

  const TOTAL_RANGE = 1650;
  const ZERO_OFFSET = 250;
  const targetPct = Math.min(100, Math.max(0, ((effectiveScore + ZERO_OFFSET) / TOTAL_RANGE) * 100));
  const startPct = (ZERO_OFFSET / TOTAL_RANGE) * 100;
  const zeroPct = startPct;

  const [barProgress, setBarProgress] = useState(startPct);
  const [revealed, setRevealed] = useState(false);
  const animRef = useRef(null);

  useEffect(() => {
    let prog = startPct;
    const going = targetPct >= startPct;
    animRef.current = setInterval(() => {
      prog = going ? Math.min(targetPct, prog + 0.5) : Math.max(targetPct, prog - 0.5);
      setBarProgress(prog);
      if (Math.abs(prog - targetPct) < 0.01) {
        clearInterval(animRef.current);
        setTimeout(() => setRevealed(true), 400);
      }
    }, 16);
    return () => clearInterval(animRef.current);
  }, []);

  const allTiers = [{ ...HIDDEN_TIER, isHidden: true }, ...TIERS.map(t => ({ ...t, isHidden: false }))];

  return (
    <div style={{ position:"fixed",inset:0,zIndex:100,background:"rgba(0,0,0,0.93)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"24px",overflowY:"auto",animation:"fadeInDark 0.6s ease" }}>
      <div style={{ width:"100%",maxWidth:460,textAlign:"center" }}>
        <div style={{ fontSize:11,letterSpacing:4,color:"#475569",textTransform:"uppercase",marginBottom:6 }}>Kayraviatör — Sonuç</div>
        <div style={{ fontSize:26,fontWeight:"900",color:"#f8fafc",marginBottom:4 }}>Oyun Bitti</div>
        <div style={{ fontSize:14,color:"#64748b",marginBottom: creditsPenalty > 0 ? 6 : 24 }}>
          Final bakiye: <span style={{ color:"#4ade80",fontWeight:"bold" }}>{finalBalance} birim</span>
        </div>
        {creditsPenalty > 0 && (
          <div style={{ fontSize:12,color:"#f87171",marginBottom:24 }}>
            Kredi cezası: <span style={{ fontWeight:"bold" }}>−{creditsPenalty} birim</span>
            {" → "}Efektif puan: <span style={{ color: effectiveScore >= 0 ? "#fbbf24" : "#ec4899", fontWeight:"bold" }}>{effectiveScore}</span>
          </div>
        )}

        {/* Bar */}
        <div style={{ position:"relative",width:"100%",marginBottom:24 }}>
          <div style={{ position:"relative",width:"100%",height:340 }}>
            {/* Track */}
            <div style={{ position:"absolute",left:"50%",transform:"translateX(-50%)",width:28,height:"100%",background:"rgba(255,255,255,0.05)",borderRadius:14,overflow:"hidden",border:"1px solid rgba(255,255,255,0.08)" }}>
              {/* Hidden zone tint */}
              <div style={{ position:"absolute",bottom:0,left:0,right:0,height:`${zeroPct}%`,background:"rgba(236,72,153,0.08)" }} />
              {barProgress >= zeroPct ? (
                <div style={{ position:"absolute",bottom:`${zeroPct}%`,left:0,right:0,height:`${barProgress - zeroPct}%`,background:`linear-gradient(to top,${TIERS[0].barColor},${tier.barColor})`,boxShadow:`0 0 12px ${tier.barColor}80` }} />
              ) : (
                <div style={{ position:"absolute",bottom:`${barProgress}%`,left:0,right:0,height:`${zeroPct - barProgress}%`,background:"linear-gradient(to bottom,#be185d,#9d174d)",boxShadow:"0 0 12px #ec489980" }} />
              )}
              {/* Tip */}
              <div style={{ position:"absolute",bottom:`calc(${barProgress}% - 4px)`,left:"50%",transform:"translateX(-50%)",width:14,height:8,borderRadius:4,background:"#fff",opacity:0.9,boxShadow:"0 0 10px #fff" }} />
            </div>

            {/* Zero line */}
            <div style={{ position:"absolute",bottom:`${zeroPct}%`,left:"calc(50% - 20px)",width:40,height:2,background:"rgba(255,255,255,0.3)",zIndex:3 }} />
            <div style={{ position:"absolute",bottom:`${zeroPct}%`,left:"50%",transform:"translate(-50%, 50%)",fontSize:9,color:"rgba(255,255,255,0.3)",zIndex:4,whiteSpace:"nowrap" }}>── 0 ──</div>

            {/* Tier labels */}
            {allTiers.map((t) => {
              const bMin = t.min;
              const bMax = t.max === Infinity ? 1400 : t.max;
              const bottomPct = ((bMin + ZERO_OFFSET) / TOTAL_RANGE) * 100;
              const topPct = Math.min(100, ((bMax + ZERO_OFFSET) / TOTAL_RANGE) * 100);
              let isReached = false;
              if (t.isHidden) {
                isReached = isHidden;
              } else {
                const tIdx = TIERS.findIndex(x => x.name === t.name);
                isReached = !isHidden && tierIdx >= tIdx;
              }
              const isActive = t.name === tier.name;
              return (
                <div key={t.name} style={{ position:"absolute",bottom:`${bottomPct}%`,left:0,right:0,height:`${topPct - bottomPct}%`,display:"flex",alignItems:"center",justifyContent:"space-between",pointerEvents:"none" }}>
                  <div style={{ width:"calc(50% - 24px)",textAlign:"right",paddingRight:10,opacity:isReached?1:0.2,transition:"opacity 0.5s" }}>
                    <div style={{ fontSize:isActive&&revealed?14:11,fontWeight:isActive?"900":"600",color:isReached?t.color:"#334155",transition:"all 0.4s" }}>
                      {isReached ? t.emoji : t.isHidden ? "❓" : "🔒"}
                    </div>
                  </div>
                  <div style={{ width:"calc(50% - 24px)",textAlign:"left",paddingLeft:10,opacity:isReached?1:0.12,transition:"opacity 0.5s" }}>
                    <div style={{ fontSize:10,fontWeight:"bold",color:isReached?t.color:"#334155",lineHeight:1.3 }}>
                      {isReached ? t.name : t.isHidden ? "???" : "???"}
                    </div>
                    {isReached && <div style={{ fontSize:9,color:"#475569",marginTop:1 }}>{bMin}+</div>}
                  </div>
                </div>
              );
            })}

            {/* Dividers */}
            {[250,400,650,950,1200].map(v => (
              <div key={v} style={{ position:"absolute",bottom:`${((v+ZERO_OFFSET)/TOTAL_RANGE)*100}%`,left:"calc(50% - 14px)",width:28,height:1,background:"rgba(255,255,255,0.12)",zIndex:2 }} />
            ))}
          </div>
        </div>

        {/* Badge */}
        {revealed && (
          <div style={{ animation:"popIn 0.5s cubic-bezier(0.34,1.56,0.64,1)",marginBottom:20 }}>
            <div style={{ display:"inline-block",padding:"12px 24px",borderRadius:16,background:`linear-gradient(135deg,${tier.barColor}30,${tier.barColor}10)`,border:`2px solid ${tier.color}60`,boxShadow:`0 0 30px ${tier.barColor}40` }}>
              <div style={{ fontSize:32,marginBottom:4 }}>{tier.emoji}</div>
              <div style={{ fontSize:18,fontWeight:"900",color:tier.color }}>{tier.name}</div>
              <div style={{ fontSize:12,color:"#94a3b8",marginTop:4 }}>{tier.desc}</div>
            </div>
          </div>
        )}
        {revealed && (
          <button onClick={onRestart} style={{ padding:"13px 40px",borderRadius:12,border:"none",background:"linear-gradient(135deg,#2563eb,#1d4ed8)",color:"#fff",fontSize:14,fontWeight:"bold",cursor:"pointer",fontFamily:"'Courier New',monospace",boxShadow:"0 4px 20px rgba(37,99,235,0.4)" }}>
            🔄 Tekrar Oyna
          </button>
        )}
      </div>
      <style>{`
        @keyframes fadeInDark{from{opacity:0}to{opacity:1}}
        @keyframes popIn{from{transform:scale(0.5);opacity:0}to{transform:scale(1);opacity:1}}
      `}</style>
    </div>
  );
}

// ── Quit Confirm ──────────────────────────────────────────────────────────────
function QuitConfirm({ balance, creditsPenalty, onConfirm, onCancel }) {
  const effective = balance - creditsPenalty;
  return (
    <div style={{ position:"fixed",inset:0,zIndex:60,background:"rgba(0,0,0,0.82)",display:"flex",alignItems:"center",justifyContent:"center",padding:24 }}>
      <div style={{ width:"100%",maxWidth:340,background:"#0d1b2e",border:"1px solid rgba(255,255,255,0.1)",borderRadius:18,padding:"24px 20px",textAlign:"center",animation:"popIn 0.3s cubic-bezier(0.34,1.56,0.64,1)" }}>
        <div style={{ fontSize:28,marginBottom:10 }}>🏳️</div>
        <div style={{ fontSize:16,fontWeight:"900",color:"#f8fafc",marginBottom:8 }}>Oyunu Bitir?</div>
        <div style={{ fontSize:12,color:"#64748b",marginBottom:6,lineHeight:1.5 }}>
          Mevcut bakiye: <span style={{ color:"#4ade80",fontWeight:"bold" }}>{balance} birim</span>
        </div>
        {creditsPenalty > 0 && (
          <div style={{ fontSize:11,color:"#f87171",marginBottom:12,lineHeight:1.6,background:"rgba(239,68,68,0.07)",borderRadius:8,padding:"8px 10px" }}>
            ⚠️ Kredi kullandın!<br/>
            Puanından <span style={{ fontWeight:"bold" }}>−{creditsPenalty}</span> düşülecek.<br/>
            Efektif puan: <span style={{ fontWeight:"bold",color:effective<0?"#ec4899":"#fbbf24" }}>{effective}</span>
          </div>
        )}
        <div style={{ display:"flex",gap:10 }}>
          <button onClick={onCancel} style={{ flex:1,padding:"12px",borderRadius:10,border:"1px solid rgba(255,255,255,0.1)",background:"rgba(255,255,255,0.04)",color:"#94a3b8",fontSize:13,fontWeight:"bold",cursor:"pointer",fontFamily:"inherit" }}>
            Hayır, devam
          </button>
          <button onClick={onConfirm} style={{ flex:1,padding:"12px",borderRadius:10,border:"none",background:"linear-gradient(135deg,#dc2626,#b91c1c)",color:"#fff",fontSize:13,fontWeight:"bold",cursor:"pointer",fontFamily:"inherit",boxShadow:"0 4px 16px rgba(220,38,38,0.4)" }}>
            Evet, bitir
          </button>
        </div>
      </div>
      <style>{`@keyframes popIn{from{transform:scale(0.5);opacity:0}to{transform:scale(1);opacity:1}}`}</style>
    </div>
  );
}

// ── Main Game ─────────────────────────────────────────────────────────────────
export default function Kayraviator() {
  const [balance, setBalance] = useState(STARTING_BALANCE);
  const [reloadsLeft, setReloadsLeft] = useState(MAX_RELOADS);
  const [bet, setBet] = useState(10);
  const [phase, setPhase] = useState("idle");
  const [multiplier, setMultiplier] = useState(1.0);
  const [displayMult, setDisplayMult] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState(null);
  const [countdown, setCountdown] = useState(3);
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState("Bahis yap ve uç! 🚀");
  const [subMessage, setSubMessage] = useState("");
  const [planeX, setPlaneX] = useState(8);
  const [planeY, setPlaneY] = useState(75);
  const [ghostX, setGhostX] = useState(8);
  const [ghostY, setGhostY] = useState(75);
  const [trailPoints, setTrailPoints] = useState([]);
  const [ghostTrail, setGhostTrail] = useState([]);
  const [cashedAt, setCashedAt] = useState(null);
  const [shake, setShake] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [cashoutPending, setCashoutPending] = useState(false);
  const [roundsLeft, setRoundsLeft] = useState(MAX_ROUNDS);
  const [gameOver, setGameOver] = useState(false);
  const [finalBalance, setFinalBalance] = useState(0);
  const [tauntText, setTauntText] = useState(null);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  // All refs — safe from stale closures
  const flyRef = useRef(null);
  const ghostRef = useRef(null);
  const dropRef = useRef(null);
  const countRef = useRef(null);
  const cashDelayRef = useRef(null);
  const startTimeRef = useRef(null);
  const crashPointRef = useRef(null);
  const cashedAtRef = useRef(null);
  const multiplierRef = useRef(1.0);
  const planeXRef = useRef(8);
  const planeYRef = useRef(75);
  const balanceRef = useRef(STARTING_BALANCE);
  const roundsRef = useRef(MAX_ROUNDS);
  const creditsUsedRef = useRef(0);
  const tauntShownSmallRef = useRef(false);
  const tauntShownBigRef = useRef(false);
  const consecutiveSmallRef = useRef(0);
  const consecutiveBigRef = useRef(0);

  // ── helpers ──
  const triggerGameOver = useCallback((bal) => {
    clearInterval(flyRef.current); clearInterval(ghostRef.current); clearTimeout(cashDelayRef.current);
    setFinalBalance(bal); setGameOver(true);
  }, []);

  const checkGameOver = useCallback((bal, rounds) => {
    if (bal < MIN_BALANCE || rounds <= 0) { triggerGameOver(bal); return true; }
    return false;
  }, [triggerGameOver]);

  // Fully ref-based — no stale closure issues
  const checkTaunt = useCallback(() => {
    if (consecutiveSmallRef.current >= 3 && !tauntShownSmallRef.current) {
      consecutiveSmallRef.current = 0;
      tauntShownSmallRef.current = true;
      setTauntText("Unutma, büyük kumarbazlar büyük oynar.");
    } else if (consecutiveBigRef.current >= 3 && !tauntShownBigRef.current) {
      consecutiveBigRef.current = 0;
      tauntShownBigRef.current = true;
      setTauntText("En azından büyük denizde boğuluruz.");
    }
  }, []);

  // ── start ──
  const startGame = useCallback(() => {
    if (bet > balance) { setMessage("❌ Yetersiz bakiye!"); setSubMessage(""); return; }
    if (phase !== "idle") return;
    if (roundsLeft <= 0 || balance < MIN_BALANCE) { triggerGameOver(balance); return; }

    const cp = generateCrashPoint();
    crashPointRef.current = cp; setCrashPoint(cp);
    const newBal = balance - bet;
    setBalance(newBal); balanceRef.current = newBal;
    setMultiplier(1.0); setDisplayMult(1.0); multiplierRef.current = 1.0;
    setPlaneX(8); setPlaneY(75); setGhostX(8); setGhostY(75);
    planeXRef.current = 8; planeYRef.current = 75;
    setTrailPoints([]); setGhostTrail([]);
    setCashedAt(null); cashedAtRef.current = null;
    setCashoutPending(false);

    if (bet < 100) { consecutiveSmallRef.current += 1; consecutiveBigRef.current = 0; }
    else           { consecutiveBigRef.current += 1; consecutiveSmallRef.current = 0; }

    setPhase("countdown"); setCountdown(3); setMessage("Kalkışa hazırlanıyor..."); setSubMessage("");
    let c = 3;
    countRef.current = setInterval(() => {
      c--;
      setCountdown(c);
      if (c <= 0) {
        clearInterval(countRef.current);
        setPhase("flying"); setMessage("Şimdi kazan! 💰"); setSubMessage("");
        startTimeRef.current = Date.now();
      }
    }, 1000);
  }, [bet, balance, phase, roundsLeft, triggerGameOver]);

  // ── flying loop ──
  useEffect(() => {
    if (phase !== "flying") return;
    flyRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const newMult = +(1 + Math.pow(elapsed, 1.2) * 0.4).toFixed(2);
      setMultiplier(newMult); setDisplayMult(newMult); multiplierRef.current = newMult;
      const { x, y } = timeToPos(elapsed);
      setPlaneX(x); setPlaneY(y); planeXRef.current = x; planeYRef.current = y;
      setTrailPoints(prev => [...prev, { x, y }].slice(-60));
      if (newMult >= crashPointRef.current) {
        clearInterval(flyRef.current); clearTimeout(cashDelayRef.current);
        const newRounds = roundsRef.current - 1; roundsRef.current = newRounds; setRoundsLeft(newRounds);
        setPhase("crashed"); setShake(true); setTimeout(() => setShake(false), 600);
        setMessage(`💥 UÇAK DÜŞTÜ! ${crashPointRef.current}x'de patladı`); setSubMessage(""); setCashoutPending(false);
        setHistory(h => [{ mult: crashPointRef.current, won: false }, ...h.slice(0, 9)]);
        checkGameOver(balanceRef.current, newRounds); checkTaunt();
      }
    }, 80);
    return () => clearInterval(flyRef.current);
  }, [phase, checkGameOver, checkTaunt]);

  // ── ghost loop ──
  useEffect(() => {
    if (phase !== "cashed_reveal") return;
    ghostRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const ghostMult = +(1 + Math.pow(elapsed, 1.2) * 0.4).toFixed(2);
      const { x, y } = timeToPos(elapsed);
      setGhostX(x); setGhostY(y);
      setGhostTrail(prev => [...prev, { x, y }].slice(-60));
      if (ghostMult >= crashPointRef.current) {
        clearInterval(ghostRef.current);
        const cAt = cashedAtRef.current;
        const win = +(bet * cAt).toFixed(0);
        const newRounds = roundsRef.current - 1; roundsRef.current = newRounds; setRoundsLeft(newRounds);
        setPhase("crashed"); setShake(true); setTimeout(() => setShake(false), 500);
        setMessage(`✅ ${cAt}x çıkış (+${win - bet}) | Uçak ${crashPointRef.current}x düştü!`); setSubMessage("");
        setHistory(h => [{ mult: cAt, won: true }, ...h.slice(0, 9)]);
        checkGameOver(balanceRef.current, newRounds); checkTaunt();
      }
    }, 80);
    return () => clearInterval(ghostRef.current);
  }, [phase, bet, checkGameOver, checkTaunt]);

  // ── execute cashout ──
  const executeCash = useCallback((multAtCash) => {
    clearInterval(flyRef.current);
    const dropPct = 0.03 + Math.random() * 0.05;
    const finalMult = Math.max(1.0, +(multAtCash * (1 - dropPct)).toFixed(2));
    cashedAtRef.current = finalMult; setCashedAt(finalMult);
    const win = +(bet * finalMult).toFixed(0);
    const newBal = balanceRef.current + win; setBalance(newBal); balanceRef.current = newBal;
    setDropping(true);
    let frame = 0;
    clearInterval(dropRef.current);
    dropRef.current = setInterval(() => {
      frame++;
      setDisplayMult(+(multAtCash + (finalMult - multAtCash) * (frame / 10)).toFixed(2));
      if (frame >= 10) { clearInterval(dropRef.current); setDisplayMult(finalMult); setDropping(false); }
    }, 35);
    setCashoutPending(false);
    setPhase("cashed_reveal");
    setMessage(`💰 ${finalMult}x'de çıktın! +${win - bet} birim`);
    setSubMessage("👻 Uçak nerede düşecek?");
  }, [bet]);

  // ── cashout button ──
  const cashOut = useCallback(() => {
    if (phase !== "flying" || cashoutPending) return;
    const luck = rollCashoutLuck();
    if (luck === "instant") {
      setSubMessage("⚡ Anlık çekildi!"); executeCash(multiplierRef.current);
    } else if (luck === "delayed") {
      setCashoutPending(true); setMessage("⏳ İşlem gerçekleştiriliyor..."); setSubMessage("Bekle...");
      cashDelayRef.current = setTimeout(() => {
        setCashoutPending(false); setSubMessage("⏱ Geç çekildi!"); executeCash(multiplierRef.current);
      }, 800 + Math.random() * 1200);
    } else {
      clearInterval(flyRef.current); setCashoutPending(false);
      setShake(true); setTimeout(() => setShake(false), 600);
      const newRounds = roundsRef.current - 1; roundsRef.current = newRounds; setRoundsLeft(newRounds);
      setPhase("crashed");
      setMessage("💸 Çekerken uçak düştü! Bahis kaybedildi.");
      setSubMessage(`❌ Kötü şans! (${crashPointRef.current}x)`);
      setHistory(h => [{ mult: crashPointRef.current, won: false, badLuck: true }, ...h.slice(0, 9)]);
      checkGameOver(balanceRef.current, newRounds); checkTaunt();
    }
  }, [phase, cashoutPending, executeCash, checkGameOver, checkTaunt]);

  const reload = useCallback(() => {
    if (reloadsLeft <= 0) return;
    setReloadsLeft(r => r - 1);
    creditsUsedRef.current += RELOAD_AMOUNT;
    const newBal = balanceRef.current + RELOAD_AMOUNT;
    setBalance(newBal); balanceRef.current = newBal;
    setMessage("💳 100 birim yüklendi!"); setSubMessage("");
  }, [reloadsLeft]);

  const reset = useCallback(() => {
    clearInterval(ghostRef.current); clearInterval(flyRef.current);
    clearInterval(dropRef.current); clearTimeout(cashDelayRef.current);
    setPhase("idle"); setMultiplier(1.0); setDisplayMult(1.0);
    setCrashPoint(null); setTrailPoints([]); setGhostTrail([]);
    setPlaneX(8); setPlaneY(75); setGhostX(8); setGhostY(75);
    setCashedAt(null); setCashoutPending(false); setSubMessage("");
    setMessage("Bahis yap ve uç! 🚀");
  }, []);

  const quitGame = useCallback(() => {
    clearInterval(flyRef.current); clearInterval(ghostRef.current);
    clearInterval(dropRef.current); clearTimeout(cashDelayRef.current);
    setFinalBalance(balanceRef.current); setGameOver(true); setShowQuitConfirm(false);
  }, []);

  const fullRestart = useCallback(() => {
    setGameOver(false);
    setBalance(STARTING_BALANCE); balanceRef.current = STARTING_BALANCE;
    setRoundsLeft(MAX_ROUNDS); roundsRef.current = MAX_ROUNDS;
    setReloadsLeft(MAX_RELOADS); creditsUsedRef.current = 0;
    setHistory([]);
    setPhase("idle"); setMultiplier(1.0); setDisplayMult(1.0);
    setCrashPoint(null); setTrailPoints([]); setGhostTrail([]);
    setPlaneX(8); setPlaneY(75); setGhostX(8); setGhostY(75);
    setCashedAt(null); setCashoutPending(false);
    setTauntText(null); setShowQuitConfirm(false);
    tauntShownSmallRef.current = false; tauntShownBigRef.current = false;
    consecutiveSmallRef.current = 0; consecutiveBigRef.current = 0;
    setMessage("Bahis yap ve uç! 🚀"); setSubMessage("");
  }, []);

  // ── derived ──
  const isFlying = phase === "flying";
  const isCrashed = phase === "crashed";
  const isCashedReveal = phase === "cashed_reveal";
  const isCountdown = phase === "countdown";
  const isIdle = phase === "idle";
  const hasCashed = cashedAt !== null;
  const roundBarPct = ((MAX_ROUNDS - roundsLeft) / MAX_ROUNDS) * 100;
  const multColor = dropping ? "#fbbf24" : displayMult >= 10 ? "#ffd700" : displayMult >= 5 ? "#ff6b35" : displayMult >= 2 ? "#4ade80" : "#e2e8f0";
  const creditPenalty = creditsUsedRef.current > 0 ? Math.floor(creditsUsedRef.current * 1.25) : 0;

  return (
    <div style={{ minHeight:"100vh",background:"linear-gradient(135deg,#0a0a1a 0%,#0d1b2e 50%,#0a1628 100%)",fontFamily:"'Courier New',monospace",display:"flex",flexDirection:"column",alignItems:"center",padding:"16px",color:"#e2e8f0" }}>

      {/* Overlays */}
      {gameOver && <EndScreen finalBalance={finalBalance} creditsPenalty={creditPenalty} onRestart={fullRestart} />}
      {tauntText && !gameOver && <TauntOverlay text={tauntText} onDone={() => setTauntText(null)} />}
      {showQuitConfirm && !gameOver && (
        <QuitConfirm
          balance={balance}
          creditsPenalty={creditPenalty}
          onConfirm={quitGame}
          onCancel={() => setShowQuitConfirm(false)}
        />
      )}

      {/* Header */}
      <div style={{ width:"100%",maxWidth:560,marginBottom:10 }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center" }}>
          <div>
            <div style={{ fontSize:10,color:"#64748b",letterSpacing:3,textTransform:"uppercase" }}>Eğitim Amaçlı</div>
            <div style={{ fontSize:22,fontWeight:"bold",color:"#f8fafc",letterSpacing:-0.5 }}>Kayraviatör ✈️</div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:10,color:"#64748b",letterSpacing:2 }}>BAKİYE</div>
            <div style={{ fontSize:22,fontWeight:"bold",color:"#4ade80" }}>{balance} <span style={{ fontSize:12 }}>birim</span></div>
          </div>
        </div>
      </div>

      {/* Round bar */}
      <div style={{ width:"100%",maxWidth:560,marginBottom:10 }}>
        <div style={{ display:"flex",justifyContent:"space-between",marginBottom:4 }}>
          <span style={{ fontSize:10,color:"#475569" }}>TUR İLERLEMESİ</span>
          <span style={{ fontSize:10,color:roundsLeft<=3?"#ef4444":"#64748b",fontWeight:"bold" }}>{roundsLeft} tur kaldı</span>
        </div>
        <div style={{ height:5,background:"rgba(255,255,255,0.05)",borderRadius:3,overflow:"hidden" }}>
          <div style={{ height:"100%",width:`${roundBarPct}%`,background:roundsLeft<=3?"linear-gradient(90deg,#ef4444,#dc2626)":"linear-gradient(90deg,#2563eb,#60a5fa)",borderRadius:3,transition:"width 0.4s ease" }} />
        </div>
      </div>

      {/* History */}
      <div style={{ width:"100%",maxWidth:560,display:"flex",gap:5,marginBottom:10,flexWrap:"wrap",minHeight:22 }}>
        {history.length === 0 && <span style={{ fontSize:10,color:"#334155" }}>Henüz oyun yok</span>}
        {history.map((h, i) => (
          <span key={i} style={{ padding:"2px 7px",borderRadius:20,fontSize:10,fontWeight:"bold",background:h.won?"rgba(74,222,128,0.15)":"rgba(239,68,68,0.15)",color:h.won?"#4ade80":"#ef4444",border:`1px solid ${h.won?"rgba(74,222,128,0.3)":"rgba(239,68,68,0.3)"}` }}>
            {h.won ? `✓${h.mult}x` : h.badLuck ? "💸" : `✗${h.mult}x`}
          </span>
        ))}
      </div>

      {/* Canvas */}
      <div style={{ width:"100%",maxWidth:560,height:215,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,position:"relative",overflow:"hidden",marginBottom:12,animation:shake?"shake 0.1s ease-in-out 6":"none" }}>
        {[25,50,75].map(y => <div key={y} style={{ position:"absolute",top:`${y}%`,left:0,right:0,height:1,background:"rgba(255,255,255,0.04)" }} />)}

        {/* Center text */}
        <div style={{ position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center",zIndex:2,pointerEvents:"none" }}>
          {isCountdown && <div><div style={{ fontSize:12,color:"#94a3b8",marginBottom:4 }}>Kalkışa</div><div style={{ fontSize:68,fontWeight:"900",color:"#f8fafc",lineHeight:1 }}>{countdown}</div></div>}
          {isFlying && <div><div style={{ fontSize:50,fontWeight:"900",color:multColor,lineHeight:1,textShadow:`0 0 30px ${multColor}60` }}>{displayMult.toFixed(2)}x</div>{cashoutPending&&<div style={{ marginTop:6,fontSize:11,color:"#fbbf24" }}>⏳ İşleniyor...</div>}</div>}
          {isCashedReveal && <div><div style={{ fontSize:10,color:"#64748b",marginBottom:2 }}>Kazanılan oran</div><div style={{ fontSize:38,fontWeight:"900",color:dropping?"#fbbf24":"#4ade80",lineHeight:1 }}>{displayMult.toFixed(2)}x{dropping&&<span style={{ fontSize:14,marginLeft:4 }}>↘</span>}</div><div style={{ fontSize:10,color:"#475569",marginTop:4 }}>👻 hayalet devam ediyor...</div></div>}
          {isCrashed && <div><div style={{ fontSize:30,fontWeight:"900",color:hasCashed?"#4ade80":"#ef4444",textShadow:hasCashed?"0 0 20px #4ade8060":"0 0 20px #ef444460" }}>{hasCashed?"✅ KAZANDIN":"💥 DÜŞTÜ"}</div><div style={{ fontSize:12,marginTop:4,color:hasCashed?"#86efac":"#fca5a5" }}>{hasCashed?`Çıkış: ${cashedAt}x · Patlama: ${crashPoint}x`:`Patlama: ${crashPoint}x`}</div></div>}
          {isIdle && <div style={{ fontSize:12,color:"#475569" }}>Bahis yap, başlat!</div>}
        </div>

        {/* SVG trails */}
        <svg style={{ position:"absolute",inset:0,width:"100%",height:"100%" }} viewBox="0 0 100 100" preserveAspectRatio="none">
          {trailPoints.length>1&&<polyline points={trailPoints.map(p=>`${p.x},${p.y}`).join(" ")} fill="none" stroke={hasCashed?"#4ade8050":isCrashed?"#ef444450":"#60a5fa60"} strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>}
          {trailPoints.length>1&&<polyline points={trailPoints.slice(-14).map(p=>`${p.x},${p.y}`).join(" ")} fill="none" stroke={hasCashed?"#4ade80":isCrashed?"#ef4444":"#93c5fd"} strokeWidth="0.7" opacity="0.8" vectorEffect="non-scaling-stroke"/>}
          {ghostTrail.length>1&&<polyline points={ghostTrail.map(p=>`${p.x},${p.y}`).join(" ")} fill="none" stroke="#94a3b840" strokeWidth="1.2" strokeDasharray="2,3" vectorEffect="non-scaling-stroke"/>}
        </svg>

        {!isIdle&&!(isCrashed&&!hasCashed)&&<div style={{ position:"absolute",left:`${planeX}%`,top:`${planeY}%`,transform:"translate(-50%,-50%)",fontSize:20,zIndex:3,filter:hasCashed?"drop-shadow(0 0 8px #4ade80)":cashoutPending?"drop-shadow(0 0 8px #fbbf24)":"drop-shadow(0 0 8px #60a5fa)" }}>✈️</div>}
        {isCashedReveal&&<div style={{ position:"absolute",left:`${ghostX}%`,top:`${ghostY}%`,transform:"translate(-50%,-50%)",fontSize:16,zIndex:2,opacity:0.3,filter:"grayscale(1)" }}>✈️</div>}
        {isCrashed&&<div style={{ position:"absolute",left:`${hasCashed?ghostX:planeX}%`,top:`${hasCashed?ghostY:planeY}%`,transform:"translate(-50%,-50%)",fontSize:28,zIndex:4 }}>💥</div>}
        <div style={{ position:"absolute",bottom:0,left:0,right:0,height:1,background:"rgba(255,255,255,0.08)" }}/>
        {isCashedReveal&&<div style={{ position:"absolute",bottom:6,left:10,right:10,display:"flex",justifyContent:"space-between",fontSize:9 }}><span style={{ color:"#4ade8070" }}>✈️ Senin</span><span style={{ color:"#94a3b850" }}>👻 Hayalet</span></div>}
      </div>

      {/* Messages */}
      <div style={{ width:"100%",maxWidth:560,textAlign:"center",marginBottom:3,fontSize:12,minHeight:18,fontWeight:"bold",color:isCrashed?(hasCashed?"#4ade80":"#ef4444"):isCashedReveal?"#fbbf24":cashoutPending?"#fbbf24":"#94a3b8" }}>{message}</div>
      <div style={{ width:"100%",maxWidth:560,textAlign:"center",marginBottom:10,fontSize:10,minHeight:14,color:"#64748b" }}>{subMessage}</div>

      {/* Bet */}
      <div style={{ width:"100%",maxWidth:560,marginBottom:10 }}>
        <div style={{ fontSize:10,color:"#64748b",letterSpacing:2,marginBottom:5 }}>BAHİS MİKTARI</div>
        <div style={{ display:"flex",gap:5 }}>
          {[5,10,25,50,100].map(v=>(
            <button key={v} onClick={()=>isIdle&&setBet(v)} style={{ flex:1,padding:"7px 0",borderRadius:8,border:`1px solid ${bet===v?"#60a5fa":"rgba(255,255,255,0.08)"}`,background:bet===v?"rgba(96,165,250,0.2)":"rgba(255,255,255,0.03)",color:bet===v?"#60a5fa":"#94a3b8",fontSize:12,fontWeight:"bold",cursor:isIdle?"pointer":"not-allowed",fontFamily:"inherit" }}>{v}</button>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ width:"100%",maxWidth:560,display:"flex",flexDirection:"column",gap:7 }}>
        {(isIdle||isCrashed)&&(
          <button onClick={isIdle?startGame:reset} disabled={balance<bet&&isIdle} style={{ width:"100%",padding:"13px",borderRadius:12,border:"none",background:balance<bet&&isIdle?"rgba(255,255,255,0.05)":"linear-gradient(135deg,#2563eb,#1d4ed8)",color:balance<bet&&isIdle?"#475569":"#fff",fontSize:14,fontWeight:"bold",cursor:balance<bet&&isIdle?"not-allowed":"pointer",fontFamily:"inherit",letterSpacing:1,boxShadow:balance>=bet||!isIdle?"0 4px 20px rgba(37,99,235,0.4)":"none" }}>
            {isIdle?`🛫 BAŞLAT (${bet} birim)`:"🔄 YENİDEN OYNA"}
          </button>
        )}
        {isFlying&&(
          <button onClick={cashOut} disabled={cashoutPending} style={{ width:"100%",padding:"13px",borderRadius:12,border:"none",background:cashoutPending?"linear-gradient(135deg,#92400e,#78350f)":"linear-gradient(135deg,#16a34a,#15803d)",color:"#fff",fontSize:14,fontWeight:"bold",cursor:cashoutPending?"wait":"pointer",fontFamily:"inherit",letterSpacing:1,boxShadow:cashoutPending?"0 4px 20px rgba(251,191,36,0.4)":"0 4px 20px rgba(22,163,74,0.5)",animation:cashoutPending?"none":"pulse 0.8s ease-in-out infinite" }}>
            {cashoutPending?"⏳ İşleniyor...":`💰 ÇEK! (${multiplier.toFixed(2)}x = ${(bet*multiplier).toFixed(0)} birim)`}
          </button>
        )}
        {isCountdown&&<button disabled style={{ width:"100%",padding:"13px",borderRadius:12,border:"1px solid rgba(255,255,255,0.08)",background:"rgba(255,255,255,0.03)",color:"#475569",fontSize:14,fontWeight:"bold",fontFamily:"inherit" }}>⏳ {countdown} saniye...</button>}
        {isCashedReveal&&<button disabled style={{ width:"100%",padding:"13px",borderRadius:12,border:"1px solid rgba(251,191,36,0.4)",background:"rgba(251,191,36,0.07)",color:"#fbbf24",fontSize:13,fontWeight:"bold",fontFamily:"inherit" }}>👻 Hayalet uçak nerede düşecek?</button>}

        {(isIdle||isCrashed)&&(
          <button onClick={reload} disabled={reloadsLeft<=0} style={{ width:"100%",padding:"10px",borderRadius:12,border:`1px solid ${reloadsLeft>0?"rgba(168,85,247,0.4)":"rgba(255,255,255,0.06)"}`,background:reloadsLeft>0?"rgba(168,85,247,0.1)":"rgba(255,255,255,0.02)",color:reloadsLeft>0?"#c084fc":"#334155",fontSize:12,fontWeight:"bold",cursor:reloadsLeft>0?"pointer":"not-allowed",fontFamily:"inherit" }}>
            {reloadsLeft>0?`💳 BAKİYE YÜKLE +100 birim (${reloadsLeft}/${MAX_RELOADS} hak)`:"💳 YÜKLEME HAKKI KALMADI"}
          </button>
        )}

        {(isIdle||isCrashed)&&(
          <button onClick={()=>setShowQuitConfirm(true)} style={{ width:"100%",padding:"10px",borderRadius:12,border:"1px solid rgba(239,68,68,0.25)",background:"rgba(239,68,68,0.05)",color:"rgba(239,68,68,0.55)",fontSize:11,fontWeight:"bold",cursor:"pointer",fontFamily:"inherit",letterSpacing:0.5 }}>
            🏳️ Benim kumarım burada biter!
          </button>
        )}
      </div>

      {/* Cashout odds */}
      {isFlying&&!cashoutPending&&(
        <div style={{ width:"100%",maxWidth:560,marginTop:8,background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.05)",borderRadius:10,padding:"7px 12px",display:"flex",justifyContent:"space-between" }}>
          {[{label:"Anlık",pct:"55%",color:"#4ade80"},{label:"Gecikmeli",pct:"35%",color:"#fbbf24"},{label:"Düş",pct:"10%",color:"#ef4444"}].map(({label,pct,color})=>(
            <div key={label} style={{ textAlign:"center" }}><div style={{ fontSize:13,fontWeight:"bold",color }}>{pct}</div><div style={{ fontSize:9,color:"#475569" }}>{label}</div></div>
          ))}
        </div>
      )}

      {/* Stats */}
      <div style={{ width:"100%",maxWidth:560,marginTop:12,display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:7 }}>
        {[
          { label:"Başlangıç", value:`${STARTING_BALANCE}`, unit:"birim" },
          { label:"K/Z", value:balance>=STARTING_BALANCE?`+${balance-STARTING_BALANCE}`:`${balance-STARTING_BALANCE}`, unit:"birim", positive:balance>=STARTING_BALANCE },
          { label:"Oyun", value:MAX_ROUNDS-roundsLeft, unit:`/ ${MAX_ROUNDS}` },
        ].map((s,i)=>(
          <div key={i} style={{ background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",borderRadius:10,padding:"9px",textAlign:"center" }}>
            <div style={{ fontSize:9,color:"#475569",letterSpacing:2,textTransform:"uppercase",marginBottom:2 }}>{s.label}</div>
            <div style={{ fontSize:15,fontWeight:"bold",color:s.positive===undefined?"#94a3b8":s.positive?"#4ade80":"#ef4444" }}>{s.value}</div>
            <div style={{ fontSize:9,color:"#334155" }}>{s.unit}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop:12,fontSize:9,color:"#1e293b",textAlign:"center" }}>🎓 Sadece eğitim amaçlıdır. Gerçek para içermez.</div>

      <style>{`
        @keyframes pulse{0%,100%{transform:scale(1);box-shadow:0 4px 20px rgba(22,163,74,.5)}50%{transform:scale(1.02);box-shadow:0 6px 30px rgba(22,163,74,.8)}}
        @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
        @keyframes popIn{from{transform:scale(0.5);opacity:0}to{transform:scale(1);opacity:1}}
      `}</style>
    </div>
  );
}
