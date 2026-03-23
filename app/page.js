"use client";

import { useEffect, useRef, useState } from "react";

const BEST_KEY = "box-clicker-best";
const STREAK_WINDOW = 900;
const STREAK_BONUS_THRESHOLD = 5;
const POP_LIFETIME = 750;
const AUTOCLICK_MIN_INTERVAL = 250;
const CLICK_POWER_GROWTH = 1.5;
const TIMELINE_SPLIT_DURATION = 20000;
const TIMELINE_SPLIT_COOLDOWN = 30000;
const getUpgradeCost = (baseCost, level, scale) =>
  Math.ceil(baseCost * Math.pow(scale, level));

export default function Home() {
  const [score, setScore] = useState(0);
  const [clicks, setClicks] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [pops, setPops] = useState([]);
  const [clickPowerLevel, setClickPowerLevel] = useState(0);
  const [streakBoostLevel, setStreakBoostLevel] = useState(0);
  const [autoClickerLevel, setAutoClickerLevel] = useState(0);
  const [timelineSplitActive, setTimelineSplitActive] = useState(false);
  const [timelineSplitUntil, setTimelineSplitUntil] = useState(0);
  const [timelineSplitCooldownUntil, setTimelineSplitCooldownUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const lastClickAt = useRef(0);
  const streakRef = useRef(0);
  const boxRef = useRef(null);
  const arenaRef = useRef(null);

  useEffect(() => {
    const stored = Number(localStorage.getItem(BEST_KEY));
    if (!Number.isNaN(stored)) {
      setBest(stored);
    }
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    streakRef.current = streak;
  }, [streak]);

  const spawnPop = (amount) => {
    const box = boxRef.current;
    const arena = arenaRef.current;

    if (!box || !arena) return;

    const bounds = box.getBoundingClientRect();
    const arenaBounds = arena.getBoundingClientRect();

    const x =
      bounds.left +
      bounds.width / 2 -
      arenaBounds.left +
      (Math.random() * 40 - 20);
    const y =
      bounds.top +
      bounds.height / 2 -
      arenaBounds.top +
      (Math.random() * 40 - 20);

    const id = typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;

    setPops((prev) => [...prev, { id, x, y, amount }]);

    window.setTimeout(() => {
      setPops((prev) => prev.filter((pop) => pop.id !== id));
    }, POP_LIFETIME);
  };

  const clickPowerCost = getUpgradeCost(10, clickPowerLevel, 1.6);
  const streakBoostCost = getUpgradeCost(25, streakBoostLevel, 1.75);
  const autoClickerCost = getUpgradeCost(60, autoClickerLevel, 1.7);
  const autoClickInterval = Math.max(
    AUTOCLICK_MIN_INTERVAL,
    Math.round(1200 / Math.max(1, autoClickerLevel))
  );
  const autoClicksPerSecond =
    autoClickerLevel > 0 ? (1000 / autoClickInterval).toFixed(1) : "0.0";
  const timelineSplitRemaining = Math.max(0, timelineSplitUntil - now);
  const timelineSplitCooldownRemaining = Math.max(
    0,
    timelineSplitCooldownUntil - now
  );
  const timelineSplitReady =
    !timelineSplitActive && timelineSplitCooldownRemaining === 0;

  const getClickValue = (nextStreak) => {
    const base = Math.max(1, Math.round(Math.pow(CLICK_POWER_GROWTH, clickPowerLevel)));
    const streakBonus =
      nextStreak >= STREAK_BONUS_THRESHOLD ? streakBoostLevel : 0;
    return base + streakBonus;
  };

  const performClick = () => {
    const now = Date.now();
    const prevStreak = streakRef.current;
    const nextStreak =
      now - lastClickAt.current <= STREAK_WINDOW ? prevStreak + 1 : 1;

    lastClickAt.current = now;
    streakRef.current = nextStreak;
    setStreak(nextStreak);

    const basePoints = getClickValue(nextStreak);
    const multiplier = timelineSplitActive ? 2 : 1;
    const points = basePoints * multiplier;
    setClicks((prev) => prev + 1);
    setScore((prev) => {
      const next = prev + points;
      setBest((prevBest) => {
        if (next > prevBest) {
          localStorage.setItem(BEST_KEY, String(next));
          return next;
        }
        return prevBest;
      });
      return next;
    });

    spawnPop(points);
  };

  const handleClick = () => {
    performClick();
  };

  useEffect(() => {
    if (autoClickerLevel <= 0) return undefined;

    const id = window.setInterval(() => {
      performClick();
    }, autoClickInterval);

    return () => window.clearInterval(id);
  }, [autoClickerLevel, autoClickInterval, clickPowerLevel, streakBoostLevel]);

  useEffect(() => {
    if (!timelineSplitActive) return undefined;

    const id = window.setTimeout(() => {
      setTimelineSplitActive(false);
    }, timelineSplitRemaining);

    return () => window.clearTimeout(id);
  }, [timelineSplitActive, timelineSplitRemaining]);

  const activateTimelineSplit = () => {
    if (!timelineSplitReady) return;
    const start = Date.now();
    setTimelineSplitActive(true);
    setTimelineSplitUntil(start + TIMELINE_SPLIT_DURATION);
    setTimelineSplitCooldownUntil(start + TIMELINE_SPLIT_COOLDOWN);
  };

  const buyClickPower = () => {
    if (score < clickPowerCost) return;
    setScore((prev) => prev - clickPowerCost);
    setClickPowerLevel((prev) => prev + 1);
  };

  const buyStreakBoost = () => {
    if (score < streakBoostCost) return;
    setScore((prev) => prev - streakBoostCost);
    setStreakBoostLevel((prev) => prev + 1);
  };

  const buyAutoClicker = () => {
    if (score < autoClickerCost) return;
    setScore((prev) => prev - autoClickerCost);
    setAutoClickerLevel((prev) => prev + 1);
  };

  const reset = () => {
    setScore(0);
    setClicks(0);
    setStreak(0);
    lastClickAt.current = 0;
    streakRef.current = 0;
    setTimelineSplitActive(false);
    setTimelineSplitUntil(0);
    setTimelineSplitCooldownUntil(0);
  };

  return (
    <main aria-live="polite">
      <header>
        <p className="kicker">File the moment.</p>
        <h1>Chronicle Clicker</h1>
        <p className="subhead">Capture history before it disappears.</p>
      </header>

      <section className="scoreboard" aria-label="Scoreboard">
        <div>
          <span className="label">Published Lines</span>
          <span className="value">{score}</span>
        </div>
        <div>
          <span className="label">Archive Record</span>
          <span className="value">{best}</span>
        </div>
        <button className="reset" type="button" onClick={reset}>
          Clear Draft
        </button>
      </section>

      <section className="arena" aria-label="Clicker area" ref={arenaRef}>
        <button
          className="click-box"
          type="button"
          onClick={handleClick}
          ref={boxRef}
        >
          <img
            className="click-icon"
            src="/Notebook.png"
            alt="Notebook"
            width={240}
            height={240}
          />
        </button>
        {pops.map((pop) => (
          <span
            key={pop.id}
            className="pop"
            style={{ left: `${pop.x}px`, top: `${pop.y}px` }}
          >
            +{pop.amount}
          </span>
        ))}
        <p className="hint">Log the moment to publish the story.</p>
        <div className="time-split">
          <button
            className="time-button"
            type="button"
            onClick={activateTimelineSplit}
            disabled={!timelineSplitReady}
          >
            Timeline Split
          </button>
          <span className="time-meta">
            {timelineSplitActive
              ? `Parallel feed live · ${(timelineSplitRemaining / 1000).toFixed(1)}s`
              : timelineSplitCooldownRemaining > 0
              ? `Stabilizing · ${(timelineSplitCooldownRemaining / 1000).toFixed(1)}s`
              : "Ready to split the timeline"}
          </span>
        </div>
      </section>

      <section className="upgrades" aria-label="Upgrades">
        <div className="upgrade-card">
          <div>
            <h2>Rapid Typist</h2>
            <p className="upgrade-desc">Exponential detail gain per click.</p>
            <p className="upgrade-meta">Level {clickPowerLevel}</p>
          </div>
          <button
            className="buy"
            type="button"
            onClick={buyClickPower}
            disabled={score < clickPowerCost}
          >
            Fund for {clickPowerCost}
          </button>
        </div>
        <div className="upgrade-card">
          <div>
            <h2>Timeline Sync</h2>
            <p className="upgrade-desc">
              Stay locked to the moment. Bonus while sync streak holds.
            </p>
            <p className="upgrade-meta">Level {streakBoostLevel}</p>
          </div>
          <button
            className="buy"
            type="button"
            onClick={buyStreakBoost}
            disabled={score < streakBoostCost}
          >
            Fund for {streakBoostCost}
          </button>
        </div>
        <div className="upgrade-card">
          <div>
            <h2>Field Assistant</h2>
            <p className="upgrade-desc">
              Logs notes at {autoClicksPerSecond} details/sec.
            </p>
            <p className="upgrade-meta">Level {autoClickerLevel}</p>
          </div>
          <button
            className="buy"
            type="button"
            onClick={buyAutoClicker}
            disabled={score < autoClickerCost}
          >
            Fund for {autoClickerCost}
          </button>
        </div>
      </section>

      <section className="stats" aria-label="Stats">
        <div>
          <span className="label">Notes Taken</span>
          <span className="value">{clicks}</span>
        </div>
        <div>
          <span className="label">Sync Streak</span>
          <span className="value">{streak}</span>
        </div>
        <div>
          <span className="label">Detail Gain</span>
          <span className="value">
            {getClickValue(streak)}
            {timelineSplitActive ? " x2" : ""}
          </span>
        </div>
      </section>
    </main>
  );
}
