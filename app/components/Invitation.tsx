"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import styles from "./invitation.module.css";
import { WEDDING } from "../wedding-details";

/* ------------------------------------------------------------------ */
/*  Your details live in app/wedding-details.ts                        */
/*  Artwork lives in public/images/invite (see CREDITS.txt there)      */
/* ------------------------------------------------------------------ */

/* Opening sequence timings (ms) */
const T_FLAP = 650; // seal has split → flap folds back
const T_CARD = 1600; // flap is open → card slides up, petals start
const T_REVEAL = 3300; // the invitation pages fade in

type Stage = 0 | 1 | 2 | 3 | 4;

const cx = (...c: Array<string | false | null | undefined>) =>
  c.filter(Boolean).join(" ");
const vars = (o: Record<string, string | number>) => o as CSSProperties;
/** Stagger delay for a fade-up line. */
const d = (s: number) => vars({ "--d": `${s}s` });

/* ------------------------------------------------------------------ */
/*  Artwork (public-domain vintage botanical prints)                   */
/* ------------------------------------------------------------------ */
const ART = {
  roseCrimson: { src: "/images/invite/rose-crimson.webp", w: 836, h: 900 },
  roseBuds: { src: "/images/invite/rose-red-buds.webp", w: 515, h: 800 },
  roseBlush: { src: "/images/invite/rose-blush.webp", w: 593, h: 800 },
  bouquet: { src: "/images/invite/bouquet-corner.webp", w: 1000, h: 919 },
  camellia: { src: "/images/invite/camellia-red.webp", w: 538, h: 700 },
  coneflower: { src: "/images/invite/coneflower-rust.webp", w: 469, h: 700 },
  azalea: { src: "/images/invite/azalea-amber.webp", w: 511, h: 700 },
  crest: { src: "/images/invite/crest.webp", w: 900, h: 228 },
  flourish: { src: "/images/invite/flourish.webp", w: 800, h: 319 },
  divider: { src: "/images/invite/divider.webp", w: 900, h: 125 },
  couple: { src: "/images/invite/couple.webp", w: 1350, h: 1165 },
} as const;
type ArtKey = keyof typeof ART;

function Art({
  name,
  className,
  style,
  eager = false,
  sizes = "240px",
}: {
  name: ArtKey;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
  sizes?: string;
}) {
  const a = ART[name];
  return (
    <Image
      src={a.src}
      width={a.w}
      height={a.h}
      alt=""
      aria-hidden="true"
      draggable={false}
      loading={eager ? "eager" : "lazy"}
      sizes={sizes}
      className={cx(styles.art, className)}
      style={style}
    />
  );
}

/**
 * A corner bouquet arranged from single flowers. Positions are percentages of
 * the bouquet box (drawn for the top-left corner, then flipped for others):
 * [flower, left, top, width, rotation, tone class]
 */
const BOUQUET: Array<[ArtKey, number, number, number, number, string?]> = [
  ["azalea", 44, -16, 34, 168, "amber"],
  ["coneflower", 60, 4, 26, -150, "rust"],
  ["bouquet", -6, -6, 82, 0, "mirror"],
  ["roseBlush", -14, 36, 32, 172],
  ["camellia", 30, 14, 26, 210, "deep"],
  ["roseBuds", 18, -20, 36, 150],
  ["roseCrimson", -18, -20, 56, 138, "deep"],
];

type Corner = "tl" | "tr" | "bl" | "br";

