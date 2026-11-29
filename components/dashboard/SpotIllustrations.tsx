"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionSettings } from "@/components/providers/MotionPreferenceProvider";

/**
 * Summerhouse spot illustrations (flat vector, brand palette; DESIGN.md › Illustrations), drawn inline so their parts
 * can move. Each plays one short entrance per page load, the first time it is at least 40% on screen, then its
 * observer is gone. Only transform and opacity animate (dashboard.css › Spot illustrations); the grain is a static
 * CSS layer, so nothing repaints a filter while parts move. Reduced motion shows the finished picture straight away.
 */

type EnterState = "waiting" | "play" | "static";

function useEnterOnce() {
  const ref = useRef<HTMLSpanElement>(null);
  const { reduced, ready } = useMotionSettings();
  const [state, setState] = useState<EnterState>("waiting");

  useEffect(() => {
    if (!ready) return;
    if (reduced) { setState("static"); return; }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") { setState("play"); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setState("play");
        observer.disconnect();
      }
    }, { threshold: 0.4 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ready, reduced]);

  return { ref, state };
}

function Flower({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="0" cy="-8.5" rx="5" ry="8.8" transform={`rotate(${angle})`} />
      ))}
    </g>
  );
}

/** A Balinese villa concierge in a terracotta udeng at a carved kori doorway, replying with a calligraphic ensō bubble. */
export function ConciergeIllustration() {
  const { ref, state } = useEnterOnce();
  return (
    <span ref={ref} className="dash-illus dash-illus--concierge" data-enter={state} aria-hidden="true">
      <svg viewBox="0 0 640 320" preserveAspectRatio="xMidYMid slice" focusable="false">
        <rect width="640" height="320" fill="#F2EDE3" />
        <rect y="274" width="640" height="46" fill="#DDE3D8" />
        <path d="M0 216 H204 V274 H0 Z M436 216 H640 V274 H436 Z" fill="#DDE3D8" opacity=".68" />
        <path d="M0 216 H204 M436 216 H640" stroke="#7F8C78" strokeWidth="2.5" opacity=".45" fill="none" />
        <path d="M640 120 C598 118 558 134 526 164 C562 146 598 140 640 142 Z M640 156 C606 156 574 172 548 198 C578 182 608 176 640 176 Z M604 128 C584 102 558 84 526 78 C556 96 580 114 596 132 Z" fill="#DDE3D8" />
        <path d="M196 274 V86 L186 81 V74 H204 V64 L196 59 V53 H216 V44 L212 40 H428 L424 44 V53 H444 V59 L436 64 V74 H454 V81 L444 86 V274 Z" fill="#DDE3D8" />
        <rect x="236" y="92" width="168" height="182" fill="#F2EDE3" />
        <rect x="244" y="100" width="152" height="174" fill="none" stroke="#7F8C78" strokeWidth="1.6" opacity=".35" />
        <path d="M204 81 H436 V84 H204 Z M216 64 H424 V66.4 H216 Z M224 53 H416 V55 H224 Z M236 92 H240 V274 H236 Z M400 92 H404 V274 H400 Z" fill="#7F8C78" opacity=".34" />
        <path d="M204 128 H236 M204 176 H236 M404 128 H436 M404 176 H436" stroke="#F2EDE3" strokeWidth="1.4" fill="none" />
        <path d="M0 274 H640" stroke="#446B4A" strokeWidth="3.5" />
        <ellipse cx="320" cy="280" rx="134" ry="4.5" fill="#7F8C78" opacity=".34" />

        <g className="dash-illus-lead">
          <path d="M270 242 C271 200 285 186 308 186 C332 186 346 199 348 242 Z" fill="#446B4A" />
          <path d="M297 185 L309 199 L321 186" fill="none" stroke="#F2EDE3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M309 199 V238" fill="none" stroke="#F2EDE3" strokeWidth="1.3" opacity=".7" />
          <rect x="319" y="208" width="10" height="4" rx="1.4" fill="#C7A58A" opacity=".88" />
          <path d="M298 164 L317 167 L316 188 L309 196 L297 186 Z" fill="#B98059" />
          <path d="M302 166 L317 170 L314 182 L302 173 Z" fill="#9C6847" />
          <path d="M293 128 C303 123 320 125 325 134 C328 142 327 153 322 162 C318 169 311 171 304 168 C297 165 293 159 290 153 C286 153 284 147 285 142 C286 139 289 138 291 140 L293 128 Z" fill="#B98059" />
          <path d="M288 144 C287 147 288 150 290 150" fill="none" stroke="#9C6847" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M285 144 C284 132 290 124 298 124 L295 137 L290 139 Z" fill="#2E2E2C" />
          <path d="M284 134 C283 118 292 108 308 108 C323 108 331 117 330 132 C320 126 298 126 284 134 Z" fill="#C7A58A" />
          <path d="M300 112 L309 101 L317 112 Z" fill="#C7A58A" />
          <path d="M285 129 C298 121 318 121 329 128" fill="none" stroke="#9C6847" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M288 121 C301 115 316 115 326 121 M303 111 L309 122 L315 111" fill="none" stroke="#9C6847" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M302 138.5 Q306.5 137 310.2 138.2" fill="none" stroke="#2E2E2C" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M316.5 138.8 Q319.8 138 322.2 139.4" fill="none" stroke="#2E2E2C" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="306.8" cy="143" rx="1.5" ry="1.85" fill="#2E2E2C" />
          <ellipse cx="319" cy="143.5" rx="1.45" ry="1.8" fill="#2E2E2C" />
          <path d="M315 143.4 L316.8 149.6 L313.8 150.6" fill="none" stroke="#2E2E2C" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M304.5 156.4 Q310.8 161 316.8 157.4 Q310.8 157.3 304.5 156.4 Z" fill="#FFFFFF" />
          <path d="M304.5 156.4 Q310.8 161 316.8 157.4" fill="none" stroke="#2E2E2C" strokeWidth="1.25" strokeLinecap="round" />
          <path d="M273 227 C286 223 305 224 318 227 C324 228.5 328 232 327 235 C325 237 319 237 313 237 H275 Z" fill="#B98059" />
          <path d="M314 232 H324" stroke="#9C6847" strokeWidth="1.1" strokeLinecap="round" opacity=".75" />
          <path d="M333 216 C339 208 344 200 347 195 L355 201 C350 212 346 222 341 233 Z" fill="#B98059" />
          <g transform="rotate(11 348 184)">
            <rect x="339" y="164" width="19" height="34" rx="4" fill="#2E2E2C" />
            <rect x="342" y="168" width="13" height="23" rx="1.8" fill="#DDE3D8" />
            <rect x="344" y="172" width="8" height="2.8" rx="1.4" fill="#7F8C78" />
            <rect x="344" y="178" width="6" height="2.8" rx="1.4" fill="#446B4A" />
          </g>
          <path d="M339 190 C343 185 352 187 354 192 C355 197 349 202 343 200 Z" fill="#B98059" />
        </g>

        <rect x="190" y="236" width="260" height="8" rx="2.5" fill="#FFFFFF" />
        <rect x="190" y="244" width="260" height="3" fill="#7F8C78" opacity=".38" />
        <rect x="200" y="247" width="240" height="27" fill="#DDE3D8" />

        <g className="dash-illus-fade">
          <path d="M168 154 C192 146 210 132 226 116" fill="none" stroke="#446B4A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M198 136 C192 122 184 114 174 112 C182 124 188 132 198 136 Z" fill="#446B4A" />
          <path d="M210 128 C218 118 228 116 238 118 C228 126 220 130 210 128 Z" fill="#7F8C78" />
          <g fill="#FFFFFF">
            <Flower transform="translate(216 118)" />
            <Flower transform="translate(232 140) scale(.76)" />
            <Flower transform="translate(476 208) scale(.7)" />
          </g>
          <circle cx="216" cy="118" r="3.2" fill="#C7A58A" />
          <circle cx="232" cy="140" r="2.5" fill="#C7A58A" />
          <circle cx="476" cy="208" r="2.3" fill="#C7A58A" />
        </g>

        <g className="dash-illus-bubble">
          <path d="M331 124 L329 135 L341 128 Z" fill="#2E2E2C" />
          <circle cx="347" cy="103" r="21" fill="#FFFFFF" />
          <path d="M364.5 92.8 C370.4 102.2 367.2 116.4 357 122.4 C346.4 128.4 331.8 124.8 325.8 114.2 C320.2 104.2 322.8 90.2 332.6 83.8 C338.2 80.2 344.6 79.6 350.2 81.2" fill="none" stroke="#2E2E2C" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M365.4 94.6 C371.2 105.2 366.8 118.2 356.2 123.6 C346.2 128.8 333.8 125.6 327.6 117.6" fill="none" stroke="#2E2E2C" strokeWidth="4.8" strokeLinecap="round" />
          <path d="M326.2 116.8 C319.6 106.2 321.2 91 330.8 83.2 C335.6 79.4 341.2 78.2 347 78.8" fill="none" stroke="#2E2E2C" strokeWidth="1.2" strokeLinecap="round" opacity=".52" />
          <g fill="#446B4A">
            <circle cx="337.5" cy="103" r="2.7" />
            <circle cx="347" cy="103" r="2.7" />
            <circle cx="356.5" cy="103" r="2.7" />
          </g>
        </g>
      </svg>
    </span>
  );
}