function Bouquet({
  corner,
  className,
  eager = false,
}: {
  corner: Corner;
  className?: string;
  eager?: boolean;
}) {
  return (
    <div className={cx(styles.bouquet, styles[corner], className)} aria-hidden="true">
      {BOUQUET.map(([name, left, top, width, rot, tone], i) => (
        <Art
          key={i}
          name={name}
          eager={eager}
          sizes="(max-width: 600px) 45vw, 260px"
          className={cx(styles.bloom, tone && styles[tone])}
          style={vars({
            left: `${left}%`,
            top: `${top}%`,
            width: `${width}%`,
            "--rot": `${rot}deg`,
            zIndex: i,
          })}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Falling petals (muted burgundy, blush and rust)                    */
/* ------------------------------------------------------------------ */
const PETAL_TONES = [
  ["#a3434d", "#5e1a24"],
  ["#d6a199", "#9a5a55"],
  ["#efe2d0", "#c2a688"],
  ["#b9643f", "#7a3420"],
];

const PETALS = Array.from({ length: 14 }, (_, i) => {
  const [c1, c2] = PETAL_TONES[i % PETAL_TONES.length];
  return {
    x: `${(i * 43 + 7) % 100}%`,
    s: 10 + ((i * 7) % 9),
    t: 10 + ((i * 13) % 7),
    d: (((i * 0.83) % 7) - (i > 7 ? 7 : 0)).toFixed(2),
    tb: 2.4 + ((i * 0.7) % 2),
    dx: `${(i % 2 ? 1 : -1) * (40 + ((i * 29) % 110))}px`,
    rz: `${(i % 2 ? 1 : -1) * (180 + ((i * 47) % 200))}deg`,
    c1,
    c2,
  };
});

/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Background nasheed                                                 */
/* ------------------------------------------------------------------ */
function useMusic(src: string, volume: number) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [available, setAvailable] = useState(Boolean(src));
  /** The guest's choice: once they mute, replaying the card stays quiet. */
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  /** True while the card is open and the nasheed should be playing. */
  const live = useRef(false);
  const raf = useRef(0);

  const fade = (to: number, ms: number, done?: () => void) => {
    const a = ref.current;
    if (!a) return;
    cancelAnimationFrame(raf.current);
    const from = a.volume;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      a.volume = from + (to - from) * k;
      if (k < 1) raf.current = requestAnimationFrame(step);
      else done?.();
    };
    raf.current = requestAnimationFrame(step);
  };

  /**
   * Called from the tap on the envelope. Phones only allow sound that a tap
   * started, so the track is started silently here and paused at once; that
   * lets `begin` play it later, when the card itself is revealed.
   */
  const unlock = () => {
    const a = ref.current;
    if (!a || !available) return;
    a.muted = true;
    a.play()
      .then(() => {
        if (!live.current) a.pause();
      })
      .catch(() => {})
      .finally(() => {
        a.muted = mutedRef.current;
      });
  };

  /** The card is open: play the nasheed from the start, fading in. */
  const begin = () => {
    const a = ref.current;
    if (!a || !available) return;
    live.current = true;
    cancelAnimationFrame(raf.current);
    a.currentTime = 0;
    a.muted = mutedRef.current;
    a.volume = 0;
    a.play()
      .then(() => fade(volume, 2500))
      .catch(() => {});
  };

  /** Back to the envelope: fade out and rewind. */
  const stop = () => {
    live.current = false;
    const a = ref.current;
    if (!a || a.paused) return;
    fade(0, 450, () => {
      a.pause();
      a.currentTime = 0;
    });
  };

  /** Silent if the guest muted it, or if the phone refused to start it. */
  const silent = muted || !playing;

  const toggleMute = () => {
    const a = ref.current;
    if (!a) return;
    cancelAnimationFrame(raf.current);
    if (!silent) {
      mutedRef.current = true;
      setMuted(true);
      a.muted = true;
      return;
    }
    mutedRef.current = false;
    setMuted(false);
    a.volume = 0;
    a.muted = false;
    a.play()
      .then(() => fade(volume, 800))
      .catch(() => {});
  };

  /* Pause while the guest switches to another app or tab. */
  useEffect(() => {
    let resume = false;
    const onVis = () => {
      const a = ref.current;
      if (!a) return;
      if (document.hidden) {
        resume = !a.paused;
        a.pause();
      } else if (resume) {
        resume = false;
        a.play().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  const audio = src ? (
    <audio
      ref={ref}
      src={src}
      loop
      preload="auto"
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onError={() => setAvailable(false)}
    />
  ) : null;

  return { audio, available, silent, unlock, begin, stop, toggleMute };
}

function MuteButton({ silent, onClick }: { silent: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={cx(styles.music, !silent && styles.musicOn)}
      onClick={onClick}
      aria-label={silent ? "Unmute the nasheed" : "Mute the nasheed"}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {silent ? (
          <path
            d="M16 9.5l5 5M21 9.5l-5 5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        )}
      </svg>
      <span>{silent ? "Unmute" : "Mute"}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */

export default function Invitation() {
  const [stage, setStage] = useState<Stage>(0);
  const timers = useRef<number[]>([]);
  const music = useMusic(WEDDING.music, WEDDING.musicVolume);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const open = () => {
    if (stage !== 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      music.begin();
      setStage(4);
      return;
    }
    music.unlock();
    setStage(1);
    later(() => setStage(2), T_FLAP);
    later(() => setStage(3), T_CARD);
    later(() => {
      setStage(4);
      music.begin();
    }, T_REVEAL);
  };

  const replay = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    music.stop();
    window.scrollTo({ top: 0 });
    setStage(0);
  };

  return (
    <main className={styles.scene}>
      {/* ---------------- Envelope cover ---------------- */}
      <div
        className={cx(
          styles.cover,
          stage >= 1 && styles.s1,
          stage >= 2 && styles.s2,
          stage >= 3 && styles.s3,
          stage >= 4 && styles.s4,
        )}
        aria-hidden={stage >= 4}
      >
        <button
          type="button"
          className={styles.envelope}
          onClick={open}
          disabled={stage > 0}
          aria-label="Open the wedding invitation"
        >
          <span className={styles.envBack} />

          {/* Card tucked inside the envelope */}
          <span className={styles.card}>
            <span className={styles.cardFrame}>
              <span className={styles.cardArabic} lang="ar" dir="rtl">
                بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
              </span>
              <span className={styles.cardNames}>
                {WEDDING.firstName}
                <span className={styles.cardAmp}>&amp;</span>
                {WEDDING.secondName}
              </span>
              <span className={styles.cardDate}>{WEDDING.shortDate}</span>
            </span>
          </span>

          {/* Front pocket */}
          <span className={styles.pocket}>
            <svg
              className={styles.folds}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M0 100 L50 66 L100 100" />
            </svg>
            <Bouquet corner="br" className={styles.envBouquet} eager />
          </span>

          {/* Monogram on the pocket */}
          <span className={styles.envMono}>
            <span className={styles.monoRow}>
              <span>{WEDDING.first}</span>
              <i />
              <span>{WEDDING.second}</span>
            </span>
            <Art name="divider" className={styles.monoRule} eager sizes="160px" />
          </span>

          {/* Top flap (folds back on open) */}
          <span className={styles.flap}>
            <span className={styles.flapShadow}>
              <span />
            </span>
            <span className={styles.flapFront}>
              <Bouquet corner="tl" className={styles.envBouquet} eager />
              <span className={styles.flapText}>You are cordially invited</span>
            </span>
            <span className={styles.flapBack} />
          </span>

          <span className={styles.grain} />

          {/* Burgundy wax seal */}
          <span className={styles.seal}>
            <span className={styles.sealRing} />
            <span className={styles.sealBody}>
              <span className={cx(styles.sealHalf, styles.sealL)}>
                <SealFace />
              </span>
              <span className={cx(styles.sealHalf, styles.sealR)}>
                <SealFace />
              </span>
            </span>
          </span>

          <span className={styles.tap}>
            <span className={styles.tapPill}>Tap to Open</span>
            <svg width="16" height="9" viewBox="0 0 16 9" fill="none" aria-hidden="true">
              <path
                d="M1.4 1.4 L8 7 L14.6 1.4"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>
      </div>

      {/* ---------------- Falling petals ---------------- */}
      {stage >= 3 && (
        <div className={styles.petals} aria-hidden="true">
          {PETALS.map((p, i) => (
            <span
              key={i}
              className={styles.petal}
              style={vars({
                "--x": p.x,
                "--s": `${p.s}px`,
                "--t": `${p.t}s`,
                "--dl": `${p.d}s`,
                "--tb": `${p.tb}s`,
                "--dx": p.dx,
                "--rz": p.rz,
                "--c1": p.c1,
                "--c2": p.c2,
              })}
            >
              <span />
            </span>
          ))}
        </div>
      )}

      {/* ---------------- Invitation pages ---------------- */}
      {stage >= 4 && <Pages onReplay={replay} />}

      {/* ---------------- Nasheed ---------------- */}
      {music.audio}
      {stage >= 4 && music.available && (
        <MuteButton silent={music.silent} onClick={music.toggleMute} />
      )}
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  Wax seal face                                                      */
/* ------------------------------------------------------------------ */
function SealFace() {
  return (
    <span className={styles.sealFace}>
      <span className={styles.sealInitials}>
        {WEDDING.first}
        <small>&amp;</small>
        {WEDDING.second}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Pages shown after the envelope opens                               */
/* ------------------------------------------------------------------ */
function Pages({ onReplay }: { onReplay: () => void }) {
  return (
    <div className={styles.pages}>
      <div className={styles.column}>
        {/* 1 · Bismillah & names */}
        <Page className={styles.hero}>
          <Bouquet corner="tl" className={styles.pageBouquet} />
          <Bouquet corner="br" className={styles.pageBouquet} />

          <Art name="crest" className={cx(styles.crest, styles.r)} style={d(0.1)} sizes="220px" />
          <p className={cx(styles.arabic, styles.r)} style={d(0.25)} lang="ar" dir="rtl">
            بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </p>

          <p className={cx(styles.caps, styles.intro, styles.r)} style={d(0.45)}>
            Together with their families
          </p>
          <h1
            className={styles.names}
            aria-label={`${WEDDING.firstName} and ${WEDDING.secondName}`}
          >
            <span className={cx(styles.nameBlock, styles.r)} style={d(0.6)}>
              <span className={styles.nameText}>{WEDDING.firstName}</span>
              <span className={styles.parents}>{WEDDING.firstParents}</span>
            </span>
            <span className={cx(styles.amp, styles.r)} style={d(0.8)}>
              &amp;
            </span>
            <span className={cx(styles.nameBlock, styles.r)} style={d(0.95)}>
              <span className={styles.nameText}>{WEDDING.secondName}</span>
              <span className={styles.parents}>{WEDDING.secondParents}</span>
            </span>
          </h1>
          <p className={cx(styles.nikkah, styles.r)} style={d(1.1)}>
            {WEDDING.nikkah}
          </p>

          <p className={cx(styles.lead, styles.r)} style={d(1.25)}>
            request the honour of your presence
            <br />
            as they begin their forever together
          </p>
          <Art name="divider" className={cx(styles.dividerArt, styles.r)} style={d(1.4)} sizes="200px" />
          <p className={cx(styles.dateStrip, styles.r)} style={d(1.5)}>
            {WEDDING.shortDate}
          </p>
          <DownloadButton style={d(1.65)} />
        </Page>

        {/* 2 · Event, date & time */}
        <Page>
          <Bouquet corner="tr" className={styles.pageBouquetSm} />
          <Bouquet corner="bl" className={styles.pageBouquetSm} />

          <p className={cx(styles.caps, styles.eventName, styles.r)} style={d(0.1)}>
            {WEDDING.eventName}
          </p>
          <div className={cx(styles.dateCard, styles.r)} style={d(0.3)}>
            <span className={styles.dateCardWeekday}>{WEDDING.weekday}</span>
            <span className={styles.dateCardDay}>{WEDDING.day}</span>
            <i className={styles.dateCardRule} />
            <span className={styles.dateCardMonth}>
              {WEDDING.month} {WEDDING.year}
            </span>
          </div>
          <p className={cx(styles.timeRange, styles.r)} style={d(0.5)}>
            {WEDDING.startTime} <small>{WEDDING.startPeriod}</small>
            <span className={styles.dash}>–</span>
            {WEDDING.endTime} <small>{WEDDING.endPeriod}</small>
          </p>
          <p className={cx(styles.caps, styles.capsSmall, styles.r)} style={d(0.6)}>
            <span className={styles.nowrap}>{WEDDING.venue}</span>
            <br />
            {WEDDING.place}
          </p>
          <div className={cx(styles.btnRow, styles.r)} style={d(0.75)}>
            <a
              className={cx(styles.btn, styles.btnGhost)}
              href={CALENDAR_LINK}
              target="_blank"
              rel="noopener noreferrer"
            >
              <CalendarIcon />
              Add to Calendar
            </a>
          </div>
        </Page>

        {/* 3 · Venue */}
        <Page>
          <Bouquet corner="tl" className={styles.pageBouquetSm} />
          <Bouquet corner="br" className={styles.pageBouquetSm} />

          <span className={cx(styles.pin, styles.r)} style={d(0.1)} aria-hidden="true">
            <PinIcon />
          </span>
          <p className={cx(styles.caps, styles.r)} style={d(0.2)}>
            The Venue
          </p>
          <p className={cx(styles.lead, styles.oneLine, styles.r)} style={d(0.35)}>
            The {WEDDING.eventName} will be held at
          </p>
          <h2 className={cx(styles.venue, styles.r)} style={d(0.5)}>
            {WEDDING.venue}
          </h2>
          <p className={cx(styles.address, styles.r)} style={d(0.65)}>
            {WEDDING.address}
          </p>
          <Art name="divider" className={cx(styles.dividerArt, styles.r)} style={d(0.75)} sizes="200px" />
          <div className={cx(styles.btnRow, styles.r)} style={d(0.85)}>
            <a
              className={styles.btn}
              href={DIRECTIONS_LINK}
              target="_blank"
              rel="noopener noreferrer"
            >
              <PinIcon />
              Get Directions
            </a>
          </div>
        </Page>

        {/* 4 · Countdown */}
        <Page>
          <Bouquet corner="tr" className={styles.pageBouquetSm} />
          <Bouquet corner="bl" className={styles.pageBouquetSm} />

          <Art name="flourish" className={cx(styles.flourish, styles.r)} style={d(0.1)} sizes="160px" />
          <p className={cx(styles.caps, styles.r)} style={d(0.25)}>
            Counting down to the {WEDDING.eventName}
          </p>
          <div className={cx(styles.r)} style={d(0.4)}>
            <Countdown target={WEDDING.startsAt} />
          </div>
          <p className={cx(styles.note, styles.inshaAllah, styles.r)} style={d(0.6)}>
            In Sha Allah
          </p>
        </Page>

        {/* 5 · Closing */}
        <Page className={styles.closing}>
          <Bouquet corner="tl" className={styles.pageBouquetSm} />
          <Bouquet corner="br" className={styles.pageBouquet} />

          <Art
            name="couple"
            className={cx(styles.couple, styles.r)}
            style={d(0.1)}
            sizes="(max-width: 600px) 80vw, 380px"
          />
          <p className={cx(styles.lead, styles.r)} style={d(0.25)}>
            Your presence and prayers will
            <br />
            make our day complete
          </p>
          <Art name="divider" className={cx(styles.dividerArt, styles.r)} style={d(0.4)} sizes="200px" />
          <p className={cx(styles.note, styles.r)} style={d(0.55)}>
            With love
          </p>
          <p className={cx(styles.signedBy, styles.r)} style={d(0.7)}>
            {WEDDING.signedBy}
          </p>
          <p className={cx(styles.closingDate, styles.r)} style={d(0.85)}>
            {WEDDING.day}
            <sup>{ordinal(WEDDING.day)}</sup> {WEDDING.month} {WEDDING.year}
          </p>
          <button
            type="button"
            className={cx(styles.replay, styles.r)}
            style={d(1)}
            onClick={onReplay}
          >
            &#8634;&nbsp; Open the invitation again
          </button>
        </Page>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Links & small helpers                                              */
/* ------------------------------------------------------------------ */

/** "2027-01-18T11:30:00" → "20270118T113000" (Google Calendar format) */
const compactDate = (iso: string) => iso.replace(/[-:]/g, "");

const VENUE_FULL = `${WEDDING.venue}, ${WEDDING.address}`;

const CALENDAR_LINK = `https://calendar.google.com/calendar/render?${new URLSearchParams({
  action: "TEMPLATE",
  text: `${WEDDING.eventName} · ${WEDDING.firstName} & ${WEDDING.secondName}`,
  dates: `${compactDate(WEDDING.startsAt)}/${compactDate(WEDDING.endsAt)}`,
  ctz: WEDDING.timeZone,
  location: VENUE_FULL,
  details: `${WEDDING.eventName} of ${WEDDING.firstName} & ${WEDDING.secondName}`,
})}`;

const DIRECTIONS_LINK =
  WEDDING.mapLink ||
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(VENUE_FULL)}`;

/** 1 → "st", 2 → "nd", 3 → "rd", 11–13 → "th", 18 → "th" … */
function ordinal(day: string) {
  const n = Number(day);
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ["th", "st", "nd", "rd"][n % 10] ?? "th";
}

/* ------------------------------------------------------------------ */
/*  Save the first page as a PNG                                       */
/* ------------------------------------------------------------------ */
const toDataUrl = (url: string) =>
  fetch(url)
    .then((r) => r.blob())
    .then(
      (b) =>
        new Promise<string>((resolve, reject) => {
          const fr = new FileReader();
          fr.onload = () => resolve(fr.result as string);
          fr.onerror = reject;
          fr.readAsDataURL(b);
        }),
    );

function DownloadButton({ style }: { style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = async () => {
    const page = ref.current?.closest("section");
    if (!page || busy) return;
    setBusy(true);
    setFailed(false);

    // The renderer can't load the frame's border-image by URL, so hand it a data URL.
    const frame = page.querySelector<HTMLElement>(`.${styles.frame}`);
    try {
      const { toBlob, getFontEmbedCSS } = await import("html-to-image");
      if (frame) {
        frame.style.borderImageSource = `url("${await toDataUrl("/images/invite/frame.webp")}")`;
      }
      const options = {
        pixelRatio: 3,
        cacheBust: false,
        // Next's resized images differ only by query string; without this every
        // image is cached as the first one fetched.
        includeQueryParams: true,
        // Ask for WebP like the browser does; otherwise Next's image optimizer
        // falls back to JPEG, which loses transparency (black boxes).
        fetchRequestInit: { headers: { Accept: "image/avif,image/webp,image/png,*/*" } },
        backgroundColor: "#efe6d6",
        fontEmbedCSS: await getFontEmbedCSS(page),
        // leave this button out of the picture
        filter: (n: HTMLElement) => !(n instanceof HTMLElement && "noCapture" in n.dataset),
      };
      // Safari often drops images on the first pass, so render twice.
      await toBlob(page, options);
      const blob = await toBlob(page, options);
      if (!blob) throw new Error("empty image");

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${WEDDING.firstName}-${WEDDING.secondName}-invitation.png`
        .toLowerCase()
        .replace(/\s+/g, "-");
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setFailed(true);
    } finally {
      if (frame) frame.style.borderImageSource = "";
      setBusy(false);
    }
  };

  return (
    <div ref={ref} className={styles.r} style={style} data-no-capture>
      <button
        type="button"
        className={styles.save}
        onClick={save}
        disabled={busy}
        aria-live="polite"
      >
        <DownloadIcon />
        {busy ? "Preparing…" : failed ? "Try Again" : "Save Invitation"}
      </button>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="5.5" width="16" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/* A full-height parchment page whose lines fade up once it scrolls into view. */
function Page({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || on) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [on]);

  return (
    <section ref={ref} className={cx(styles.page, on && styles.on, className)}>
      <span className={styles.frame} aria-hidden="true" />
      {children}
    </section>
  );
}

function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = Math.max(0, new Date(target).getTime() - now);
  if (diff === 0) {
    return <p className={styles.note}>Today is the day!</p>;
  }

  const units: Array<[string, number]> = [
    ["Days", Math.floor(diff / 86_400_000)],
    ["Hours", Math.floor(diff / 3_600_000) % 24],
    ["Minutes", Math.floor(diff / 60_000) % 60],
    ["Seconds", Math.floor(diff / 1000) % 60],
  ];

  return (
    <div className={styles.countdown} role="timer">
      {units.map(([label, value]) => (
        <div key={label} className={styles.unit}>
          <span key={value} className={styles.num}>
            {String(value).padStart(2, "0")}
          </span>
          <span className={styles.lbl}>{label}</span>
        </div>
      ))}
    </div>
  );
}