/**
 * The guest, half body from the left edge of the Your stays banner, reaching for the key. Drawn for the scene's
 * viewBox (0 0 360 156): the figure lives in x 0..195 and its open hand ends near (194, 108..112), leaving a clean
 * breath in front of the ensō key. Keep the two motion classes (`dash-illus-guest` on the whole figure,
 * `dash-illus-arm` on the reaching arm rotating from its shoulder joint) and the Summerhouse brand palette.
 */
export function GuestFigure() {
  return (
    <g className="dash-illus-guest">
      <path d="M77 38 C64 38 56 46 50 56 C44 66 32 63 23 72 C15 80 14 94 23 102 C30 108 42 106 50 108 L92 101 C98 92 101 74 100 59 C99 45 90 38 77 38 Z" fill="#2E2E2C" />
      <path d="M10 156 C14 128 28 107 54 100 L87 100 C100 103 107 112 108 128 L105 156 Z" fill="#FFFFFF" />
      <path d="M27 156 L37 136 L44 139 L38 156 Z" fill="#DDE3D8" />
      <path d="M73 126 L71 156" fill="none" stroke="#DDE3D8" strokeWidth="1.5" />
      <path d="M104 130 L101 156" fill="none" stroke="#DDE3D8" strokeWidth="1.3" />
      <path d="M68 78 L84 82 L82 107 L73 124 L63 106 Z" fill="#B98059" />
      <path d="M72 80 L84 84 L82 100 L71 89 Z" fill="#9C6847" />
      <path d="M62 98 L73 125 L56 116 L59 107 L53 104 Z" fill="#7F8C78" />
      <path d="M86 100 L73 125 L89 116 L86 108 L90 104 Z" fill="#7F8C78" />
      <path d="M34 156 L45 101 L49 100 L40 156 Z" fill="#C7A58A" />
      <path d="M43 156 L51 100 L54 100 L47 156 Z" fill="#9C6847" />
      <path d="M0 156 L5 130 L44 140 L40 156 Z" fill="#C7A58A" />
      <path d="M5 130 L44 140 L43 144 L4 134 Z" fill="#9C6847" />
      <path d="M71 49 C80 45 92 48 96 56 C98.5 62 97.5 71 94.5 78 C92 84 87 86.5 82 84.5 C76.5 82.5 72 77.5 69 72 C65.8 72 64.2 67.5 65 63.8 C65.7 61 68 60.2 70 62 L71 49 Z" fill="#B98059" />
      <path d="M67.4 64.8 C66.8 66.8 67.5 69 69 69" fill="none" stroke="#9C6847" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M67 59 C68 48 77 41 89 45 C94 47 97 51 98 56 C94 51 87 50 81 52 C75 54 72 58 70.5 63 L68.8 61.5 C67.6 60.5 67 59.8 67 59 Z" fill="#2E2E2C" />
      <path d="M68.5 43.5 L74 37.8" fill="none" stroke="#7F8C78" strokeWidth="1.35" strokeLinecap="round" />
      <rect x="74" y="33.5" width="10.2" height="6.2" rx="3.1" transform="rotate(15 79.1 36.6)" fill="#7F8C78" stroke="#2E2E2C" strokeWidth="1.15" />
      <rect x="86.2" y="36.5" width="9.8" height="6" rx="3" transform="rotate(15 91.1 39.5)" fill="#7F8C78" stroke="#2E2E2C" strokeWidth="1.15" />
      <path d="M84 37.8 L86.6 38.5" fill="none" stroke="#2E2E2C" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M78.5 59.2 Q82 57.9 85 58.9" fill="none" stroke="#2E2E2C" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M90.5 59.4 Q93 58.7 95.2 59.8" fill="none" stroke="#2E2E2C" strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="82.2" cy="63" rx="1.35" ry="1.7" fill="#2E2E2C" />
      <ellipse cx="92.6" cy="63.5" rx="1.3" ry="1.65" fill="#2E2E2C" />
      <path d="M89.3 63.4 L90.8 68.4 L88.4 69.2" fill="none" stroke="#2E2E2C" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M80.8 74.4 Q86 78.8 90.6 75.5 Q86 75.4 80.8 74.4 Z" fill="#FFFFFF" />
      <path d="M80.8 74.4 Q86 78.8 90.6 75.5" fill="none" stroke="#2E2E2C" strokeWidth="1.15" strokeLinecap="round" />
      <g className="dash-illus-arm">
        <path d="M174 112.5 C179.5 111.2 184.5 112.2 189.2 114.6 C189.8 115 189 116.2 187.8 115.8 C184 114.5 179.5 113.8 174.5 114.8 Z" fill="#9C6847" />
        <path d="M126 118.5 C140 120 154 115 168 109 C173 106.8 177.5 105.5 182.8 106.2 C187 106.7 191 107.1 193.8 107.8 C194.6 108 194.3 109.4 193 109.4 C189.4 109.3 185.6 109 182.5 109.2 C186 110.2 189.4 111.3 191.8 112.5 C192.5 113 191.7 114.3 190.4 113.8 C187.2 112.6 183.5 111.4 180.2 111.3 C181.8 113.5 183.8 115.9 185.4 117.8 C186 118.6 184.8 119.6 183.7 118.9 C180.5 117.1 177.5 114.4 173.4 114.2 C160 119.8 144 127.6 125 128.5 Z" fill="#B98059" />
        <path d="M127 117 L133 118 L130 130 L124 129 Z" fill="#9C6847" />
        <path d="M90 112 C90 105 97 103 107 105 L136 113 L132 132 L98 131 C91 129 90 121 90 112 Z" fill="#FFFFFF" />
        <path d="M130 111.4 L136 113 L132 132 L126 131.8 Z" fill="#7F8C78" />
      </g>
    </g>
  );
}

/**
 * The Your stays banner: a guest reaches for a calligraphic ensō key echoing the brush-circle O of the Summerhouse
 * wordmark, resting in front of a carved Tri Angga Balinese candi bentar split gate. The ensō draws itself in one
 * variable-pressure brush sweep, the architectural shank emerges from its collar, the guest arrives and reaches, and a
 * frangipani blooms in the ensō's open ma gap.
 */
export function StaysIllustration() {
  const { ref, state } = useEnterOnce();
  return (
    <span ref={ref} className="dash-illus dash-illus--stays" data-enter={state} aria-hidden="true">
      <svg viewBox="0 0 360 156" preserveAspectRatio="xMidYMin slice" focusable="false">
        <rect width="360" height="156" fill="#F2EDE3" />
        <rect y="128" width="360" height="28" fill="#DDE3D8" />
        <g className="dash-illus-gate">
          <path d="M218 128 V124 H223 V114 H226 V109 L221 105.5 L222 103 H229 V79 L222.5 75.5 L224 72 H234 V65 L228.5 61.5 L230 59 H240 V53 L235.5 50 L237 48 H247 V43.5 L243.5 41 L245 39.5 H254 V37 L257 34 L260 32 L263 35 V128 Z" fill="#DDE3D8" />
          <path d="M338 128 V124 H333 V114 H330 V109 L335 105.5 L334 103 H327 V79 L333.5 75.5 L332 72 H322 V65 L327.5 61.5 L326 59 H316 V53 L320.5 50 L319 48 H309 V43.5 L312.5 41 L311 39.5 H302 V37 L299 34 L296 32 L293 35 V128 Z" fill="#DDE3D8" />
          <g fill="#7F8C78" opacity=".32">
            <rect x="226" y="109" width="37" height="1.8" />
            <rect x="229" y="79" width="34" height="2" />
            <rect x="234" y="65" width="29" height="1.6" />
            <rect x="240" y="53" width="23" height="1.5" />
            <rect x="247" y="43.5" width="16" height="1.3" />
            <rect x="293" y="109" width="37" height="1.8" />
            <rect x="293" y="79" width="34" height="2" />
            <rect x="293" y="65" width="29" height="1.6" />
            <rect x="293" y="53" width="23" height="1.5" />
            <rect x="293" y="43.5" width="16" height="1.3" />
          </g>
          <g fill="#7F8C78" opacity=".24">
            <rect x="260.8" y="35" width="2.2" height="93" />
            <rect x="293" y="35" width="2.2" height="93" />
          </g>
          <path d="M258.4 34 L260 30.8 L261.6 34 Z M294.4 34 L296 30.8 L297.6 34 Z" fill="#7F8C78" opacity=".68" />
        </g>
        <path d="M0 128 H360" stroke="#446B4A" strokeWidth="3" />
        <g fill="#7F8C78" opacity=".34">
          <ellipse cx="218" cy="131.8" rx="16.5" ry="2.1" />
          <ellipse cx="272.5" cy="131.6" rx="13.5" ry="1.8" />
        </g>
        <g transform="rotate(-5 250 110)">
          <g className="dash-illus-key">
            <rect x="231.4" y="104.8" width="3.2" height="7.6" rx="1.1" fill="#2E2E2C" />
            <rect x="234.4" y="105.5" width="2.4" height="6.2" rx="0.6" fill="#C7A58A" />
            <path d="M236.6 106.2 L286 106.6 A2 2 0 0 1 286 110.6 L236.6 111 Z" fill="#2E2E2C" />
            <path d="M265 110.2 H283.5 V119.8 A1.4 1.4 0 0 1 282.1 121.2 H277.8 V116.6 H274.2 V122.4 A1.4 1.4 0 0 1 272.8 123.8 H267.4 A1.4 1.4 0 0 1 266 122.4 V117.5 H265 Z" fill="#2E2E2C" />
          </g>
          <path className="dash-illus-enso" pathLength="1" strokeDasharray="1" d="M231.4 101.6 C235.6 108.2 233.6 118.2 226.4 122.4 C218.8 126.6 208.2 124.2 203.8 116.8 C199.8 109.6 201.4 99.6 208.4 95 C212.2 92.6 216.6 92.2 220.4 93.2" fill="none" stroke="#2E2E2C" strokeWidth="3" strokeLinecap="round" />
          <path className="dash-illus-enso" pathLength="1" strokeDasharray="1" d="M232.1 102.8 C236.2 110.2 233.2 119.4 225.8 123.2 C218.8 126.8 210 124.8 205.4 119.2" fill="none" stroke="#2E2E2C" strokeWidth="4.6" strokeLinecap="round" />
          <path className="dash-illus-enso" pathLength="1" strokeDasharray="1" d="M232.2 108.4 C232.6 116.2 226.4 122.8 218.4 124.4" fill="none" stroke="#2E2E2C" strokeWidth="2.8" strokeLinecap="round" />
          <path className="dash-illus-enso" pathLength="1" strokeDasharray="1" d="M204.2 118.6 C199.4 111.2 200.4 100.4 207.2 94.8 C210.4 92.2 214.2 91.2 218.2 91.6" fill="none" stroke="#2E2E2C" strokeWidth="1.15" strokeLinecap="round" opacity=".52" />
          <path className="dash-illus-enso" pathLength="1" strokeDasharray="1" d="M206.8 115.4 C204.2 109.8 205.2 102.2 210 97.6 C212.6 95.2 215.8 94.4 218.6 94.6" fill="none" stroke="#2E2E2C" strokeWidth="1" strokeLinecap="round" opacity=".38" />
          <circle cx="217.5" cy="108.6" r="2.6" fill="#C7A58A" />
          <g transform="translate(225.2 95.2)">
            <g className="dash-illus-bloom">
              <g fill="#FFFFFF">
                {[0, 72, 144, 216, 288].map((angle) => (
                  <ellipse key={angle} cx="0" cy="-5.2" rx="3.2" ry="5.6" transform={`rotate(${angle})`} />
                ))}
              </g>
              <circle r="2.1" fill="#C7A58A" />
            </g>
          </g>
        </g>
        <GuestFigure />
      </svg>
    </span>
  );
}
