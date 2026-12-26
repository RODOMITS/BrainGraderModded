( () => {
    "use strict";
    const Q = window.Telegram && window.Telegram.WebApp
      , q = document.getElementById("view")
      , ie = matchMedia("(prefers-reduced-motion: reduce)").matches
      , f = {
        me: null,
        cfg: null,
        cases: null,
        timers: [],
        render: 0,
        busy: !1
    }
      , c = (e, t=document) => t.querySelector(e)
      , G = (e, t=document) => [...t.querySelectorAll(e)]
      , N = e => {
        const t = document.createElement("template");
        return t.innerHTML = e.trim(),
        t.content.firstElementChild
    }
      , b = e => String(e ?? "").replace(/[&<>"']/g, t => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[t])
      , p = e => Number(e || 0).toLocaleString("ru-RU", {
        maximumFractionDigits: 2
    })
      , pe = '<img class="coin" src="/img/coin.webp" alt="BG">'
      , $o = {
        gwLeft: "/img/giveaway-griffin.webp",
        gwRight: "/img/giveaway-griffin.webp",
        luck: "/img/sticker-luck.webp",
        pause: "/img/sticker-bg.webp"
    }
      , yo = {
        gwLeft: "/img/hw/griffin-witch.webp",
        gwRight: "/img/hw/griffin-pumpkinseat.webp",
        luck: "/img/hw/griffin-wizard.webp",
        pause: "/img/hw/griffin-ghost.webp"
    }
      , Lt = e => (f.cfg?.theme === "halloween" ? yo : $o)[e]
      , U = e => `<span class="price">${pe}${p(e)}</span>`
      , He = e => b(e || "/img/unknown.svg")
      , ne = e => b(e ? String(e).replace(/^\/img\/brainrots\/(?!s\/)/, "/img/brainrots/s/") : "/img/unknown.svg")
      , wo = "M1 0h4v1h-4zM8 0h4v1h-4zM0 1h2v1h-2zM4 1h2v1h-2zM7 1h2v1h-2zM11 1h2v1h-2zM0 2h2v1h-2zM4 2h2v1h-2zM7 2h2v1h-2zM0 3h2v1h-2zM4 3h2v1h-2zM7 3h2v1h-2zM10 3h3v1h-3zM0 4h2v1h-2zM4 4h2v1h-2zM7 4h2v1h-2zM11 4h2v1h-2zM0 5h2v1h-2zM4 5h2v1h-2zM7 5h2v1h-2zM11 5h2v1h-2zM1 6h4v1h-4zM8 6h4v1h-4z"
      , nn = (e="currentColor") => `<svg viewBox="0 0 13 7" shape-rendering="crispEdges" aria-hidden="true"><path d="${wo}" fill="${e}"/></svg>`
      , sa = () => f.cfg?.mutations || {}
      , Me = e => sa()[e?.name]?.base || e?.name || ""
      , on = e => String(e).toLowerCase().replace(/[^a-z]+/g, "")
      , cn = ["gold", "diamond", "crystal", "rainbow", "lava", "bloodrot", "galaxy", "candy", "radioactive", "cursed", "yinyang", "cyber", "divine", "phantom"]
      , ko = e => {
        const t = sa()[e?.name];
        if (!t)
            return "";
        const a = on(t.mut);
        return cn.includes(a) ? `<i class="mut-ico" title="${b(t.mut)}"><img src="/img/mut/${a}.webp" alt="${b(t.mut)}"></i>` : `<i class="mut-tag mut-${a}" title="${b(t.mut)}">${b(t.mut)}</i>`
    }
      , Za = e => e?.rarity === "og" ? `<i class="og-tag" title="OG">${nn()}</i>` : ""
      , _e = e => Za(e) + ko(e)
      , xe = e => {
        const t = sa()[e?.name]
          , a = t && on(t.mut);
        return b(Me(e)) + (t ? cn.includes(a) ? `<img class="mut-inl" src="/img/mut/${a}.webp" alt="${b(t.mut)}" title="${b(t.mut)}">` : ` <small class="muted">${b(t.mut)}</small>` : "")
    }
      , St = e => {
        const t = sa()[e?.name];
        return t ? `${t.base} (${t.mut})` : e?.name || ""
    }
      , rn = e => e.test ? Gi : e.bought ? '<span class="bought-tag" title="Куплен за баланс">куплен</span>' : e.reward ? '<span class="bought-tag" title="Награда">награда</span>' : ""
      , be = e => new Promise(t => setTimeout(t, e))
      , pt = new Map;
    function Ka(e) {
        return Promise.all([...new Set(e)].map(t => {
            if (!t)
                return null;
            let a = pt.get(t);
            if (!a) {
                const n = new Image;
                n.decoding = "async",
                n.src = t,
                a = (n.decode ? n.decode() : new Promise( (s, o) => {
                    n.onload = s,
                    n.onerror = o
                }
                )).catch( () => {}
                ),
                pt.set(t, a),
                pt.size > 400 && pt.delete(pt.keys().next().value)
            }
            return a
        }
        ))
    }
    function ln(e) {
        const t = [...new Set(e)].filter(s => s && !pt.has(s))
          , a = window.requestIdleCallback || (s => setTimeout(s, 200))
          , n = () => {
            t.length && (Ka(t.splice(0, 4)),
            a(n, {
                timeout: 1500
            }))
        }
        ;
        a(n, {
            timeout: 1500
        })
    }
    const he = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9-]/g, "").slice(0, 60)
      , j = e => {
        try {
            e === "heavy" || e === "light" || e === "medium" ? Q?.HapticFeedback?.impactOccurred(e) : Q?.HapticFeedback?.notificationOccurred(e)
        } catch {}
    }
      , ue = () => {
        try {
            Q?.HapticFeedback?.selectionChanged()
        } catch {}
    }
      , Bt = e => {
        e = Math.max(0, Math.round(e));
        const t = Math.floor(e / 60)
          , a = e % 60;
        return t >= 60 ? `${Math.floor(t / 60)} ч ${t % 60} мин` : `${String(t).padStart(2, "0")}:${String(a).padStart(2, "0")}`
    }
      , re = (e, t, a, n) => {
        const s = Math.abs(e) % 100
          , o = s % 10;
        return s > 10 && s < 20 ? n : o > 1 && o < 5 ? a : o === 1 ? t : n
    }
    ;
    let Ct = null;
    const We = (e, {ok: t="Подтвердить", cancel: a="Отмена"}={}) => Ct || (Ct = new Promise(n => {
        const s = N(`<div class="confirm-ov" role="dialog" aria-modal="true">
          <div class="confirm-card"><p></p>
            <div class="btn-row"><button class="btn ghost" data-c="no"></button><button class="btn" data-c="yes"></button></div>
          </div></div>`);
        c("p", s).textContent = e,
        c("[data-c=no]", s).textContent = a,
        c("[data-c=yes]", s).textContent = t;
        const o = r => {
            removeEventListener("keydown", i),
            s.classList.remove("show"),
            setTimeout( () => s.remove(), 180),
            Ct = null,
            n(r)
        }
          , i = r => {
            r.key === "Escape" && o(!1),
            r.key === "Enter" && o(!0)
        }
        ;
        s.addEventListener("click", r => {
            r.target === s && o(!1)
        }
        ),
        c("[data-c=no]", s).onclick = () => o(!1),
        c("[data-c=yes]", s).onclick = () => {
            ue(),
            o(!0)
        }
        ,
        addEventListener("keydown", i),
        document.body.append(s),
        requestAnimationFrame( () => s.classList.add("show")),
        c("[data-c=yes]", s).focus({
            preventScroll: !0
        })
    }
    ),
    Ct)
      , Ye = (e, t) => f.timers.push(setInterval(t, e))
      , xo = () => {
        f.timers.forEach(clearInterval),
        f.timers = []
    }
      , Mo = () => ++f.render
      , To = ["balance", "pay", "prices", "spin", "images", "words"]
      , O = ( () => {
        let e = {};
        try {
            e = JSON.parse(localStorage.getItem("bg_prefs") || "{}") || {}
        } catch {}
        const t = Number(e.volume)
          , a = e.sm && typeof e.sm == "object" ? e.sm : {};
        return {
            count: [1, 3, 5].includes(e.count) ? e.count : 1,
            fast: !!e.fast,
            sound: e.sound !== !1,
            volume: Number.isFinite(t) ? Math.min(100, Math.max(0, Math.round(t))) : 60,
            lite: typeof e.lite == "boolean" ? e.lite : null,
            sm: {
                on: !!a.on,
                hide: Object.fromEntries(To.map(n => [n, a.hide?.[n] !== !1])),
                blur: [1, 2, 3].includes(a.blur) ? a.blur : 2,
                hover: a.hover !== !1
            }
        }
    }
    )()
      , At = () => {
        try {
            localStorage.setItem("bg_prefs", JSON.stringify({...JSON.parse(localStorage.getItem("bg_prefs")||"{}"),...O}))
        } catch {}
    }
      , dn = ( () => {
        try {
            const e = navigator.deviceMemory
              , t = navigator.hardwareConcurrency;
            return e && e <= 2 || t && t <= 2 || !!navigator.connection?.saveData || ie
        } catch {
            return !1
        }
    }
    )()
      , it = ( () => {
        try {
            return matchMedia("(hover: none), (pointer: coarse)").matches
        } catch {
            return !1
        }
    }
    )();
    document.documentElement.classList.toggle("touch", it);
    let un = ( () => {
        try {
            return localStorage.getItem("bg_slow") === "1"
        } catch {
            return !1
        }
    }
    )();
    const Se = () => O.lite == null ? dn || un : O.lite
      , Xa = () => {
        if (document.documentElement.classList.toggle("lite", Se()),
        Se())
            try {
                yt?.stop()
            } catch {}
    }
    ;
    Xa(),
    setTimeout( () => {
        if (O.lite != null || Se() || document.hidden)
            return;
        const e = [];
        let t = performance.now();
        const a = t
          , n = s => {
            if (e.push(s - t),
            t = s,
            s - a < 3e3)
                return requestAnimationFrame(n);
            if (document.hidden || e.length < 20)
                return;
            const o = e.slice(1).sort( (i, r) => i - r)[Math.floor((e.length - 1) / 2)];
            if (o > 25) {
                un = !0;
                try {
                    localStorage.setItem("bg_slow", "1")
                } catch {}
                Xa(),
                console.info("[lite] телефон не тянет эффекты — включён лёгкий режим (медиана кадра", Math.round(o), "мс)")
            }
        }
        ;
        requestAnimationFrame(n)
    }
    , 4e3);
    const Y = ( () => {
        let e = null
          , t = null
          , a = 0
          , n = null;
        const s = () => 1.8 * Math.pow(O.volume / 100, 1.15)
          , o = () => {
            if (!O.sound || O.volume <= 0)
                return null;
            try {
                if (!e) {
                    const y = window.AudioContext || window.webkitAudioContext;
                    if (!y)
                        return null;
                    e = new y,
                    t = e.createGain(),
                    t.gain.value = .55;
                    const w = e.createDynamicsCompressor();
                    n = e.createGain(),
                    n.gain.value = s();
                    const L = e.createDynamicsCompressor();
                    L.threshold.value = -2,
                    L.knee.value = 0,
                    L.ratio.value = 20,
                    L.attack.value = .002,
                    L.release.value = .08,
                    t.connect(w).connect(n).connect(L).connect(e.destination)
                }
                return e.state === "suspended" && e.resume(),
                e
            } catch {
                return null
            }
        }
          , i = (y, w, L, C=.18, B="sine") => {
            const T = e.createOscillator()
              , A = e.createOscillator()
              , W = e.createGain()
              , E = e.createGain();
            T.type = B,
            T.frequency.value = y,
            A.type = "sine",
            A.frequency.value = y * 2,
            E.gain.value = .18,
            W.gain.setValueAtTime(1e-4, w),
            W.gain.exponentialRampToValueAtTime(C, w + .008),
            W.gain.exponentialRampToValueAtTime(1e-4, w + L),
            T.connect(W),
            A.connect(E).connect(W),
            W.connect(t),
            T.start(w),
            A.start(w),
            T.stop(w + L + .05),
            A.stop(w + L + .05)
        }
          , r = {}
          , d = y => {
            const w = y.toFixed(2);
            if (r[w])
                return r[w];
            const L = e.createBuffer(1, Math.floor(e.sampleRate * y), e.sampleRate)
              , C = L.getChannelData(0);
            for (let B = 0; B < C.length; B++)
                C[B] = Math.random() * 2 - 1;
            return r[w] = L
        }
        ;
        let l = null;
        const u = () => {
            if (l)
                return l;
            const y = e.sampleRate
              , w = Math.floor(y * .045)
              , L = e.createBuffer(1, w, y)
              , C = L.getChannelData(0);
            let B = 0
              , T = 0;
            for (let A = 0; A < w; A++) {
                const W = A / y
                  , E = 650 + 1e3 * Math.exp(-W / .011);
                B += 2 * Math.PI * E / y;
                const R = 2 / Math.PI * Math.asin(Math.sin(B));
                T += (R - T) * .55,
                C[A] = T * Math.min(1, W / .0025) * Math.exp(-W / .0105)
            }
            return l = L
        }
        ;
        let m = null;
        const g = () => {
            if (m)
                return m;
            const y = Math.floor(e.sampleRate * 1.6)
              , w = e.createBuffer(2, y, e.sampleRate);
            for (let B = 0; B < 2; B++) {
                const T = w.getChannelData(B);
                let A = 0;
                for (let W = 0; W < y; W++)
                    A = A * .6 + (Math.random() * 2 - 1) * .4,
                    T[W] = A * Math.pow(1 - W / y, 3.2)
            }
            const L = e.createConvolver();
            L.buffer = w;
            const C = e.createGain();
            return C.gain.value = .5,
            m = e.createGain(),
            m.connect(L).connect(C).connect(t),
            m
        }
          , v = (y, w, L, C) => {
            const B = e.createGain();
            B.gain.setValueAtTime(1e-4, w),
            B.gain.exponentialRampToValueAtTime(C, w + .004),
            B.gain.exponentialRampToValueAtTime(C * .35, w + .12),
            B.gain.exponentialRampToValueAtTime(1e-4, w + L);
            const T = e.createOscillator();
            T.type = "sine",
            T.frequency.value = y,
            T.connect(B);
            const A = e.createOscillator()
              , W = e.createGain();
            A.type = "sine",
            A.frequency.value = y * 5.95,
            W.gain.setValueAtTime(1e-4, w),
            W.gain.exponentialRampToValueAtTime(C * .18, w + .002),
            W.gain.exponentialRampToValueAtTime(1e-4, w + .06),
            A.connect(W).connect(B),
            B.connect(t),
            B.connect(g()),
            T.start(w),
            A.start(w),
            T.stop(w + L + .05),
            A.stop(w + .08)
        }
          , h = (y, w, L, C) => {
            const B = e.createOscillator()
              , T = e.createOscillator()
              , A = e.createGain()
              , W = e.createGain();
            B.type = "sine",
            T.type = "sine",
            B.frequency.value = y,
            T.frequency.value = y * 3.5,
            A.gain.setValueAtTime(y * .7, w),
            A.gain.exponentialRampToValueAtTime(y * .01, w + L * .25),
            T.connect(A).connect(B.frequency),
            W.gain.setValueAtTime(1e-4, w),
            W.gain.exponentialRampToValueAtTime(C, w + .006),
            W.gain.exponentialRampToValueAtTime(1e-4, w + L);
            const E = e.createBiquadFilter();
            E.type = "lowpass",
            E.frequency.value = 6e3,
            B.connect(E).connect(W),
            W.connect(t),
            W.connect(g()),
            B.start(w),
            T.start(w),
            B.stop(w + L + .05),
            T.stop(w + L + .05)
        }
        ;
        let $ = null
          , M = 0
          , k = 0;
        return {
            unlock: () => o(),
            click(y=1) {
                const w = performance.now();
                if (w - k < 45 || !o())
                    return;
                k = w;
                const L = e.currentTime
                  , C = e.createOscillator()
                  , B = e.createGain();
                C.type = "sine",
                C.frequency.setValueAtTime(1180 * y, L),
                C.frequency.exponentialRampToValueAtTime(760 * y, L + .06),
                B.gain.setValueAtTime(1e-4, L),
                B.gain.exponentialRampToValueAtTime(.11, L + .004),
                B.gain.exponentialRampToValueAtTime(1e-4, L + .09),
                C.connect(B).connect(t),
                C.start(L),
                C.stop(L + .11);
                const T = e.createOscillator()
                  , A = e.createGain();
                T.type = "triangle",
                T.frequency.value = 2900 * y,
                A.gain.setValueAtTime(1e-4, L),
                A.gain.exponentialRampToValueAtTime(.022, L + .002),
                A.gain.exponentialRampToValueAtTime(1e-4, L + .03),
                T.connect(A).connect(t),
                T.start(L),
                T.stop(L + .04)
            },
            setVolume() {
                n && e && n.gain.setTargetAtTime(s(), e.currentTime, .02)
            },
            announce() {
                const y = performance.now();
                if (this._ann != null && y - this._ann < 1500 || !o())
                    return;
                this._ann = y;
                const w = e.currentTime + .02
                  , L = (B, T, A, W, E) => {
                    const R = e.createOscillator()
                      , P = e.createGain();
                    R.type = "sine",
                    R.frequency.value = B,
                    P.gain.setValueAtTime(1e-4, w + T),
                    P.gain.linearRampToValueAtTime(A, w + T + W),
                    P.gain.setTargetAtTime(1e-4, w + T + W, E),
                    R.connect(P),
                    P.connect(t);
                    try {
                        P.connect(g())
                    } catch {}
                    R.start(w + T),
                    R.stop(w + T + W + E * 6)
                }
                  , C = .13;
                L(587.33, 0, C * .8, .02, .5),
                L(1174.66, 0, C * .12, .02, .3),
                L(880, .16, C * .9, .02, .8),
                L(1760, .16, C * .1, .02, .4),
                L(146.83, 0, C * .35, .15, .9)
            },
            clack() {
                const y = performance.now();
                if (y - M < 32 || !o())
                    return;
                M = y;
                const w = e.currentTime;
                if (!$) {
                    $ = e.createBuffer(1, Math.floor(e.sampleRate * .03), e.sampleRate);
                    const W = $.getChannelData(0);
                    for (let E = 0; E < W.length; E++)
                        W[E] = (Math.random() * 2 - 1) * Math.pow(1 - E / W.length, 4)
                }
                const L = e.createBufferSource();
                L.buffer = $;
                const C = e.createBiquadFilter();
                C.type = "bandpass",
                C.frequency.value = 2600 + Math.random() * 600,
                C.Q.value = 3.5;
                const B = e.createGain();
                B.gain.value = .32,
                L.connect(C).connect(B).connect(t),
                L.start(w);
                const T = e.createOscillator()
                  , A = e.createGain();
                T.type = "sine",
                T.frequency.setValueAtTime(430, w),
                T.frequency.exponentialRampToValueAtTime(240, w + .04),
                A.gain.setValueAtTime(1e-4, w),
                A.gain.exponentialRampToValueAtTime(.11, w + .002),
                A.gain.exponentialRampToValueAtTime(1e-4, w + .05),
                T.connect(A).connect(t),
                T.start(w),
                T.stop(w + .07)
            },
            tick(y=1) {
                const w = performance.now();
                if (w - a < 28 || !o())
                    return;
                a = w;
                const L = e.currentTime
                  , C = e.createOscillator()
                  , B = e.createGain()
                  , T = e.createBiquadFilter();
                C.type = "triangle",
                C.frequency.setValueAtTime(1500 * (.96 + Math.random() * .08), L),
                C.frequency.exponentialRampToValueAtTime(700, L + .035),
                T.type = "lowpass",
                T.frequency.value = 3200,
                B.gain.setValueAtTime(1e-4, L),
                B.gain.exponentialRampToValueAtTime(.09 * y, L + .003),
                B.gain.exponentialRampToValueAtTime(1e-4, L + .045),
                C.connect(T).connect(B).connect(t),
                C.start(L),
                C.stop(L + .06)
            },
            spinTicks(y, w, L={}) {
                if (!o())
                    return {
                        stop() {}
                    };
                const C = e.createGain();
                C.gain.value = 1,
                C.connect(t);
                const B = u()
                  , T = e.currentTime + .03;
                if (L.lockAt != null) {
                    const P = T + L.lockAt
                      , F = e.createOscillator()
                      , x = e.createGain();
                    F.type = "sine",
                    F.frequency.setValueAtTime(320, P),
                    F.frequency.exponentialRampToValueAtTime(140, P + .12),
                    x.gain.setValueAtTime(1e-4, P),
                    x.gain.exponentialRampToValueAtTime(.13, P + .006),
                    x.gain.exponentialRampToValueAtTime(1e-4, P + .16),
                    F.connect(x).connect(C),
                    F.start(P),
                    F.stop(P + .18)
                }
                let A = 0
                  , W = 0
                  , E = !1;
                const R = () => {
                    if (E)
                        return;
                    const P = e.currentTime
                      , F = P + .25;
                    for (; A < y.length && T + y[A] <= F; ) {
                        const x = T + y[A]
                          , V = w[A];
                        if (A++,
                        x < P - .005)
                            continue;
                        const oe = e.createBufferSource();
                        oe.buffer = B,
                        oe.playbackRate.value = .86 + .22 * Math.min(1, V) + (Math.random() * .04 - .02);
                        const ae = e.createGain();
                        ae.gain.value = .12 * V,
                        oe.connect(ae).connect(C),
                        oe.start(x)
                    }
                    A < y.length && (W = setTimeout(R, 70))
                }
                ;
                return R(),
                {
                    stop() {
                        E = !0,
                        clearTimeout(W);
                        try {
                            C.gain.setTargetAtTime(1e-4, e.currentTime, .02),
                            setTimeout( () => {
                                try {
                                    C.disconnect()
                                } catch {}
                            }
                            , 200)
                        } catch {}
                    }
                }
            },
            charge(y=1) {
                if (!o())
                    return;
                const w = e.currentTime
                  , L = e.createOscillator()
                  , C = e.createOscillator()
                  , B = e.createGain()
                  , T = e.createBiquadFilter()
                  , A = e.createGain();
                L.type = "sawtooth",
                L.frequency.setValueAtTime(110, w),
                L.frequency.exponentialRampToValueAtTime(440, w + y),
                T.type = "lowpass",
                T.Q.value = 6,
                T.frequency.setValueAtTime(300, w),
                T.frequency.exponentialRampToValueAtTime(2400, w + y),
                C.frequency.setValueAtTime(6, w),
                C.frequency.linearRampToValueAtTime(18, w + y),
                B.gain.value = .035,
                C.connect(B).connect(A.gain),
                A.gain.setValueAtTime(1e-4, w),
                A.gain.exponentialRampToValueAtTime(.07, w + y * .8),
                A.gain.exponentialRampToValueAtTime(1e-4, w + y + .12),
                L.connect(T).connect(A).connect(t),
                L.start(w),
                C.start(w),
                L.stop(w + y + .15),
                C.stop(w + y + .15)
            },
            chime(y=0) {
                if (!o())
                    return;
                const w = e.currentTime
                  , L = 880 * Math.pow(2, Math.min(1.5, Math.max(0, y)) * .9);
                [1, 2.76].forEach( (C, B) => {
                    const T = e.createOscillator()
                      , A = e.createGain();
                    T.type = "sine",
                    T.frequency.value = L * C,
                    A.gain.setValueAtTime(1e-4, w),
                    A.gain.exponentialRampToValueAtTime(B ? .025 : .07, w + .004),
                    A.gain.exponentialRampToValueAtTime(1e-4, w + (B ? .12 : .3)),
                    T.connect(A).connect(t),
                    T.start(w),
                    T.stop(w + .35)
                }
                )
            },
            tok(y=0) {
                const w = performance.now()
                  , L = w - M;
                if (L < 34 || !o())
                    return;
                M = w;
                const C = e.currentTime
                  , B = Math.min(1, L / 110)
                  , T = 587.33 * Math.pow(2, Math.min(1, y) * 5 / 12) * (.995 + Math.random() * .01)
                  , A = e.createGain()
                  , W = e.createBiquadFilter();
                W.type = "lowpass",
                W.frequency.value = 2600,
                A.gain.setValueAtTime(1e-4, C),
                A.gain.exponentialRampToValueAtTime(.02 + .05 * B, C + .006),
                A.gain.exponentialRampToValueAtTime(1e-4, C + .06 + .08 * B);
                const E = e.createOscillator();
                E.type = "sine",
                E.frequency.setValueAtTime(T * 1.04, C),
                E.frequency.exponentialRampToValueAtTime(T, C + .02),
                E.connect(W).connect(A).connect(t),
                E.start(C),
                E.stop(C + .2);
                const R = e.createOscillator()
                  , P = e.createGain();
                R.type = "sine",
                R.frequency.value = T * 2.98,
                P.gain.setValueAtTime(1e-4, C),
                P.gain.exponentialRampToValueAtTime(.006 + .01 * B, C + .004),
                P.gain.exponentialRampToValueAtTime(1e-4, C + .026),
                R.connect(P).connect(t),
                R.start(C),
                R.stop(C + .04)
            },
            whoosh() {
                if (!o())
                    return;
                const y = e.currentTime
                  , w = .7
                  , L = e.createBufferSource();
                L.buffer = d(w);
                const C = e.createBiquadFilter();
                C.type = "bandpass",
                C.Q.value = .9,
                C.frequency.setValueAtTime(300, y),
                C.frequency.exponentialRampToValueAtTime(2200, y + w);
                const B = e.createGain();
                B.gain.setValueAtTime(1e-4, y),
                B.gain.exponentialRampToValueAtTime(.05, y + .3),
                B.gain.exponentialRampToValueAtTime(1e-4, y + w),
                L.connect(C).connect(B),
                B.connect(t),
                B.connect(g()),
                L.start(y),
                v(293.66, y + .03, .9, .06),
                v(440, y + .15, 1.1, .055)
            },
            spinPad(y) {
                if (!o() || y <= .8)
                    return {
                        stop() {}
                    };
                const w = e.currentTime
                  , L = w + y
                  , C = e.createGain()
                  , B = e.createBiquadFilter();
                B.type = "lowpass",
                B.Q.value = .7,
                B.frequency.setValueAtTime(320, w),
                B.frequency.exponentialRampToValueAtTime(1100, Math.max(w + .5, L - .4));
                const T = [146.83, 220, 293.66].map( (A, W) => {
                    const E = e.createOscillator();
                    E.type = "sine",
                    E.frequency.value = A,
                    E.detune.value = (W - 1) * 4;
                    const R = e.createGain();
                    return R.gain.value = [.6, .35, .2][W],
                    E.connect(R).connect(B),
                    E.start(w),
                    E.stop(L + .3),
                    E
                }
                );
                return B.connect(C),
                C.connect(t),
                C.connect(g()),
                C.gain.setValueAtTime(1e-4, w),
                C.gain.exponentialRampToValueAtTime(.022, w + .7),
                C.gain.setValueAtTime(.022, Math.max(w + .7, L - 1.4)),
                C.gain.exponentialRampToValueAtTime(1e-4, Math.max(w + .8, L - .15)),
                {
                    stop() {
                        const A = e.currentTime;
                        C.gain.cancelScheduledValues(A),
                        C.gain.setValueAtTime(Math.max(C.gain.value, 1e-4), A),
                        C.gain.exponentialRampToValueAtTime(1e-4, A + .2),
                        T.forEach(W => {
                            try {
                                W.stop(A + .3)
                            } catch {}
                        }
                        )
                    }
                }
            },
            land(y=0, w="common") {
                if (!o())
                    return;
                const L = e.currentTime + .01
                  , C = [587.33, 659.25, 739.99, 880, 987.77, 1174.66]
                  , B = C[Math.min(y, C.length - 1)]
                  , T = Math.max(0, va.indexOf(w));
                v(B, L, 1.2, .1),
                T >= 2 && v(B * 1.5, L + .06, 1.3, .05)
            },
            reveal(y="common", w=!1) {
                if (!o())
                    return;
                const L = e.currentTime + .02
                  , C = Math.max(0, va.indexOf(y))
                  , B = w ? .7 : 1
                  , T = [[587.33, 880], [587.33, 739.99, 880], [587.33, 739.99, 880, 1174.66], [587.33, 739.99, 880, 1174.66, 1479.98], [587.33, 739.99, 880, 1174.66, 1479.98, 1760]]
                  , A = T[Math.min(C, T.length - 1)];
                A.forEach( (W, E) => h(W, L + E * (C >= 2 ? .075 : .06), 1.4 + E * .15, (.1 - E * .008) * B)),
                C >= 3 && h(2349.32, L + A.length * .075 + .05, 2, .035 * B)
            },
            start() {
                if (!o())
                    return;
                const y = e.currentTime;
                i(392, y, .18, .08),
                i(523.25, y + .06, .22, .08)
            },
            win(y="common") {
                if (!o())
                    return;
                const w = e.currentTime + .02
                  , L = {
                    common: [523.25, 659.25],
                    rare: [523.25, 659.25, 783.99],
                    epic: [587.33, 739.99, 880, 1174.66],
                    legendary: [659.25, 830.61, 987.77, 1318.51, 1661.22],
                    og: [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093]
                };
                (L[y] || L.common).forEach( (C, B) => i(C, w + B * .075, .55 + B * .08, .16))
            },
            upWin() {
                if (!o())
                    return;
                const y = e.currentTime + .02;
                [523.25, 659.25, 783.99, 1046.5].forEach( (w, L) => i(w, y + L * .08, .6 + L * .1, .17))
            },
            gold(y=0) {
                if (!o())
                    return;
                const w = e.currentTime + .02
                  , L = Math.pow(2, Math.min(y, 4) / 6);
                [783.99, 987.77, 1174.66, 1567.98, 1975.53, 2349.32].forEach( (C, B) => i(C * L, w + B * .055, .7 + B * .07, .13)),
                i(392 * L, w, 1.1, .12, "triangle")
            },
            upLose() {
                if (!o())
                    return;
                const y = e.currentTime + .02;
                i(392, y, .35, .12, "triangle"),
                i(311.13, y + .14, .5, .11, "triangle")
            },
            ogRise(y=3) {
                return !o() || !window.BGOgSound ? null : window.BGOgSound.rise(e, t, e.currentTime + .01, y)
            },
            ogBoom() {
                !o() || !window.BGOgSound || window.BGOgSound.boom(e, t, e.currentTime + .01)
            }
        }
    }
    )();
    addEventListener("pointerdown", () => Y.unlock(), {
        once: !0,
        capture: !0
    });
    const Lo = 'button, a[href], [role="button"], [role="switch"], label.chip, select';
    addEventListener("click", e => {
        const t = e.target.closest?.(Lo);
        if (!t || t.disabled || t.closest("[data-nosnd]"))
            return;
        const a = t.matches('[role="switch"], .tgl')
          , n = a && (t.getAttribute("aria-checked") === "true" || t.getAttribute("aria-pressed") === "true");
        O.sound ? Y.click(a ? n ? .8 : 1.25 : 1) : setTimeout( () => O.sound && Y.click(1.25), 0)
    }
    , !0);
    const Ht = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>'
      , Et = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>'
      , So = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 5l9 7-9 7zM13 5l9 7-9 7z"/></svg>'
      , Bo = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>';
    function na() {
        return `<button class="tgl ${O.fast ? "on" : ""}" id="tFast" aria-pressed="${O.fast}" title="Быстрый прокрут">${Bo}<span>Быстро</span></button>
      <button class="tgl icon ${O.sound ? "on" : ""}" id="tSound" aria-pressed="${O.sound}" aria-label="Звук">${O.sound ? Ht : Et}</button>`
    }
    function ia(e) {
        c("#tFast", e).onclick = t => {
            O.fast = !O.fast,
            At(),
            t.currentTarget.classList.toggle("on", O.fast),
            t.currentTarget.setAttribute("aria-pressed", O.fast),
            ue()
        }
        ,
        c("#tSound", e).onclick = t => {
            O.sound = !O.sound,
            At();
            const a = t.currentTarget;
            a.classList.toggle("on", O.sound),
            a.setAttribute("aria-pressed", O.sound),
            a.innerHTML = O.sound ? Ht : Et,
            O.sound && Y.tick()
        }
    }
    function Co() {
        const e = c("#tFast");
        e && (e.classList.toggle("on", O.fast),
        e.setAttribute("aria-pressed", O.fast));
        const t = c("#tSound");
        t && (t.classList.toggle("on", O.sound),
        t.setAttribute("aria-pressed", O.sound),
        t.innerHTML = O.sound ? Ht : Et)
    }
    const mn = [{
        id: "balance",
        title: "Баланс и доход",
        desc: "Баланс в шапке и в профиле, реферальный доход и статистика профиля.",
        sel: ["#balance", ".bal-big", ".stats .stat b", ".ref-income-sum"]
    }, {
        id: "pay",
        title: "Баланс",
        desc: "Кнопки пополнения и вывода размыты и не нажимаются, чтобы случайно не открыть их в эфире. История выводов тоже скрыта.",
        sel: ["#topup", "#pTopup", "#promoUse", '[data-a="withdraw"]', "#wdHistory", ".wd-layer"],
        block: ["#topup", "#pTopup", "#promoUse", '[data-a="withdraw"]']
    }, {
        id: "prices",
        title: "Цены и суммы",
        desc: "Стоимость кейсов и брейнротов, «Топ-дроп дня», итог выпадения и суммы в пополнении.",
        sel: [".price", ".td-price", ".total b", "#partnerBox .line .muted"]
    }, {
        id: "spin",
        title: "Прокрутка и результат",
        desc: "Лента открытия кейса, круг апгрейдера, мистери и окно с тем, что выпало. Самый узнаваемый кадр.",
        sel: [".roulette", ".result-row", ".result-total", ".ring-wrap", ".mys-stage", ".mys-cap"]
    }, {
        id: "images",
        title: "Картинки",
        desc: "Кейсы и брейнроты чуть размыты: понятно, что на экране, но без витрины.",
        sel: ["#view img:not(.coin):not(.logo):not(.ava-img)", ".sheet img:not(.coin)"],
        half: !0
    }, {
        id: "words",
        title: "Слова",
        desc: "«Кейс», «вывод», «пополнение», «апгрейд», «выигрыш», «дроп» и похожие — везде в тексте сайта.",
        sel: [".smw"]
    }]
      , Ao = [0, 4, 7, 11]
      , oa = /(?<![\p{L}\p{N}])(?:кейс|ставк|выв(?:од|ед|ест|ел)|депозит|пополн|апгрейд|джекпот|казино|выигр|выйгр|проигр|рулетк|дроп|прокрут|крутк|шанс|лутбокс|cases?|upgrade|deposit|withdraw|jackpot|casino|drops?)[\p{L}\p{N}]*(?:-[\p{L}\p{N}]+)*/giu
      , pn = "script,style,textarea,input,select,option,svg,.smw,[data-sm-skip]"
      , fn = ( () => {
        let e = null;
        const t = n => {
            const s = n.nodeValue;
            if (!s || s.length < 3 || (oa.lastIndex = 0,
            !oa.test(s)))
                return;
            const o = n.parentElement;
            if (!o || o.closest(pn))
                return;
            oa.lastIndex = 0;
            const i = document.createDocumentFragment();
            let r = 0, d;
            for (; d = oa.exec(s); ) {
                d.index > r && i.append(s.slice(r, d.index));
                const l = document.createElement("span");
                l.className = "smw",
                l.textContent = d[0],
                i.append(l),
                r = d.index + d[0].length
            }
            r < s.length && i.append(s.slice(r)),
            n.replaceWith(i)
        }
          , a = n => {
            if (n.nodeType === 3)
                return t(n);
            if (n.nodeType !== 1 || n.closest(pn))
                return;
            const s = document.createTreeWalker(n, NodeFilter.SHOW_TEXT)
              , o = [];
            for (; s.nextNode(); )
                o.push(s.currentNode);
            o.forEach(t)
        }
        ;
        return {
            start() {
                e || (a(document.body),
                e = new MutationObserver(n => {
                    for (const s of n)
                        s.type === "characterData" ? a(s.target) : s.addedNodes.forEach(a)
                }
                ),
                e.observe(document.body, {
                    childList: !0,
                    subtree: !0,
                    characterData: !0
                }))
            },
            stop() {
                e?.disconnect(),
                e = null,
                G(".smw").forEach(n => {
                    const s = n.parentNode;
                    n.replaceWith(n.textContent),
                    s?.normalize()
                }
                )
            }
        }
    }
    )()
      , hn = document.createElement("style");
    document.head.append(hn);
    const Ho = e => O.sm.on && O.sm.hide[e];
    function gn() {
        const e = O.sm;
        let t = "";
        if (e.on) {
            const a = Ao[e.blur];
            for (const n of mn) {
                if (!e.hide[n.id])
                    continue;
                const s = n.sel.join(",");
                t += `${s}{filter:blur(${n.half ? a / 2 : a}px)!important;transition:filter .25s}`,
                n.id === "words" && (t += ".smw{display:inline-block}"),
                n.block && (t += `${n.block.join(",")}{pointer-events:none!important;user-select:none}`),
                e.hover && (t += `@media (hover:hover){${n.sel.map(o => o + ":hover").join(",")}{filter:none!important}}`)
            }
        }
        hn.textContent = t,
        document.body.classList.toggle("streamer", e.on),
        e.on && e.hide.words ? fn.start() : fn.stop()
    }
    function bn() {
        return Ho("pay") ? (I("Баланс скрыты режимом стримера. Выключить — в настройках", "err", 3e3),
        !0) : !1
    }
    let vn = 0;
    function ze(e) {
        f.locked = e,
        document.body.classList.toggle("locked", e);
        try {
            e ? (Q?.enableClosingConfirmation?.(),
            Q?.BackButton?.hide()) : (Q?.disableClosingConfirmation?.(),
            (location.hash || "#/") !== "#/" && Q?.BackButton?.show())
        } catch {}
    }
    function ca() {
        Date.now() - vn < 1500 || (vn = Date.now(),
        ue(),
        I("Дождись, пока закончится прокрутка", "err", 2e3))
    }
    document.addEventListener("click", e => {
        f.locked && e.target.closest("a[href], #topup, #avatar, #menuBtn, .back") && (e.preventDefault(),
        e.stopPropagation(),
        ca())
    }
    , !0);
    const K = e => e !== f.render;
    async function _(e, {method: t="GET", body: a}={}) {
        const n = {};
        Q?.initData && (n.authorization = "tma " + Q.initData),
        a !== void 0 && (n["content-type"] = "application/json");
        let s;
        try {
            s = await fetch(e, {
                method: t,
                headers: n,
                body: a !== void 0 ? JSON.stringify(a) : void 0
            })
        } catch {
            throw new Error("Нет связи с сервером, проверь интернет")
        }
        const o = await s.json().catch( () => ({}));
        if (!s.ok) {
            o.error === "site_closed" && Eo(o.mode);
            const i = new Error(o.message || `Ошибка ${s.status}`);
            throw i.code = o.error,
            i.data = o,
            i
        }
        return o
    }
    const Ja = {
        maintenance: {
            title: "Технический перерыв",
            text: "Обновляем Brainrot Grader. Баланс и брейнроты в сохранности. Загляни через несколько минут."
        },
        development: {
            title: "Сейчас в разработке",
            text: "Brainrot Grader скоро откроется. Следи за новостями в нашем канале — запуск совсем скоро."
        }
    };
    function Eo(e) {
        const t = Ja[e] || Ja.maintenance;
        c("#closed") || document.body.append(N(`
      <div class="closed" id="closed">
        <img src="/img/logo.svg?v=3" alt="Brainrot Grader">
        <h1><span class="closed-dot"></span>${b(t.title)}</h1>
        <p>${b(t.text)}</p>
        <button class="btn" onclick="location.reload()">Обновить</button>
      </div>`))
    }
    function Po() {
        if (!f.me?.siteMode || f.me.siteMode === "open")
            return;
        const e = Ja[f.me.siteMode]
          , t = b(e ? e.title : f.me.siteMode);
        f.me.isAdmin ? document.body.prepend(N(`<div class="mode-strip">Режим «${t}»: игроки не могут зайти, ты видишь сайт как админ</div>`)) : f.me.isTester && document.body.prepend(N(`<div class="mode-strip tester">🧪 Ты тестер. ${t} — обычные игроки сейчас зайти не могут</div>`))
    }
    function I(e, t="ok", a=6e3) {
        const n = N(`<div class="toast ${t === "err" ? "err" : ""}" role="status"></div>`);
        n.textContent = e,
        c("#toasts").append(n),
        requestAnimationFrame( () => requestAnimationFrame( () => n.classList.add("show")));
        const s = () => {
            n.classList.remove("show"),
            setTimeout( () => n.remove(), 300)
        }
        ;
        let o = null
          , i = 0
          , r = !1;
        n.addEventListener("pointerdown", l => {
            o = l.clientX,
            i = 0,
            r = !1,
            n.style.transition = "none";
            try {
                n.setPointerCapture(l.pointerId)
            } catch {}
        }
        ),
        n.addEventListener("pointermove", l => {
            o != null && (i = Math.max(0, l.clientX - o),
            i > 4 && (r = !0),
            n.style.transform = `translateX(${i}px)`,
            n.style.opacity = String(Math.max(.15, 1 - i / 260)))
        }
        );
        const d = () => {
            o != null && (o = null,
            n.style.transition = "",
            i > 70 ? (n.style.transform = "translateX(110%)",
            n.style.opacity = "0",
            setTimeout( () => n.remove(), 300)) : (n.style.transform = "",
            n.style.opacity = ""))
        }
        ;
        n.addEventListener("pointerup", d),
        n.addEventListener("pointercancel", d),
        n.addEventListener("click", () => {
            r || s()
        }
        ),
        setTimeout( () => {
            o == null && s()
        }
        , a)
    }
    const z = e => {
        j("error"),
        I(e.message || String(e), "err")
    }
    ;
    let Ge = null;
    function ye(e, t, {onClose: a, cls: n=""}={}) {
        Ze();
        const s = N(`<div class="overlay ${n ? n + "-ov" : ""}"></div>`)
          , o = N(`<div class="sheet ${n}" role="dialog" aria-modal="true"><div class="sheet-head"><h3></h3><button class="x" aria-label="Закрыть">×</button></div></div>`);
        c("h3", o).textContent = e,
        o.append(t),
        document.body.append(s, o),
        requestAnimationFrame( () => requestAnimationFrame( () => {
            s.classList.add("show"),
            o.classList.add("show")
        }
        ));
        const i = () => {
            Ge?.sh === o && (Ge = null,
            s.classList.remove("show"),
            o.classList.remove("show"),
            setTimeout( () => {
                s.remove(),
                o.remove()
            }
            , 280),
            a?.())
        }
        ;
        return s.addEventListener("click", i),
        c(".x", o).addEventListener("click", i),
        Ge = {
            sh: o,
            close: i,
            setTitle: r => c("h3", o).textContent = r
        },
        Ge
    }
    function Ze() {
        Ge?.close()
    }
    document.addEventListener("keydown", e => {
        e.key === "Escape" && Ge && !f.busy && Ze()
    }
    ),
    document.addEventListener("click", e => {
        const t = e.target.closest("details > summary");
        if (!t || ie || e.defaultPrevented)
            return;
        const a = t.parentElement;
        if (a.dataset.noanim != null)
            return;
        e.preventDefault(),
        a._an?.cancel();
        const n = getComputedStyle(a)
          , s = parseFloat(n.borderTopWidth) + parseFloat(n.borderBottomWidth) + parseFloat(n.paddingTop) + parseFloat(n.paddingBottom)
          , o = t.offsetHeight + s
          , i = a.style.overflow;
        a.style.overflow = "hidden";
        const r = d => {
            a._an = null,
            a.style.overflow = i,
            a.style.height = "",
            d || (a.open = !1)
        }
        ;
        if (!a.open || a.classList.contains("closing")) {
            const d = a.offsetHeight;
            a.classList.remove("closing"),
            a.open = !0;
            const l = a.offsetHeight;
            a._an = a.animate([{
                height: `${d}px`
            }, {
                height: `${l}px`
            }], {
                duration: 260,
                easing: "cubic-bezier(.2,.8,.2,1)"
            }),
            a._an.onfinish = () => r(!0)
        } else
            a.classList.add("closing"),
            a._an = a.animate([{
                height: `${a.offsetHeight}px`
            }, {
                height: `${o}px`
            }], {
                duration: 220,
                easing: "cubic-bezier(.4,0,.6,1)"
            }),
            a._an.onfinish = () => {
                a.classList.remove("closing"),
                r(!1)
            }
    }
    );
    let es = 0
      , $n = null;
    function de(e) {
        f.me && f.me.balance !== e && Gc(),
        f.me && (f.me.balance = e);
        const t = c("#balance");
        if (!t)
            return;
        const a = $n;
        if ($n = e,
        cancelAnimationFrame(es),
        a == null || ie || Math.abs(e - a) < .005 || document.hidden) {
            t.textContent = p(e);
            return
        }
        const n = t.closest(".balance");
        n && (n.classList.remove("bal-up", "bal-down"),
        n.offsetWidth,
        n.classList.add(e > a ? "bal-up" : "bal-down"));
        const s = performance.now()
          , o = Math.min(900, 380 + Math.log10(1 + Math.abs(e - a)) * 110)
          , i = Math.round(e * 100) % 100 !== 0 || Math.round(a * 100) % 100 !== 0
          , r = d => {
            const l = Math.min(1, (d - s) / o)
              , u = a + (e - a) * (1 - Math.pow(1 - l, 3));
            t.textContent = p(l >= 1 ? e : i ? Math.round(u * 100) / 100 : Math.round(u)),
            l < 1 && (es = requestAnimationFrame(r))
        }
        ;
        es = requestAnimationFrame(r)
    }
    async function Re() {
        return f.me = await _("/api/me"),
        de(f.me.balance),
        f.me
    }
    let yn = null;
    function wn(e) {
        return new Promise(t => {
            const a = new Image;
            a.referrerPolicy = "no-referrer",
            a.onload = () => t(a.naturalWidth > 0 ? e : null),
            a.onerror = () => t(null),
            a.src = e
        }
        )
    }
    function _o() {
        return yn ||= (async () => {
            try {
                const t = Q?.initData ? {
                    authorization: "tma " + Q.initData
                } : {}
                  , a = await fetch("/api/avatar", {
                    headers: t
                });
                if (a.ok && (a.headers.get("content-type") || "").startsWith("image/")) {
                    const n = await wn(URL.createObjectURL(await a.blob()));
                    if (n)
                        return n
                }
            } catch {}
            const e = f.me?.photoUrl;
            return e && /^https:\/\//.test(e) ? wn(e) : null
        }
        )(),
        yn
    }
    async function ts(e) {
        if (!e)
            return;
        e.textContent = (f.me?.firstName || f.me?.username || "?").slice(0, 1).toUpperCase(),
        Ca(e, f.me?.frame);
        const t = await _o();
        if (f.avatarSrc = t || null,
        !t || !e.isConnected)
            return;
        const a = document.createElement("img");
        a.className = "ava-img",
        a.alt = "",
        a.referrerPolicy = "no-referrer",
        a.src = t,
        e.replaceChildren(a),
        Ca(e, f.me?.frame)
    }
    const Do = {
        cases: '<path d="M3 9h18v11H3z"/><path d="M5 9V5h14v4"/><path d="M10 13h4"/>',
        upgrade: '<circle cx="12" cy="12" r="9"/><path d="M12 16V8"/><path d="m8.5 11.5 3.5-3.5 3.5 3.5"/>',
        copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
        gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8"/><path d="M12 8v12"/><path d="M12 8c-1.5-3-5-4-6-2s2 2.6 6 2c4 .6 7 0 6-2s-4.5-1-6 2z"/>',
        tower: '<path d="M12 3.5c-3 0-5.2 4.2-5.2 7.6a5.2 5.2 0 0 0 10.4 0c0-3.4-2.2-7.6-5.2-7.6z"/><path d="M3 15.5c2.2 4.4 15.8 4.4 18 0"/>',
        mines: '<circle cx="11" cy="13" r="6.5"/><path d="M15.6 8.4 18 6M18 6l1.6-.4M18 6l.4-1.6"/><path d="M9 11.2a2.4 2.4 0 0 1 2-1.6"/>',
        dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3"/><circle cx="16" cy="8" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="8" cy="16" r="1.3"/><circle cx="16" cy="16" r="1.3"/>',
        mystery: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9.6 9.6a2.4 2.4 0 1 1 3.4 2.2c-.6.3-1 .8-1 1.5v.6"/><path d="M12 16.8h.01"/>',
        settings: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/>',
        faq: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5h.01"/>',
        pass: '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="m12 8.6.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z"/>',
        flake: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/><path d="m9.5 3.8 2.5 2.4 2.5-2.4M9.5 20.2l2.5-2.4 2.5 2.4"/>',
        looks: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="m12 1.8 1.2 2.2M4.6 5.6l2 .9M19.4 5.6l-2 .9"/>',
        friends: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.2 14.9c1.6.8 2.7 2.4 3.3 5.1"/>'
    }
      , as = [{
        group: "Игры",
        items: [{
            id: "home",
            label: "Кейсы",
            href: "#/",
            icon: "cases"
        }, {
            id: "event",
            label: "Снежная лихорадка",
            short: "Ивент",
            href: "#/event",
            icon: "flake",
            badge: "❄",
            show: () => !!f.cfg?.event?.on
        }, {
            id: "ice",
            label: "Ледяные сейфы",
            short: "Сейфы",
            href: "#/ice",
            icon: "flake",
            badge: "❄",
            show: () => !!f.cfg?.ice
        }, {
            id: "upgrade",
            label: "Апгрейдер",
            href: "#/upgrade",
            icon: "upgrade"
        }, {
            id: "mystery",
            label: "Мистери",
            href: "#/mystery",
            icon: "mystery",
            show: () => f.cfg?.mystery?.enabled !== !1
        }, {
            id: "tower",
            label: "Гнездо Грифона",
            href: "#/tower",
            icon: "tower",
            show: () => !!f.cfg?.tower?.enabled
        }, {
            id: "mines",
            label: "Мины",
            href: "#/mines",
            icon: "mines",
            badge: "NEW",
            show: () => !!f.cfg?.mines?.on
        }, {
            id: "dice",
            label: "Колор Дайс",
            href: "#/dice",
            icon: "dice",
            show: () => !!f.cfg?.dice?.enabled
        }, {
            id: "giveaways",
            label: "Розыгрыши",
            href: "#/giveaways",
            icon: "gift"
        }]
    }, {
        group: null,
        items: [{
            id: "looks",
            label: "Внешний вид",
            href: "#/looks",
            icon: "looks",
            badge: "NEW",
            show: () => !!f.cfg?.frames?.on
        }, {
            id: "referrals",
            label: "Рефералы",
            href: "#/referrals",
            icon: "friends"
        }, {
            id: "faq",
            label: "Вопросы",
            href: "#/faq",
            icon: "faq",
            small: !0
        }, {
            id: "settings",
            label: "Настройки",
            icon: "settings",
            action: () => ra()
        }]
    }]
      , Ie = e => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Do[e] || ""}</svg>`;
    function kn() {
        const e = (location.hash.slice(1) || "/").split("?")[0];
        return e.startsWith("/upgrade") ? "upgrade" : e.startsWith("/mystery") ? "mystery" : e.startsWith("/dice") ? "dice" : e.startsWith("/tower") ? "tower" : e.startsWith("/mines") ? "mines" : e.startsWith("/looks") ? "looks" : e.startsWith("/giveaways") ? "giveaways" : e.startsWith("/event") ? "event" : e.startsWith("/ice") ? "ice" : e.startsWith("/pass") ? "pass" : e.startsWith("/referrals") || e.startsWith("/partner") ? "referrals" : e.startsWith("/profile") || e.startsWith("/history") ? "profile" : e.startsWith("/faq") ? "faq" : "home"
    }
    function Pt() {
        const e = c(".topbar")
          , t = c("#avatar");
        if (!e || !t)
            return;
        const a = s => {
            for (let o = 1; o <= 3; o++)
                e.classList.toggle(`fit-${o}`, o <= s)
        }
        ;
        if (a(0),
        innerWidth < 900)
            return;
        const n = () => t.getBoundingClientRect().right > e.getBoundingClientRect().right - parseFloat(getComputedStyle(e).paddingRight) + .5;
        for (let s = 1; s <= 3 && n(); s++)
            a(s)
    }
    function Go() {
        const e = c("#topnav");
        if (!e)
            return;
        const t = kn();
        e.innerHTML = as.flatMap(a => a.items).filter(a => a.href && (!a.show || a.show())).map(a => `<a class="tn-item${a.small ? " tn-small" : ""}${["looks", "referrals", "faq"].includes(a.id) ? " tn-extra" : ""}" href="${a.href}" title="${b(a.label)}" ${a.id === t ? 'aria-current="page"' : ""}>${Ie(a.icon)}<span>${b(a.short || a.label)}</span>${a.badge ? `<i class="tn-new">${b(a.badge)}</i>` : ""}</a>`).join(""),
        Pt()
    }
    const xn = matchMedia("(min-width: 1200px)")
      , ft = {
        busy: !1,
        ids: new Set
    }
      , Mn = e => (da(e),
    "" + `
    <div class="lb-drop swap rar-${b(e.rarity)}" data-drop="${b(e.id)}" data-id="${b(e.id)}" role="link" tabindex="0">
      ${Za(e)}<img src="${ne(e.image)}" alt=""><b>${b(Me(e))}</b>${U(e.price)}${ua(e)}
    </div>`);
    function Ro(e, t) {
        const a = c("#livebar");
        if (!a)
            return;
        a.firstChild || (a.innerHTML = '<div class="lb-head"><span class="live"><i></i>LIVE</span></div><div class="lb-top" id="lbTop"></div><div class="lb-list" id="lbList"></div>');
        const n = e.top;
        c("#lbTop", a).innerHTML = n ? (da(n),
        "" + `<div class="lb-top-in swap rar-${b(n.rarity)}" data-drop="${b(n.id)}" role="link" tabindex="0"><span class="td-label">🏆 Топ-дроп дня</span>${Za(n)}<img src="${ne(n.image)}" alt=""><b>${b(Me(n))}</b><span class="td-price">${pe}${p(n.price)}</span>${ua(n)}</div>`) : `<div class="lb-top-in"><span class="td-label">🏆 Топ-дроп дня</span><div class="lb-empty">${ss}<span class="muted">Сегодня ещё пусто</span></div></div>`;
        const s = c("#lbList", a)
          , o = e.drops.filter(i => !ft.ids.has(i.id));
        !t || !ft.ids.size ? s.innerHTML = e.drops.map(Mn).join("") : o.length && (s.insertAdjacentHTML("afterbegin", o.map(Mn).join("")),
        G(".lb-drop", s).slice(0, o.length).forEach(i => i.classList.add("new")),
        G(".lb-drop", s).slice(e.drops.length).forEach(i => i.remove())),
        ft.ids = new Set(e.drops.map(i => i.id))
    }
    async function _t(e=!0) {
        if (!(!xn.matches || document.hidden || ft.busy || !f.me || f.locked)) {
            ft.busy = !0;
            try {
                Ro(await _("/api/home"), e)
            } catch {}
            ft.busy = !1
        }
    }
    function Io() {
        c("#setBtn").onclick = () => ra(),
        c("#profLink") || c("#avatar").before(N('<a class="prof-link" id="profLink" href="#/profile">Профиль</a>'));
        const e = c(".topbar")
          , t = () => document.documentElement.style.setProperty("--hdr", `${e.offsetTop + e.offsetHeight}px`);
        if (t(),
        window.ResizeObserver) {
            new ResizeObserver(t).observe(e);
            const a = new ResizeObserver( () => Pt());
            for (const n of [e, c(".balance", e), c("#streakPill"), c("#fsBtn")])
                n && a.observe(n)
        }
        addEventListener("resize", () => {
            Pt(),
            t()
        }
        ),
        document.fonts?.ready?.then(Pt),
        Pt(),
        _t(!1),
        setInterval( () => _t(!0), 1e4),
        xn.addEventListener?.("change", () => _t(!1)),
        document.addEventListener("visibilitychange", () => !document.hidden && _t(!0))
    }
    let Ke = null;
    function qo() {
        if (Ke || f.locked)
            return;
        Ze();
        const e = kn()
          , t = N('<div class="menu-ov"></div>')
          , a = N(`
      <aside class="menu" role="dialog" aria-modal="true" aria-label="Меню">
        <div class="menu-top">
          <img class="logo" src="/img/logo.svg?v=3" alt="Brainrot Grader">
          <button class="x" id="menuX" aria-label="Закрыть меню">×</button>
        </div>
        ${f.me ? `<a class="menu-me" href="#/profile" id="menuMe"${e === "profile" ? ' aria-current="page"' : ""}>
          <span class="avatar" id="menuAva"></span>
          <span class="mm-txt"><b>${b(f.me.firstName || f.me.username || "Игрок")}</b><span class="mm-bal">${U(f.me.balance)}</span></span>
          <span class="plus" id="menuTopup" role="button" aria-label="Пополнить баланс">+</span>
        </a>` : ""}
        <nav class="menu-list">
          ${as.map(o => {
            const i = o.items.filter(r => !r.show || r.show());
            return i.length ? (o.group ? `<div class="menu-group">${b(o.group)}</div>` : '<div class="menu-sep"></div>') + i.map(r => {
                const d = `${Ie(r.icon)}<span>${b(r.label)}</span>${r.badge ? `<span class="menu-new">${b(r.badge)}</span>` : ""}`
                  , l = r.id === e ? ' aria-current="page"' : "";
                return r.href ? `<a class="menu-item${r.small ? " menu-small" : ""}" href="${r.href}" data-id="${r.id}"${l}>${d}</a>` : `<button class="menu-item" data-id="${r.id}">${d}</button>`
            }
            ).join("") : ""
        }
        ).join("")}
        </nav>
      </aside>`);
        document.body.append(t, a),
        requestAnimationFrame( () => requestAnimationFrame( () => {
            if (Ke?.el !== a) return;
            t.classList.add("show"),
            a.classList.add("show")
        }
        )),
        c("#menuBtn").setAttribute("aria-expanded", "true"),
        Ke = {
            ov: t,
            el: a
        };
        try {
            Q?.BackButton?.show()
        } catch {}
        ue(),
        t.addEventListener("click", Ee),
        c("#menuX", a).onclick = Ee,
        ts(c("#menuAva", a)),
        c("#menuMe", a)?.addEventListener("click", o => {
            if (o.target.closest("#menuTopup"))
                return o.preventDefault(),
                Ee(),
                ke();
            (location.hash || "#/") === "#/profile" && o.preventDefault(),
            Ee()
        }
        ),
        G(".menu-item", a).forEach(o => o.addEventListener("click", i => {
            const r = as.flatMap(d => d.items).find(d => d.id === o.dataset.id);
            if (r?.action)
                return i.preventDefault(),
                Ee(),
                r.action();
            o.getAttribute("href") === (location.hash || "#/") && i.preventDefault(),
            Ee()
        }
        ));
        c("#menuX", a).focus({
            preventScroll: !0
        })
    }
    // Track the finger only after a horizontal gesture wins over vertical scroll.
    let menuDrag = null;
    function finishMenuDrag(cancelled) {
        const drag = menuDrag;
        menuDrag = null;
        if (!drag?.panel || Ke !== drag.panel) return;
        const {el,ov} = drag.panel;
        const open = cancelled ? drag.wasOpen : drag.fraction > (drag.wasOpen ? .75 : .27);
        el.style.transition = ov.style.transition = '';
        if (open) {
            el.classList.add('show');
            ov.classList.add('show');
        } else Ee();
        el.style.transform = ov.style.opacity = '';
    }
    document.addEventListener('touchstart', event => {
        finishMenuDrag(true);
        if (event.touches.length !== 1 || f.locked || document.body.classList.contains('locked')) return;
        const {clientX:x,clientY:y} = event.touches[0];
        if (Ke ? !event.target.closest('.menu,.menu-ov') : x > 32 && !event.target.closest('#menuBtn')) return;
        if (event.target.closest('input,textarea,select,dialog,.sheet,.aa-panel,.mn-grid,.tw-board') ||
            document.querySelector('dialog[open],.sheet.show,.ice-fall,.aa-drop')) return;
        menuDrag={x,y,wasOpen:!!Ke};
    }, {passive:true,capture:true});
    document.addEventListener('touchmove', event => {
        const drag=menuDrag;
        if (!drag) return;
        if (event.touches.length!==1) return finishMenuDrag(true);
        const dx=event.touches[0].clientX-drag.x;
        const dy=event.touches[0].clientY-drag.y;
        if (!drag.panel) {
            if (Math.max(Math.abs(dx),Math.abs(dy))<7) return;
            if (Math.abs(dx)<Math.abs(dy)*1.2 || (drag.wasOpen ? dx>0 : dx<0)) return finishMenuDrag(true);
            if (!drag.wasOpen) qo();
            if (!Ke) return finishMenuDrag(true);
            drag.panel=Ke;
            drag.width=Ke.el.offsetWidth;
            Ke.el.style.transition=Ke.ov.style.transition='none';
        }
        if (event.cancelable) event.preventDefault();
        drag.fraction=Math.max(0,Math.min(1,Number(drag.wasOpen)+dx/drag.width));
        drag.panel.el.style.transform='translate3d('+((drag.fraction-1)*100)+'%,0,0)';
        drag.panel.ov.style.opacity=String(drag.fraction);
    }, {passive:false,capture:true});
    document.addEventListener('touchend',()=>finishMenuDrag(false),true);
    document.addEventListener('touchcancel',()=>finishMenuDrag(true),true);
    function Ee() {
        if (!Ke)
            return;
        const {ov: e, el: t} = Ke;
        Ke = null,
        e.classList.remove("show"),
        t.classList.remove("show"),
        setTimeout( () => {
            e.remove(),
            t.remove()
        }
        , 280),
        c("#menuBtn").setAttribute("aria-expanded", "false");
        try {
            (location.hash || "#/") === "#/" && Q?.BackButton?.hide()
        } catch {}
    }
    addEventListener("keydown", e => {
        e.key === "Escape" && Ke && Ee()
    }
    );
    const ht = (e, t, a) => `<button class="sw ${t ? "on" : ""}" data-k="${e}" role="switch" aria-checked="${t}" aria-label="${b(a)}"><i></i></button>`;
    function ra() {
        if (f.locked)
            return ca();
        Ee();
        const e = O.sm
          , t = N(`
      <div class="settings" data-sm-skip>
        <section class="set-group">
          <div class="set-row">
            <div class="grow"><b>Звук</b><p>Нажатия кнопок, щелчки ленты, выпадения и апгрейд. Запоминается на этом устройстве.</p></div>
            ${ht("sound", O.sound, "Звук")}
          </div>
          <div class="set-vol ${O.sound ? "" : "off"}">
            <span>Громкость</span>
            <input type="range" id="setVol" min="0" max="100" step="5" value="${O.volume}" aria-label="Громкость">
            <b id="setVolV">${O.volume}%</b>
          </div>
          <div class="set-row">
            <div class="grow"><b>Быстрая прокрутка</b><p>Кейсы и апгрейдер крутятся в несколько раз быстрее.</p></div>
            ${ht("fast", O.fast, "Быстрая прокрутка")}
          </div>
          <div class="set-row">
            <div class="grow"><b>Лёгкий режим</b><p>Для слабых телефонов и стримов: без падающих листьев, размытия и свечений — прокрутка идёт ровнее, телефон меньше греется.${dn ? " На этом устройстве включается сам." : ""}</p></div>
            ${ht("lite", Se(), "Лёгкий режим")}
          </div>
        </section>

        <section class="set-group">
          <div class="set-row main">
            <div class="grow"><b>Режим стримера</b><p>Для эфиров в TikTok и других стримов. Размывает деньги, цены, прокрутку и «азартные» слова — то, за что модерация чаще всего режет эфир. Что именно скрывать, выбери ниже.</p></div>
            ${ht("sm", e.on, "Режим стримера")}
          </div>
          <div class="set-sub ${e.on ? "" : "off"}" id="smSub">
            <div class="set-cap">Что скрывать</div>
            ${mn.map(s => `
              <div class="set-row">
                <div class="grow"><b>${b(s.title)}</b><p>${b(s.desc)}</p></div>
                ${ht("hide:" + s.id, e.hide[s.id], s.title)}
              </div>`).join("")}
            <div class="set-row col">
              <div class="grow"><b>Сила размытия</b><p>Картинки всегда размываются в два раза мягче, чтобы на экране не было пустых пятен.</p></div>
              <div class="seg3" role="group" aria-label="Сила размытия">
                ${["Слабо", "Средне", "Сильно"].map( (s, o) => `<button data-blur="${o + 1}" class="${e.blur === o + 1 ? "on" : ""}">${s}</button>`).join("")}
              </div>
            </div>
            <div class="set-row">
              <div class="grow"><b>Проявлять под мышкой</b><p>Только на компьютере: наведи курсор на размытое, и оно станет чётким. Если курсор не захватывается в трансляцию, зрители этого не увидят.</p></div>
              ${ht("hover", e.hover, "Проявлять под мышкой")}
            </div>
          </div>
        </section>
        <p class="set-legal"><button class="link-btn" data-legal="terms">Пользовательское соглашение</button> · <button class="link-btn" data-legal="privacy">Политика конфиденциальности</button></p>
      </div>`);
        ye("Настройки", t);
        const a = () => {
            At(),
            gn(),
            Co()
        }
        ;
        G(".sw", t).forEach(s => s.onclick = () => {
            const o = s.dataset.k;
            let i;
            if (o === "sound")
                i = O.sound = !O.sound,
                c(".set-vol", t).classList.toggle("off", !i);
            else if (o === "fast")
                i = O.fast = !O.fast;
            else if (o === "lite")
                i = O.lite = !Se(),
                Xa(),
                f.cfg?.theme === "winter" && ai(!0);
            else if (o === "sm")
                i = e.on = !e.on,
                c("#smSub", t).classList.toggle("off", !i);
            else if (o === "hover")
                i = e.hover = !e.hover;
            else if (o.startsWith("hide:")) {
                const r = o.slice(5);
                i = e.hide[r] = !e.hide[r]
            }
            s.classList.toggle("on", i),
            s.setAttribute("aria-checked", i),
            ue(),
            a(),
            o === "sound" && i && Y.tick()
        }
        );
        const n = c("#setVol", t);
        n.oninput = () => {
            O.volume = Number(n.value),
            c("#setVolV", t).textContent = `${O.volume}%`,
            Y.setVolume()
        }
        ,
        n.onchange = () => {
            At(),
            O.sound && (Y.unlock(),
            Y.setVolume(),
            Y.clack())
        }
        ,
        G("[data-blur]", t).forEach(s => s.onclick = () => {
            e.blur = Number(s.dataset.blur),
            G("[data-blur]", t).forEach(o => o.classList.toggle("on", o === s)),
            ue(),
            a()
        }
        )
    }
    function la() {
        if (document.body.classList.remove("on-ice"),
        f.locked) {
            history.replaceState(null, "", f.currentHash || "#/"),
            ca();
            return
        }
        const e = /^#\/legal\/(terms|privacy)$/.exec(location.hash);
        if (e) {
            history.replaceState(null, "", "#/"),
            la(),
            setTimeout( () => Yi(e[1]), 300);
            return
        }
        f.currentHash = location.hash || "#/";
        const t = location.hash.slice(1) || "/"
          , [a,n] = t.split("?");
        Ze(),
        Ee(),
        xo(),
        Mo();
        const s = a.startsWith("/upgrade") ? "upgrade" : a.startsWith("/mystery") ? "mystery" : a.startsWith("/dice") ? "dice" : a.startsWith("/tower") ? "tower" : a.startsWith("/mines") ? "mines" : a.startsWith("/looks") ? "looks" : a.startsWith("/wheel/") ? "wheel" : a.startsWith("/giveaways") ? "giveaways" : a.startsWith("/event") ? "event" : a.startsWith("/ice") ? "ice" : a.startsWith("/history") ? "history" : a.startsWith("/pass") ? "pass" : a.startsWith("/profile") ? "profile" : a.startsWith("/referrals") ? "referrals" : a.startsWith("/partner") ? "partner" : a.startsWith("/faq") ? "faq" : "home"
          , o = /^\/case\/(\d+)$/.exec(a);
        q.dataset.page = o ? "case" : s,
        ie || (q.classList.remove("pg-in"),
        q.offsetWidth,
        q.classList.add("pg-in")),
        Go();
        try {
            o || s !== "home" ? Q?.BackButton?.show() : Q?.BackButton?.hide()
        } catch {}
        return window.scrollTo(0, 0),
        o ? ic(Number(o[1]), new URLSearchParams(n || "")) : s === "upgrade" ? Wn(new URLSearchParams(n || "")) : s === "mystery" ? er(new URLSearchParams(n || "")) : s === "dice" ? Yc() : s === "tower" ? Bs() : s === "mines" ? mi() : s === "looks" ? Ss() : s === "wheel" ? dr(a.slice(7)) : s === "giveaways" ? vs() : s === "event" ? kt(new URLSearchParams(n || "")) : s === "ice" ? Dr() : s === "history" ? Ki() : s === "pass" ? (history.replaceState(null, "", "#/"),
        Hn()) : s === "profile" ? at() : s === "referrals" ? Ai() : s === "partner" ? (setTimeout(ir, 2500),
        lr()) : s === "faq" ? rr(new URLSearchParams(n || "")) : Hn()
    }
    const ss = `<svg class="hourglass" viewBox="0 0 12 20" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="0" y="0" width="12" height="2" fill="#8a5a24"/><rect x="0" y="0" width="12" height="1" fill="#c88a3a"/>
    <rect x="0" y="18" width="12" height="2" fill="#8a5a24"/><rect x="0" y="18" width="12" height="1" fill="#c88a3a"/>
    <rect x="1" y="2" width="1" height="16" fill="#6b4419"/><rect x="10" y="2" width="1" height="16" fill="#6b4419"/>
    <g fill="#cfeee3" opacity=".22"><rect x="3" y="2" width="6" height="3"/><rect x="4" y="5" width="4" height="2"/><rect x="5" y="7" width="2" height="3"/><rect x="4" y="10" width="4" height="2"/><rect x="3" y="12" width="6" height="6"/></g>
    <rect x="3" y="4" width="6" height="1" fill="#f2b33d"/><rect x="4" y="5" width="4" height="2" fill="#f2b33d"/><rect x="5" y="7" width="2" height="1" fill="#f2b33d"/>
    <rect class="sand-stream" x="5.5" y="8" width="1" height="7" fill="#f2b33d"/>
    <rect x="4" y="15" width="4" height="1" fill="#f2b33d"/><rect x="3" y="16" width="6" height="2" fill="#e9a52a"/>
    <rect x="3" y="2" width="1" height="2" fill="#fff" opacity=".35"/>
  </svg>`
      , Dt = new Map;
    function da(e) {
        e?.id && (Dt.set(String(e.id), e),
        Dt.size > 300 && Dt.delete(Dt.keys().next().value))
    }
    const Tn = e => e.source?.kind === "case" && e.source.caseId ? `#/case/${e.source.caseId}` : e.source?.kind === "upgrade" ? "#/upgrade" : e.source?.kind === "mystery" ? "#/mystery" : e.source?.kind === "mines" ? "#/mines" : null
      , ua = e => {
        const t = e.source || {};
        return t.kind === "case" ? `<span class="drop-src">${t.caseImage ? `<img src="${b(t.caseImage)}" alt="">` : `<i class="ds-ico">${Ie("box")}</i>`}<span class="ds-txt"><small>Кейс</small><b>${b(t.caseName || "Кейс")}</b></span></span>` : t.kind === "upgrade" ? `<span class="drop-src"><i class="ds-ico">${Ie("upgrade")}</i><span class="ds-txt"><b>Апгрейд</b></span></span>` : t.kind === "mystery" ? `<span class="drop-src"><i class="ds-ico">${Ie("mystery")}</i><span class="ds-txt"><b>Мистери</b></span></span>` : t.kind === "mines" ? `<span class="drop-src"><i class="ds-ico">${Ie("mines")}</i><span class="ds-txt"><small>${t.mines} 💣 · ${t.found} 💎</small><b>Мины</b></span></span>` : ""
    }
      , Ln = e => {
        e && (location.hash === e ? la() : location.hash = e)
    }
      , Sn = e => {
        const t = Dt.get(e.dataset.drop);
        if (t) {
            if (t.player?.id)
                return No(t.player.id, t);
            Ln(Tn(t))
        }
    }
    ;
    async function No(e, t=null) {
        const a = N('<div class="pp"><div class="skeleton" style="height:220px"></div></div>')
          , n = ye("Профиль игрока", a);
        n.sh.classList.add("sheet-pp");
        let s;
        try {
            s = await _("/api/player?id=" + encodeURIComponent(e))
        } catch (m) {
            return n.close(),
            z(m)
        }
        const o = m => m.source?.kind === "case" ? `из кейса «${b(m.source.caseName || "Кейс")}»` : m.source?.kind === "upgrade" ? `в апгрейде${m.source.chance != null ? ` (шанс ${p(m.source.chance)}%)` : ""}` : m.source?.kind === "mystery" ? "в мистери" : m.source?.kind === "mines" ? "в минах" : ""
          , i = (m, g) => `<div class="pp-drop rar-${b(m.rarity)}">${_e(m)}<img src="${He(m.image)}" alt=""><div class="grow"><small class="muted">${g}</small><b>${b(Me(m))}</b><span class="muted">${o(m)}</span></div>${U(m.price)}</div>`
          , r = s.best
          , d = r && Tn(r)
          , l = s.stats;
        a.innerHTML = `
      <div class="pp-hero ${r ? `rar-${b(r.rarity)}` : ""}">
        <div class="pp-ava">${s.photo ? `<img src="${b(s.photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}<span>${b((s.name || "?").slice(0, 1).toUpperCase())}</span></div>
        <b class="pp-name ${(s.name || "").length > 28 ? "xl" : (s.name || "").length > 16 ? "l" : ""}">${b(s.name)}</b>
        <span class="pp-since">на сайте с ${new Date(s.since).toLocaleDateString("ru-RU")}</span>
        ${s.inventory.count ? `<span class="pp-worth">🎒 ${p(s.inventory.count)} шт. на ${U(s.inventory.value)}</span>` : ""}
      </div>
      ${r ? i(r, "🏆 Топ-дроп") : ""}
      ${d ? `<button class="btn ghost" id="ppGo">${r.source?.kind === "case" ? `Открыть кейс «${b(r.source.caseName || "")}»` : r.source?.kind === "upgrade" ? "В апгрейд" : r.source?.kind === "mines" ? "В мины" : "В мистери"}</button>` : ""}
      <div class="pp-stats four">
        <div><b>${p(l.cases)}</b><span>${re(l.cases, "кейс открыт", "кейса открыто", "кейсов открыто")}</span></div>
        <div><b>${p(l.upgrades)}</b><span>${re(l.upgrades, "апгрейд", "апгрейда", "апгрейдов")}</span></div>
        <div><b>${p(l.upgradesWon || 0)}</b><span>${re(l.upgradesWon || 0, "апгрейд выигран", "апгрейда выиграно", "апгрейдов выиграно")}</span></div>
        <div><b>${p(l.mysteries || 0)}</b><span>мистери</span></div>
      </div>
      <h3 class="pp-h">🎒 Инвентарь${s.inventory.count ? ` · ${p(s.inventory.count)} шт. на ${p(s.inventory.value)} BG` : ""}</h3>
      ${s.inventory.items.length ? `<div class="items">${s.inventory.items.map(m => `<div class="item rar-${b(m.rarity)}">${_e(m)}${m.qty > 1 ? `<i class="cart-n">×${m.qty}</i>` : ""}<img loading="lazy" src="${ne(m.image)}" alt=""><div class="n">${b(Me(m))}</div>${U(m.price)}</div>`).join("")}</div>
           ${s.inventory.items.length < s.inventory.count ? '<p class="hint center">Показаны самые дорогие</p>' : ""}` : '<div class="empty">Инвентарь пуст</div>'}`;
        const u = c("#ppGo", a);
        u && (u.onclick = () => {
            n.close(),
            Ln(d)
        }
        ),
        s.frame && Ca(c(".pp-ava", a), s.frame)
    }
    document.addEventListener("click", e => {
        const t = e.target.closest?.("[data-drop]");
        t && Sn(t)
    }
    ),
    document.addEventListener("keydown", e => {
        const t = e.key === "Enter" && e.target.closest?.("[data-drop]");
        t && Sn(t)
    }
    );
    const gt = e => {
        const t = Math.max(0, Math.floor(e / 1e3));
        return `${Math.floor(t / 3600)}:${String(Math.floor(t % 3600 / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`
    }
      , Bn = e => (da(e),
    `<div class="drop-tile swap rar-${b(e.rarity)}" data-drop="${b(e.id)}" data-id="${b(e.id)}" role="link" tabindex="0" aria-label="${b(St(e))} — ${p(e.price)} BG"><img src="${ne(e.image)}" alt="${b(St(e))}">${ua(e)}</div>`);
    function jo(e) {
        const t = c("#topDropMain");
        if (!t)
            return;
        const a = e.top;
        t.classList.toggle("swap", !!a),
        a ? (da(a),
        t.dataset.drop = a.id,
        t.setAttribute("role", "link"),
        t.tabIndex = 0) : delete t.dataset.drop,
        t.innerHTML = a ? `<div class="td-img rar-${b(a.rarity)}"><img src="${ne(a.image)}" alt=""></div>
         <div class="td-info"><span class="td-label">🏆 Топ-дроп дня</span><b class="td-name">${b(a.name)}</b>${a.player ? `<span class="td-who">👤 ${b(a.player.name)}</span>` : ""}</div>
         <span class="td-price">${pe}${p(a.price)}</span>${ua(a)}` : `<div class="td-img empty-img">${ss}</div>
         <div class="td-info"><span class="td-label">🏆 Топ-дроп дня</span><b class="td-name">Сегодня ещё пусто</b><span class="muted td-sub">Открой кейс, и твой дроп окажется здесь</span></div>`
    }
    function Oo(e, t) {
        const a = c("#dropsStrip");
        if (!a)
            return;
        if (!e.drops.length) {
            a.innerHTML = "",
            a.classList.add("hidden");
            return
        }
        a.classList.remove("hidden");
        const n = new Set(G(".drop-tile", a).map(o => o.dataset.id));
        if (!t || !n.size) {
            a.innerHTML = e.drops.map(Bn).join("");
            return
        }
        const s = e.drops.filter(o => !n.has(String(o.id)));
        s.length && (a.insertAdjacentHTML("afterbegin", s.map(Bn).join("")),
        G(".drop-tile", a).slice(0, s.length).forEach(o => o.classList.add("new")),
        G(".drop-tile", a).slice(e.drops.length).forEach(o => o.remove()))
    }
    function Fo(e) {
        const t = c("#promoCard");
        if (!t)
            return;
        const a = e.bonus;
        if (!a) {
            t.classList.add("hidden");
            return
        }
        t.classList.remove("hidden"),
        t.innerHTML = `
      <div class="promo-top">
        <div class="promo-hero"><img src="/img/brainrots/fortunu-and-cashuru.webp" alt=""><img class="pc pc1" src="/img/coin.webp" alt=""><img class="pc pc2" src="/img/coin.webp" alt=""><img class="pc pc3" src="/img/coin.webp" alt=""></div>
        <div class="promo-time"><span>Осталось времени</span><b id="promoTimer">${gt(new Date(a.endsAt) - Date.now())}</b></div>
        ${ss}
      </div>
      <div class="promo-bottom">
        <div class="promo-code-box"><span>Используй промокод</span><button class="promo-code" id="promoCode" aria-label="Скопировать промокод">${b(a.code)}</button></div>
        <div class="promo-ticket"><b>+${p(a.percent)}%</b><span>к пополнению</span></div>
      </div>
      ${a.used ? '<p class="promo-used">Этот промокод ты уже использовал. Следующий появится, когда закончится время</p>' : '<button class="btn" id="promoUse">Пополнить с промокодом</button>'}`,
        c("#promoCode", t).onclick = () => Ce(a.code, "Промокод скопирован");
        const n = c("#promoUse", t);
        n && (n.onclick = () => ke("stars", {
            promo: a.code
        }))
    }
    const Cn = "bg_hire_hide";
    function Wo(e) {
        const t = c("#hireCard");
        if (!t)
            return;
        let a = 0;
        try {
            a = Number(localStorage.getItem(Cn)) || 0
        } catch {}
        const n = e.hire;
        if (!n || Date.now() < a) {
            t.classList.add("hidden");
            return
        }
        t.classList.remove("hidden"),
        t.innerHTML = `
      <button class="hire-x" aria-label="Скрыть">✕</button>
      <div class="hire-ic" aria-hidden="true"><span>🎥</span><i></i></div>
      <div class="hire-txt">
        <span class="hire-tag"><i></i>НАБОР ОТКРЫТ</span>
        <b>Твой контент — наш сайт 🚀</b>
        <p>Снимаешь TikTok или ведёшь канал? Становись партнёром, остальное обсудим.</p>
      </div>
      <button class="btn hire-go">Хочу в партнёры</button>`,
        c(".hire-go", t).onclick = () => Hi(n.contact),
        c(".hire-x", t).onclick = s => {
            s.stopPropagation();
            try {
                localStorage.setItem(Cn, String(Date.now() + 3 * 864e5))
            } catch {}
            t.classList.add("hidden")
        }
    }
    const An = {
        newyear: "🎄 Новогодние кейсы",
        free: "Бесплатные кейсы",
        limited: "🔥 Лимитированные кейсы",
        pixel: "Пиксельный рай",
        start: "Лёгкий Старт",
        standard: "Стандартные кейсы",
        platina: "Платиновые кейсы",
        partner: "Партнёрские кейсы",
        allin: "ALL-IN кейсы"
    }
      , zo = {
        kalimba: "#ff3347",
        "dad-sert": "#f1e4e6",
        "dima-kris": "#a65cff"
    }
      , ma = e => `<div class="lim-bar" title="Всего открытий на весь сайт"><i style="width:${Math.round(e.left / e.total * 100)}%"></i><span>${e.left ? `Осталось ${p(e.left)} из ${p(e.total)}` : "Исчерпан"}</span></div>`;
    async function Hn() {
        const e = f.render;
        q.innerHTML = `
      <section class="top-drop">
        <span class="live"><i></i>LIVE</span>
        <div class="td-main" id="topDropMain"><div class="skeleton" style="height:64px;flex:1"></div></div>
        <div class="drops-strip hidden" id="dropsStrip" aria-label="Последние дропы"></div>
      </section>
      <section class="ny-hub hidden" id="nyHub">
        <h2 class="ny-h">❄ Новогодние ивенты</h2>
        <a class="ice-tile hidden" id="iceTile" href="#/ice"></a>
        <a class="ev-banner hidden" id="evBanner" href="#/event"></a>
      </section>
      <section class="promo-card hidden" id="promoCard"></section>
      <section class="hire-card hidden" id="hireCard"></section>
      <div id="cases"><h2>Кейсы</h2><div class="case-grid">${'<div class="skeleton"></div>'.repeat(4)}</div></div>
      ${Mr()}`;
        const t = async r => {
            try {
                const d = await _("/api/home");
                if (K(e))
                    return;
                const l = !f.home?.bonus || !d.bonus || f.home.bonus.code !== d.bonus.code || f.home.bonus.used !== d.bonus.used;
                f.home = d,
                jo(d),
                Oo(d, r),
                (!r || l) && Fo(d),
                r || Wo(d)
            } catch {}
        }
        ;
        t(!1),
        Na(),
        ct(),
        f.cfg?.event?.on && wt().then( () => !K(e) && ct()).catch( () => {}
        ),
        Ye(1e4, () => !document.hidden && t(!0)),
        Ye(1e3, () => {
            const r = c("#promoTimer")
              , d = f.home?.bonus;
            if (!r || !d)
                return;
            const l = new Date(d.endsAt) - Date.now();
            r.textContent = gt(l),
            l <= 0 && !f.homeRefreshing && (f.homeRefreshing = !0,
            setTimeout( () => t(!1).finally( () => f.homeRefreshing = !1), 1500))
        }
        );
        try {
            f.cases = f.cases || await _("/api/cases")
        } catch (r) {
            return z(r)
        }
        if (K(e))
            return;
        const a = r => `
        <a class="case-card ${r.limit && !r.limit.left ? "sold-out" : ""}${r.category === "partner" ? " pc-card" : ""}" href="#/case/${r.id}"${r.category === "partner" ? ` style="--acc:${zo[r.slug] || "#ffc83d"}"` : ""}>
          ${r.isNew ? '<i class="case-new">NEW</i>' : ""}${r.limit && !r.limit.left ? '<i class="case-sold">Исчерпан</i>' : ""}<img src="${b(r.image || "/img/chest.svg")}" alt="" loading="lazy" decoding="async">
          <div class="name">${b(r.name)}</div>
          ${r.limit ? ma(r.limit) : ""}
          <div class="row">${r.freeKind ? `<span class="muted">${r.freeKind === "ref" ? "новым игрокам" : "раз в сутки"}</span><span class="free-chip">Бесплатно</span>` : r.itemsCount ? `<span class="muted">${r.itemsCount} ${re(r.itemsCount, "брейнрот", "брейнрота", "брейнротов")}</span>${U(r.price)}` : '<span class="muted">новинка</span><span class="soon-chip">Скоро</span>'}</div>
        </a>`
          , n = new Map;
        for (const r of f.cases) {
            const d = r.category || "standard";
            n.has(d) || n.set(d, []),
            n.get(d).push(r)
        }
        const s = ["free", "newyear", "limited", "start", "pixel"]
          , o = [...s.filter(r => n.has(r)), ...[...n.keys()].filter(r => !s.includes(r) && r !== "partner")];
        if (n.has("partner")) {
            const r = o.indexOf("platina");
            o.splice(r >= 0 ? r + 1 : o.length, 0, "partner")
        }
        const i = (r, d) => r === "partner" ? `<section class="partner-sec"><div class="ps-head"><span class="ps-live"><i></i>СТРИМЕРЫ</span><h2><span class="ps-t">${b(An[r])}</span></h2><p>Кейсы наших партнёров — открывай вместе со стримом</p></div><div class="pc-wrap"><button class="pc-nav prev" aria-label="Назад">‹</button><div class="pc-row" id="pcRow">${d.map(a).join("")}</div><button class="pc-nav next" aria-label="Дальше">›</button></div></section>` : `<h2>${b(An[r] || r)}</h2><div class="case-grid">${d.map(a).join("")}</div>`;
        c("#cases").innerHTML = f.cases.length ? o.map(r => i(r, n.get(r))).join("") : '<h2>Кейсы</h2><div class="empty">Кейсы скоро появятся</div>',
        Vo(),
        go()
    }
    function Vo() {
        const e = c("#pcRow");
        if (!e)
            return;
        const t = e.parentElement
          , a = () => {
            const s = e.scrollWidth > e.clientWidth + 4;
            t.classList.toggle("over", s),
            t.classList.toggle("at-start", e.scrollLeft < 4),
            t.classList.toggle("at-end", e.scrollLeft + e.clientWidth > e.scrollWidth - 4)
        }
          , n = s => e.scrollBy({
            left: s * e.clientWidth * .8,
            behavior: ie ? "auto" : "smooth"
        });
        c(".pc-nav.prev", t).onclick = () => n(-1),
        c(".pc-nav.next", t).onclick = () => n(1),
        e.addEventListener("scroll", a, {
            passive: !0
        }),
        G("img", e).forEach(s => s.complete || s.addEventListener("load", a, {
            once: !0
        })),
        a(),
        window.ResizeObserver && new ResizeObserver(a).observe(e)
    }
    const bt = ( () => {
        let e = null
          , t = 0
          , a = null
          , n = 0
          , s = 1
          , o = null
          , i = []
          , r = null
          , d = null;
        const l = (E, R) => i.push(setTimeout(E, R))
          , u = () => [q]
          , m = matchMedia("(max-width: 700px)").matches || (navigator.hardwareConcurrency || 8) <= 4
          , g = E => {
            try {
                Q?.HapticFeedback?.impactOccurred(E)
            } catch {}
        }
          , v = () => {
            if (e?.isConnected)
                return e;
            e = N('<div class="ogfx" aria-hidden="true"><div class="vig"></div><div class="edge"></div><div class="rays"></div><canvas></canvas><div class="flash"></div><div class="ring"></div><div class="ring r2"></div><div class="word"><i></i></div><div class="sub">ВЫПАЛ OG</div></div>');
            const E = `url("data:image/svg+xml,${encodeURIComponent(nn("#000").replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '))}")`
              , R = c(".word i", e);
            return R.style.webkitMaskImage = E,
            R.style.maskImage = E,
            document.body.appendChild(e),
            e
        }
          , h = E => {
            const R = E?.getBoundingClientRect?.();
            return R && R.width && R.bottom > 0 && R.top < innerHeight && R.right > 0 && R.left < innerWidth ? R : null
        }
          , $ = E => {
            const R = E?.classList?.contains("ring-wrap") ? h(E) : null;
            return Math.round(R ? R.top + R.height / 2 : innerHeight * .5)
        }
          , M = E => {
            const R = h(E) || h(q);
            return Math.round(R ? Math.min(innerWidth - 40, Math.max(40, R.left + R.width / 2)) : innerWidth / 2)
        }
          , k = E => {
            let R = 0;
            if (a === "build") {
                const V = Math.min(1, (E - n) / s);
                R = .5 + V * V * 6.5
            } else if (a === "boom") {
                const V = (E - n) / 950;
                R = V < 1 ? 17 * (1 - V) * (1 - V) : 0
            }
            if (!a || a === "boom" && R <= 0) {
                u().forEach(V => {
                    V.style.transform = "",
                    V.style.willChange = ""
                }
                ),
                t = 0;
                return
            }
            const P = (Math.random() * 2 - 1) * R
              , F = (Math.random() * 2 - 1) * R * .7
              , x = (Math.random() * 2 - 1) * R * .09;
            u().forEach(V => V.style.transform = `translate3d(${P.toFixed(1)}px,${F.toFixed(1)}px,0) rotate(${x.toFixed(2)}deg)`),
            t = requestAnimationFrame(k)
        }
          , y = (E, R=1) => {
            a = E,
            n = performance.now(),
            s = R,
            u().forEach(P => P.style.willChange = "transform"),
            !t && !ie && (t = requestAnimationFrame(k))
        }
        ;
        function w(E, R=150, P=1, F=innerWidth / 2) {
            const x = c("canvas", e);
            if (!x)
                return;
            const V = innerWidth
              , oe = innerHeight
              , ae = m ? 1 : Math.min(1.5, devicePixelRatio || 1);
            R = m ? Math.round(R * .45) : R,
            x.width !== Math.round(V * ae) && (x.width = Math.round(V * ae),
            x.height = Math.round(oe * ae));
            const ge = x.getContext("2d");
            ge.setTransform(ae, 0, 0, ae, 0, 0);
            const Qe = ["#ff4fb8", "#ffb547", "#fff27a", "#4dffb0", "#4ad8ff", "#b06cff", "#ffffff"]
              , J = Array.from({
                length: R
            }, () => {
                const le = Math.random() * Math.PI * 2
                  , $e = (4 + Math.random() * 12) * P;
                return {
                    x: F,
                    y: E,
                    vx: Math.cos(le) * $e,
                    vy: Math.sin(le) * $e - 3.5,
                    s: 3 + 2 * Math.floor(Math.random() * 3),
                    c: Qe[Math.random() * Qe.length | 0],
                    life: 0,
                    max: 55 + Math.random() * 55
                }
            }
            );
            let ce = performance.now();
            const fe = le => {
                const $e = Math.min(2.5, (le - ce) / 16.67);
                ce = le,
                ge.clearRect(0, 0, V, oe);
                let Oe = 0;
                for (const me of J)
                    me.life += $e,
                    !(me.life > me.max) && (Oe++,
                    me.vx *= Math.pow(.965, $e),
                    me.vy = me.vy * Math.pow(.965, $e) + .3 * $e,
                    me.x += me.vx * $e,
                    me.y += me.vy * $e,
                    ge.globalAlpha = Math.max(0, 1 - me.life / me.max),
                    ge.fillStyle = me.c,
                    ge.fillRect(Math.round(me.x), Math.round(me.y), me.s, me.s));
                ge.globalAlpha = 1,
                Oe && e?.isConnected ? requestAnimationFrame(fe) : ge.clearRect(0, 0, V, oe)
            }
            ;
            requestAnimationFrame(fe)
        }
        function L() {
            i.forEach(clearTimeout),
            i = [],
            r?.stop?.(),
            r = null,
            d?.res(),
            d = null,
            a = null,
            cancelAnimationFrame(t),
            t = 0,
            u().forEach(E => {
                E.style.transform = "",
                E.style.willChange = ""
            }
            ),
            o?.classList.remove("og-build"),
            o = null,
            e?.remove(),
            e = null
        }
        function C(E, R) {
            if (ie || E <= .2)
                return;
            const P = v();
            P.classList.remove("boom", "out"),
            P.style.setProperty("--cy", $(R) + "px"),
            P.style.setProperty("--cx", M(R) + "px"),
            P.style.setProperty("--beat", "0.5s"),
            requestAnimationFrame( () => P.classList.add("build")),
            o = R || null,
            o?.classList.add("og-build"),
            y("build", E * 1e3),
            r = Y.ogRise(E),
            l( () => P.style.setProperty("--beat", "0.3s"), E * 400),
            l( () => P.style.setProperty("--beat", "0.16s"), E * 750);
            for (let F = 0, x = 0; F < E * 1e3; x = F / (E * 1e3),
            F += 520 - x * 400)
                l( () => g(x < .4 ? "light" : x < .75 ? "medium" : "heavy"), F)
        }
        function B(E) {
            i.forEach(clearTimeout),
            i = [];
            const R = v()
              , P = $(E || o)
              , F = M(E || o);
            return o?.classList.remove("og-build"),
            o = null,
            r?.stop?.(),
            r = null,
            R.style.setProperty("--cy", P + "px"),
            R.style.setProperty("--cx", F + "px"),
            R.classList.remove("out", "boom"),
            R.offsetWidth,
            R.classList.add("boom"),
            Y.ogBoom(),
            g("heavy"),
            l( () => g("heavy"), 130),
            l( () => g("rigid"), 280),
            l( () => j("success"), 420),
            ie || (y("boom"),
            w(P, 160, 1, F),
            l( () => w(P, 90, .7, F), 360)),
            l( () => R.classList.add("out"), 1550),
            l(L, 2100),
            be(1650)
        }
        function T(E, R) {
            const P = Math.min(3e3, E * .55);
            return l( () => C(P / 1e3, R), Math.max(0, E - P)),
            new Promise(F => {
                d = {
                    anchor: R,
                    res: F
                },
                l( () => A(), E)
            }
            )
        }
        function A() {
            const E = d;
            d = null,
            E && B(E.anchor).then(E.res)
        }
        function W(E) {
            d && (i.forEach(clearTimeout),
            i = [],
            a = null,
            l( () => A(), E))
        }
        return {
            build: C,
            boom: B,
            arm: T,
            rush: W,
            clear: L
        }
    }
    )()
      , ot = 104
      , Xe = ot + 8
      , Je = {
        normal: {
            win: 105,
            dur: 11e3
        },
        fast: {
            win: 36,
            dur: 2700
        }
    }
      , pa = e => e.mys ? '<div class="r-card rar-mys"><img src="/img/mystery.svg" alt=""><div class="n">Неизвестный брейнрот</div><span class="price">???</span></div>' : `<div class="r-card rar-${b(e.rarity)}">${_e(e)}<img src="${ne(e.image)}" alt=""><div class="n">${b(Me(e))}</div>${U(e.price)}</div>`
      , En = (e, t="") => `<div class="item rar-${b(e.rarity)}" ${t}>${_e(e)}<img loading="lazy" src="${ne(e.image)}" alt=""><div class="n">${b(Me(e))}</div>${U(e.price)}</div>`;
    function Pn(e) {
        const t = e.map(n => 1 / Math.pow(Math.max(n.price, .01), .4));
        let a = Math.random() * t.reduce( (n, s) => n + s, 0);
        for (let n = 0; n < e.length; n++)
            if ((a -= t[n]) <= 0)
                return e[n];
        return e[0]
    }
    function _n(e, t, a, n) {
        const s = [...e].sort( (u, m) => m.price - u.price).slice(0, Math.min(4, Math.max(1, Math.ceil(e.length / 4))))
          , o = s.filter(u => u.id !== t.id).length ? s.filter(u => u.id !== t.id) : s
          , i = u => u[Math.floor(Math.random() * u.length)]
          , r = e.filter(u => u.price <= t.price)
          , d = t.mys ? e : r.length > 2 ? r : [...e].sort( (u, m) => u.price - m.price).slice(0, 3);
        return Array.from({
            length: n
        }, (u, m) => {
            if (m === a)
                return t;
            const g = Math.abs(m - a);
            return g <= 2 ? Pn(d) : g > 2 && Math.random() < .12 ? i(o) : Pn(e)
        }
        )
    }
    function ns(e, t=!0) {
        if (e._ro?.disconnect(),
        e._ro = null,
        e.style.marginLeft = "",
        !t || typeof ResizeObserver > "u")
            return;
        const a = e.parentElement
          , n = a.clientWidth;
        e._ro = new ResizeObserver( () => {
            const s = a.clientWidth && (a.clientWidth - n) / 2;
            e.style.marginLeft = s ? `${s}px` : ""
        }
        ),
        e._ro.observe(a)
    }
    const Dn = {
        duration: 260,
        easing: "cubic-bezier(.3, .7, .3, 1)"
    }
      , Gn = .18;
    function Uo(e, t, a=0) {
        const s = e.parentElement.clientWidth / 2 - (t * Xe + ot / 2) + a;
        e.style.transform = `translate3d(${s}px,0,0)`
    }
    const fa = new Map;
    function is(e) {
        const t = fa.get(e);
        t && (clearTimeout(t.timer),
        t.anim?.cancel()),
        fa.delete(e)
    }
    function Qo(e, t) {
        is(e),
        ns(e, !1),
        e.style.transition = "none",
        e.classList.remove("spinning");
        const a = [...t].sort( () => Math.random() - .5);
        for (; a.length < 6; )
            a.push(...t);
        const n = a.length * Xe
          , s = e.parentElement.clientWidth || 390
          , o = Math.ceil((s + n) / n) + 1;
        e.innerHTML = Array.from({
            length: o
        }, () => a.map(pa).join("")).join("");
        const i = In(e);
        i && qn(e);
        const r = Math.random() * n;
        if (e.style.transform = `translate3d(${-r}px,0,0)`,
        i && Gt(e, -r),
        ie)
            return;
        const l = n / 34 * 1e3
          , u = e.animate([{
            transform: `translate3d(${-r}px,0,0)`
        }, {
            transform: `translate3d(${-r - n}px,0,0)`
        }], {
            duration: l,
            iterations: 1 / 0
        })
          , m = {
            anim: u,
            timer: 0
        };
        if (fa.set(e, m),
        !i)
            return;
        const g = () => {
            if (!e.isConnected || fa.get(e) !== m)
                return;
            const v = (u.currentTime || 0) % l / l;
            Gt(e, -r - v * n),
            m.timer = setTimeout(g, 85)
        }
        ;
        m.timer = setTimeout(g, 85)
    }
    function Yo(e, t) {
        const a = typeof t == "object" ? t : {
            until: t
        }
          , n = e.parentElement.clientWidth;
        let s = null;
        const o = () => {
            if (performance.now() > a.until || !e.isConnected)
                return;
            const i = new DOMMatrixReadOnly(getComputedStyle(e).transform)
              , r = Math.floor((n / 2 - i.m41) / Xe);
            s !== null && r !== s && Y.clack(),
            s = r,
            requestAnimationFrame(o)
        }
        ;
        requestAnimationFrame(o)
    }
    function Rn() {
        const e = [];
        return {
            used: !1,
            add(t) {
                e.push(t)
            },
            fire() {
                this.used || (this.used = !0,
                e.forEach(t => t()))
            }
        }
    }
    const Zo = ( () => {
        try {
            if (CSS.supports("animation-timing-function", "linear(0, 1)"))
                return `linear(${Array.from({
                    length: 41
                }, (t, a) => {
                    const n = a / 40;
                    return (1 - Math.pow(1 - n, 4.2)).toFixed(4)
                }
                ).join(", ")})`
        } catch {}
        return "cubic-bezier(0.1, 0.72, 0.18, 1)"
    }
    )()
      , ha = () => f.cfg?.caseAnim !== "classic" && !ie
      , In = e => e.parentElement?.classList.contains("v2")
      , vt = {
        common: "#34e08a",
        rare: "#4aa3ff",
        epic: "#b06cff",
        legendary: "#ffc83d",
        og: "#ff4fb8",
        mys: "#ffd66b"
    };
    function Gt(e, t, a=performance.now()) {
        const n = e._W || (e._W = e.parentElement.clientWidth || 390)
          , s = e.children
          , o = (n / 2 - t - ot / 2) / Xe
          , i = e._flat ? 2 : Math.ceil(n / 2 / Xe) + 1
          , r = e._fx == null ? 0 : Math.abs(t - e._fx);
        e._fx = t;
        const d = r < Xe * .6
          , l = d ? Math.max(0, Math.floor(o) - i) : 0
          , u = d ? Math.min(s.length - 1, Math.ceil(o) + i) : -1;
        if (e._c0 != null)
            for (let v = e._c0; v <= e._c1; v++) {
                if (v >= l && v <= u)
                    continue;
                const h = s[v];
                h && h._q != null && (h.style.transform = "",
                h.style.opacity = "",
                h._q = null,
                h.classList.remove("lens"))
            }
        e._c0 = l,
        e._c1 = u;
        for (let v = l; v <= u; v++) {
            const h = s[v]
              , $ = v - o
              , M = Math.round($ * 24);
            if (h._q === M)
                continue;
            h._q == null && h.classList.add("lens"),
            h._q = M;
            const k = Math.min(Math.abs($), 4);
            e._flat ? h.style.transform = `scale(${(1.12 - Math.min(k, 2) * .06).toFixed(3)})` : (h.style.transform = `perspective(700px) rotateY(${Math.max(-38, Math.min(38, -$ * 13)).toFixed(1)}deg) scale(${(1.14 - k * .085).toFixed(3)})`,
            h.style.opacity = (1 - k * .17).toFixed(2))
        }
        const m = Math.round(o);
        if (e._hotIdx === m)
            return !1;
        e._hotIdx = m;
        const g = e._last != null && Math.abs(t - e._last) > Xe * .35;
        if (e._last = t,
        (!g || a - (e._hotAt || 0) > 85) && (e._hotAt = a,
        e._hot !== m)) {
            s[e._hot]?.classList.remove("hot"),
            s[m]?.classList.add("hot"),
            e._hot = m;
            const v = s[m]?.className.match(/rar-(\w+)/)?.[1] || "common";
            e._rar !== v && (e._rar = v,
            e.previousElementSibling?.style.setProperty("--beam", vt[v] || vt.common))
        }
        return !0
    }
    function qn(e) {
        e._W = e.parentElement.clientWidth || 390,
        e._flat = e.parentElement.classList.contains("multi"),
        e._c0 = e._c1 = e._hot = e._hotIdx = e._last = e._rar = e._fx = null
    }
    function ga(e, t, a=0) {
        return e.parentElement.clientWidth / 2 - (t * Xe + ot / 2) + a
    }
    async function Ko() {
        const e = c("#caseArt");
        !e || e._busy || (e._busy = !0,
        e.classList.remove("opening", "burst"),
        e.offsetWidth,
        e.classList.add("opening"),
        await be(O.fast ? 0 : 560),
        e.classList.remove("opening"),
        e.classList.add("burst"),
        setTimeout( () => {
            e.classList.remove("burst"),
            e._busy = !1
        }
        , 600))
    }
    const Nn = 1300;
    function ba(e, t) {
        if (O.fast || ie || Se() || ba.at && performance.now() - ba.at < 800)
            return;
        ba.at = performance.now();
        const a = document.documentElement.classList.contains("winter")
          , n = a ? ["#eaf6ff", "#bfe6ff", "#9fd8ff", "#ffffff", "#ffd166"] : ["#ffd166", "#5cc8ff", "#ff5d6c", "#34e08a", "#c084ff"]
          , s = it ? 22 : 34
          , o = Array.from({
            length: s
        }, (m, g) => {
            const v = a && g % 2 === 0;
            return `<i class="${v ? "f" : ""}" style="--a:${(g / s * 360 + Math.random() * 10).toFixed(1)}deg;--d:${Math.round(28 + Math.random() * 34)}vmax;--s:${(.6 + Math.random() * 1.1).toFixed(2)};--c:${n[g % n.length]};--t:${(Math.random() * .12).toFixed(2)}s">${v ? Yn(g) : ""}</i>`
        }
        ).join("")
          , i = b(e)
          , r = N(`<div class="cbf${a ? " wn" : ""}" aria-hidden="true">
      <span class="cbf-bg"></span><span class="cbf-rays"></span><span class="cbf-beam"></span>
      <div class="cbf-case">
        <span class="cbf-halo"></span>
        <img class="cbf-bot" src="${i}" alt=""><img class="cbf-lid" src="${i}" alt="">${a ? `<span class="cbf-bow">${hs}</span>` : ""}
        <span class="cbf-crack"></span>
      </div>
      <span class="cbf-flash"></span><span class="cbf-parts">${o}</span>
    </div>`);
        document.body.appendChild(r);
        const d = document.documentElement;
        d.classList.add("fx-on");
        const l = () => {
            r.remove(),
            document.querySelector(".cbf") || d.classList.remove("fx-on")
        }
          , u = () => {
            r.isConnected && (r.classList.add("gone"),
            setTimeout(l, 220))
        }
        ;
        r.addEventListener("click", () => t ? t.fire() : u()),
        t?.add(u),
        setTimeout(l, Nn + 300)
    }
    const Xo = {
        id: -777,
        mys: !0,
        name: "Неизвестный брейнрот",
        image: "/img/mystery.svg",
        price: 0,
        rarity: "mys"
    }
      , et = {
        el: null,
        src: null
    }
      , Jo = () => {
        const e = innerWidth / Math.max(1, innerHeight) > 1.15 ? "h" : "v";
        let t = !0;
        try {
            t = !!document.createElement("video").canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"')
        } catch {}
        return "/video/griffin.mp4"
    }
    ;
    function os() {
        const e = Jo();
        if (et.el && et.src === e)
            return et.el;
        const t = document.createElement("video");
        t.preload = "auto",
        t.playsInline = !0,
        t.setAttribute("playsinline", ""),
        t.setAttribute("webkit-playsinline", ""),
        t.muted = !0,
        t.className = "cvx-v",
        t.src = e;
        try {
            t.load()
        } catch {}
        return et.el = t,
        et.src = e,
        t
    }
    function ec() {
        const e = os();
        try {
            e.readyState < 2 && e.load(),
            e.muted = !0;
            const t = e.play();
            t && t.then( () => {
                if (!et.live) {
                    e.pause();
                    try {
                        e.currentTime = 0
                    } catch {}
                }
            }
            , () => {}
            )
        } catch {}
    }
    const jn = () => !!f.cfg?.caseVideo && !O.fast && !ie && ha();
    function tc(e, t) {
        const a = f.cfg?.caseVideo;
        if (!jn() || t.coins)
            return !1;
        if (window.__cvForce)
            return !0;
        const n = Number(e.price) || 0;
        return n > 0 && t.price >= n * a.minX && Math.random() * 100 < a.chance
    }
    async function ac(e, t) {
        const a = os()
          , n = document.documentElement
          , s = N(`<div class="cvx" aria-hidden="true">
      <div class="cvx-vid"></div><span class="cvx-glow"></span>
      <div class="cvx-spin"></div>
      <div class="cvx-bar"><button class="cvx-snd" type="button" aria-label="Звук">${O.sound ? Ht : Et}</button><button class="cvx-skip" type="button">Пропустить ›</button></div>
    </div>`);
        c(".cvx-vid", s).append(a),
        document.body.appendChild(s),
        n.classList.add("fx-on"),
        requestAnimationFrame( () => s.classList.add("in"));
        let o = "video", i;
        const r = new Promise(M => {
            i = M
        }
        )
          , d = Rn()
          , l = c(".cvx-snd", s)
          , u = () => {
            l.innerHTML = a.muted ? Et : Ht
        }
        ;
        l.onclick = M => {
            M.stopPropagation(),
            a.muted = !a.muted,
            u()
        }
        ,
        c(".cvx-skip", s).onclick = M => {
            M.stopPropagation(),
            o === "video" ? i() : d.fire()
        }
        ,
        et.live = !0;
        try {
            a.currentTime = 0
        } catch {}
        a.muted = !O.sound;
        let m = !1;
        try {
            await a.play(),
            m = !0
        } catch {
            a.muted = !0;
            try {
                await a.play(),
                m = !0
            } catch {}
        }
        if (u(),
        m) {
            const M = () => a.duration && a.currentTime >= a.duration - 1.1
              , k = () => {
                M() && i()
            }
            ;
            a.addEventListener("timeupdate", k),
            a.addEventListener("ended", i, {
                once: !0
            }),
            a.addEventListener("error", i, {
                once: !0
            });
            const y = setTimeout(i, 16e3);
            await r,
            clearTimeout(y),
            a.removeEventListener("timeupdate", k)
        }
        o = "spin";
        try {
            a.pause()
        } catch {}
        s.classList.add("spin");
        const g = c(".cvx-spin", s);
        g.innerHTML = t.map( () => `<div class="roulette v2 cvx-r ${t.length > 1 ? "multi" : ""} n${t.length > 3 ? 5 : t.length > 1 ? 3 : 1}"><div class="marker"></div><div class="strip"></div></div>`).join("");
        const v = G(".strip", g);
        await be(380);
        const h = {
            win: t.length > 1 ? 34 : 42,
            dur: 4300
        }
          , $ = Y.spinPad?.((h.dur + 200 * t.length) / 1e3);
        $ && d.add( () => $.stop()),
        Y.whoosh?.(),
        await Promise.all(t.map( (M, k) => On(v[k], e.items, M, {
            delay: k * 200,
            sound: k === 0,
            skip: d,
            cfg: h
        }))),
        $?.stop(),
        Y.reveal?.(cs(t), t.length > 1),
        j("success"),
        o = "done",
        c(".cvx-skip", s).textContent = "Дальше ›",
        await Promise.race([be(1500), new Promise(M => d.add(M))]),
        s.classList.add("out"),
        await be(560),
        s.remove(),
        et.live = !1;
        try {
            a.pause(),
            a.currentTime = 0
        } catch {}
        document.querySelector(".cbf, .cvx") || n.classList.remove("fx-on")
    }
    function sc(e, t) {
        const a = e?.querySelector(".r-card.rar-mys");
        if (!a)
            return;
        const n = N(pa(t));
        n.className += " win reveal",
        n.style.cssText = a.style.cssText,
        a.replaceWith(n),
        e.parentElement?.querySelector(".marker")?.style.setProperty("--beam", vt[t.rarity] || vt.common)
    }
    async function On(e, t, a, {delay: n=0, sound: s=!0, skip: o=null, intro: i=null, cfg: r=null}={}) {
        const d = r || (O.fast ? Je.fast : Je.normal)
          , l = e.parentElement
          , u = l.classList.contains("n5") ? Math.round(d.win * .5) : l.classList.contains("n3") ? Math.round(d.win * .65) : d.win
          , m = _n(t, a, u, u + 8);
        is(e),
        ns(e),
        l.classList.remove("done"),
        e.style.transition = "none",
        e.innerHTML = m.map(pa).join(""),
        qn(e);
        const g = ga(e, 3);
        e.style.transform = `translate3d(${g}px,0,0)`,
        Gt(e, g);
        const v = i && !O.fast ? ie || Se() ? 640 : Nn - 120 : 0;
        let h = null
          , $ = !1;
        const M = new Promise(P => o?.add( () => {
            $ = !0,
            P(),
            h?.()
        }
        ));
        i && (Ko(),
        ba(i, o)),
        l.classList.remove("slow"),
        l.querySelector(".r-stamp")?.remove();
        const k = d.dur + n - v
          , y = (Math.random() * 2 - 1) * Gn * ot
          , w = ga(e, u, y)
          , L = ga(e, u);
        let C = 0;
        await Promise.race([be(v), M]);
        const B = (P, F, x, V) => e.animate([{
            transform: `translate3d(${P}px,0,0)`
        }, {
            transform: `translate3d(${F}px,0,0)`
        }], {
            duration: x,
            easing: V,
            fill: "forwards"
        });
        let T = g
          , A = $ ? B(g, w, 420, "cubic-bezier(0.2, 0.75, 0.25, 1)") : B(g, w, k, Zo);
        await new Promise(P => {
            let F = !1;
            const x = ae => {
                if (F || !e.isConnected)
                    return;
                const ge = A.effect.getComputedTiming().progress
                  , Qe = ge == null ? w : T + (w - T) * ge;
                ge > .8 && !l.classList.contains("slow") && l.classList.add("slow"),
                Gt(e, Qe, ae) && (s && Y.tok(ge ?? 1),
                C++ < 40 && C % 3 === 0 && ue()),
                requestAnimationFrame(x)
            }
            ;
            requestAnimationFrame(x);
            const V = ae => ae.finished.then( () => {
                ae === A && (F = !0,
                e.style.transform = `translate3d(${w}px,0,0)`,
                A.cancel(),
                P())
            }
            , () => {}
            );
            V(A);
            let oe = $;
            h = () => {
                if (F || oe)
                    return;
                oe = !0;
                const ae = A.effect.getComputedTiming().progress ?? 1
                  , ge = T + (w - T) * ae
                  , Qe = A;
                T = ge,
                A = B(ge, w, 420, "cubic-bezier(0.2, 0.75, 0.25, 1)"),
                Qe.cancel(),
                V(A)
            }
        }
        ),
        e.style.transform = `translate3d(${L}px,0,0)`,
        e.animate([{
            transform: `translate3d(${w}px,0,0)`
        }, {
            transform: `translate3d(${L}px,0,0)`
        }], Dn),
        e._fx = L,
        Gt(e, L, performance.now() + 1e3);
        const W = e.children[u];
        e.children[e._hot]?.classList.remove("hot"),
        W.classList.add("win");
        for (let P = Math.max(0, u - 7); P <= u + 7; P++)
            P !== u && e.children[P]?.classList.add("dim");
        l.classList.add("done"),
        l.querySelector(".marker")?.style.setProperty("--beam", vt[a.rarity] || vt.common);
        const E = N(`<div class="r-win-fx rar-${b(a.rarity)}"><b></b>${Array.from({
            length: 14
        }, (P, F) => `<i style="--a:${F / 14 * 360 + Math.random() * 12}deg;--d:${50 + Math.random() * 60}px"></i>`).join("")}</div>`);
        E.style.left = `${W.offsetLeft + ot / 2}px`,
        e.appendChild(E),
        l.classList.remove("slow");
        const R = {
            epic: "ЭПИК!",
            legendary: "ЛЕГЕНДА!"
        }[a.rarity];
        R && !l.classList.contains("multi") && l.appendChild(N(`<em class="r-stamp rar-${b(a.rarity)}" aria-hidden="true">${R}</em>`))
    }
    async function nc(e, t, a, n={}) {
        if (In(e))
            return On(e, t, a, n);
        const {delay: s=0, sound: o=!0, skip: i=null} = n
          , r = O.fast ? Je.fast : Je.normal
          , d = r.win
          , l = _n(t, a, d, d + 6);
        is(e),
        ns(e),
        e.style.transition = "none",
        e.classList.remove("spinning"),
        e.innerHTML = l.map(pa).join("");
        const u = ga(e, d);
        Uo(e, 3),
        e.getBoundingClientRect();
        const m = ie ? 700 : r.dur + s
          , g = (Math.random() * 2 - 1) * Gn * ot
          , v = u + g;
        e.classList.add("spinning"),
        e.style.transition = `transform ${m}ms cubic-bezier(0.04, 0.7, 0.09, 1)`,
        e.style.transform = `translate3d(${v}px,0,0)`;
        const h = {
            until: performance.now() + m
        };
        o && Yo(e, h);
        let $ = 0;
        const M = setInterval( () => $++ < (O.fast ? 8 : 20) ? ue() : clearInterval(M), 140)
          , k = setTimeout( () => e.classList.remove("spinning"), m * .62);
        await new Promise(y => {
            let w = !1;
            const L = setTimeout( () => {
                w = !0,
                y()
            }
            , m + 60);
            i?.add( () => {
                if (w)
                    return;
                clearTimeout(L),
                clearTimeout(k),
                clearInterval(M),
                e.classList.remove("spinning");
                const C = getComputedStyle(e).transform;
                e.style.transition = "none",
                e.style.transform = C,
                e.getBoundingClientRect();
                const B = 420;
                e.style.transition = `transform ${B}ms cubic-bezier(0.2, 0.75, 0.25, 1)`,
                e.style.transform = `translate3d(${v}px,0,0)`,
                h.until = performance.now() + B,
                setTimeout( () => {
                    w = !0,
                    y()
                }
                , B + 40)
            }
            )
        }
        ),
        clearInterval(M),
        e.style.transition = "none",
        e.style.transform = `translate3d(${u}px,0,0)`,
        ie || e.animate([{
            transform: `translate3d(${v}px,0,0)`
        }, {
            transform: `translate3d(${u}px,0,0)`
        }], Dn),
        G(".r-card", e).forEach( (y, w) => {
            w === d ? y.classList.add("win") : Math.abs(w - d) <= 7 && y.classList.add("faded")
        }
        )
    }
    const va = ["common", "rare", "epic", "legendary", "og"]
      , cs = e => e.reduce( (t, a) => va.indexOf(a.rarity) > va.indexOf(t) ? a.rarity : t, "common");
    async function ic(e, t) {
        const a = f.render
          , n = Number(t?.get("safe")) || null;
        q.innerHTML = '<div class="skeleton"></div>';
        let s;
        try {
            s = await _("/api/cases/" + e + (n ? `?safe=${n}` : ""))
        } catch ($) {
            return q.innerHTML = '<a class="back" href="#/">‹ Все кейсы</a><div class="empty">Кейс не найден</div>',
            z($)
        }
        if (K(a))
            return;
        n && (s._safe = n);
        const o = s.freeKind === "ref"
          , i = (!s.freeKind || o) && !s.items.length;
        q.innerHTML = `
      <a class="back" href="#/">‹ Все кейсы</a>
      <div class="case-head">
        <div class="ch-art" id="caseArt"><img src="${b(s.image || "/img/chest.svg")}" alt=""><i class="ch-flash"></i></div>
        <div><h1>${b(s.name)}</h1><div id="luckBox" data-case="${s.id}"></div>${s.limit ? `<div id="limBox">${ma(s.limit)}</div><div class="muted">Лимитированный: всего ${p(s.limit.total)} открытий на всех игроков</div>` : ""}<div class="muted">${n ? "❄ Кейс из Ледяного сейфа — открытие бесплатно" : o ? "Бесплатно, один раз — новым игрокам" : s.freeKind ? "Бесплатно, раз в сутки" : i ? "Скоро откроется" : `${s.items.length} ${re(s.items.length, "брейнрот", "брейнрота", "брейнротов")} внутри`}</div></div>
      </div>
      <div id="strips"></div>
      <div class="case-ctrl ${i ? "hidden" : ""}">
        ${s.freeKind || n ? "<span></span>" : `<div class="count-seg" id="countSeg" role="group" aria-label="Сколько кейсов открыть">${[1, 3, 5].map($ => `<button data-n="${$}" class="${O.count === $ ? "on" : ""}">×${$}</button>`).join("")}</div>`}
        ${na()}
      </div>
      ${f.me?.isAdmin && !i && !n ? `<div class="test-row" id="testRow"><button class="tgl ${f.testMode ? "on" : ""}" id="tTest" aria-pressed="${!!f.testMode}">Тест-деньги</button><span class="muted">Баланс: <b id="testBal">${p(f.me.testBalance || 0)}</b> BG · не в статистике</span><button class="link-btn" id="testSell">Продать тестовое</button></div>` : ""}
      ${s.freeKind ? '<div class="free-box hidden" id="freeBox"></div>' : ""}
      <button class="btn open-btn" id="open"></button>
      ${s.freeKind || i || n ? "" : '<button class="link-btn promo-open" id="promoOpen">Открыть по промокоду</button>'}
      <h2>Что внутри</h2>
      ${i ? '<div class="empty">Брейнроты появятся скоро</div>' : `<div class="items">${s.items.map($ => En($)).join("")}</div>`}`;
        let r = null;
        const d = async ($=!1) => {
            if (i)
                return;
            const M = c("#strips")
              , k = $a(s)
              , y = $ && !ie && M.children.length > 0
              , w = y ? M.getBoundingClientRect().height : 0
              , L = r = {};
            if (y) {
                const A = [...M.children].slice(k);
                if (A.length && (await Promise.all(A.map(W => W.animate([{
                    opacity: 1,
                    transform: "none"
                }, {
                    opacity: 0,
                    transform: "translateY(-8px) scale(.97)"
                }], {
                    duration: 140,
                    easing: "ease-in",
                    fill: "forwards"
                }).finished.catch( () => {}
                ))),
                r !== L || !M.isConnected))
                    return
            }
            if (M.innerHTML = Array.from({
                length: k
            }, (T, A) => `<div class="roulette ${ha() ? "v2" : ""} ${k > 1 ? "multi" : ""} n${k}"><div class="marker"></div><div class="strip" data-k="${A}"></div></div>`).join(""),
            G("#strips .strip").forEach(T => Qo(T, s.items)),
            !y)
                return;
            const C = M.getBoundingClientRect().height
              , B = "cubic-bezier(.2,.8,.2,1)";
            if (Math.abs(C - w) > 1)
                for (let T = M.nextElementSibling; T; T = T.nextElementSibling)
                    T.animate([{
                        transform: `translateY(${(w - C).toFixed(1)}px)`
                    }, {
                        transform: "translateY(0)"
                    }], {
                        duration: 340,
                        easing: B
                    });
            G(".roulette", M).forEach( (T, A) => T.animate([{
                opacity: 0,
                transform: "translateY(-10px) scale(.96)"
            }, {
                opacity: 1,
                transform: "none"
            }], {
                duration: 300,
                delay: A * 45,
                easing: B,
                fill: "backwards"
            }))
        }
        ;
        d(),
        i || ln(s.items.map($ => He($.image))),
        !i && jn() && s.price > 0 && s.items.some($ => $.price >= s.price * f.cfg.caseVideo.minX) && setTimeout( () => os(), 1200),
        ia(q);
        const l = c("#open");
        let u = null;
        const m = async ($=!1) => {
            try {
                u = await _(`/api/cases/${s.id}/free${$ ? "?check=1" : ""}`)
            } catch (M) {
                $ && z(M)
            }
            return K(a) || h(),
            u
        }
          , g = $ => !$.hours || $.hours === 24 ? "раз в сутки" : `раз в ${$.hours} ч`
          , v = () => {
            const $ = c("#freeBox");
            if (!$)
                return;
            const M = u && !u.nextAt && (!u.ok || u.broken || u.needDeposit || u.used);
            if ($.classList.toggle("hidden", !M),
            !M)
                return void ($.innerHTML = "");
            const k = JSON.stringify(u);
            if ($.dataset.sig !== k) {
                if ($.dataset.sig = k,
                u.broken)
                    return void ($.innerHTML = "<p>Кейс скоро заработает — загляни чуть позже</p>");
                if (u.kind === "ref")
                    return void ($.innerHTML = u.used ? "<p>Этот кейс ты уже открыл — он открывается один раз</p>" : `<p>${b(u.text)}</p>`);
                if (u.needDeposit) {
                    $.innerHTML = `<p>Бесплатные кейсы — для тех, кто пополнил баланс от <b>${p(u.needDeposit.min)} BG</b>. Ты пополнил: ${p(u.needDeposit.have)} BG</p><button class="btn ghost" id="freeDep">Пополнить</button>`,
                    c("#freeDep", $).onclick = () => ke();
                    return
                }
                if (u.kind === "channel") {
                    $.innerHTML = `<p>Подпишись на наш канал${u.channel?.title ? ` <b>${b(u.channel.title)}</b>` : ""} — и открывай этот кейс бесплатно ${g(u)}</p>
          ${u.channel?.url ? '<button class="btn ghost" id="freeGo">Подписаться</button>' : ""}`;
                    const y = c("#freeGo", $);
                    y && (y.onclick = () => {
                        try {
                            Q?.openTelegramLink ? Q.openTelegramLink(u.channel.url) : window.open(u.channel.url, "_blank")
                        } catch {
                            window.open(u.channel.url, "_blank")
                        }
                    }
                    )
                } else
                    $.innerHTML = `<p>Добавь <b>${b(u.tag)}</b> в своё имя в Telegram — и открывай этот кейс бесплатно ${g(u)}</p>
          <div class="free-tag-row"><code>${b(u.tag)}</code><button class="btn ghost" id="freeCopy">Скопировать</button></div>
          <p class="muted">Настройки Telegram → нажми на своё имя → впиши в имя или фамилию. Уберёшь тег — кейс снова закроется</p>`,
                    c("#freeCopy", $).onclick = () => Ce(u.tag, "Скопировано")
            }
        }
          , h = () => {
            if (i && !o) {
                l.disabled = !0,
                l.textContent = "Скоро";
                return
            }
            const $ = $a(s)
              , M = Fn()
              , k = (M ? f.me?.testBalance ?? 0 : f.me?.balance ?? 0) >= s.price * $;
            if (c("#testBal") && (c("#testBal").textContent = p(f.me.testBalance || 0)),
            c("#promoOpen")?.classList.toggle("hidden", M),
            G("#countSeg button").forEach(y => y.disabled = f.busy),
            f.busy && f.skip) {
                l.classList.add("skip"),
                l.disabled = f.skip.used,
                l.innerHTML = f.skip.used ? "Останавливаю…" : `${So}<span>Пропустить</span>`,
                l.onclick = () => {
                    f.skip?.fire(),
                    h()
                }
                ;
                return
            }
            if (l.classList.remove("skip"),
            l.disabled = f.busy,
            s._safe) {
                l.disabled = f.busy || !!s._safeDone,
                l.textContent = s._safeDone ? "Кейс из сейфа открыт" : "❄ Открыть бесплатно",
                l.onclick = () => tt(s, h);
                return
            }
            if (M) {
                c("#freeBox")?.classList.add("hidden"),
                l.disabled = f.busy || !k,
                l.innerHTML = k ? `Открыть${$ > 1 ? ` ${$} шт.` : ""} на тест за ${U(s.price * $)}` : "Не хватает тест-денег",
                l.onclick = () => tt(s, h, null, !0);
                return
            }
            if (s.freeKind) {
                v();
                const y = u?.nextAt ? new Date(u.nextAt) - Date.now() : 0;
                if (!u) {
                    l.disabled = !0,
                    l.textContent = "Проверяю…";
                    return
                }
                if (y > 0) {
                    l.disabled = !0,
                    l.innerHTML = `Следующий через <span class="mono">${gt(y)}</span>`;
                    return
                }
                if (u.nextAt && (u.nextAt = null,
                m()),
                u.broken) {
                    l.disabled = !0,
                    l.textContent = "Скоро";
                    return
                }
                if (u.kind === "ref") {
                    if (l.disabled = !0,
                    u.used)
                        return void (l.textContent = "Уже открыт");
                    if (!u.ok)
                        return void (l.textContent = "Только для новых игроков");
                    if (i)
                        return void (l.textContent = "Скоро");
                    l.disabled = f.busy,
                    l.textContent = "Открыть бесплатно",
                    l.onclick = () => tt(s, h);
                    return
                }
                if (u.needDeposit) {
                    l.disabled = !1,
                    l.textContent = "Пополнить баланс",
                    l.onclick = () => ke();
                    return
                }
                if (!u.ok) {
                    l.textContent = u.kind === "channel" ? "Я подписался — проверить" : "Я добавил — проверить",
                    l.onclick = async () => {
                        l.disabled = !0;
                        const w = await m(!0);
                        w && !w.ok && !w.broken && I(w.kind === "channel" ? "Подписка пока не видна — подпишись и нажми ещё раз" : "Тег в имени пока не виден — добавь и нажми ещё раз")
                    }
                    ;
                    return
                }
                l.textContent = "Открыть бесплатно",
                l.onclick = () => tt(s, h);
                return
            }
            if (s.limit) {
                if (c("#limBox") && (c("#limBox").innerHTML = ma(s.limit)),
                G("#countSeg button").forEach(y => y.disabled = f.busy || Number(y.dataset.n) > s.limit.left),
                !s.limit.left) {
                    l.disabled = !0,
                    l.textContent = "Кейс исчерпан",
                    c("#promoOpen")?.classList.add("hidden");
                    return
                }
                if ($ > s.limit.left) {
                    l.disabled = !0,
                    l.textContent = `Осталось всего ${s.limit.left} — выбери меньше`;
                    return
                }
            }
            l.innerHTML = k ? `Открыть${$ > 1 ? ` ${$} шт.` : ""} за ${U(s.price * $)}` : "Пополнить баланс",
            l.onclick = k ? () => tt(s, h) : () => ke()
        }
        ;
        G("#countSeg button").forEach($ => $.onclick = () => {
            f.busy || (O.count = Number($.dataset.n),
            At(),
            G("#countSeg button").forEach(M => M.classList.toggle("on", M === $)),
            ue(),
            d(!0),
            h())
        }
        ),
        c("#tTest") && (c("#tTest").onclick = $ => {
            f.busy || (f.testMode = !f.testMode,
            $.currentTarget.classList.toggle("on", f.testMode),
            $.currentTarget.setAttribute("aria-pressed", f.testMode),
            h())
        }
        ,
        c("#testSell").onclick = () => oc(h)),
        h.drawStrips = d,
        h(),
        f.caseUpdate = h,
        c("#promoOpen") && (c("#promoOpen").onclick = () => {
            f.busy || cc(s, h)
        }
        ),
        s.freeKind && (h.reloadFree = () => m(),
        m(),
        Ye(1e3, () => u?.nextAt && !f.busy && h()))
    }
    const Fn = () => !!(f.testMode && f.me?.isAdmin);
    async function oc(e) {
        try {
            const t = await _("/api/test/sell", {
                method: "POST",
                body: {}
            });
            f.me.testBalance = t.testBalance,
            I(`Тестовое продано за ${p(t.total)} BG`),
            e?.()
        } catch (t) {
            z(t)
        }
    }
    const $a = e => e._safe || e.freeKind && !Fn() ? 1 : O.count;
    function cc(e, t) {
        const a = N(`<div>
      <p class="hint">Введи промокод на кейс «${b(e.name)}» — откроешь его бесплатно один раз.</p>
      <label class="field"><span>Промокод</span><input id="cpCode" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="32" placeholder="Например, BRAINROT"></label>
      <button class="btn" id="cpGo">Открыть бесплатно</button></div>`)
          , n = ye("Открыть по промокоду", a)
          , s = c("#cpCode", a);
        setTimeout( () => s.focus(), 50);
        const o = () => {
            const i = s.value.trim().toUpperCase();
            if (i.length < 3)
                return I("Введи промокод", "err");
            n.close(),
            tt(e, t, i)
        }
        ;
        c("#cpGo", a).onclick = o,
        s.onkeydown = i => {
            i.key === "Enter" && o()
        }
    }
    async function tt(e, t, a=null, n=!1) {
        if (f.busy)
            return;
        const s = a ? 1 : $a(e);
        f.busy = !0,
        t(),
        ze(!0);
        try {
            const o = ha()
              , i = n ? await _(`/api/test/open/${e.id}`, {
                method: "POST",
                body: {
                    count: s
                }
            }) : await _(`/api/cases/${e.id}/open`, {
                method: "POST",
                body: {
                    key: he(),
                    count: s,
                    ...a ? {
                        promo: a
                    } : {},
                    ...e._safe ? {
                        safe: e._safe
                    } : {}
                }
            });
            e._safe && (e._safeDone = !0,
            Z.data = null),
            a && I("Промокод сработал — открываем бесплатно"),
            n ? f.me.testBalance = i.testBalance : de(i.balance),
            e.limit && i.limitLeft != null && (e.limit.left = i.limitLeft,
            f.cases = null,
            c("#limBox") && (c("#limBox").innerHTML = ma(e.limit)));
            let r = G("#strips .strip");
            r.length !== i.drops.length && t.drawStrips && (await t.drawStrips(!1),
            r = G("#strips .strip"));
            const d = Ka(i.drops.map(k => He(k.item.image)));
            o || Y.start();
            const l = i.drops.map( (k, y) => y * (O.fast ? s > 3 ? 120 : 180 : s > 3 ? 280 : 420))
              , u = new Set(o ? i.drops.map( (k, y) => tc(e, k.item) ? y : -1).filter(k => k >= 0) : [])
              , m = i.drops.map( (k, y) => k.item.rarity === "og" && !u.size ? y : -1).filter(k => k >= 0).pop()
              , g = m != null ? bt.arm(ie ? 700 : (O.fast ? Je.fast : Je.normal).dur + l[m], r[m].parentElement) : null
              , v = Rn();
            g && v.add( () => bt.rush(480));
            let h = null;
            o && (Y.whoosh(),
            g || (h = Y.spinPad(((O.fast ? Je.fast : Je.normal).dur + l[l.length - 1]) / 1e3)),
            h && v.add( () => h.stop())),
            f.skip = v,
            t();
            let $ = 0;
            const M = (k, y) => u.has(y) ? Xo : k.item;
            if (u.size && ec(),
            await Promise.all(i.drops.map( (k, y) => nc(r[y], e.items, M(k, y), {
                delay: l[y],
                sound: y === 0,
                skip: v,
                intro: e.image
            }).then( () => {
                if (!o || g)
                    return;
                const w = u.has(y) ? "epic" : k.item.rarity;
                s === 1 ? Y.reveal(w) : Y.land($++, w)
            }
            ))),
            h?.stop(),
            o && !g && s > 1 && !u.size && setTimeout( () => Y.reveal(cs(i.drops.map(k => k.item)), !0), 260),
            f.skip = null,
            g ? await g : ha() && await be(O.fast ? 250 : u.size ? 120 : 700),
            u.size) {
                const k = [...u].map(y => i.drops[y].item);
                await ac(e, k);
                for (const y of u)
                    sc(r[y], i.drops[y].item)
            }
            ze(!1),
            g || (j("success"),
            o || Y.win(cs(i.drops.map(k => k.item)))),
            await Promise.race([d, be(900)]),
            rc(e, i, t),
            i.pick && !n && setTimeout( () => rl(i.pick), 900),
            n || setTimeout( () => _t(!0), 400)
        } catch (o) {
            bt.clear(),
            e.limit && ["sold_out", "limit_left"].includes(o.code) && o.data?.left != null && (e.limit.left = o.data.left,
            f.cases = null),
            e._safe && ["ice_opened", "ice_not_found"].includes(o.code) && (e._safeDone = !0),
            z(o)
        } finally {
            f.skip = null,
            ze(!1),
            f.busy = !1,
            e.freeKind && !n && t.reloadFree?.(),
            t()
        }
    }
    function rc(e, t, a) {
        const n = t.drops || [t]
          , s = n.length
          , o = n.reduce( (M, k) => M + k.item.price, 0)
          , i = n.filter(M => !M.item.coins)
          , r = n.reduce( (M, k) => M + (k.item.coins ? k.item.price : 0), 0)
          , d = i.reduce( (M, k) => M + k.item.price, 0)
          , l = $a(e)
          , u = !!t.test
          , m = (u ? f.me.testBalance : f.me.balance) >= e.price * l
          , g = N(`
      <div>
        ${!ie && n.some(M => ["legendary", "og"].includes(M.item.rarity)) ? `<div class="rc-conf" aria-hidden="true">${Array.from({
            length: 34
        }, (M, k) => `<i style="left:${(k * 29 + 3) % 100}%;--c:${["#ffd166", "#ff5d6c", "#5cc8ff", "#34e08a", "#c084ff", "#fff"][k % 6]};animation-delay:${(k % 9 * .09 + .35).toFixed(2)}s;animation-duration:${(1.6 + k % 5 * .25).toFixed(2)}s;--x:${(k % 7 - 3) * 14}px;--r:${k * 67 % 360}deg"></i>`).join("")}</div>` : ""}
        <div class="result-row n${s}${O.fast ? " fast" : ""}">${n.map( (M, k) => `
          <div class="result-card shine rv rar-${b(M.item.rarity)}" style="--d:${(k * (O.fast ? .06 : .14)).toFixed(2)}s">${_e(M.item)}
            <span class="rc-rays" aria-hidden="true"></span>
            <span class="rc-back" aria-hidden="true"><img src="${b(e.image || "/img/chest.svg")}" alt="">${document.documentElement.classList.contains("winter") ? `<span class="rc-bow">${hs}</span>` : ""}</span>
            <span class="rc-sp" aria-hidden="true">${Array.from({
            length: 10
        }, (y, w) => `<i style="--a:${w * 36 + 8}deg"></i>`).join("")}</span>
            <img src="${He(M.item.image)}" alt="">
            <b>${b(Me(M.item))}</b>
            ${U(M.item.price)}
          </div>`).join("")}
        </div>
        ${s > 1 ? `<div class="result-total"><span>Всего выпало на</span>${U(o)}</div>` : ""}
        ${r ? `<div class="result-total coins-got"><span>Зачислено на баланс</span>${U(r)}</div>` : ""}
        ${i.length ? `<div class="btn-row" style="margin-top:18px">
          <button class="btn ghost" data-a="sell">Продать за ${U(d)}</button>
          <button class="btn ghost" data-a="upgrade">Апгрейд</button>
        </div>` : ""}
        <button class="btn" data-a="again" style="margin-top:${i.length ? 8 : 18}px">${u ? m ? `Ещё на тест${l > 1 ? ` ${l} шт.` : ""} за ${U(e.price * l)}` : "Готово" : e.freeKind ? "Готово" : m ? `Открыть ещё${l > 1 ? ` ${l} шт.` : ""} за ${U(e.price * l)}` : "Пополнить баланс"}</button>
        ${u ? '<p class="muted" style="text-align:center;margin:10px 0 0">Тестовое: лежит в инвентаре с плашкой «тест», не в статистике</p>' : ""}
      </div>`)
          , v = ye((u ? "Тест: " : "") + (s > 1 ? `Тебе выпало ${s} ${re(s, "брейнрот", "брейнрота", "брейнротов")}` : "Тебе выпало"), g, {
            cls: "sheet-drop"
        })
          , h = c("[data-a=sell]", g);
        h && (h.onclick = async M => {
            M = {
                currentTarget: M.currentTarget
            },
            M.currentTarget.disabled = !0;
            try {
                if (u) {
                    const y = await _("/api/test/sell", {
                        method: "POST",
                        body: {
                            ids: i.map(w => w.inventoryId)
                        }
                    });
                    return f.me.testBalance = y.testBalance,
                    I(`Тестовое продано за ${p(y.total)} BG`),
                    v.close(),
                    a()
                }
                const k = await _("/api/inventory/sell", {
                    method: "POST",
                    body: {
                        ids: i.map(y => y.inventoryId),
                        key: he()
                    }
                });
                de(k.balance),
                I(`Продано за ${p(k.total)} BG`),
                v.close(),
                a()
            } catch (k) {
                M.currentTarget.disabled = !1,
                z(k)
            }
        }
        );
        const $ = c("[data-a=upgrade]", g);
        $ && ($.onclick = () => {
            v.close(),
            location.hash = i.length === 1 ? `#/upgrade?item=${i[0].inventoryId}` : "#/upgrade"
        }
        ),
        c("[data-a=again]", g).onclick = () => {
            if (v.close(),
            u)
                return m ? tt(e, a, null, !0) : a();
            if (e.freeKind)
                return a();
            m ? tt(e, a) : ke()
        }
    }
    let $t;
    function lc() {
        if ($t)
            return $t;
        const e = f.cfg.build
          , t = "/upgrade.js?v=" + e
          , a = document.createElement("link");
        a.rel = "stylesheet",
        a.href = "/upgrade.css?v=" + e;
        const n = new Promise( (s, o) => {
            a.onload = s,
            a.onerror = () => o(new Error("Не загружен /upgrade.css")),
            document.head.appendChild(a)
        }
        );
        return $t = Promise.all([import(t), n]).then( ([s]) => s.createUpgrade({
            $: c,
            $$: G,
            api: _,
            bindSpeedSound: ia,
            confirmBox: We,
            esc: b,
            fail: z,
            fmt: p,
            h: N,
            haptic: j,
            isLite: Se,
            itemImg: ne,
            itemImgBig: He,
            lockNav: ze,
            newKey: he,
            nm: Me,
            nmi: xe,
            nmt: St,
            ogFx: bt,
            ogTag: _e,
            openDeposit: ke,
            price: U,
            setBalance: de,
            sfx: Y,
            sleep: be,
            speedSoundHtml: na,
            stale: K,
            state: f,
            tick: ue,
            toast: I,
            view: q,
            boughtTag: rn,
            prefs: O,
            reduced: ie
        })).catch(s => {
            throw a.remove(),
            $t = void 0,
            s
        }
        ),
        $t
    }
    async function Wn(e) {
        const t = f.render;
        $t || (q.innerHTML = '<div class="skeleton" style="height:260px"></div>');
        try {
            const a = await lc();
            if (!K(t))
                return await a.renderUpgrade(e)
        } catch (a) {
            if (K(t))
                return;
            q.innerHTML = '<div class="empty">Не удалось открыть апгрейдер. <button class="link-btn">Повторить</button></div>',
            c("button", q).onclick = () => Wn(e),
            z(a)
        }
    }
    const se = {
        inv: [],
        sel: null,
        info: null,
        busy: !1
    }
      , ee = {
        color: 0,
        sel: [],
        inv: [],
        busy: !1
    }
      , ya = 6
      , rs = (e, t="") => `<div class="cd-die ${t}" style="--c:${b(e.hex)}"><i></i></div>`
      , dc = e => e === ya ? {
        hex: "#ffffff",
        rainbow: !0
    } : f.cfg.dice.colors[e]
      , ls = (e, t) => {
        const a = dc(t);
        e.style.setProperty("--c", a.hex),
        e.classList.toggle("rainbow", !!a.rainbow)
    }
      , gl = e => e === 2 ? "твой брейнрот + ещё такой же" : `твой брейнрот + ещё ${e - 1} таких же`
      , ds = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M0 0L118.0 0.0M0 0L108.2 29.0M0 0L95.0 59.4M0 0L72.0 85.8M0 0L42.0 103.8M0 0L11.7 111.4M0 0L0.0 118.0M20.0 0.0Q16.1 2.1 19.3 5.2Q14.9 6.5 17.0 10.6Q12.2 10.6 12.9 15.3Q8.3 13.9 7.5 18.5Q3.9 15.8 2.1 19.9Q0.9 16.4 0.0 20.0M38.0 0.0Q30.6 4.0 36.7 9.8Q28.3 12.3 32.2 20.1Q23.2 20.2 24.4 29.1Q15.9 26.4 14.2 35.2Q7.5 29.9 4.0 37.8Q1.6 31.1 0.0 38.0M58.0 0.0Q46.7 6.2 56.0 15.0Q43.1 18.8 49.2 30.7Q35.5 30.8 37.3 44.4Q24.2 40.3 21.7 53.8Q11.4 45.7 6.1 57.7Q2.5 47.4 0.0 58.0M80.0 0.0Q64.5 8.5 77.3 20.7Q59.5 25.9 67.8 42.4Q48.9 42.5 51.4 61.3Q33.4 55.5 30.0 74.2Q15.7 63.0 8.4 79.6Q3.4 65.4 0.0 80.0M104.0 0.0Q83.8 11.0 100.5 26.9Q77.3 33.6 88.2 55.1Q63.6 55.3 66.8 79.7Q43.4 72.2 39.0 96.4Q20.4 81.9 10.9 103.4Q4.5 85.0 0.0 104.0"/></svg>'
      , uc = '<svg viewBox="0 0 64 20" aria-hidden="true"><path d="M32,9 34,4 35,1 36,5 39,6 44,3 52,1 63,4 58,8 56,13 52,11 48,12 46,16 42,14 38,16 35,13 33,15 32,19 32,19 31,15 29,13 26,16 22,14 18,16 16,12 12,11 8,13 6,8 1,4 12,1 20,3 25,6 28,5 29,1 30,4 32,9Z"/></svg>'
      , mc = '<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#9aa59f" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M14 18 6 12 3 4M14 21 4 20 1 14M14 24 5 28 2 35M15 26 9 34 8 39M26 18 34 12 37 4M26 21 36 20 39 14M26 24 35 28 38 35M25 26 31 34 32 39"/></g><ellipse cx="20" cy="17" rx="5" ry="5" fill="#4a524f"/><ellipse cx="20" cy="27" rx="7.5" ry="8.5" fill="#56605c"/><circle cx="18" cy="16" r="1.3" fill="#ff5d5d"/><circle cx="22" cy="16" r="1.3" fill="#ff5d5d"/></svg>'
      , us = '<svg viewBox="0 0 64 58" aria-hidden="true"><path d="M30 12c0-5 1-9 5-11l2 3c-3 2-3 5-3 8z" fill="#5d7a2a"/><ellipse cx="18" cy="35" rx="15" ry="20" fill="#d9600a"/><ellipse cx="46" cy="35" rx="15" ry="20" fill="#d9600a"/><ellipse cx="32" cy="35" rx="15" ry="21" fill="#ff8a1f"/><ellipse cx="25" cy="34" rx="5" ry="18" fill="#f07714" opacity=".7"/><ellipse cx="39" cy="34" rx="5" ry="18" fill="#f07714" opacity=".7"/><path d="M17 28l7-7 4 9zM47 28l-7-7-4 9z" fill="#ffd84a"/><path d="M15 39c6 7 28 7 34 0l-4 2-3-3-4 4-4-4-4 4-4-4-3 3z" fill="#ffd84a"/></svg>'
      , pc = [[".case-card", ["tr"]], [".case-head", ["tl", "tr"]], [".cd-stage", ["tl", "tr"]], [".cd-panel", ["tr"]], [".ring-wrap", ["tl", "tr"]], [".slot", ["tr"]], [".mys-stage", ["tl", "tr"]], [".gw-empty", ["tl", "br"]], [".promo-card", ["tr"]]];
    let Rt = null
      , ms = !1;
    function zn() {
        ms = !1;
        for (const [e,t] of pc)
            for (const a of document.querySelectorAll(e))
                a.querySelector(":scope > .hw-web") || (getComputedStyle(a).position === "static" && (a.style.position = "relative"),
                a.insertAdjacentHTML("beforeend", t.map(n => `<span class="hw-web ${n}">${ds}</span>`).join("")))
    }
    function fc(e) {
        if (document.documentElement.classList.toggle("halloween", e),
        !e) {
            Rt?.disconnect(),
            Rt = null,
            c("#hwLayer")?.remove(),
            G(".hw-web, .hw-pumpkin").forEach(a => a.remove());
            return
        }
        if (!c("#hwLayer")) {
            const a = [1, 2, 3].map(s => `<div class="hw-bat b${s}"><i>${uc}</i></div>`).join("")
              , n = [1, 2].map(s => `<div class="hw-hang s${s}"><b></b>${mc}</div>`).join("");
            document.body.insertAdjacentHTML("beforeend", `<div id="hwLayer" aria-hidden="true">
        <span class="hw-corner l">${ds}</span><span class="hw-corner r">${ds}</span>
        ${n}${a}<div class="hw-fog"></div><span class="hw-pk l">${us}</span><span class="hw-pk r">${us}</span></div>`)
        }
        const t = document.querySelector('.topbar a[aria-label="На главную"]');
        t && !t.querySelector(".hw-pumpkin") && t.insertAdjacentHTML("beforeend", `<span class="hw-pumpkin">${us}</span>`),
        zn(),
        Rt || (Rt = new MutationObserver( () => {
            ms || (ms = !0,
            requestAnimationFrame(zn))
        }
        ),
        Rt.observe(q, {
            childList: !0,
            subtree: !0
        }))
    }
    const Be = ["#e8732a", "#c8401f", "#f0b429", "#b5541c", "#d9902f"]
      , wa = e => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 2 37 14 45 10 43 22 53 20 47 29 55 32 42 39 44 46 33 43 33 58 31 58 31 43 20 46 22 39 9 32 17 29 11 20 21 22 19 10 27 14Z" fill="${e}"/><path d="M32 12V50M32 30 22 22M32 30 42 22M32 38 18 32M32 38 46 32" stroke="rgba(0,0,0,.18)" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`
      , ps = e => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4C40 8 38 13 44 14 50 15 47 21 51 24 56 28 49 32 51 37 53 43 45 43 43 48 41 53 35 52 33 58H31C29 52 23 53 21 48 19 43 11 43 13 37 15 32 8 28 13 24 17 21 14 15 20 14 26 13 24 8 32 4Z" fill="${e}"/><path d="M32 10V56M32 24 24 19M32 24 40 19M32 34 21 30M32 34 43 30M32 44 25 41M32 44 39 41" stroke="rgba(0,0,0,.18)" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`
      , Vn = e => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 3C46 14 50 30 44 44 40 53 35 57 33 61H31C29 57 24 53 20 44 14 30 18 14 32 3Z" fill="${e}"/><path d="M32 8V58M32 22 25 17M32 22 39 17M32 33 23 27M32 33 41 27M32 44 25 39M32 44 39 39" stroke="rgba(0,0,0,.2)" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`
      , ka = [wa, ps, Vn]
      , Un = (e, t=7) => {
        let a = t;
        const n = () => (a = a * 16807 % 2147483647) / 2147483647
          , s = (o, i, r, d, l, u, m, g) => Array.from({
            length: l
        }, () => {
            const v = n() * Math.PI * 2
              , h = Math.sqrt(n());
            return `<circle cx="${(o + Math.cos(v) * r * h).toFixed(1)}" cy="${(i + Math.sin(v) * d * h).toFixed(1)}" r="${(u + n() * (m - u)).toFixed(1)}" fill="${g}"/>`
        }
        ).join("");
        return `<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <ellipse cx="100" cy="297" rx="62" ry="5" fill="${e[1]}" opacity=".35"/>
    <path d="M88 300C92 258 94 228 88 200 82 180 66 168 48 158L54 150C72 160 85 168 93 180 95 158 93 132 97 106H106C109 132 107 156 109 180 117 164 132 154 150 146L155 154C137 164 122 176 115 198 108 228 110 258 114 300Z" fill="#3b2417"/>
    ${s(100, 94, 66, 58, 16, 22, 30, e[0])}${s(94, 86, 56, 48, 14, 16, 24, e[1])}${s(86, 76, 44, 38, 12, 12, 18, e[2])}${s(80, 66, 34, 28, 10, 5, 10, e[3])}
  </svg>`
    }
      , hc = [["#8c2a12", "#c8401f", "#e8732a", "#f0b429"], ["#9a4a12", "#d9631e", "#f0a03a", "#ffd166"], ["#6e1f14", "#a8321c", "#d9542a", "#ef8f3a"]]
      , gc = () => {
        const e = (n, s, o, i, r="") => `<span class="as-tree${r}" style="left:${n}%;height:${s}%">${Un(hc[o], 5 + i * 6)}</span>`
          , t = Array.from({
            length: 14
        }, (n, s) => `<span class="as-gl" style="left:${(s * 7.3 + 2) % 98}%;bottom:${s * 5 % 12}px;transform:rotate(${s * 47}deg)">${ka[s % 3](Be[s % Be.length])}</span>`).join("")
          , a = [12, 38, 63, 86].map( (n, s) => `<span class="as-fall" style="left:${n}%;animation-delay:-${s * 1.7}s;animation-duration:${6 + s}s">${ka[s % 3](Be[(s + 1) % Be.length])}</span>`).join("");
        return `<div class="au-scene" aria-hidden="true">
      <span class="as-sun"></span>
      <svg class="as-hills" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 40C40 22 80 30 120 24S200 8 250 20 330 34 400 18V60H0Z" fill="#3a1d14" opacity=".8"/><path d="M0 50C50 36 110 46 170 38S280 30 330 42 380 40 400 36V60H0Z" fill="#2a160f"/></svg>
      ${e(-3, 96, 0, 1)}${e(13, 64, 1, 2)}${e(30, 48, 2, 3)}${e(66, 52, 1, 4)}${e(80, 72, 2, 5)}${e(92, 92, 0, 6)}${e(21, 40, 0, 7, " d")}${e(40, 34, 2, 8, " d")}${e(57, 38, 0, 9, " d")}
      <span class="as-ground"></span>${t}${a}
    </div>`
    }
      , bc = () => {
        const e = [["#24100b", "#341710", "#432014", "#552a17"], ["#2a130d", "#3d1c10", "#512613", "#673319"]];
        return `<div id="auBg" aria-hidden="true">
    <span class="ab-sun"></span>
    <svg class="ab-hills" viewBox="0 0 400 80" preserveAspectRatio="none"><path d="M0 44C60 20 110 34 170 26S280 6 340 24 390 30 400 26V80H0Z" fill="#2a1510" opacity=".55"/><path d="M0 60C70 44 120 56 200 48S320 40 400 52V80H0Z" fill="#1d100c" opacity=".8"/></svg>
    <svg class="ab-forest" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice">${[[-30, 70, 0], [70, 110, 1], [150, 60, 0], [240, 95, 1], [330, 55, 0], [420, 85, 1], [520, 60, 0], [600, 100, 1], [700, 65, 0], [790, 90, 1], [880, 115, 0], [960, 70, 1]].map( ([n,s,o], i) => Un(e[o], 3 + i * 13).replace("<svg ", `<svg x="${n}" y="${200 - s * 1.5}" width="${s}" height="${s * 1.5}" `)).join("")}</svg>
    <span class="ab-fog"></span>
  </div>`
    }
      , vc = [[".case-card", "tr"], [".promo-card", "tr"], [".gw-empty", "tl"], [".mys-stage", "tr"], [".cd-stage", "tr"]];
    let It = null
      , fs = !1;
    function Qn() {
        fs = !1;
        let e = 0;
        for (const [a,n] of vc)
            for (const s of document.querySelectorAll(a)) {
                if (e++,
                s.querySelector(":scope > .au-leaf"))
                    continue;
                getComputedStyle(s).position === "static" && (s.style.position = "relative");
                const o = Be[e % Be.length];
                s.insertAdjacentHTML("beforeend", `<span class="au-leaf ${n}">${ka[e % 3](o)}</span>`)
            }
        const t = q.querySelector("#cases");
        t && !t.previousElementSibling?.classList.contains("au-scene") && t.insertAdjacentHTML("beforebegin", gc())
    }
    function $c(e) {
        if (document.documentElement.classList.toggle("autumn", e),
        !e) {
            It?.disconnect(),
            It = null,
            c("#auLayer")?.remove(),
            c("#auBg")?.remove(),
            G(".au-leaf, .au-logo, .au-scene").forEach(a => a.remove());
            return
        }
        if (c("#auBg") || document.body.insertAdjacentHTML("afterbegin", bc()),
        !c("#auLayer")) {
            const n = Array.from({
                length: 20
            }, (o, i) => {
                const r = i % 3 === 2
                  , d = Be[i * 2 % Be.length]
                  , l = (i * 37 + 5) % 97
                  , u = r ? 12 + i % 4 * 2 : 18 + i * 7 % 15
                  , m = r ? 26 + i % 5 * 2 : 14 + i * 5 % 11
                  , g = i % 4 === 1 ? " spin" : "";
                return `<div class="au-fall${r ? " far" : ""}${i >= 12 ? " m-off" : ""}" style="left:${l}%;width:${u}px;animation-duration:${m}s;animation-delay:-${(i * 3.1 % m).toFixed(1)}s"><i class="${g}" style="animation-duration:${2.6 + i % 4 * .7}s">${ka[i % 3](d)}</i></div>`
            }
            ).join("")
              , s = o => `<span class="au-pile ${o}">${wa(Be[0])}${ps(Be[2])}${Vn(Be[3])}${wa(Be[1])}${ps(Be[4])}</span>`;
            document.body.insertAdjacentHTML("beforeend", `<div id="auLayer" aria-hidden="true">${n}<div class="au-glow"></div>${s("l")}${s("r")}</div>`)
        }
        const t = document.querySelector('.topbar a[aria-label="На главную"]');
        t && !t.querySelector(".au-logo") && t.insertAdjacentHTML("beforeend", `<span class="au-logo">${wa("#e8732a")}</span>`),
        Qn(),
        It || (It = new MutationObserver( () => {
            fs || (fs = !0,
            requestAnimationFrame(Qn))
        }
        ),
        It.observe(q, {
            childList: !0,
            subtree: !0
        }))
    }
    const yc = ["M32 32V5M32 13l-6-6M32 13l6-6M32 21l-8-5M32 21l8-5", "M32 32V13M28 9l4-5 4 5-4 5zM32 23l-7-7M32 23l7-7M32 29l-4-2M32 29l4-2", "M32 32V7M32 15l-5-4M32 15l5-4M32 24l-9-3M32 24l9-3M32 7l-3-2M32 7l3-2"]
      , Yn = (e=0, t="#eaf6ff") => `<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="${t}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${[0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a} 32 32)" d="${yc[e % 3]}"/>`).join("")}</g><circle cx="32" cy="32" r="3.4" fill="${t}"/></svg>`
      , wc = '<svg viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10C10 3 22 2 34 6S56 4 70 5 96 1 112 5 140 3 156 6 184 2 200 9V13C192 15 188 14 185 17 183 22 178 22 177 17 170 14 160 16 150 14 140 13 132 17 124 15 116 13 110 18 105 19 101 23 97 17 95 14 86 14 76 15 66 16 58 13 50 15 45 16 42 22 38 21 35 16 26 13 16 15 8 14 4 15 2 15 0 14Z" fill="#f2faff"/><path d="M0 14C8 14 14 15 22 14S40 16 50 15 70 16 84 15 104 18 120 15 150 15 170 14 190 16 200 13" fill="none" stroke="#b9dcf2" stroke-width="1.4" opacity=".8"/></svg>'
      , kc = e => `<svg viewBox="0 0 30 52" aria-hidden="true"><path d="M15 0V15" stroke="#d8e3ee" stroke-width="1.3"/><rect x="10.5" y="14" width="9" height="5.5" rx="1.6" fill="#e6c46a"/><circle cx="15" cy="34" r="13.5" fill="${e}"/><path d="M2.6 31c6 3.4 18.8 3.4 24.8 0M3.4 38c6 3 17.2 3 23.2 0" stroke="#fff" stroke-opacity=".3" stroke-width="1.6" fill="none"/><ellipse cx="10" cy="28.5" rx="4.2" ry="2.7" fill="#fff" opacity=".6" transform="rotate(-32 10 28.5)"/></svg>`
      , Zn = ["#e8394f", "#ffc83d", "#3fa9f5", "#a65cff", "#34c38a"]
      , hs = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M32 20C22 4 6 2 6 14S22 26 32 20Z" fill="#e8394f"/><path d="M32 20C42 4 58 2 58 14S42 26 32 20Z" fill="#e8394f"/><path d="M32 20C24 10 13 9 12 15M32 20C40 10 51 9 52 15" stroke="#ff8496" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M30 21 20 38 26 37 31 26ZM34 21 44 38 38 37 33 26Z" fill="#c42a3e"/><circle cx="32" cy="20" r="5.5" fill="#ff5a6e"/><circle cx="30.5" cy="18.5" r="1.8" fill="#fff" opacity=".55"/></svg>'
      , xc = '<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M8 40C10 22 22 6 40 6 50 6 56 12 58 22 54 18 48 17 46 22 44 28 46 36 48 40Z" fill="#e0283f"/><path d="M40 6C50 6 56 12 58 22 54 18 48 17 46 22 44 18 44 10 40 6Z" fill="#b51d31"/><rect x="4" y="38" width="48" height="12" rx="6" fill="#f4fbff"/><circle cx="58" cy="26" r="6" fill="#f4fbff"/></svg>'
      , xa = `<svg viewBox="0 0 120 72" aria-hidden="true">
    <rect x="3" y="32" width="46" height="38" rx="3" fill="#d6334a"/><rect x="22" y="32" width="8" height="38" fill="#ffd166"/><rect x="0" y="25" width="52" height="10" rx="2" fill="#ee4a60"/><rect x="22" y="25" width="8" height="10" fill="#ffe08a"/>
    <path d="M26 25C16 13 6 19 12 24ZM26 25C36 13 46 19 40 24Z" fill="#ffd166"/><path d="M1 26c8-3 16 2 24-1s16 1 26-1" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="54" y="18" width="34" height="52" rx="3" fill="#1f8a5c"/><rect x="67" y="18" width="7" height="52" fill="#f4fbff"/><rect x="51" y="12" width="40" height="9" rx="2" fill="#27a56f"/><rect x="67" y="12" width="7" height="9" fill="#fff"/>
    <path d="M70.5 12C63 2 55 7 60 11ZM70.5 12C78 2 86 7 81 11Z" fill="#f4fbff"/><path d="M52 13c7-2 13 1 20-1s12 1 18-1" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <rect x="92" y="44" width="26" height="26" rx="3" fill="#3fa9f5"/><rect x="102" y="44" width="6" height="26" fill="#ffd166"/><rect x="90" y="39" width="30" height="7" rx="2" fill="#5cc0ff"/><rect x="102" y="39" width="6" height="7" fill="#ffe08a"/>
    <path d="M105 39C99 31 93 35 97 38ZM105 39C111 31 117 35 113 38Z" fill="#ffd166"/>
  </svg>`
      , Kn = (e=!0, t=!1) => {
        const a = t ? ["#0d1f2e", "#0f2536"] : ["#14573f", "#1b6e50"]
          , n = t ? "#cfe6f5" : "#f2faff"
          , s = e ? [[50, 34, 0], [40, 52, 1], [60, 56, 2], [34, 78, 3], [52, 74, 0], [66, 82, 1], [28, 104, 2], [46, 102, 3], [62, 108, 0], [76, 104, 2]].map( ([o,i,r], d) => `<circle class="wn-l l${d % 2}" cx="${o}" cy="${i}" r="3" fill="${["#ff4d64", "#ffd166", "#5cc8ff", "#b47bff"][r]}"/>`).join("") : "";
        return `<svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <rect x="44" y="126" width="12" height="22" fill="${t ? "#0b1824" : "#4a3122"}"/>
      <path d="M50 10 70 46H30Z" fill="${a[1]}"/><path d="M50 30 78 76H22Z" fill="${a[0]}"/><path d="M50 56 90 120H10Z" fill="${a[1]}"/><path d="M50 80 96 130H4Z" fill="${a[0]}"/>
      <path d="M50 10 41 26C45 24 47 27 50 25 53 27 55 24 59 26Z" fill="${n}"/><path d="M30 46C34 42 38 47 42 44 46 47 50 43 54 46 58 43 62 47 70 46 66 49 34 50 30 46Z" fill="${n}"/>
      <path d="M22 76C28 71 34 77 40 73 46 77 52 72 58 76 64 72 70 77 78 76 74 80 26 80 22 76Z" fill="${n}"/><path d="M4 130C12 124 20 131 30 126 40 131 48 125 58 130 68 125 78 131 96 130 92 135 8 135 4 130Z" fill="${n}"/>
      ${e ? '<path class="wn-star" d="M50 0 53 7 60 7 54.5 11.5 56.5 18.5 50 14.5 43.5 18.5 45.5 11.5 40 7 47 7Z" fill="#ffd166"/>' : ""}${s}
    </svg>`
    }
      , Xn = `<svg viewBox="0 0 60 80" aria-hidden="true"><circle cx="30" cy="60" r="18" fill="#f2faff"/><circle cx="30" cy="33" r="13" fill="#f6fcff"/><path d="M14 60a16 16 0 0 0 32 0" fill="#d3e8f5" opacity=".6"/>
    <rect x="21" y="10" width="18" height="12" rx="2" fill="#1d2633"/><rect x="17" y="20" width="26" height="4" rx="2" fill="#1d2633"/><rect x="21" y="17" width="18" height="3" fill="#e8394f"/>
    <circle cx="25.5" cy="31" r="1.6" fill="#1d2633"/><circle cx="34.5" cy="31" r="1.6" fill="#1d2633"/><path d="M30 34 41 37 30 37Z" fill="#ff8a2a"/>
    <path d="M18 43c8 4 16 4 24 0l2 5c-9 4-19 4-28 0Z" fill="#e8394f"/><path d="M36 45l4 12 4-1-3-11Z" fill="#c42a3e"/><circle cx="30" cy="54" r="1.8" fill="#1d2633"/><circle cx="30" cy="62" r="1.8" fill="#1d2633"/>
    <path d="M12 50 2 42M48 50l10-9" stroke="#6b4a2f" stroke-width="2.4" stroke-linecap="round"/></svg>`
      , Jn = (e, t="") => {
        const a = Math.max(1, Math.round(e / 4));
        let n = "M0 1";
        for (let o = 0; o < a; o++)
            n += ` Q${(o + .5) * 100 / a} 9 ${(o + 1) * 100 / a} 1`;
        const s = Array.from({
            length: e
        }, (o, i) => {
            const r = (i + .5) / e * 100
              , d = (i + .5) / e * a % 1
              , l = 1 + 2 * d * (1 - d) * 8;
            return `<i class="b${i % 2}" style="left:${r.toFixed(2)}%;top:${(l * 1.4).toFixed(1)}px;--c:${["#ff4d64", "#ffd166", "#5cff9d", "#5cc8ff", "#c084ff"][i % 5]}"></i>`
        }
        ).join("");
        return `<span class="wn-garland ${t}" aria-hidden="true"><svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="${n}"/></svg>${s}</span>`
    }
      , ei = e => `<span class="wn-ring" aria-hidden="true">${Array.from({
        length: e
    }, (t, a) => `<i class="b${a % 2}" style="--a:${(a * 360 / e).toFixed(2)}deg;--c:${["#ff4d64", "#ffd166", "#5cff9d", "#5cc8ff"][a % 4]}"></i>`).join("")}</span>`
      , Mc = '<span class="wn-ice" aria-hidden="true"><svg viewBox="0 0 200 18" preserveAspectRatio="none"><path d="M0 0H200V3C196 3 195 11 193 3 189 4 188 16 185 3 180 4 179 8 176 3 171 4 169 13 166 3 160 3 159 7 156 3 150 4 149 15 146 3 140 3 139 9 136 3 130 4 128 12 125 3 118 3 117 6 114 3 108 4 107 14 104 3 98 3 97 8 94 3 88 4 86 11 83 3 76 3 75 16 72 3 66 4 65 7 62 3 56 3 54 12 51 3 45 4 44 8 41 3 35 3 34 15 31 3 25 4 24 9 21 3 15 3 13 12 10 3 5 4 4 7 0 3Z" fill="#dff3ff" opacity=".92"/></svg></span>'
      , Tc = () => {
        const e = (a, n, s="") => `<span class="ws-fir${s}" style="left:${a}%;height:${n}%">${Kn(!0)}</span>`
          , t = Array.from({
            length: 14
        }, (a, n) => `<span class="ws-flake" style="left:${(n * 7.1 + 3) % 98}%;width:${4 + n % 3 * 2}px;animation-delay:-${(n * .83).toFixed(2)}s;animation-duration:${5 + n % 4}s"></span>`).join("");
        return `<div class="wn-scene" aria-hidden="true">
      <span class="ws-stars"></span><span class="ws-aurora"></span><span class="ws-moon"></span>
      <svg class="ws-hills" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 34C50 18 90 28 140 22S230 8 280 20 350 30 400 16V60H0Z" fill="#c9e4f5" opacity=".55"/><path d="M0 46C60 32 120 44 180 36S290 28 340 40 385 38 400 34V60H0Z" fill="#eef8ff"/></svg>
      ${e(-2, 92)}${e(12, 62)}${e(80, 70)}${e(91, 96)}${e(29, 42, " d")}${e(64, 46, " d")}
      <span class="ws-house"><svg viewBox="0 0 60 50"><path d="M4 22 30 4 56 22V50H4Z" fill="#5a3a2a"/><path d="M0 24 30 2 60 24 56 27 30 8 4 27Z" fill="#f2faff"/><rect x="12" y="28" width="12" height="11" rx="1" fill="#ffd166" class="ws-win"/><rect x="34" y="30" width="12" height="20" rx="1" fill="#3a241a"/><rect x="42" y="6" width="6" height="12" fill="#4a2f22"/><rect x="41" y="4" width="8" height="3" fill="#f2faff"/></svg></span>
      <span class="ws-snowman">${Xn}</span><span class="ws-gifts">${xa}</span>
      ${t}
    </div>`
    }
      , Lc = () => `<div id="wnBg" aria-hidden="true">
      <span class="wb-stars"></span><span class="wb-aurora a1"></span><span class="wb-aurora a2"></span><span class="wb-moon"></span>
      <svg class="wb-hills" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice">
        <path d="M0 120C120 80 220 110 340 96S560 60 700 90 900 104 1000 84V200H0Z" fill="#20344a" opacity=".7"/>${[[-20, 70], [40, 100], [110, 60], [200, 90], [290, 55], [380, 80], [470, 62], [560, 96], [650, 58], [740, 88], [830, 110], [920, 66]].map( ([t,a]) => Kn(!1, !0).replace("<svg ", `<svg x="${t}" y="${170 - a}" width="${a * .7}" height="${a}" `)).join("")}
        <path d="M0 160C140 130 260 156 400 144S640 130 760 150 920 146 1000 140V200H0Z" fill="#c6dcec" opacity=".18"/>
      </svg>
    </div>`
      , Sc = [[".case-card", "cap"], [".case-card:nth-child(3n+2)", "ball"], [".promo-card", "cap"], [".lb-top-in", "cap"], [".top-drop", "cap"], [".ch-art", "bow"], [".roulette", "ice"], [".ring-wrap", "ring24"], [".mys-stage", "gifts"], [".mys-stage", "garland"], [".cd-stage", "garland"], [".cd-stage", "ice"], [".tw-stage", "aurora"], [".tw-stage", "ice"], [".gw-hero", "garland"], [".gw-hero", "gifts"], [".wh-stage", "ring32"], [".wh-head", "garland"], [".gw-empty", "cap"], [".gw-card", "cap"]]
      , Bc = (e, t) => e === "cap" ? `<span class="wn-cap">${wc}</span>` : e === "ball" ? `<span class="wn-ball">${kc(Zn[t % Zn.length])}</span>` : e === "bow" ? `<span class="wn-bow">${hs}</span>` : e === "ice" ? Mc : e === "gifts" ? `<span class="wn-gifts l">${xa}</span><span class="wn-gifts r">${xa}</span>` : e === "garland" ? Jn(innerWidth < 600 ? 12 : 18) : e === "aurora" ? '<span class="wn-aurora" aria-hidden="true"></span>' : e === "ring24" ? ei(24) : e === "ring32" ? ei(32) : "";
    let qt = null
      , gs = !1;
    function ti() {
        gs = !1;
        let e = 0;
        for (const [a,n] of Sc)
            for (const s of document.querySelectorAll(a)) {
                if (e++,
                s.querySelector(`:scope > [data-wn="${n}"]`))
                    continue;
                getComputedStyle(s).position === "static" && (s.style.position = "relative");
                const o = document.createElement("span");
                o.dataset.wn = n,
                o.className = "wn-box",
                o.innerHTML = Bc(n, e),
                s.appendChild(o)
            }
        const t = q.querySelector("#cases");
        t && !t.previousElementSibling?.classList.contains("wn-scene") && t.insertAdjacentHTML("beforebegin", Tc())
    }
    let yt = null;
    function Cc() {
        if (yt)
            return;
        const e = document.createElement("canvas");
        e.id = "wnSnow",
        e.setAttribute("aria-hidden", "true"),
        document.body.appendChild(e);
        const t = e.getContext("2d")
          , a = Math.min(1.5, devicePixelRatio || 1);
        let n = 0
          , s = 0
          , o = [];
        const i = g => {
            const v = Math.random() < .45
              , h = v ? .8 + Math.random() * 1.2 : 1.6 + Math.random() * 2.2;
            return {
                x: Math.random() * n,
                y: g ?? Math.random() * s,
                r: h,
                vy: (v ? 14 : 26) + h * 9 + Math.random() * 10,
                ph: Math.random() * 6.28,
                sw: 6 + Math.random() * 18,
                o: v ? .35 + Math.random() * .2 : .6 + Math.random() * .35
            }
        }
          , r = () => {
            n = innerWidth,
            s = innerHeight,
            e.width = Math.round(n * a),
            e.height = Math.round(s * a),
            t.setTransform(a, 0, 0, a, 0, 0);
            const g = ie ? 0 : Se() ? n < 700 ? 18 : 40 : n < 700 ? 40 : Math.min(110, Math.round(n / 15));
            for (; o.length < g; )
                o.push(i());
            o.length = g
        }
        ;
        r(),
        addEventListener("resize", r);
        let d = performance.now()
          , l = 0;
        const u = g => {
            l = requestAnimationFrame(u);
            const v = Math.min(.1, (g - d) / 1e3);
            if (!(v < .03)) {
                d = g,
                t.clearRect(0, 0, n, s),
                t.fillStyle = "#fff";
                for (const h of o) {
                    h.y += h.vy * v,
                    h.ph += v * 1.1;
                    const $ = h.x + Math.sin(h.ph) * h.sw;
                    h.y > s + 6 && Object.assign(h, i(-6)),
                    t.globalAlpha = h.o,
                    t.beginPath(),
                    t.arc($, h.y, h.r, 0, 6.2832),
                    t.fill()
                }
            }
        }
          , m = () => {
            cancelAnimationFrame(l),
            !document.hidden && !ie && (d = performance.now(),
            l = requestAnimationFrame(u))
        }
        ;
        document.addEventListener("visibilitychange", m),
        m(),
        yt = {
            stop: () => {
                cancelAnimationFrame(l),
                removeEventListener("resize", r),
                document.removeEventListener("visibilitychange", m),
                e.remove(),
                yt = null
            }
        }
    }
    function ai(e) {
        if (document.documentElement.classList.toggle("winter", e),
        !e) {
            qt?.disconnect(),
            qt = null,
            yt?.stop(),
            c("#wnLayer")?.remove(),
            c("#wnBg")?.remove(),
            G(".wn-box, .wn-hat, .wn-scene, .wn-top").forEach(n => n.remove());
            return
        }
        if (c("#wnBg") || document.body.insertAdjacentHTML("afterbegin", Lc()),
        !it && !Se() ? Cc() : yt?.stop(),
        !c("#wnLayer")) {
            const n = Array.from({
                length: 10
            }, (s, o) => {
                const i = 14 + o * 7 % 16
                  , r = 16 + o * 5 % 12;
                return `<div class="wn-fall${o >= 5 ? " m-off" : ""}" style="left:${(o * 37 + 7) % 96}%;width:${i}px;animation-duration:${r}s;animation-delay:-${(o * 3.7 % r).toFixed(1)}s"><i style="animation-duration:${7 + o % 4 * 2}s">${Yn(o, o % 3 ? "#eaf6ff" : "#bfe6ff")}</i></div>`
            }
            ).join("");
            document.body.insertAdjacentHTML("beforeend", `<div id="wnLayer" aria-hidden="true"><span class="wn-snowl"></span><span class="wn-snowl b"></span>${it ? "" : n}<span class="wn-drift l"><span class="wn-sm">${Xn}</span></span><span class="wn-drift r"><span class="wn-sg">${xa}</span></span></div>`)
        }
        const t = c(".topbar");
        t && !t.querySelector(".wn-top") && t.insertAdjacentHTML("beforeend", `<span class="wn-top">${Jn(innerWidth < 600 ? 14 : 30)}</span>`);
        const a = document.querySelector('.topbar a[aria-label="На главную"]');
        a && !a.querySelector(".wn-hat") && a.insertAdjacentHTML("beforeend", `<span class="wn-hat">${xc}</span>`),
        ti(),
        qt || (qt = new MutationObserver(n => {
            gs || !n.some(s => [...s.addedNodes].some(o => o.nodeType === 1 && o.childElementCount + (o.className ? 1 : 0) > 0)) || (gs = !0,
            requestAnimationFrame(ti))
        }
        ),
        qt.observe(q, {
            childList: !0,
            subtree: !0
        }))
    }
    const Ve = '<svg class="flk" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/><path d="m9.5 3.8 2.5 2.4 2.5-2.4M9.5 20.2l2.5-2.4 2.5 2.4M3.6 10.4l3.3-.9-.8-3.3M17.9 17.8l-.8-3.3 3.3-.9M6.1 17.8l.8-3.3-3.3-.9M20.4 10.4l-3.3-.9.8-3.3"/></g></svg>'
      , ve = e => `<span class="flk-n">${Ve}${p(e)}</span>`
      , Ac = ["................", "....oo....oo....", "...oyyo..oyyo...", "...oyYyooyYyo...", "....oyyYYyyo....", ".oooooooYYooooo.", ".oWWWWWWYYWWWWo.", ".oLLLLLLyYLLLLo.", ".oooooooyYooooo.", "..oBWBByYBBWBo..", "..oBbBByYBBBBo..", "..oBbBByYBBBBo..", "..oBBBByYBBbBo..", "..oBBBByYBBBBo..", "..oDDDDyYDDDDo..", "..oooooooooooo.."]
      , bs = {};
    function Nt(e, {red: t=!1, cls: a=""}={}) {
        const n = t ? "r" : "b";
        if (!bs[n]) {
            const s = {
                o: "#071a2e",
                y: "#ffd166",
                Y: "#e0a23a",
                W: "#f4fbff",
                L: t ? "#ffc4c4" : "#9fdcff",
                B: t ? "#e5484d" : "#3a8fd6",
                b: t ? "#ff8f8f" : "#7cc8ff",
                D: t ? "#a3262b" : "#245f99"
            };
            let o = "";
            Ac.forEach( (i, r) => [...i].forEach( (d, l) => {
                s[d] && (o += `<rect x="${l}" y="${r}" width="1" height="1" fill="${s[d]}"/>`)
            }
            )),
            bs[n] = o
        }
        return `<svg class="px-gift ${a}" width="${e}" height="${e}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${bs[n]}</svg>`
    }
    const qe = e => {
        const t = Math.max(0, Math.floor((new Date(e) - Date.now()) / 1e3))
          , a = Math.floor(t / 86400)
          , n = Math.floor(t % 86400 / 3600)
          , s = Math.floor(t % 3600 / 60);
        return a ? `${a} ${re(a, "день", "дня", "дней")} ${n} ч` : n ? `${n} ч ${s} мин` : `${s} мин`
    }
      , te = {
        data: null,
        at: 0,
        timer: 0,
        gift: null
    };
    async function wt(e) {
        return f.cfg?.event?.on ? (!e && te.data && Date.now() - te.at < 2e4 || (te.data = await _("/api/event"),
        te.at = Date.now(),
        si()),
        te.data) : null
    }
    function ct() {
        const e = c("#evBanner");
        if (!e || !f.cfg?.event?.on)
            return;
        const t = te.data
          , a = t?.phase || f.cfg.event.phase
          , n = a === "soon" ? `Старт через ${qe(f.cfg.event.start)}` : a === "shop" ? `Итоги подведены · магазин открыт ещё ${qe(f.cfg.event.shopUntil)}` : `До конца ${qe(f.cfg.event.end)}`;
        e.innerHTML = `
      <span class="evb-flakes" aria-hidden="true">${Ve}${Ve}${Ve}</span>
      <div class="evb-l"><b class="evb-t">Снежная лихорадка</b><span class="evb-s">${f.streak?.pending?.some(s => s.canClaim) ? "🎁 Награда Снежной серии ждёт! " : ""}${t?.deals?.items?.length ? `🔥 Акции дня: ${b(t.deals.items.filter(s => s.off).map(s => `${s.name} −${s.off}%`).slice(0, 2).join(", ") || t.deals.items[0].name)}. ` : "Ставь — копи снежинки — забирай призы. "}${b(n)}</span></div>
      <div class="evb-r">${t?.me ? `${ve(t.me.left)}<span class="evb-p">${t.me.place ? `${p(t.me.place)} место` : "ещё не в топе"}</span>` : '<span class="evb-go">Открыть</span>'}</div>`,
        e.classList.remove("hidden")
    }
    function Hc() {
        const e = f.streak;
        if (!e?.enabled)
            return "";
        const t = e.count
          , a = Math.max(1, Math.min(t - 2, e.days - 6))
          , n = e.track.slice(a - 1, a + 6)
          , s = e.pending.filter(r => !r.claimed)
          , o = s.find(r => r.canClaim)
          , i = o ? "🎁 Забрать награду дня" : s.length ? "🎁 Награда ждёт пополнения" : "❄ Открыть серию";
        return `<section class="evd" id="evDaily">
      <div class="evd-h"><b>❄ Снежная серия</b><span class="muted">${p(t)} ${re(t, "день", "дня", "дней")} подряд</span></div>
      <div class="evd-row">${n.map(r => {
            const d = r.day < t || r.day === t && !s.length ? "done" : r.day === t ? "now" : "";
            return `<div class="evd-b ${d}${r.kind !== "coins" ? " big" : ""}"><span>${d === "done" ? "✓" : r.kind === "coins" ? '<img class="evd-coin" src="/img/coin.webp" alt="">' : Nt(26, {
                red: !0
            })}</span><i>${r.kind === "coins" ? p(r.amount) + " BG" : "день " + r.day}</i></div>`
        }
        ).join("")}</div>
      <button class="btn evd-go${o ? "" : " ghost"}" id="evStreakGo">${i}</button>
      <p class="muted evd-note">Каждый день — монеты, в особые дни — брейнроты и кейсы (за пополнение). Пока идёт ивент, к награде ещё и снежинки — больше с каждым днём подряд.</p>
    </section>`
    }
    function bl(e) {
        const t = (e.streak - 1) % e.cycle + 1
          , a = Array.from({
            length: e.cycle
        }, (s, o) => {
            const i = o + 1
              , r = i < t || i === t && e.claimed ? "done" : i === t ? "now" : "";
            return `<div class="evd-b ${r}${i === e.cycle ? " big" : ""}"><span>${r === "done" ? "✓" : Nt(26, {
                red: i === e.cycle
            })}</span><i>${i === e.cycle ? "большой" : "день " + i}</i></div>`
        }
        ).join("")
          , n = e.claimed ? `<div class="evd-got">Сегодня открыт: <b>+${ve(e.today)}</b> · новый подарок через <b data-evt="dailyEnd">${qe(e.endsAt)}</b></div>` : e.needDeposit ? '<div class="evd-got muted">Подарки дня — для тех, кто хоть раз пополнял баланс</div>' : `<button class="btn evd-go" id="evDailyGo">🎁 Открыть подарок дня · ${ve(e.lo)}–${p(e.hi)}</button>`;
        return `<section class="evd" id="evDaily">
      <div class="evd-h"><b>❄ Снежная серия</b><span class="muted">${p(e.streak)} ${re(e.streak, "день", "дня", "дней")} подряд</span></div>
      <div class="evd-row">${a}</div>
      ${n}
      <p class="muted evd-note">Заходи каждый день: чем дольше серия, тем больше снежинок, а 7-й день — большой подарок. Пропустил день — серия с начала.</p>
    </section>`
    }
    async function Ec(e) {
        e && (e.disabled = !0);
        try {
            const t = await _("/api/event/daily", {
                method: "POST",
                body: {}
            });
            j("success"),
            Y.win?.(t.big ? "legendary" : "rare"),
            te.data && (te.data.daily = t.daily,
            te.data.me.left = t.left,
            te.data.me.earned = t.earned),
            Ge?.close?.();
            const a = N(`<div class="evd-open${t.big ? " big" : ""}"><div class="evd-gift">${Nt(84, {
                red: t.big
            })}</div><div class="evd-amt">+${ve(t.amount)}</div>
        <p>${t.big ? "Большой подарок 7-го дня!" : `День ${t.streak} подряд`}</p><p class="muted">Завтра — ещё больше, если зайдёшь. Снежинки — в магазин акций и в топ.</p></div>`);
            ye("Снежная серия", a),
            xt(),
            ct(),
            location.hash.startsWith("#/event") && kt(new URLSearchParams(location.hash.split("?")[1] || ""), !0)
        } catch (t) {
            z(t),
            e && (e.disabled = !1)
        }
    }
    function vl() {
        const e = te.data?.daily;
        if (!e?.can || te.data.phase !== "live")
            return;
        const t = "bg_evd_" + e.endsAt.slice(0, 10);
        try {
            if (localStorage.getItem(t))
                return;
            localStorage.setItem(t, "1")
        } catch {}
        if (Ge || document.querySelector(".cbf"))
            return;
        const a = N(`<div class="evd-open"><div class="evd-gift wiggle">${Nt(84)}</div>
      <p><b>Подарок дня ждёт!</b> День ${e.streak} подряд: ${ve(e.lo)}–${p(e.hi)}</p>
      <button class="btn evd-go" id="evDailyNow">Открыть</button></div>`);
        ye("❄ Снежная серия", a),
        c("#evDailyNow", a).onclick = n => Ec(n.currentTarget)
    }
    async function kt(e, t=!1) {
        const a = f.render
          , n = t ? window.scrollY : 0;
        t || (q.innerHTML = '<div class="ev-wrap"><div class="skeleton" style="height:220px"></div></div>');
        let s;
        try {
            s = await wt(!0)
        } catch (x) {
            return z(x)
        }
        if (K(a))
            return;
        if (xt(),
        !s?.on) {
            q.innerHTML = '<div class="ev-wrap"><div class="gw-empty"><p>Ивента сейчас нет.</p><span class="muted">Следи за новостями в боте.</span></div></div>';
            return
        }
        const o = e.get("t")
          , i = ["prizes", "top", "shop"].includes(o) ? o : s.phase === "shop" ? "shop" : "prizes"
          , r = s.rates
          , d = s.phase === "soon" ? `<span class="muted">Старт через</span><b data-evt="start">${qe(s.start)}</b>` : s.phase === "shop" ? `<span class="muted">Ивент закончился · магазин открыт ещё</span><b data-evt="shopUntil">${qe(s.shopUntil)}</b>` : `<span class="muted">До конца ивента</span><b data-evt="end">${qe(s.end)}</b>`
          , l = `
      <div class="ev-me">
        <div class="ev-me-main"><span class="muted">Твои снежинки</span><b>${ve(s.me.left)}</b></div>
        <div class="ev-me-side">
          <div><span class="muted">Место</span><b>${s.me.place ? p(s.me.place) : "—"}</b></div>
          <div><span class="muted">Заработано</span><b>${p(s.me.earned)}</b></div>
        </div>
        ${s.me.prize ? `<div class="ev-me-prize">🎁 Сейчас твой приз: <b>${b(s.me.prize)}</b></div>` : s.phase !== "live" ? "" : s.me.needForPrize > 0 ? `<div class="ev-me-prize muted">Набери ещё ${ve(s.me.needForPrize)}, чтобы бороться за призы</div>` : '<div class="ev-me-prize muted">Поднимись в призовые места — призы ниже</div>'}
      </div>`
          , u = s.drop || {}
          , m = s.phase === "live" ? Hc() : ""
          , g = s.tasks
          , v = x => `<div class="ev-task${x.claimed ? " got" : x.done ? " ready" : ""}${x.bonus ? " bonus" : ""}${x.locked ? " locked" : ""}">
        <div class="ev-tk-l"><b>${x.bonus ? "⭐ " : ""}${b(x.text)}</b>
          <div class="ev-bar"><i style="width:${Math.round(Math.min(x.have, x.n) / x.n * 100)}%"></i></div>
          <span class="muted">${x.locked ? "партнёрам — только задания на пополнение" : `${p(x.have)}${x.unit ? " " + x.unit : ""} / ${p(x.n)}${x.unit ? " " + x.unit : ""}`}</span></div>
        ${x.claimed ? `<span class="ev-tk-done">✓ ${ve(x.r)}</span>` : `<button class="btn ev-tk-btn${x.done ? "" : " ghost"}" data-task="${b(x.id)}" ${x.done ? "" : "disabled"}>+${ve(x.r)}</button>`}
      </div>`
          , h = s.phase === "shop" ? "" : `
      ${s.partner ? '<p class="ev-note ev-when">🎥 Ты партнёр: в снежинки, топ и задания идёт только то, что ты пополнил сам. Игра выданным балансом не считается, задания — только на пополнение.</p>' : ""}
      ${g ? `<div class="ev-tasks" id="evTasks">
        <div class="ev-deals-h"><b>🎯 Задания дня</b><span class="muted">новые через <b data-evt="tasksEnd">${qe(g.endsAt)}</b></span></div>
        ${g.list.map(v).join("")}
      </div>` : ""}
      <div class="ev-how">
        <div class="ev-how-i"><b>${Ve} Ещё снежинки</b><span class="muted">1 за каждые ${p(r.bgPerFlake)} BG ставок в кейсах, мистери, Колор Дайсе и Гнезде${r.upgrade ? ` · 1 за ${p(r.upgPerFlake)} BG в апгрейде` : ""}${r.depPerFlake > 0 ? ` · 1 за ${p(r.depPerFlake)} BG пополнения` : ""}${u.enabled ? ` · 🎁 падающие подарки (до ${p(u.max)} в день${u.needDeposit ? ", после первого пополнения" : ""})` : ""}</span></div>
        <button class="btn ev-dep" id="evDep">Пополнить баланс</button>
      </div>`
          , $ = x => {
            const V = x.perUser && x.mine >= x.perUser
              , oe = s.me.left >= x.cost && x.left !== 0 && !V
              , ae = x.key[0] === "d";
            return `<div class="ev-item${x.kind === "case" ? " case" : ` rar-${b(x.rarity || "common")}`}${x.left === 0 ? " sold" : ""}${ae ? " deal" : ""}">
        ${ae && x.off ? `<i class="ev-off">−${x.off}%</i>` : ""}
        ${x.left != null ? `<i class="ev-stock">${x.left ? `${ae ? "сегодня: " : "осталось "}${p(x.left)} шт.` : "раскупили"}</i>` : ""}
        <img src="${x.kind === "case" ? b(x.image || "/img/chest.svg") : ne(x.image)}" alt="" decoding="async">
        <b class="ev-in">${b(x.name)}</b>
        <span class="muted ev-ip">${x.kind === "case" ? "кейс · " : ""}${U(x.price)}</span>
        ${ae && x.was > x.cost ? `<s class="ev-was">${ve(x.was)}</s>` : ""}
        ${x.perUser ? `<span class="ev-limit">${V ? `✓ ты уже купил${x.perUser > 1 ? ` ${x.mine} шт.` : ""}` : x.mine ? `купил ${x.mine} из ${x.perUser}` : `${x.perUser > 1 ? `до ${x.perUser} шт.` : "1 шт."} в одни руки`}</span>` : ""}
        <button class="btn ev-buy${oe ? "" : " ghost"}" data-buy="${b(x.key)}" data-cost="${x.cost}" ${x.left === 0 || V ? "disabled" : ""}>${V ? "Куплено" : ve(x.cost)}</button>
      </div>`
        }
          , M = (s.deals?.items || []).filter(x => x.kind === "case")
          , k = (s.deals?.items || []).filter(x => x.kind !== "case")
          , w = `${(M.length || k.length ? `
      <div class="ev-deals">
        <div class="ev-deals-h"><b>🔥 Магазин акций</b><span class="muted">новые через <b data-evt="dealsEnd">${qe(s.deals.endsAt)}</b></span></div>
        ${M.length ? `<h3 class="ev-sec">📦 Кейсы <span class="muted">— покупай, открывай</span></h3><div class="ev-shop">${M.map($).join("")}</div>` : ""}
        ${k.length ? `<h3 class="ev-sec">🧸 Брейнроты</h3><div class="ev-shop">${k.map($).join("")}</div>` : ""}
      </div>` : "") || '<p class="muted ev-note">Акции на сегодня закончились — новые в 00:00 по МСК</p>'}
      ${s.shop.length ? `<div class="ev-shop">${s.shop.map($).join("")}</div>` : ""}`
          , L = x => `<div class="ev-row${x.me ? " me" : ""}${x.place <= 3 ? " p" + x.place : ""}">
        <span class="ev-pl">${x.place}</span>
        ${x.photo ? `<img class="ev-av" src="${b(x.photo)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="ev-av">${b((x.name || "?")[0])}</span>`}
        <span class="ev-nm">${b(x.name)}${x.me ? " <i>это ты</i>" : ""}</span>
        ${x.prize ? `<span class="ev-pz">🎁 приз за место: ${b(x.prize)}</span>` : ""}
        <b class="ev-fl">${ve(x.flakes)}</b>
      </div>`
          , C = s.top.some(x => x.me)
          , B = s.prizes.length ? `<div class="ev-prizes">${s.prizes.filter( (x, V, oe) => V < 3 || !oe.slice(0, V).some(ae => ae.label === x.label)).slice(0, 6).map(x => {
            const V = s.prizes.filter(ge => ge.label === x.label)
              , oe = V.length > 1 ? `${V[0].place}–${V[V.length - 1].place}` : x.place
              , ae = V.length === 1 && x.place <= 3;
            return `<div class="ev-prize${ae ? " p" + x.place : ""}">${ae ? `<i class="ev-medal">${x.place}</i>${x.place === 1 ? '<i class="ev-crown" aria-hidden="true">👑</i>' : ""}` : ""}${x.item ? `<img src="${ne(x.item.image)}" alt="">` : `<span class="ev-coin">${pe}</span>`}<span class="muted">${oe} место</span><b>${b(x.label)}</b></div>`
        }
        ).join("")}</div><p class="ev-note ev-when">🏆 <b>После завершения сезона</b> призы окажутся у лучших игроков — ${b([...new Set(s.prizes.filter(x => x.kind === "item").map(x => x.name))].slice(0, 2).join(", ") || "призы")}${s.prizes.some(x => x.kind === "bg") ? " и тысячи BG" : ""} уже ждут своих хозяев. Держись в топе до конца — удачи на ивенте! 🍀<span class="muted ev-when-s">Место — по всем заработанным снежинкам, покупки его не уменьшают · приз — от ${p(s.topMin)} ${Ve}</span></p>` : ""
          , T = s.top.slice(0, 15)
          , A = T.some(x => x.me)
          , E = `${`<div class="ev-mytop">
        <div><span class="muted">Твоё место</span><b>${s.me.place ? p(s.me.place) : "—"}</b></div>
        <div><span class="muted">Снежинок в топе</span><b>${ve(s.me.earned)}</b></div>
        <div><span class="muted">Можно потратить</span><b>${ve(s.me.left)}</b></div>
        ${s.me.prize ? `<p class="ev-mytop-p">🎁 Если ивент закончится сейчас — твой приз: <b>${b(s.me.prize)}</b></p>` : s.phase === "live" && s.me.needForPrize > 0 ? `<p class="ev-mytop-p muted">Набери ещё ${ve(s.me.needForPrize)}, чтобы бороться за призы</p>` : ""}
      </div>`}
      <div class="ev-top">${T.map(L).join("") || '<p class="muted" style="padding:14px">Пока никого — стань первым!</p>'}
      ${!A && s.me.place ? `<div class="ev-gap">…</div>${L({
            place: s.me.place,
            name: f.me?.firstName || f.me?.name || "Ты",
            photo: f.me?.photoUrl || null,
            flakes: s.me.earned,
            me: !0
        })}` : ""}</div>
      <p class="muted ev-note">Участников: ${p(s.players)} · показан топ-15 · обновляется раз в минуту</p>`;
        q.innerHTML = `
      <div class="ev-wrap">
        <section class="ev-hero">
          <span class="ev-sf" aria-hidden="true">${Ve.repeat(6)}</span>
          <h1 class="ev-title">Снежная лихорадка</h1>
          <p class="ev-sub">Новогодний ивент: копи снежинки, меняй их на кейсы и брейнротов, борись за топ.</p>
          <div class="ev-timer">${d}</div>
          ${l}
        </section>
        ${m}
        ${s.phase === "live" && g?.list?.some(x => x.done && !x.claimed) ? '<button class="ev-jump" id="evJump">🎯 Есть выполненные задания — забери снежинки ↓</button>' : ""}
        <div class="stk-tabs">
          <button data-evtab="prizes" class="${i === "prizes" ? "on" : ""}"><img src="/img/stk/prizes.webp" alt=""><b>Призы и задания</b></button>
          <button data-evtab="top" class="${i === "top" ? "on" : ""}"><img src="/img/stk/top.webp" alt=""><b>Топ</b></button>
          <button data-evtab="shop" class="${i === "shop" ? "on" : ""}"><img src="/img/stk/shop.webp" alt=""><b>Магазин акций</b></button>
        </div>
        <div class="ev-pane${i === "prizes" ? "" : " hidden"}" data-pane="prizes">${B}${h}</div>
        <div class="ev-pane${i === "top" ? "" : " hidden"}" data-pane="top">${E}</div>
        <div class="ev-pane${i === "shop" ? "" : " hidden"}" data-pane="shop">${w}</div>
      </div>`,
        G("[data-evtab]", q).forEach(x => x.onclick = () => {
            history.replaceState(null, "", `#/event?t=${x.dataset.evtab}`),
            G("[data-evtab]", q).forEach(V => V.classList.toggle("on", V === x)),
            G("[data-pane]", q).forEach(V => V.classList.toggle("hidden", V.dataset.pane !== x.dataset.evtab))
        }
        ),
        t && window.scrollTo(0, n);
        const R = c("#evStreakGo", q);
        R && (R.onclick = () => Da());
        const P = c("#evJump", q);
        P && (P.onclick = () => {
            c('[data-evtab="prizes"]', q)?.click(),
            c("#evTasks", q)?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            })
        }
        );
        const F = c("#evDep", q);
        F && (F.onclick = () => ke("stars")),
        te.tickT !== a && (te.tickT = a,
        Ye(3e4, () => te.data && G("[data-evt]", q).forEach(x => x.textContent = qe(x.dataset.evt === "dealsEnd" ? te.data.deals?.endsAt : x.dataset.evt === "tasksEnd" ? te.data.tasks?.endsAt : x.dataset.evt === "dailyEnd" ? te.data.daily?.endsAt : te.data[x.dataset.evt])))),
        G("[data-task]", q).forEach(x => x.onclick = async () => {
            x.disabled = !0;
            try {
                const V = await _("/api/event/task", {
                    method: "POST",
                    body: {
                        task: x.dataset.task
                    }
                });
                j("success"),
                I(`Задание выполнено: +${V.amount} снежинок!`),
                te.data && (te.data.tasks = V.tasks,
                te.data.me.left = V.left,
                te.data.me.earned = V.earned),
                xt()
            } catch (V) {
                z(V)
            }
            K(a) || kt(new URLSearchParams(location.hash.split("?")[1] || ""), !0)
        }
        ),
        G("[data-buy]", q).forEach(x => x.onclick = async () => {
            const V = Number(x.dataset.cost);
            if (s.me.left < V)
                return I(`Не хватает снежинок: нужно ${p(V)}, у тебя ${p(s.me.left)}`, "err");
            if (!x.classList.contains("sure")) {
                G(".ev-buy.sure", q).forEach(oe => {
                    oe.classList.remove("sure"),
                    oe.innerHTML = ve(oe.dataset.cost)
                }
                ),
                x.classList.add("sure"),
                x.innerHTML = `Точно? ${ve(V)}`;
                return
            }
            x.disabled = !0;
            try {
                const oe = await _("/api/event/buy", {
                    method: "POST",
                    body: {
                        item: x.dataset.buy,
                        key: he()
                    }
                });
                j("success"),
                de(oe.balance);
                const ae = oe.got;
                Y.win?.(ae.item?.rarity || "rare");
                const ge = N(`<div class="ev-got">${oe.case ? `<span class="muted">Из кейса «${b(oe.case.name)}» выпал</span>` : ""}
          ${ae.kind === "coins" ? `<div class="s-got"><b>+${p(ae.amount)} BG</b><span class="muted">уже на балансе</span></div>` : `<div class="s-got item rar-${b(ae.item.rarity)}"><img src="${ne(ae.item.image)}" alt=""><b>${xe(ae.item)}</b>${U(ae.item.price)}<span class="muted">уже в инвентаре. Вывести нельзя — можно продать, апгрейд, мистери или Колор Дайс</span></div>`}
          <p class="muted">Осталось снежинок: ${ve(oe.left)}</p></div>`);
                ye("Снежная лихорадка", ge)
            } catch (oe) {
                z(oe)
            }
            K(a) || kt(new URLSearchParams("t=shop"), !0)
        }
        )
    }
    function si() {
        clearTimeout(te.timer);
        const e = te.data?.drop;
        if (!e?.enabled || e.needDeposit || !e.left || !e.nextAt || te.data.phase !== "live")
            return;
        const t = Math.max(0, new Date(e.nextAt) - Date.now()) + 2e4 + Math.random() * 16e4;
        te.timer = setTimeout(Ma, t)
    }
    function Ma() {
        if (clearTimeout(te.timer),
        document.hidden || f.busy || Ge || document.querySelector(".cbf") || te.gift) {
            te.timer = setTimeout(Ma, 25e3);
            return
        }
        const e = N(`<button class="ev-gift" aria-label="Поймать подарок" style="--x:${(12 + Math.random() * 64).toFixed(1)}vw"><span class="ev-gift-in">${Nt(52)}</span></button>`);
        document.body.append(e),
        te.gift = e;
        const t = a => {
            te.gift === e && (te.gift = null,
            a || (e.remove(),
            te.timer = setTimeout(Ma, 9e4 + Math.random() * 12e4)))
        }
        ;
        e.addEventListener("animationend", () => t(!1), {
            once: !0
        }),
        e.onclick = async () => {
            e.onclick = null,
            e.classList.add("caught"),
            t(!0);
            try {
                const a = await _("/api/event/drop", {
                    method: "POST",
                    body: {}
                });
                j("success"),
                e.innerHTML = `<span class="ev-gift-got">+${p(a.amount)} ${Ve}</span>`,
                I(`Подарок пойман: +${a.amount} снежинок! Всего: ${a.left}`),
                te.data && (te.data.drop = a.drop,
                te.data.me.left = a.left,
                te.data.me.earned = a.earned),
                ct(),
                xt(),
                si(),
                location.hash.startsWith("#/event") && kt(new URLSearchParams(location.hash.split("?")[1] || ""))
            } catch (a) {
                a.code === "need_deposit" ? I("Подарки ловят те, кто хоть раз пополнял баланс", "err") : a.code !== "drop_wait" && z(a),
                wt(!0).catch( () => {}
                )
            }
            setTimeout( () => e.remove(), 1300)
        }
    }
    function xt() {
        const e = c("#streakPill");
        if (!e || f.streak?.enabled)
            return;
        const t = te.data;
        if (!f.cfg?.event?.on || !t?.on || t.phase === "soon")
            return e.classList.add("hidden");
        e.classList.remove("hidden"),
        e.classList.add("ev-pill"),
        e.setAttribute("aria-label", "Снежная лихорадка"),
        e.classList.toggle("has-reward", !!t.daily?.can || !!t.tasks?.list?.some(a => a.done && !a.claimed)),
        e.innerHTML = `${Ve}<b>${p(t.me.left)}</b>`,
        e.onclick = () => {
            location.hash = "#/event"
        }
    }
    function Pc() {
        f.cfg?.event?.on && (document.documentElement.classList.add("evon"),
        location.hostname === "127.0.0.1" && document.addEventListener("ev-gift-test", () => Ma()),
        setTimeout( () => wt(!0).then( () => {
            ct(),
            xt()
        }
        ).catch( () => {}
        ), 2500))
    }
    async function vs() {
        const e = f.render
          , t = `<div class="gw-hero"><img class="gw-griffin" src="${Lt("gwLeft")}" alt=""><h1 class="gw-title">РОЗЫГРЫШИ</h1><img class="gw-griffin flip" src="${Lt("gwRight")}" alt=""></div>`;
        q.innerHTML = `<div class="gw-wrap">${t}<div id="gwBody"><div class="skeleton" style="height:240px"></div></div></div>`;
        let a;
        try {
            a = await _("/api/giveaways")
        } catch (v) {
            return z(v)
        }
        if (K(e))
            return;
        const n = Date.now() - new Date(a.now).getTime()
          , s = v => new Date(v.endsAt).getTime() - (Date.now() - n)
          , o = v => {
            const h = Math.max(0, Math.floor(v / 1e3))
              , $ = Math.floor(h / 86400)
              , M = Math.floor(h % 86400 / 3600)
              , k = Math.floor(h % 3600 / 60)
              , y = h % 60
              , w = (L, C) => `${L}<i>${C}</i>`;
            return $ ? w($, "дн") + w(M, "ч") + w(k, "мин") : M ? w(M, "ч") + w(k, "мин") : w(k, "мин") + w(y, "сек")
        }
          , i = '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M0 0L118.0 0.0M0 0L108.2 29.0M0 0L95.0 59.4M0 0L72.0 85.8M0 0L42.0 103.8M0 0L11.7 111.4M0 0L0.0 118.0M20.0 0.0Q16.1 2.1 19.3 5.2Q14.9 6.5 17.0 10.6Q12.2 10.6 12.9 15.3Q8.3 13.9 7.5 18.5Q3.9 15.8 2.1 19.9Q0.9 16.4 0.0 20.0M38.0 0.0Q30.6 4.0 36.7 9.8Q28.3 12.3 32.2 20.1Q23.2 20.2 24.4 29.1Q15.9 26.4 14.2 35.2Q7.5 29.9 4.0 37.8Q1.6 31.1 0.0 38.0M58.0 0.0Q46.7 6.2 56.0 15.0Q43.1 18.8 49.2 30.7Q35.5 30.8 37.3 44.4Q24.2 40.3 21.7 53.8Q11.4 45.7 6.1 57.7Q2.5 47.4 0.0 58.0M80.0 0.0Q64.5 8.5 77.3 20.7Q59.5 25.9 67.8 42.4Q48.9 42.5 51.4 61.3Q33.4 55.5 30.0 74.2Q15.7 63.0 8.4 79.6Q3.4 65.4 0.0 80.0M104.0 0.0Q83.8 11.0 100.5 26.9Q77.3 33.6 88.2 55.1Q63.6 55.3 66.8 79.7Q43.4 72.2 39.0 96.4Q20.4 81.9 10.9 103.4Q4.5 85.0 0.0 104.0"/></svg>'
          , r = f.cfg?.theme !== "halloween" ? "" : ["tl", "tr", "bl", "br"].map(v => `<span class="gw-web ${v}">${i}</span>`).join("") + '<span class="gw-spider" aria-hidden="true"><i></i><svg viewBox="0 0 40 40"><g stroke="#9aa59f" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M14 18 6 12 3 4M14 21 4 20 1 14M14 24 5 28 2 35M15 26 9 34 8 39M26 18 34 12 37 4M26 21 36 20 39 14M26 24 35 28 38 35M25 26 31 34 32 39"/></g><ellipse cx="20" cy="17" rx="5" ry="5" fill="#4a524f"/><ellipse cx="20" cy="27" rx="7.5" ry="8.5" fill="#56605c"/><circle cx="18" cy="16" r="1.3" fill="#ff5d5d"/><circle cx="22" cy="16" r="1.3" fill="#ff5d5d"/></svg></span>'
          , d = v => {
            const h = v.myNum != null
              , $ = v.needDeposit
              , M = $ > 0 ? Math.min(100, Math.round(v.deposited / $ * 100)) : 100
              , k = h ? `<div class="gw-in">✅ Ты участвуешь — твой номер <b>№${p(v.myNum)}</b></div>` : v.canJoin ? `<button class="btn gw-join" data-join="${v.id}">Участвовать</button>` : `<button class="btn gw-join ghost" data-dep="${v.id}">Пополнить на ${p(Math.max(0, Math.round(($ - v.deposited) * 100) / 100))} BG</button>`;
            return `
        <section class="gw-card rar-${b(v.item.rarity)}${v.daily ? " daily" : ""}" data-id="${v.id}">
          ${r}${v.daily ? '<span class="gw-daily">🐉 Ежедневный розыгрыш</span>' : ""}
          <div class="gw-prize">
            <div class="gw-glow"></div>
            <img src="${He(v.item.image)}" alt="">
            <div class="gw-name">${xe(v.item)}</div>
            <div class="gw-price">${U(v.item.price)}</div>
          </div>
          <div class="gw-info">
            <div class="gw-timer"><span class="muted">До конца</span><b class="mono" data-left="${v.id}">${o(s(v))}</b></div>
            <div class="gw-stats">
              <div><span class="muted">Участников</span><b>${p(v.participants)}</b></div>
              <div><span class="muted">Твой номер</span><b>${h ? "№" + p(v.myNum) : "—"}</b></div>
            </div>
            <div class="gw-need">
              ${$ > 0 ? `<div class="gw-need-t"><span>Для участия пополни баланс от <b>${U($)}</b></span><span class="muted">${p(v.deposited)} / ${p($)}</span></div>
                   <div class="gw-bar"><i style="width:${M}%"></i></div>
                   <p class="muted">Считаются пополнения и BG по промокодам с начала розыгрыша</p>` : '<div class="gw-need-t"><span>Участие <b>бесплатное</b></span></div>'}
            </div>
            ${k}
          </div>
        </section>`
        }
          , l = v => `
      <div class="gw-past rar-${b(v.item.rarity)}">
        <img src="${ne(v.item.image)}" alt="">
        <div class="gw-past-n"><b>${xe(v.item)}</b>${U(v.item.price)}</div>
        <div class="gw-past-w">${v.winner ? `${v.winner.me ? "🎉 <b>Ты победил!</b>" : `Победил <b>${b(v.winner.name)}</b>`} · №${p(v.winner.num)} из ${p(v.participants)}` : '<span class="muted">Участников не было</span>'}</div>
      </div>`
          , u = a.shows || [];
        c("#gwBody").innerHTML = (f.me?.isAdmin ? '<div class="gd-admin"><button class="btn ghost" id="gdDemo">🎲 Тест кубика (видишь только ты)</button></div><div id="gdDemoBox"></div>' : "") + u.map(ni).join("") + (a.active.length ? a.active.map(d).join("") : u.length ? "" : '<div class="gw-empty"><p>Сейчас розыгрышей нет.</p><span class="muted">Как только начнётся новый розыгрыш, он появится на этой странице.</span></div>') + (a.finished.length ? `<h2>Прошедшие розыгрыши</h2><div class="gw-past-list">${a.finished.map(l).join("")}</div>` : ""),
        G("[data-join]", q).forEach(v => v.onclick = async () => {
            v.disabled = !0;
            try {
                const h = await _(`/api/giveaways/${v.dataset.join}/join`, {
                    method: "POST",
                    body: {}
                });
                j("success"),
                I(h.already ? `Ты уже участвуешь — №${h.num}` : `Ты в розыгрыше! Твой номер — №${h.num}`)
            } catch (h) {
                z(h)
            }
            K(e) || vs()
        }
        ),
        G("[data-dep]", q).forEach(v => v.onclick = () => ke());
        for (const v of u)
            ii(v, {
                t: e,
                skew: n
            });
        const m = c("#gdDemo");
        m && (m.onclick = () => {
            const h = Array.from({
                length: 38
            }, (y, w) => w + 1);
            for (let y = h.length - 1; y > 0; y--) {
                const w = Math.floor(Math.random() * (y + 1));
                [h[y],h[w]] = [h[w], h[y]]
            }
            const $ = h.pop()
              , M = _c(38)
              , k = {
                id: "demo",
                demo: !0,
                item: a.active[0]?.item || u[0]?.item || {
                    name: "Тестовый приз",
                    image: "",
                    price: 0,
                    rarity: "common"
                },
                participants: 38,
                startAt: new Date(Date.now() - n).toISOString(),
                at: M.at,
                end: M.end,
                fast: M.fast,
                slow: M.slow,
                out: [],
                next: {
                    num: h[0],
                    at: M.at[0]
                },
                myNum: 7,
                winner: null,
                _order: h,
                _winner: {
                    num: $,
                    me: !1,
                    name: "Тестовый Игрок",
                    username: "test_player",
                    photo: null
                }
            };
            c("#gdDemoBox").innerHTML = ni(k),
            ii(k, {
                t: e,
                skew: n
            }),
            m.textContent = "🎲 Запустить тест заново"
        }
        );
        let g = !1;
        Ta && clearInterval(Ta),
        Ta = setInterval( () => {
            if (!K(e))
                for (const v of a.active) {
                    const h = c(`[data-left="${v.id}"]`)
                      , $ = s(v);
                    h && (h.innerHTML = $ > 0 ? o($) : "итоги…"),
                    $ <= -3e3 && !g && (g = !0,
                    setTimeout( () => !K(e) && vs(), 2e3))
                }
        }
        , 1e3),
        f.timers.push(Ta)
    }
    let Ta = null;
    function _c(e) {
        const t = Math.max(0, e - 10)
          , a = t ? Math.min(2500, Math.max(700, Math.floor(9e4 / t))) : 2500
          , n = [];
        let s = 4e3;
        for (let o = 1; o < e; o++)
            s += e - o + 1 > 10 ? a : 5500,
            n.push(s);
        return {
            at: n,
            end: s + 3e3,
            fast: a,
            slow: 5500
        }
    }
    const La = ["f1", "f2", "f3", "f4", "f5", "f6"];
    function ni(e) {
        const t = Array.from({
            length: e.participants
        }, (a, n) => `<span class="gd-chip${e.myNum === n + 1 ? " me" : ""}" data-n="${n + 1}">${n + 1}</span>`).join("");
        return `
      <section class="gd-card" data-show="${e.id}">
        <div class="gd-head">
          ${e.item.image ? `<img src="${ne(e.item.image)}" alt="">` : ""}
          <div><b>${e.demo ? "Тест кубика" : "Итоги розыгрыша"}</b><span class="muted">${xe(e.item)} · ${p(e.participants)} участников${e.myNum ? ` · твой номер <b>№${p(e.myNum)}</b>` : ""}</span></div>
        </div>
        <div class="gd-stage">
          <div class="gd-scene"><div class="gd-cube">${La.map(a => `<div class="gd-f ${a}"><span>?</span></div>`).join("")}</div></div>
          <div class="gd-status">Кубик скоро начнёт…</div>
        </div>
        <div class="gd-counts"><span>В игре: <b class="gd-in">${p(e.participants)}</b></span><span>Выбыли: <b class="gd-outn">0</b></span></div>
        <div class="gd-winner" hidden></div>
        <div class="gd-grid">${t}</div>
      </section>`
    }
    function ii(e, {t, skew: a}) {
        const n = c(`[data-show="${e.id}"]`);
        if (!n)
            return;
        const s = c(".gd-cube", n)
          , o = c(".gd-status", n)
          , i = c(".gd-winner", n)
          , r = e.participants
          , d = new Date(e.startAt).getTime()
          , l = new Set
          , u = new Set
          , m = () => Date.now() - a - d;
        let g = 0
          , v = 0
          , h = 0
          , $ = !1
          , M = !1
          , k = 0;
        const y = () => {
            const P = [];
            for (let F = 1; F <= r; F++)
                l.has(F) || P.push(F);
            return P
        }
          , w = () => r - l.size <= 10
          , L = () => {
            c(".gd-in", n).textContent = p(r - l.size),
            c(".gd-outn", n).textContent = p(l.size)
        }
          , C = (P, F) => {
            if (l.has(P))
                return;
            l.add(P);
            const x = c(`.gd-chip[data-n="${P}"]`, n);
            x && (x.classList.add("out"),
            F && x.classList.add("boom")),
            L()
        }
        ;
        for (const P of e.out || [])
            C(P, !1);
        const B = (P, F="") => {
            s.className = "gd-cube " + F,
            c(".gd-f.f1 span", s).textContent = P
        }
          , T = P => {
            const F = w();
            B(P, "land"),
            o.innerHTML = e.myNum === P ? `Выпал <b>№${P}</b> — это ты, увы 😢` : `Выпал <b>№${P}</b> — выбывает`,
            u.add(P),
            setTimeout( () => C(P, !0), 450),
            g = Date.now() + (F ? 2600 : Math.min(1100, e.fast * .6))
        }
          , A = P => {
            if ($ || !P)
                return;
            $ = !0;
            for (let x = 1; x <= r; x++)
                x !== P.num && C(x, !1);
            B(P.num, "winner"),
            c(`.gd-chip[data-n="${P.num}"]`, n)?.classList.add("win"),
            o.innerHTML = P.me ? "🎉 <b>Ты победил!</b> Приз уже в твоём инвентаре" : `🏆 Остался один — <b>№${P.num}</b>`;
            const F = P.photo ? `<img src="${b(P.photo)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${b((P.name || "?")[0]).replace(/'/g, "")}'}))">` : `<span>${b((P.name || "?")[0])}</span>`;
            i.innerHTML = `
        <div class="gd-w-ava">${F}</div>
        <div class="gd-w-info">
          <div class="gd-w-t">🏆 Победитель — №${p(P.num)}</div>
          <div class="gd-w-name">${b(P.name)}</div>
          ${P.username ? `<a class="gd-w-user" href="https://t.me/${b(P.username)}" target="_blank" rel="noopener">@${b(P.username)}</a>` : '<span class="muted">без @ника</span>'}
          <div class="muted">Приз «${xe(e.item)}» уже в его инвентаре</div>
        </div>`,
            i.hidden = !1,
            P.me && j("success")
        }
          , W = async () => {
            if (!(e.demo || M || $)) {
                M = !0,
                k = Date.now();
                try {
                    const F = ((await _("/api/giveaways")).shows || []).find(x => String(x.id) === String(e.id));
                    if (F) {
                        for (const x of F.out)
                            u.has(x) || C(x, !1);
                        e.next = F.next,
                        F.winner && (e.winner = F.winner)
                    }
                } catch {}
                M = !1
            }
        }
          , E = () => {
            const P = m()
              , F = e.at.filter(x => x <= P).length;
            for (let x = 0; x < F - 1; x++)
                u.has(e._order[x]) || C(e._order[x], !1);
            e.next = F > 0 ? {
                num: e._order[F - 1],
                at: e.at[F - 1]
            } : null,
            F >= e._order.length && (e.winner = e._winner)
        }
          , R = setInterval( () => {
            if (K(t) || !document.body.contains(n)) {
                clearInterval(R);
                return
            }
            const P = m();
            if (P < 0) {
                o.textContent = "Кубик скоро начнёт…";
                return
            }
            if (e.demo ? E() : Date.now() - k > 1500 && W(),
            e.next && P >= e.next.at && !l.has(e.next.num) && !u.has(e.next.num) && T(e.next.num),
            e.winner && l.size >= r - 1 && Date.now() > g) {
                A(e.winner);
                return
            }
            if (e.winner && P >= e.end) {
                A(e.winner);
                return
            }
            if (Date.now() < g || $)
                return;
            const F = w()
              , x = "gd-cube " + (F ? "spin slow" : "spin");
            if (s.className !== x && (s.className = x),
            P < 4e3 ? o.textContent = "Кубик разгоняется…" : o.innerHTML = F ? `Осталось <b>${r - l.size}</b> — кубик замедляется…` : "Кубик выбирает, кто выбывает…",
            Date.now() - v > (F ? 320 : 140)) {
                v = Date.now();
                const V = y();
                V.length && (c(`.gd-f.${La[h++ % 6]} span`, s).textContent = V[Math.floor(Math.random() * V.length)])
            }
        }
        , 100);
        f.timers.push(R),
        e.winner && e.done && A(e.winner)
    }
    const H = {
        info: null,
        game: null,
        diff: "medium",
        bet: 10,
        busy: !1,
        res: null,
        mode: "bg",
        sel: [],
        inv: null
    }
      , jt = {
        nest: "/img/tower/nest.webp",
        egg: "/img/tower/egg.webp",
        bad: "/img/tower/egg-broken.webp"
    }
      , Sa = () => H.info?.diffs.find(e => e.id === (H.game?.status === "active" ? H.game.diff : H.diff)) || H.info?.diffs[1]
      , D = {
        info: null,
        game: null,
        busy: !1,
        mines: 3,
        mode: "bg",
        bet: 10,
        sel: [],
        inv: null
    };
    try {
        D.mines = Math.min(24, Math.max(1, Number(localStorage.getItem("bg_mn_m")) || 3)),
        D.bet = Number(localStorage.getItem("bg_mn_bet")) || 10
    } catch {}
    const rt = e => "×" + (e >= 1e3 ? p(Math.round(e)) : String(e.toFixed(2)).replace(".", ","))
      , Ue = {
        xmas: {
            name: "Новогодняя",
            rar: "common"
        },
        ice: {
            name: "Ледяная",
            rar: "rare"
        },
        toxic: {
            name: "Токсичная",
            rar: "epic"
        },
        cosmic: {
            name: "Космическая",
            rar: "epic"
        },
        demon: {
            name: "Демоническая",
            rar: "legendary"
        },
        royal: {
            name: "Королевская",
            rar: "mythic"
        }
    }
      , oi = {
        common: "Обычная",
        rare: "Редкая",
        epic: "Эпическая",
        legendary: "Легендарная",
        mythic: "Мифическая"
    }
      , ci = {
        common: "⚪",
        rare: "🔵",
        epic: "🟣",
        legendary: "🟡",
        mythic: "🔴"
    }
      , Te = e => `${(e / 512 * 100).toFixed(2)}%`
      , Ba = e => `left:${Te(e[0])};top:${Te(e[1])};width:${Te(e[2] - e[0])};height:${Te(e[3] - e[1])}`
      , Mt = (e, t) => e.map( ([a,n], s) => `<i class="${t}" style="left:${Te(a)};top:${Te(n)};--d:${(s * .37 % 2.6).toFixed(2)}s"></i>`).join("")
      , Ot = e => `/img/frames/${e}`;
    function $s(e, t=!1) {
        if (!Ue[e])
            return "";
        const a = o => `<img class="bgf-img" src="${Ot((t ? "s/" : "") + o + ".webp")}" alt="">`
          , n = o => `style="--m:url(${Ot("m-" + o + ".png")})"`;
        let s = "";
        return e === "xmas" ? s = a("xmas") + Mt([[305, 128], [151, 177], [391, 256], [145, 330], [348, 88], [86, 274]], "bgf-bulb") : e === "ice" ? s = a("ice") + `<span class="bgf-shine" ${n("ice-shine")}></span><i class="bgf-flake" style="left:${Te(256)};top:${Te(410)}"></i>` + Mt([[352, 48], [402, 96], [318, 68], [98, 316], [138, 310], [66, 372], [256, 106], [94, 254], [420, 252]], "bgf-sp bgf-ice-sp") : e === "toxic" ? s = a("toxic") + `<span class="bgf-tint bgf-slime" ${n("toxic-slime")}></span><img class="bgf-face" src="${Ot("toxic-face.webp")}" alt="" style="${Ba([188, 22, 302, 118])}"><i class="bgf-rad" style="left:${Te(256)};top:${Te(406)}"></i><span class="bgf-tube" style="${Ba([66, 196, 104, 270])}"></span>` : e === "cosmic" ? s = a("cosmic") + `<span class="bgf-tint bgf-nebula" ${n("cosmic-ring")}></span><i class="bgf-gstar" style="left:${Te(140)};top:${Te(126)}"></i><span class="bgf-orbit" style="left:${Te(362)};top:${Te(360)}"><i><b></b></i></span>` + Mt([[286, 92], [380, 132], [95, 245], [432, 245], [140, 385], [270, 388], [275, 430], [186, 92], [157, 333]], "bgf-sp bgf-star-sp") + Mt([[395, 180], [410, 275], [118, 205]], "bgf-sp bgf-blue-sp") : e === "demon" ? s = a("demon") + `<span class="bgf-tint bgf-lava" ${n("demon-lava")}></span>` + Mt([[256, 88], [256, 400]], "bgf-gem") : s = '<span class="bgf-aura"></span>' + a("royal-base") + `<img class="bgf-wl" src="${Ot("royal-wing-l.webp")}" alt="" style="${Ba([29, 141, 130, 350])}"><img class="bgf-wr" src="${Ot("royal-wing-r.webp")}" alt="" style="${Ba([383, 141, 488, 350])}"><span class="bgf-shine bgf-gold" ${n("royal-gold")}></span>` + Mt([[258, 76], [192, 93], [325, 94], [262, 408], [152, 155], [365, 155], [140, 350], [375, 350]], "bgf-sp bgf-em-sp"),
        `<span class="bgf bgf-${e}" data-fx="${e}"><span class="bgf-fx">${s}</span><span class="bgf-parts"></span></span>`
    }
    const ys = (e, t) => `<div class="bgf-box"><div class="bgf-ava">${t}</div>${e ? $s(e) : ""}</div>`
      , ws = () => f.avatarSrc ? `<img src="${b(f.avatarSrc)}" alt="" referrerpolicy="no-referrer">` : b((f.me?.firstName || f.me?.username || "?").slice(0, 1).toUpperCase());
    function Ca(e, t) {
        if (!e || (e.querySelector(":scope > .bgf-over")?.remove(),
        e.classList.toggle("has-frame", !!Ue[t]),
        !Ue[t]))
            return;
        const a = document.createElement("span");
        a.className = "bgf-over",
        a.innerHTML = $s(t, !0),
        e.appendChild(a)
    }
    const Aa = new Set
      , ri = "IntersectionObserver" in window ? new IntersectionObserver(e => e.forEach(t => t.isIntersecting ? Aa.add(t.target) : Aa.delete(t.target))) : null;
    function li(e) {
        for (const t of e.querySelectorAll(".bgf")) {
            if (t.dataset.w)
                continue;
            t.dataset.w = "1",
            !ie && ri && ri.observe(t);
            const a = t.querySelector(".bgf-orbit");
            a && requestAnimationFrame( () => a.style.setProperty("--orb", Math.max(5, t.offsetWidth * .13) + "px"))
        }
    }
    function Ft(e, t, a, n, s={}) {
        const o = e.querySelector(".bgf-parts");
        if (!o || o.childElementCount > 24)
            return;
        const i = document.createElement("i");
        i.className = "bgf-pt " + t,
        i.style.left = a + "%",
        i.style.top = n + "%";
        for (const [r,d] of Object.entries(s))
            i.style.setProperty(r, d);
        i.addEventListener("animationend", () => i.remove(), {
            once: !0
        }),
        o.appendChild(i)
    }
    const ks = (e, t=0, a=360) => {
        const n = (t + Math.random() * (a - t)) * Math.PI / 180;
        return [50 + Math.cos(n) * e, 50 + Math.sin(n) * e]
    }
      , di = [[62, 312], [150, 446], [338, 450], [172, 186], [430, 182], [300, 128]]
      , Dc = {
        ice: [520, e => Ft(e, "frost", 18 + Math.random() * 64, 6 + Math.random() * 30, {
            "--dx": Math.random() * 20 - 10 + "px"
        })],
        toxic: [700, e => {
            const [t,a] = di[Math.random() * di.length | 0];
            Ft(e, "drip", t / 512 * 100, a / 512 * 100)
        }
        ],
        cosmic: [380, e => {
            const [t,a] = ks(31 + Math.random() * 6);
            Ft(e, "twk", t, a, {
                color: Math.random() < .5 ? "#f4ddff" : "#9fe0ff"
            })
        }
        ],
        demon: [170, e => {
            const [t,a] = ks(33 + Math.random() * 5, -20, 200);
            Ft(e, "ember", t, a, {
                "--dx": Math.random() * 30 - 15 + "px",
                "--dy": 40 + Math.random() * 50 + "px"
            })
        }
        ],
        royal: [260, e => {
            const [t,a] = ks(30 + Math.random() * 14);
            Ft(e, "mote", t, a, {
                "--dx": Math.random() * 16 - 8 + "px",
                "--dy": 30 + Math.random() * 40 + "px"
            })
        }
        ]
    };
    if (!ie)
        for (const [e,[t,a]] of Object.entries(Dc))
            setInterval( () => {
                if (!document.hidden)
                    for (const n of Aa) {
                        if (!n.isConnected) {
                            Aa.delete(n);
                            continue
                        }
                        n.dataset.fx === e && n.offsetWidth > 90 && a(n)
                    }
            }
            , t);
    let xs = !1
      , ui = 0;
    async function Ms(e=!1) {
        if (f.cfg?.frames?.on)
            try {
                const a = ((await _("/api/frames/check", {
                    method: "POST",
                    body: {
                        force: e
                    }
                })).fresh || []).filter(o => Ue[o]);
                if (!a.length || xs)
                    return;
                const n = Object.keys(Ue)
                  , s = a.reduce( (o, i) => n.indexOf(i) > n.indexOf(o) ? i : o);
                xs = !0,
                Ts(s, () => {
                    xs = !1
                }
                , "", a.length - 1)
            } catch {}
    }
    const Gc = () => {
        clearTimeout(ui),
        ui = setTimeout( () => Ms(), 2500)
    }
      , Rc = {
        common: {
            color: "#c9d3ce",
            burst: 10,
            rays: !1,
            flash: .25,
            waves: 1
        },
        rare: {
            color: "#4ab3ff",
            burst: 16,
            rays: !1,
            flash: .35,
            waves: 1
        },
        epic: {
            color: "#b06cff",
            burst: 24,
            rays: !0,
            flash: .45,
            waves: 2
        },
        legendary: {
            color: "#f2b33d",
            burst: 32,
            rays: !0,
            flash: .6,
            waves: 2,
            charge: !0,
            shake: !0,
            rain: 40
        },
        mythic: {
            color: "#ff4f5e",
            burst: 44,
            rays: !0,
            flash: .8,
            waves: 2,
            charge: !0,
            shake: !0,
            rain: 90,
            multi: ["#ffd36b", "#ff4f5e", "#fff3c4", "#5ff0a6"]
        }
    };
    function Ts(e, t= () => {}
    , a="", n=0) {
        const s = Ue[e]
          , o = Rc[s.rar]
          , i = o.multi || [o.color, "#ffffff", o.color]
          , r = N(`<div class="fu" role="dialog" aria-modal="true" aria-label="Новая рамка">
      <div class="fu-back"></div>
      <div class="fu-box r-${s.rar}">
        <div class="fu-scene">
          ${o.rays ? '<div class="fu-rays"></div>' : ""}<div class="fu-glow"></div>
          <span class="fu-wave"></span>${o.waves > 1 ? '<span class="fu-wave w2"></span>' : ""}
          <div class="fu-frame">${ys(e, ws())}</div>
          <div class="fu-burst">${Array.from({
            length: o.burst
        }, (v, h) => {
            const $ = h / o.burst * Math.PI * 2 + Math.random() * .3
              , M = 110 + Math.random() * 90;
            return `<i style="--x:${Math.cos($) * M}px;--y:${Math.sin($) * M}px;--r:${Math.random() * 540 - 270}deg;--c:${i[h % i.length]};width:${5 + Math.random() * 6}px;height:${5 + Math.random() * 8}px"></i>`
        }
        ).join("")}</div>
        </div>
        <div class="fu-text"><p class="fu-label">Новая рамка!</p><h3 class="fu-name">${b(s.name)}</h3><span class="lk-chip">${ci[s.rar]} ${oi[s.rar]}</span>${a ? `<p class="fu-how">${b(a)}</p>` : ""}${n > 0 ? `<p class="fu-how">и ещё ${n} ${re(n, "рамка", "рамки", "рамок")} — смотри во «Внешнем виде»</p>` : ""}</div>
        <div class="fu-btns"><button class="fu-wear">Надеть</button><button class="fu-later">Позже</button></div>
      </div>
      <div class="fu-flash"></div>
    </div>`);
        document.body.appendChild(r),
        li(r);
        const d = c(".fu-box", r)
          , l = [];
        let u = null;
        const m = () => {
            l.forEach(clearTimeout),
            r.remove(),
            u?.remove(),
            t()
        }
        ;
        if (c(".fu-back", r).onclick = m,
        c(".fu-later", r).onclick = m,
        c(".fu-wear", r).onclick = async () => {
            m(),
            await Ls(e)
        }
        ,
        ie) {
            d.classList.add("pop", "text");
            return
        }
        const g = o.charge ? 900 : 150;
        d.classList.add(o.charge ? "charge" : "go"),
        l.push(setTimeout( () => {
            d.classList.remove("charge", "go"),
            d.classList.add("pop");
            const v = c(".fu-flash", r);
            v.style.setProperty("--fl", o.flash),
            v.classList.add("on"),
            o.shake && d.classList.add("shake"),
            j(o.shake ? "heavy" : "success"),
            Y.chime?.(o.charge ? 1.4 : 1),
            o.rain && (u = N(`<div class="fu-rain">${Array.from({
                length: o.rain
            }, (h, $) => `<i style="left:${Math.random() * 100}%;--c:${i[$ % i.length]};--dx:${Math.random() * 120 - 60}px;--r:${Math.random() * 900 - 450}deg;--t:${2 + Math.random() * 1.8}s;animation-delay:${Math.random() * .8}s"></i>`).join("")}</div>`),
            document.body.appendChild(u),
            l.push(setTimeout( () => u?.remove(), 4200)))
        }
        , g)),
        l.push(setTimeout( () => d.classList.add("text"), g + 350))
    }
    async function Ls(e) {
        try {
            const t = await _("/api/frames/wear", {
                method: "POST",
                body: {
                    id: e
                }
            });
            f.me && (f.me.frame = t.worn);
            for (const a of ["#avatar", "#menuAva", "#bigAva"])
                Ca(c(a), t.worn);
            I(t.worn ? `Рамка «${Ue[t.worn].name}» надета` : "Рамка снята"),
            location.hash.startsWith("#/looks") && Ss()
        } catch (t) {
            z(t)
        }
    }
    async function Ss() {
        const e = f.render;
        q.querySelector(".lk") || (q.innerHTML = '<div class="skeleton" style="height:420px"></div>');
        let t;
        try {
            t = await _("/api/frames")
        } catch (r) {
            return z(r)
        }
        if (K(e))
            return;
        const a = t.progress || {}
          , n = (r, d) => `<div class="lk-prog"><i style="width:${Math.min(100, r / d * 100).toFixed(1)}%"></i></div>`
          , s = r => r === "ice" ? n(a.paid || 0, 50) : r === "demon" ? n(Math.max((a.bets30 || 0) / 3e4, (a.paid || 0) / 300), 1) : r === "royal" ? n(a.turnover || 0, 15e4) : ""
          , o = r => r === "ice" ? `Открыто ${p(a.paid || 0)} из 50` : r === "demon" ? `За 30 дней ${p(a.bets30 || 0)} из 30 000 BG · кейсов ${p(a.paid || 0)} из 300` : r === "royal" ? `Оборот ${p(a.turnover || 0)} из 150 000 BG` : ""
          , i = t.worn;
        q.innerHTML = `<div class="lk">
      <div class="lk-head">
        <div class="lk-me">${ys(i, ws())}</div>
        <div><b>Внешний вид</b><span>${i ? `Надета: ${b(Ue[i].name)}` : "Рамка не надета"} · рамок ${t.frames.filter(r => r.owned).length} из ${t.frames.length}</span>
        ${t.mode === "staff" ? '<span class="lk-staff">🔒 Видно только тебе и тестерам — игрокам рамки не показываются</span>' : ""}</div>
      </div>
      <div class="lk-list">${t.frames.map(r => `
        <article class="lk-card r-${r.rar}${r.owned ? "" : " locked"}${i === r.id ? " on" : ""}">
          ${ys(r.id, ws())}
          <div>
            <span class="lk-chip">${ci[r.rar]} ${oi[r.rar]}</span>
            <h3>${b(r.name)}${r.owned ? "" : " 🔒"}</h3>
            <p>${b(r.how)}${!r.owned && o(r.id) ? `<br><small>${o(r.id)}</small>` : ""}</p>
            ${r.owned ? "" : s(r.id)}
            <div class="lk-btns">
              ${r.owned ? i === r.id ? '<button class="lk-off" data-off="1">Снять</button>' : `<button class="lk-wear" data-wear="${r.id}">Надеть</button>` : ""}
              ${r.owned ? `<button data-show="${r.id}">Анимация получения</button>` : ""}
              ${r.buy ? `<button data-buy="${r.id}">Купить за ${p(r.buy)} ❄${t.flakes != null ? ` (у тебя ${p(t.flakes)})` : ""}</button>` : ""}
            </div>
          </div>
        </article>`).join("")}</div>
    </div>`,
        li(q),
        q.querySelector(".lk-list").onclick = async r => {
            const d = r.target.closest("button");
            if (d) {
                if (ue(),
                d.dataset.wear)
                    return Ls(d.dataset.wear);
                if (d.dataset.off)
                    return Ls(null);
                if (d.dataset.show)
                    return Ts(d.dataset.show, () => {}
                    , t.frames.find(l => l.id === d.dataset.show)?.how || "");
                if (d.dataset.buy) {
                    d.disabled = !0;
                    try {
                        await _("/api/frames/buy", {
                            method: "POST",
                            body: {
                                id: d.dataset.buy,
                                key: he()
                            }
                        }),
                        Ts(d.dataset.buy, () => Ss(), t.frames.find(l => l.id === d.dataset.buy)?.how || "")
                    } catch (l) {
                        z(l),
                        d.disabled = !1
                    }
                }
            }
        }
        ,
        Ms(!0)
    }
    async function mi() {
        const e = f.render;
        D.busy = !1,
        q.innerHTML = '<div class="skeleton" style="height:560px"></div>';
        try {
            D.info = await _("/api/mines")
        } catch (t) {
            if (t.status === 404) {
                q.innerHTML = '<div class="empty">Мины скоро откроются</div>';
                return
            }
            return z(t)
        }
        K(e) || (D.game = D.info.game,
        D.game ? D.mines = D.game.mines : D.mines = Math.min(24, Math.max(Ha(), D.mines)),
        q.innerHTML = `
      <div class="mn">
        <div class="mn-head"><h1>💣 Мины</h1>${D.info.mode === "staff" ? '<span class="mn-staff" title="Игрокам пока не видно">🔒 только для своих</span>' : ""}</div>
        <p class="mn-sub">Открывай кристаллы и забирай выигрыш до того, как попадёшь на мину</p>
        <div class="mn-wrap">
          <section class="mn-board" id="mnBoard"><div class="mn-grid" id="mnGrid"></div><div class="mn-toast hidden" id="mnToast"></div></section>
          <aside class="mn-side">
            <div class="mn-strip" id="mnStrip"></div>
            <div class="mn-panel" id="mnPanel"></div>
            <div class="mn-hist" id="mnHist"></div>
          </aside>
        </div>
      </div>`,
        c("#mnGrid").innerHTML = Array.from({
            length: 25
        }, (t, a) => `<button class="mn-c" data-c="${a}" aria-label="Клетка ${a + 1}"></button>`).join(""),
        c("#mnGrid").onclick = t => {
            const a = t.target.closest(".mn-c");
            a && gi(Number(a.dataset.c))
        }
        ,
        Ne())
    }
    const Ha = () => Number(D.info?.minMines) || 1
      , pi = '<svg class="mn-gemi" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="url(#mnG)"/><path d="M2 9h20M8.5 3 6.6 9 12 21 17.4 9 15.5 3" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".8"/><defs><linearGradient id="mnG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9fbff"/><stop offset=".45" stop-color="#7fd8ff"/><stop offset="1" stop-color="#2f7fd6"/></linearGradient></defs></svg>'
      , fi = '<img class="mn-noob" src="/img/mines/noob.webp" alt="Мина">';
    function hi(e, t) {
        const a = c(`#mnGrid .mn-c[data-c="${e}"]`);
        if (!a || ie)
            return;
        const n = document.createElement("span");
        n.className = "mn-shards" + (t ? " bad" : ""),
        n.innerHTML = Array.from({
            length: 8
        }, (s, o) => {
            const i = o / 8 * Math.PI * 2 + Math.random() * .5
              , r = 26 + Math.random() * 22;
            return `<i style="--x:${Math.cos(i) * r}px;--y:${Math.sin(i) * r}px;--r:${Math.random() * 360}deg"></i>`
        }
        ).join(""),
        a.appendChild(n),
        setTimeout( () => n.remove(), 700)
    }
    const Ic = () => D.game ? D.game.mults : D.info.table[D.mines];
    function Ne(e) {
        const t = D.game
          , a = t?.status === "active";
        G("#mnGrid .mn-c").forEach( (u, m) => {
            let g = "mn-c"
              , v = "";
            if (t) {
                const h = t.opened.includes(m)
                  , $ = t.bombs?.includes(m);
                if (h) {
                    g += " gem";
                    const M = (t.seq || []).indexOf(m)
                      , k = t.prizes && M >= 0 ? t.prizes[M] : null;
                    v = k ? `<img class="mn-pz" src="${ne(k.image)}" alt="${b(k.name)}"><em>${p(k.price)}</em>` : pi,
                    k && (g += " has-pz")
                } else
                    t.status === "lost" && t.hit === m ? (g += " bomb",
                    v = fi) : !a && $ ? (g += " ghost-bomb",
                    v = fi) : a || (g += " ghost-gem",
                    v = pi);
                e === m && (g += " pop")
            }
            u.className = g,
            u.dataset.v !== g + v && (u.innerHTML = v,
            u.dataset.v = g + v),
            u.disabled = !a || D.busy || t.opened.includes(m)
        }
        );
        const s = Ic() || []
          , o = t ? t.found : 0
          , i = t?.prizes;
        c("#mnStrip").innerHTML = s.map( (u, m) => {
            const g = m + 1 < o ? "done" : m + 1 === o ? "now" : ""
              , v = i?.[m];
            return v ? `<span class="pz ${g}" title="${b(v.name)} · ${p(v.price)} BG"><img src="${ne(v.image)}" alt="" loading="lazy"><em>${p(v.price)}</em><small>${rt(u)}</small></span>` : `<span class="${g}">${rt(u)}</span>`
        }
        ).join("");
        const r = c("#mnStrip .now");
        r && (c("#mnStrip").scrollLeft = r.offsetLeft - 60);
        const d = c("#mnPanel");
        if (a)
            d.innerHTML = `
        <div class="mn-lbl">Ставка: ${p(t.bet)} BG${t.kind === "items" ? " брейнротами" : ""} · ${t.mines} ${re(t.mines, "мина", "мины", "мин")}</div>
        ${( () => {
                const u = i?.[o - 1]
                  , m = i?.[o];
                return `<button class="mn-go cash" id="mnCash" ${o < 1 || D.busy ? "disabled" : ""}>${o < 1 ? "Открой первый кристалл" : u ? `Забрать ${b(u.name)}` : `Забрать ${p(t.cashout)} BG`}<small>${o < 1 ? m ? `первый даст ${b(m.name)} · ${p(m.price)} BG` : `первый даст ${rt(t.next)}` : u ? `${p(u.price)} BG${u.change > 0 ? ` + ${p(u.change)} BG сдачи` : ""} · ${rt(t.mult)}` : `${rt(t.mult)}${t.next ? ` · следующий ${rt(t.next)}` : ""}`}</small></button>`
            }
            )()}
        <button class="mn-rand" id="mnRand" ${D.busy ? "disabled" : ""}>🎲 Случайная клетка</button>
        <div class="mn-info"><span>Осталось: ${25 - t.mines - o} 💎 и ${t.mines} 💣</span>${t.nextChance != null ? `<span>Шанс следующего: ${String(t.nextChance).replace(".", ",")}%</span>` : ""}</div>`,
            c("#mnCash").onclick = jc,
            c("#mnRand").onclick = () => {
                const u = Array.from({
                    length: 25
                }, (m, g) => g).filter(m => !t.opened.includes(m));
                gi(u[Math.floor(Math.random() * u.length)])
            }
            ;
        else {
            const u = t && t.status !== "active" ? t : null;
            d.innerHTML = `
        <div class="mn-row"><span class="mn-lbl">Мин на поле</span><div class="mn-step"><button id="mnMinus" aria-label="Меньше мин">−</button><b id="mnM">${D.mines}</b><button id="mnPlus" aria-label="Больше мин">+</button></div></div>
        <div class="mn-chips" id="mnChips">${[...new Set([Ha(), 3, 5, 10, 24])].filter(g => g >= Ha()).map(g => `<button data-m="${g}" class="${g === D.mines ? "on" : ""}">${g}</button>`).join("")}</div>
        <div class="mn-seg" id="mnSeg"><button data-mode="bg" class="${D.mode === "bg" ? "on" : ""}">BG</button><button data-mode="items" class="${D.mode === "items" ? "on" : ""}">Брейнроты</button></div>
        <div id="mnBetBox"></div>
        <button class="mn-go" id="mnGo"></button>
        <div class="mn-info"><span>Отдача ${String(D.info.rtp).replace(".", ",")}%</span><span>${D.info.maxX ? `Макс. ×${p(D.info.maxX)} · ` : ""}${D.info.maxWin ? `до ${p(D.info.maxWin)} BG` : ""}</span></div>`;
            const m = g => {
                D.mines = Math.min(24, Math.max(Ha(), g));
                try {
                    localStorage.setItem("bg_mn_m", String(D.mines))
                } catch {}
                D.game && D.game.status !== "active" && (D.game = null),
                Ne(),
                j("light")
            }
            ;
            c("#mnMinus").onclick = () => m(D.mines - 1),
            c("#mnPlus").onclick = () => m(D.mines + 1),
            c("#mnChips").onclick = g => {
                const v = g.target.closest("[data-m]");
                v && m(Number(v.dataset.m))
            }
            ,
            c("#mnSeg").onclick = g => {
                const v = g.target.closest("[data-mode]");
                v && (D.mode = v.dataset.mode,
                Ne())
            }
            ,
            qc()
        }
        const l = D.info.history || [];
        c("#mnHist").innerHTML = l.length ? `<div class="mn-hist-h">Последние игры</div>${l.map(u => `<div class="mn-h ${u.status}"><span>${u.mines} 💣 · ${u.found} 💎</span><span>${p(u.bet)} BG${u.kind === "items" ? " 🧸" : ""}</span><b>${u.status === "won" ? "+" + p(u.payout) : "−" + p(u.bet)}</b></div>`).join("")}` : ""
    }
    async function qc() {
        const e = c("#mnBetBox");
        if (!e)
            return;
        const t = c("#mnGo");
        if (D.mode === "bg") {
            e.innerHTML = `<label class="mn-bet"><i class="coin-i">${pe}</i><input id="mnBet" inputmode="decimal" autocomplete="off" value="${D.bet}"><button data-k="half">½</button><button data-k="x2">×2</button><button data-k="max">Макс</button></label><div class="mn-lim muted">от ${p(D.info.min)} до ${p(D.info.max)} BG</div>`;
            const a = c("#mnBet")
              , n = () => {
                D.bet = Math.round(Number(String(a.value).replace(",", ".")) * 100) / 100 || 0;
                try {
                    localStorage.setItem("bg_mn_bet", String(D.bet))
                } catch {}
                t.innerHTML = `Играть<small>ставка ${p(D.bet)} BG</small>`
            }
            ;
            a.oninput = n,
            e.querySelector(".mn-bet").onclick = s => {
                const o = s.target.closest("[data-k]");
                if (!o)
                    return;
                s.preventDefault();
                const i = f.me?.balance || 0
                  , r = o.dataset.k === "half" ? D.bet / 2 : o.dataset.k === "x2" ? D.bet * 2 : Math.min(D.info.max, i);
                a.value = String(Math.max(D.info.min, Math.floor(r * 100) / 100)),
                n()
            }
            ,
            n()
        } else {
            if (e.innerHTML = '<div class="mn-pets"><div class="skeleton" style="height:120px;grid-column:1/-1"></div></div>',
            t.innerHTML = "Играть<small>выбери брейнротов</small>",
            !D.inv)
                try {
                    D.inv = (await _("/api/inventory")).filter(n => n.status === "owned" && !n.test && !n.item.coins)
                } catch (n) {
                    e.innerHTML = `<div class="muted">${b(n.message)}</div>`;
                    return
                }
            if (D.mode !== "items" || !c("#mnBetBox"))
                return;
            D.sel = D.sel.filter(n => D.inv.some(s => s.id === n));
            const a = () => {
                const n = D.inv.filter(s => D.sel.includes(s.id)).reduce( (s, o) => s + Number(o.item.price), 0);
                c("#mnBetBox").innerHTML = D.inv.length ? `<div class="mn-pets">${[...D.inv].sort( (s, o) => o.item.price - s.item.price).slice(0, 60).map(s => `<button class="mn-pet ${D.sel.includes(s.id) ? "on" : ""}" data-id="${s.id}"><img src="${ne(s.item.image)}" alt="" loading="lazy"><small>${b(s.item.name)}</small><em>${p(s.item.price)} BG</em></button>`).join("")}</div>
             <div class="mn-sum"><span>Выбрано ${D.sel.length} из ${D.info.maxItems}</span><span>Ставка: <b>${p(n)} BG</b></span></div>
             <div class="mn-lim muted">Выигрыш — брейнротом на сумму выигрыша (+ сдача в BG). Какой брейнрот на каком кристалле — увидишь на полосе после старта.</div>` : '<div class="muted mn-empty">Инвентарь пуст — поставь BG или открой кейс</div>',
                t.innerHTML = D.sel.length ? `Играть<small>ставка ${p(n)} BG брейнротами</small>` : "Играть<small>выбери брейнротов</small>",
                c("#mnBetBox .mn-pets")?.addEventListener("click", s => {
                    const o = s.target.closest(".mn-pet");
                    if (!o)
                        return;
                    const i = Number(o.dataset.id);
                    if (D.sel.includes(i))
                        D.sel = D.sel.filter(r => r !== i);
                    else if (D.sel.length < D.info.maxItems)
                        D.sel.push(i);
                    else
                        return I(`Не больше ${D.info.maxItems} брейнротов`, !0);
                    j("light"),
                    a()
                }
                )
            }
            ;
            a()
        }
        t.onclick = Nc
    }
    async function Nc() {
        if (D.busy)
            return;
        const e = {
            mines: D.mines,
            key: he()
        };
        if (D.mode === "items") {
            if (!D.sel.length)
                return I("Выбери брейнротов для ставки", !0);
            e.ids = D.sel
        } else
            e.bet = D.bet;
        D.busy = !0;
        try {
            const t = await _("/api/mines/start", {
                method: "POST",
                body: e
            });
            D.game = t.game,
            de(t.balance),
            D.mode === "items" && (D.inv = null,
            D.sel = []),
            Y.clack?.(),
            j("success")
        } catch (t) {
            I(t.message, !0)
        }
        D.busy = !1,
        Ea(null),
        Ne()
    }
    async function gi(e) {
        const t = D.game;
        if (!(!t || t.status !== "active" || D.busy || t.opened.includes(e))) {
            D.busy = !0,
            G("#mnGrid .mn-c").forEach(a => a.disabled = !0),
            c(`#mnGrid .mn-c[data-c="${e}"]`)?.classList.add("wait");
            try {
                const a = await _("/api/mines/pick", {
                    method: "POST",
                    body: {
                        gameId: t.id,
                        cell: e,
                        found: t.found
                    }
                });
                if (D.game = a.game,
                de(a.balance),
                D.busy = !1,
                a.gem) {
                    try {
                        Y.chime?.(Math.min(1.3, (a.game.found - 1) * .11))
                    } catch {}
                    j("light"),
                    Ne(e),
                    hi(e),
                    a.game.status === "won" && bi(a.game, !0)
                } else {
                    try {
                        Y.upLose?.()
                    } catch {}
                    j("error"),
                    Ne(e),
                    hi(e, !0);
                    const n = c(".mn-board");
                    n?.classList.remove("boom"),
                    n?.offsetWidth,
                    n?.classList.add("boom"),
                    Ea(`<b>💥 Мина!</b><span>${a.game.kind === "items" ? "Брейнроты сгорели" : `−${p(a.game.bet)} BG`}</span>`, "bad"),
                    vi(a.game)
                }
            } catch (a) {
                if (D.busy = !1,
                I(a.message, !0),
                a.code === "stale" || a.code === "mines_done")
                    return mi();
                Ne()
            }
        }
    }
    async function jc() {
        const e = D.game;
        if (!(!e || D.busy || e.found < 1)) {
            D.busy = !0;
            try {
                const t = await _("/api/mines/cashout", {
                    method: "POST",
                    body: {
                        gameId: e.id
                    }
                });
                D.game = t.game,
                de(t.balance),
                D.busy = !1,
                Ne(),
                bi(t.game, !1)
            } catch (t) {
                D.busy = !1,
                I(t.message, !0),
                Ne()
            }
        }
    }
    function bi(e, t) {
        try {
            Y.upWin?.()
        } catch {}
        j("success"),
        e.prize ? Ea(`<img class="mn-prize" src="${He(e.prize.image)}" alt=""><b>${b(e.prize.name)}</b><span>${p(e.prize.price)} BG${e.prize.change > 0 ? ` + ${p(e.prize.change)} BG сдачи` : ""}${t ? " · забрано автоматически" : ""}</span>`, "good") : Ea(`<b>+${p(e.payout)} BG</b><span>${rt(e.mult)}${t ? " · забрано автоматически" : ""}</span>`, "good"),
        vi(e),
        Re().catch( () => {}
        )
    }
    function vi(e) {
        D.info.history = [{
            id: e.id,
            bet: e.bet,
            kind: e.kind,
            mines: e.mines,
            found: e.found,
            status: e.status,
            payout: e.payout || 0
        }, ...D.info.history || []].slice(0, 8),
        Ne()
    }
    function Ea(e, t) {
        const a = c("#mnToast");
        if (a) {
            if (clearTimeout(D.tt),
            !e) {
                a.classList.add("hidden");
                return
            }
            a.className = `mn-toast ${t || ""}`,
            a.innerHTML = e,
            D.tt = setTimeout( () => a.classList.add("hidden"), 2600)
        }
    }
    async function Bs() {
        const e = f.render;
        H.busy = !1,
        H.res = null,
        H.inv = null,
        q.innerHTML = '<div class="skeleton" style="height:520px"></div>';
        try {
            H.info = await _("/api/tower")
        } catch (a) {
            return z(a)
        }
        if (K(e))
            return;
        if (!H.info.enabled) {
            q.innerHTML = '<div class="empty">Гнездо Грифона скоро откроется</div>';
            return
        }
        H.game = H.info.game,
        H.game && (H.diff = H.game.diff),
        q.innerHTML = `
      <div class="tw-wrap">
        <section class="tw-stage" id="twStage">
          <div class="tw-wing l" aria-hidden="true"></div><div class="tw-wing r" aria-hidden="true"></div>
          <div class="tw-head">
            <div class="tw-title"><b>Гнездо Грифона</b><span>Найди золотое яйцо — поднимайся выше</span></div>
            <div class="tw-peak" id="twPeak"></div>
          </div>
          <div class="tw-tower" id="twTower"></div>
          <div class="tw-res hidden" id="twRes"></div>
        </section>
        <aside class="tw-panel">
          <div class="tw-seg" id="twSeg">${H.info.diffs.map(a => `<button data-d="${a.id}"><b>${b(a.name)}</b><small>${a.eggs} из ${a.nests}</small></button>`).join("")}</div>
          ${H.info.items ? `<div class="mn-seg tw-kind" id="twKind"><button data-k="bg">BG</button><button data-k="items">Брейнроты${H.info.itemsStaff ? " 🔒" : ""}</button></div>` : ""}
          <div id="twBgBox">
            <label class="tw-bet">
              <span class="tw-bet-l">Ставка</span>
              <span class="tw-bet-in"><i class="coin-i">${pe}</i><input id="twBet" inputmode="decimal" autocomplete="off"></span>
            </label>
            <div class="tw-chips" id="twChips"><button data-k="half">1/2</button><button data-k="x2">×2</button><button data-k="+10">+10</button><button data-k="+100">+100</button><button data-k="max">Макс</button></div>
          </div>
          <div id="twPetBox" class="hidden"></div>
          <div class="tw-lim muted" id="twLim"></div>
          <button class="btn tw-go" id="twGo"></button>
          <div class="tw-info" id="twInfo"></div>
          <div class="tw-hist-h">Твои башни</div>
          <div class="tw-hist" id="twHist"></div>
        </aside>
      </div>`;
        const t = c("#twBet");
        t.value = String(H.bet),
        t.oninput = () => {
            t.value = t.value.replace(",", ".").replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1").replace(/(\.\d{2})\d+/, "$1"),
            H.bet = Number(t.value) || 0,
            je()
        }
        ,
        c("#twChips").onclick = a => {
            const n = a.target.closest("button[data-k]");
            if (!n || Le())
                return;
            ue();
            const s = n.dataset.k
              , o = Fc();
            let i = H.bet || 0;
            s === "half" ? i = i / 2 : s === "x2" ? i = i * 2 : s === "max" ? i = o : i = i + Number(s),
            H.bet = Math.max(H.info.min, Math.min(o, Math.floor(i * 100) / 100)),
            t.value = String(H.bet),
            je()
        }
        ,
        c("#twSeg").onclick = a => {
            const n = a.target.closest("button[data-d]");
            !n || Le() || H.busy || (ue(),
            H.diff = n.dataset.d,
            H.res = null,
            H.game?.status !== "active" && (H.game = null),
            Tt())
        }
        ,
        H.info.items || (H.mode = "bg"),
        c("#twKind") && (c("#twKind").onclick = a => {
            const n = a.target.closest("button[data-k]");
            if (!(!n || Le() || H.busy || H.mode === n.dataset.k)) {
                ue(),
                H.mode = n.dataset.k;
                try {
                    localStorage.setItem("bg_tw_mode", H.mode)
                } catch {}
                yi()
            }
        }
        );
        try {
            H.info.items && localStorage.getItem("bg_tw_mode") === "items" && (H.mode = "items")
        } catch {}
        c("#twGo").onclick = Vc,
        c("#twTower").onclick = a => {
            const n = a.target.closest(".tw-row.cur .tw-nest");
            n && Uc(Number(n.dataset.n), n)
        }
        ,
        Tt(),
        yi()
    }
    const $i = () => (H.inv || []).filter(e => H.sel.includes(e.id)).reduce( (e, t) => e + Number(t.item.price), 0);
    async function yi() {
        if (H.mode === "items" && !H.inv) {
            const e = c("#twPetBox");
            e && (e.innerHTML = '<div class="mn-pets"><div class="skeleton" style="height:120px;grid-column:1/-1"></div></div>'),
            je();
            try {
                H.inv = (await _("/api/inventory")).filter(t => t.status === "owned" && !t.test && !t.item.coins)
            } catch (t) {
                e && (e.innerHTML = `<div class="muted">${b(t.message)}</div>`);
                return
            }
            H.sel = H.sel.filter(t => H.inv.some(a => a.id === t))
        }
        je()
    }
    function Oc() {
        const e = c("#twPetBox");
        if (!e || !H.inv)
            return;
        const t = Le();
        e.innerHTML = H.inv.length ? `<div class="mn-pets">${[...H.inv].sort( (n, s) => s.item.price - n.item.price).slice(0, 60).map(n => `<button class="mn-pet ${H.sel.includes(n.id) ? "on" : ""}" data-id="${n.id}" ${t ? "disabled" : ""}><img src="${ne(n.item.image)}" alt="" loading="lazy"><small>${b(n.item.name)}</small><em>${p(n.item.price)} BG</em></button>`).join("")}</div>
         <div class="mn-sum"><span>Выбрано ${H.sel.length} из ${H.info.maxItems || 5}</span><span>Ставка: <b>${p($i())} BG</b></span></div>` : '<div class="muted mn-empty">Инвентарь пуст — поставь BG или открой кейс</div>';
        const a = c(".mn-pets", e);
        a && (a.onclick = n => {
            const s = n.target.closest(".mn-pet");
            if (!s || Le() || H.busy)
                return;
            const o = Number(s.dataset.id)
              , i = H.info.maxItems || 5;
            if (H.sel.includes(o))
                H.sel = H.sel.filter(r => r !== o);
            else if (H.sel.length < i)
                H.sel.push(o);
            else
                return I(`Не больше ${i} брейнротов`, !0);
            j("light"),
            je()
        }
        )
    }
    const Le = () => H.game?.status === "active"
      , wi = e => e >= 1e3 ? String(Math.round(e)) : p(e)
      , Fc = () => Math.min(Sa()?.maxBet || 0, Math.floor((f.me?.balance || 0) * 100) / 100) || Sa()?.maxBet || 0;
    function Tt() {
        Wc(),
        je()
    }
    function Wc() {
        const e = c("#twTower");
        if (!e)
            return;
        const t = H.game
          , a = Sa()
          , n = t?.mults || a.mults
          , s = t?.shape || a.shape
          , o = t && t.status !== "active"
          , i = [];
        for (let d = H.info.floors; d >= 1; d--) {
            const l = d - 1
              , u = t?.status === "active" && t.floor === l
              , m = t && l < t.floor
              , g = t?.status === "lost" && t.floor === l
              , v = u ? "cur" : m ? "done" : g ? "lost" : o ? "over" : t ? "lock" : "idle"
              , h = s[l]
              , $ = t ? t.diff === a.id ? a.eggsBy[l] : h - 1 : a.eggsBy[l]
              , M = $ / h < a.eggs / a.nests
              , k = Array.from({
                length: h
            }, (w, L) => {
                const C = t && t.picks[l] === L && (m || g);
                let B = "";
                return C && (B = `<img class="tw-egg ${g ? "bad" : "gold"}" src="${g ? jt.bad : jt.egg}" alt="">`),
                `<button class="tw-nest${C ? " tw-pk" : ""}" data-n="${L}" ${u ? "" : 'tabindex="-1"'} aria-label="Гнездо ${L + 1}"><img class="tw-nimg" src="${jt.nest}" alt="">${B}</button>`
            }
            ).join("")
              , y = t?.prizes?.[l];
            i.push(`<div class="tw-row ${v}${M ? " hardf" : ""}" data-f="${d}"><span class="tw-m${y ? " tw-pz" : ""}"><small>${d}${M ? ` · <em>${$} из ${h}</em>` : ""}</small>${y ? `<img src="${ne(y.image)}" alt="" title="${b(y.name)} · ${p(y.price)} BG"><i>${p(y.price)}</i>` : `×${wi(n[l])}`}</span><div class="tw-nests n${h}">${k}</div></div>`)
        }
        e.innerHTML = i.join("") + `<img class="tw-masc" id="twMasc" src="${Lt("luck")}" alt="">`,
        c("#twPeak").innerHTML = `<span>Вершина · 1 из ${p(a.top)}</span><b>×${wi(n[n.length - 1])}</b>`,
        zc(),
        c("#twStage").classList.toggle("playing", !!t && t.status === "active")
    }
    function zc() {
        const e = c("#twMasc")
          , t = c("#twTower");
        if (!e || !t)
            return;
        const a = H.game
          , n = a ? a.status === "active" ? a.floor + 1 : a.status === "won" ? a.floor : a.floor + 1 : 1
          , s = c(`.tw-row[data-f="${Math.min(H.info.floors, Math.max(1, n))}"]`, t);
        s && (e.style.transform = `translate3d(0, ${s.offsetTop + s.offsetHeight / 2 - 26}px, 0)`,
        e.classList.toggle("gone", a?.status === "lost"),
        e.classList.toggle("top", a?.status === "won" && a.floor >= H.info.floors))
    }
    function je() {
        const e = c("#twGo");
        if (!e)
            return;
        const t = H.game
          , a = Sa();
        G("#twSeg button").forEach(d => {
            d.classList.toggle("on", d.dataset.d === a.id),
            d.disabled = Le()
        }
        );
        const n = c("#twBet");
        n.disabled = Le(),
        Le() && document.activeElement !== n && (n.value = String(t.bet)),
        G("#twChips button").forEach(d => d.disabled = Le());
        const s = H.mode === "items";
        G("#twKind button").forEach(d => {
            d.classList.toggle("on", d.dataset.k === H.mode),
            d.disabled = Le()
        }
        ),
        c("#twBgBox")?.classList.toggle("hidden", s),
        c("#twPetBox")?.classList.toggle("hidden", !s),
        s && Oc(),
        c("#twLim").innerHTML = `ставка от ${p(H.info.min)} до ${p(a.maxBet)} BG${s ? " · выигрыш — брейнротом (+ сдача в BG)" : ""}`;
        const o = c("#twInfo");
        if (e.classList.remove("cash", "wait"),
        Le()) {
            if (t.floor > 0) {
                e.classList.add("cash");
                const u = t.prizes?.[t.floor - 1];
                e.innerHTML = u ? `Забрать ${b(u.name)}${u.change > 0 ? ` <span class="price">+${pe}${p(u.change)}</span>` : ""}` : `Забрать <span class="price">${pe}${p(t.cashout)}</span>`,
                e.disabled = H.busy
            } else
                e.classList.add("wait"),
                e.textContent = "Выбери гнездо на 1-м этаже",
                e.disabled = !0;
            const d = t.next ? t.nextWin : null
              , l = t.prizes?.[t.floor];
            o.innerHTML = `<div><span>Ставка${t.kind === "items" ? " брейнротами" : ""}</span><b>${U(t.bet)}</b></div><div><span>Этаж</span><b>${t.floor} / ${H.info.floors}</b></div>${l ? `<div><span>Следующий: ${b(l.name)}</span><b>${U(l.price)}</b></div>` : d ? `<div><span>Следующий ×${p(t.next)}</span><b>${U(d)}</b></div>` : ""}`
        } else {
            const d = s ? $i() : H.bet || 0
              , l = u => Math.min(Math.floor(d * u * 100) / 100, H.info.maxWin || 1 / 0);
            e.textContent = s && !H.sel.length ? "Выбери брейнротов" : s && d > a.maxBet ? `Дороже макс. ставки (${p(a.maxBet)} BG)` : s && d < H.info.min ? `Ставка от ${p(H.info.min)} BG` : t ? "Играть ещё" : "Начать",
            e.disabled = H.busy || !(d >= H.info.min && d <= a.maxBet),
            o.innerHTML = `<div><span>1-й этаж ×${p(a.mults[0])}</span><b>${U(l(a.mults[0]))}</b></div><div><span>Вершина ×${p(a.mults[a.mults.length - 1])} · 1 из ${p(a.top)}</span><b>${U(l(a.mults[a.mults.length - 1]))}</b></div><div><span>Шанс пройти этаж</span><b>${Math.round(a.eggs / a.nests * 100)}%</b></div>`
        }
        const i = c("#twHist")
          , r = H.info.history || [];
        i.innerHTML = r.length ? r.map(d => `<div class="tw-h ${d.status}"><span>${b(H.info.diffs.find(l => l.id === d.diff)?.name || "")} · ${d.status === "won" ? `забрал на ${d.floor}-м` : `пусто на ${d.floor + 1}-м`}${d.kind === "items" ? " · брейнроты" : ""}</span><b>${d.status === "won" ? "+" + p(d.payout) : "−" + p(d.bet)}</b></div>`).join("") : '<div class="muted tw-h-empty">Пока пусто</div>'
    }
    function Cs(e, t) {
        const a = c("#twRes");
        a && (a.className = `tw-res ${e}`,
        a.innerHTML = t,
        a.offsetWidth,
        a.classList.add("show"),
        clearTimeout(H.resTimer),
        H.resTimer = setTimeout( () => a.classList.remove("show"), 4e3))
    }
    async function Vc() {
        if (H.busy)
            return;
        if (Le())
            return Qc();
        const e = f.render;
        H.busy = !0,
        je(),
        c("#twRes")?.classList.add("hidden");
        try {
            const t = H.mode === "items"
              , a = t ? {
                ids: H.sel,
                diff: H.diff,
                key: he()
            } : {
                bet: H.bet,
                diff: H.diff,
                key: he()
            }
              , n = await _("/api/tower/start", {
                method: "POST",
                body: a
            });
            if (K(e))
                return;
            de(n.balance),
            t && (H.inv = (H.inv || []).filter(s => !H.sel.includes(s.id)),
            H.sel = []),
            H.game = n.game,
            Y.clack(),
            j("success")
        } catch (t) {
            z(t)
        } finally {
            H.busy = !1
        }
        K(e) || Tt()
    }
    async function Uc(e, t) {
        const a = H.game;
        if (H.busy || !Le())
            return;
        const n = f.render;
        H.busy = !0,
        je(),
        t.classList.add("shake"),
        Y.tick?.(.8);
        const s = be(ie ? 0 : 420);
        let o;
        try {
            o = await _("/api/tower/pick", {
                method: "POST",
                body: {
                    gameId: a.id,
                    floor: a.floor,
                    nest: e
                }
            })
        } catch (r) {
            return H.busy = !1,
            t.classList.remove("shake"),
            K(n) ? void 0 : (z(r),
            Bs())
        }
        if (await s,
        K(n))
            return;
        t.classList.remove("shake"),
        t.insertAdjacentHTML("beforeend", `<img class="tw-egg ${o.egg ? "gold" : "bad"} pop" src="${o.egg ? jt.egg : jt.bad}" alt="">`),
        t.classList.add("tw-pk");
        const i = t.closest(".tw-row");
        o.egg ? (i.classList.add("ok"),
        Y.chime(Math.min(1, (a.floor + 1) / H.info.floors)),
        j("success")) : (i.classList.add("boom"),
        Y.upLose(),
        j("error")),
        await be(ie ? 0 : o.egg ? 380 : 650),
        !K(n) && (H.game = o.game,
        H.busy = !1,
        de(o.balance),
        Tt(),
        o.game.status === "lost" ? (Cs("lose", `<b>Пустое гнездо</b><span>Ставка ${p(o.game.bet)} BG сгорела на ${o.game.floor + 1}-м этаже</span>`),
        Mi(),
        xi(o.game.id)) : o.game.status === "won" && ki(o.game, !0))
    }
    async function Qc() {
        const e = H.game
          , t = f.render;
        H.busy = !0,
        je();
        try {
            const a = await _("/api/tower/cashout", {
                method: "POST",
                body: {
                    gameId: e.id
                }
            });
            if (K(t))
                return;
            H.game = a.game,
            de(a.balance),
            H.busy = !1,
            Tt(),
            ki(a.game, !1),
            xi(a.game.id)
        } catch (a) {
            if (H.busy = !1,
            K(t))
                return;
            z(a),
            Bs()
        }
    }
    function ki(e, t) {
        const a = e.mults[e.floor - 1]
          , n = e.maxWin && e.payout >= e.maxWin && e.floor < H.info.floors;
        e.prize ? Cs("win", `<img class="tw-prize" src="${He(e.prize.image)}" alt=""><b>${t && !n ? "Вершина! " : ""}${b(e.prize.name)}</b><span>${p(e.prize.price)} BG${e.prize.change > 0 ? ` + ${p(e.prize.change)} BG сдачи` : ""} · ${e.floor}-й этаж</span>`) : Cs("win", `<b>${t && !n ? "Вершина!" : "Забрал"} +${p(e.payout)} BG</b><span>${n ? "максимальный выигрыш за игру" : `×${p(a)} · ${e.floor}-й этаж`}</span>`),
        t && Y.gold?.(3),
        Y.upWin(),
        j("success"),
        Mi()
    }
    function xi(e) {
        clearTimeout(H.clearTimer),
        H.clearTimer = setTimeout( () => {
            !c("#twTower") || H.game?.id !== e || H.busy || Le() || (H.game = null,
            c("#twTower").classList.add("fresh"),
            Tt(),
            setTimeout( () => c("#twTower")?.classList.remove("fresh"), 400))
        }
        , 2200)
    }
    async function Mi() {
        try {
            const e = await _("/api/tower");
            if (!c("#twHist"))
                return;
            H.info.history = e.history,
            je()
        } catch {}
    }
    async function Yc() {
        const e = f.render
          , t = f.cfg.dice;
        if (ee.busy = !1,
        !t?.enabled) {
            q.innerHTML = '<div class="empty">Колор Дайс скоро вернётся</div>';
            return
        }
        const a = t.colors
          , n = (i, r, d="") => `<div class="cd-rule ${r > 0 ? "win" : "lose"} ${d}"><span class="cd-rule-k">${i}</span><b>${r > 0 ? "×" + p(r) : "проигрыш"}</b></div>`
          , s = [n("Не одного совпадения", 0), ...t.table.map(i => n(`${i.hits} из 4`, i.mult))].join("") + (t.rainbow ? n('<i class="cd-rbdot rbw"></i>БОНУС', t.rainbow.mult, "rb") : "") + '<p class="cd-rule-note">Выиграл — твой брейнрот остаётся и к нему добавляются такие же (×2 — ещё один, ×3 — ещё два…). Проиграл — сгорает.</p>';
        q.innerHTML = `
      <div class="cd-wrap">
        <aside class="cd-panel cd-rules">
          <div class="cd-panel-h">Правила</div>
          <div class="cd-rules-list">${s}</div>
        </aside>
        <div class="cd-center">
          <section class="cd-stage">
            <div class="cd-top">
              <div class="cd-dice" id="cdDice">${[0, 1, 2, 3].map(i => rs(a[(ee.color + i) % 6], "idle")).join("")}</div>
              <div class="cd-slot hidden" id="cdSlot"></div>
            </div>
            <div class="cd-result hidden" id="cdRes"></div>
          </section>
          <div class="cd-colors" id="cdColors">${a.map(i => `<button class="cd-color" data-c="${i.id}" style="--c:${b(i.hex)}" aria-label="${b(i.name)}"><i></i><span>${b(i.name)}</span></button>`).join("")}</div>
          <div class="up-ctrl cd-ctrl">${na()}</div>
          <button class="btn cd-go" id="cdGo" disabled>Крутить Колор Дайс</button>
          <p class="hint center cd-note">Выбери брейнрота и цвет, желаю удачи <img class="cd-luck" src="${Lt("luck")}" alt=""></p>
        </div>
        <aside class="cd-panel cd-histbox">
          <div class="cd-panel-h">Твои броски</div>
          <div id="cdHist" class="cd-hist"><div class="skeleton" style="height:60px"></div></div>
        </aside>
        <div class="cd-invbox">
          <div class="section-head"><h2>Выбери брейнрота</h2><span class="muted" id="cdSelN"></span></div>
          <div id="cdInv"><div class="skeleton" style="height:120px"></div></div>
        </div>
      </div>`;
        const o = () => G(".cd-color", q).forEach(i => i.classList.toggle("on", Number(i.dataset.c) === ee.color));
        o(),
        G(".cd-color", q).forEach(i => i.onclick = () => {
            ee.busy || (ee.color = Number(i.dataset.c),
            j("success"),
            o())
        }
        ),
        c("#cdGo").onclick = Xc,
        ia(q),
        Li(e),
        await Ti(e)
    }
    async function Ti(e) {
        try {
            ee.inv = (await _("/api/inventory")).filter(t => t.status === "owned" && !t.test && !t.item.coins)
        } catch (t) {
            return z(t)
        }
        e && K(e) || (ee.sel = ee.sel.filter(t => ee.inv.some(a => a.id === t)),
        Zc())
    }
    function Zc() {
        const e = f.cfg.dice
          , t = c("#cdInv");
        if (!t)
            return;
        const a = ee.inv.filter(s => ee.sel.includes(s.id)).reduce( (s, o) => s + o.item.price, 0)
          , n = ee.sel.length >= e.maxItems;
        t.innerHTML = ee.inv.length ? `<div class="items">${[...ee.inv].sort( (s, o) => o.item.price - s.item.price).map(s => {
            const o = ee.sel.includes(s.id)
              , i = !o && (n || a + s.item.price > e.max);
            return `<button class="item rar-${b(s.item.rarity)} ${o ? "sel" : ""} ${i ? "dim" : ""}" data-id="${s.id}">${_e(s.item)}${rn(s)}<img loading="lazy" decoding="async" src="${ne(s.item.image)}" alt=""><div class="n">${b(Me(s.item))}</div>${U(s.item.price)}</button>`
        }
        ).join("")}</div>` : '<div class="empty">У тебя пока нет брейнротов. Открой кейс или купи в апгрейдере — и возвращайся</div>',
        t.onclick = s => {
            const o = s.target.closest(".item[data-id]");
            if (!o || ee.busy)
                return;
            const i = Number(o.dataset.id);
            if (ee.sel.includes(i))
                ee.sel = ee.sel.filter(r => r !== i);
            else {
                const r = ee.inv.find(d => d.id === i);
                if (ee.sel.length >= e.maxItems)
                    return I(`Можно поставить до ${e.maxItems} брейнротов`, "err");
                if (a + r.item.price > e.max)
                    return I(`Ставка — до ${p(e.max)} BG вместе`, "err");
                ee.sel.push(i)
            }
            j("success"),
            Kc()
        }
        ,
        As()
    }
    function Kc() {
        const e = f.cfg.dice
          , t = c("#cdInv");
        if (!t)
            return;
        const a = ee.inv.filter(s => ee.sel.includes(s.id)).reduce( (s, o) => s + o.item.price, 0)
          , n = ee.sel.length >= e.maxItems;
        for (const s of t.querySelectorAll(".item[data-id]")) {
            const o = ee.inv.find(r => r.id === Number(s.dataset.id))
              , i = ee.sel.includes(o?.id);
            s.classList.toggle("sel", i),
            s.classList.toggle("dim", !i && (n || a + (o?.item.price || 0) > e.max))
        }
        As()
    }
    function As() {
        const e = f.cfg.dice
          , t = c("#cdSlot");
        if (!t)
            return;
        const a = ee.inv.filter(d => ee.sel.includes(d.id))
          , n = a.reduce( (d, l) => d + l.item.price, 0);
        t.classList.toggle("full", a.length > 0);
        const s = !t.classList.contains("hidden")
          , o = a.length > 0;
        t._an?.cancel(),
        o ? (t.innerHTML = `<div class="cd-slot-imgs">${a.map(d => `<img src="${ne(d.item.image)}" alt="">`).join("")}</div><div class="cd-slot-sum">${U(n)}</div>`,
        t.classList.remove("hidden"),
        !s && !ie && (t._an = t.animate([{
            opacity: 0,
            transform: "scale(.9)",
            maxHeight: "0px",
            minHeight: "0px",
            paddingTop: "0px",
            paddingBottom: "0px"
        }, {
            opacity: 1,
            transform: "none",
            maxHeight: "120px"
        }], {
            duration: 260,
            easing: "cubic-bezier(.2,.8,.2,1)"
        }))) : s && !ie ? (t._an = t.animate([{
            opacity: 1,
            maxHeight: `${t.offsetHeight}px`
        }, {
            opacity: 0,
            transform: "scale(.9)",
            maxHeight: "0px",
            minHeight: "0px",
            paddingTop: "0px",
            paddingBottom: "0px"
        }], {
            duration: 200,
            easing: "ease-in"
        }),
        t._an.onfinish = () => {
            t._an = null,
            ee.sel.length || (t.classList.add("hidden"),
            t.innerHTML = "")
        }
        ) : (t.classList.add("hidden"),
        t.innerHTML = ""),
        t.onclick = () => c("#cdInv")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
        const i = c("#cdSelN");
        i && (i.textContent = a.length ? `${a.length} из ${e.maxItems}` : `до ${e.maxItems} шт.`);
        const r = c("#cdGo");
        r && !ee.busy && (r.disabled = !a.length || n < e.min)
    }
    async function Li(e) {
        let t = [];
        try {
            t = await _("/api/dice/my")
        } catch {}
        if (e && K(e))
            return;
        const a = c("#cdHist");
        if (!a)
            return;
        const n = f.cfg.dice.colors;
        a.innerHTML = t.length ? t.map(s => {
            const o = s.dice.includes(ya)
              , i = s.net > 0
              , r = o ? '<i class="cd-rbdot rbw"></i>БОНУС' : `${s.hits} из 4`;
            return `<div class="cd-h2 ${o && i ? "rb" : i ? "win" : "lose"}"><span class="cd-hc" style="--c:${b(n[s.color].hex)}"></span><span class="cd-h2-k">${r}</span><span class="cd-h2-v">${i ? `×${p(s.mult)}` : "проигрыш"}</span></div>`
        }
        ).join("") : '<div class="empty">Здесь появятся твои броски</div>'
    }
    async function Xc() {
        if (ee.busy)
            return;
        const e = f.cfg.dice;
        if (!ee.sel.length)
            return I("Выбери брейнрота для ставки", "err");
        ee.busy = !0;
        const t = f.render
          , a = c("#cdGo");
        a.disabled = !0;
        const n = e.colors
          , s = c("#cdDice")
          , o = c("#cdRes");
        o.className = "cd-result",
        o.textContent = "Крутим…";
        const i = !!O.fast
          , r = i ? {
            step: 70,
            min: 350,
            gap: 110,
            slow: []
        } : {
            step: 130,
            min: 1300,
            gap: 450,
            slow: []
        };
        s.classList.toggle("fast", i),
        s.innerHTML = [0, 1, 2, 3].map( () => rs(n[0], "spin")).join("");
        const d = G(".cd-die", s)
          , l = d.map( (h, $) => $ * 2 % 6);
        let u = 0;
        const m = setInterval( () => {
            d.forEach( (h, $) => {
                h.classList.contains("spin") && (l[$] = (l[$] + 1 + (u + $) % 2) % 6,
                ls(h, (u + $ * 3) % 17 === 16 ? ya : l[$]))
            }
            ),
            u++,
            !i && u % 2 === 0 && Y.tick(.4)
        }
        , r.step);
        try {
            Y.whoosh()
        } catch {}
        let g;
        try {
            [g] = await Promise.all([_("/api/dice", {
                method: "POST",
                body: {
                    color: ee.color,
                    ids: ee.sel,
                    key: he()
                }
            }), be(r.min)])
        } catch (h) {
            return clearInterval(m),
            ee.busy = !1,
            K(t) || (s.innerHTML = [0, 1, 2, 3].map($ => rs(n[(ee.color + $) % 6], "idle")).join(""),
            As()),
            z(h)
        }
        if (K(t)) {
            clearInterval(m),
            ee.busy = !1;
            return
        }
        for (let h = 0; h < 4; h++) {
            const $ = d[h];
            if (K(t))
                break;
            $.classList.add("slowing");
            for (const k of r.slow) {
                $.classList.remove("spin"),
                l[h] = (l[h] + 1) % 6,
                ls($, l[h]);
                try {
                    Y.tick(.6)
                } catch {}
                await be(k)
            }
            $.classList.remove("spin", "slowing"),
            ls($, g.dice[h]);
            const M = g.rainbow ? g.dice[h] === ya : g.dice[h] === g.color;
            $.classList.add("land", M ? "hit" : "miss");
            try {
                Y.clack()
            } catch {}
            h < 3 && await be(r.gap)
        }
        if (clearInterval(m),
        K(t)) {
            ee.busy = !1;
            return
        }
        const v = g.wonIds?.length || 0;
        if (g.mult > 0) {
            o.className = `cd-result win ${g.rainbow ? "rb" : ""}`,
            o.innerHTML = `${g.rainbow ? "🌈 Разноцветный кубик" : `${g.hits} ${re(g.hits, "кубик", "кубика", "кубиков")} твоего цвета`} — <b>×${p(g.mult)}</b>! ${v ? `+${v} ${re(v, "брейнрот", "брейнрота", "брейнротов")} в инвентарь` : ""}`,
            j("success");
            try {
                Y.chime(g.rainbow ? 1 : .5)
            } catch {}
            I(`${g.rainbow ? "🌈 " : ""}×${p(g.mult)}! +${v} ${re(v, "брейнрот", "брейнрота", "брейнротов")} в инвентарь`)
        } else
            o.className = "cd-result lose",
            o.innerHTML = g.hits ? `${g.hits} ${re(g.hits, "кубик", "кубика", "кубиков")} твоего цвета — не повезло, брейнроты сгорели` : "Твоего цвета нет — не повезло, брейнроты сгорели",
            j("error"),
            ee.sel = [];
        ee.busy = !1,
        Li(t),
        await Ti(t)
    }
    const Jc = Array.from({
        length: 16
    }, (e, t) => `<b style="--x:${t * 37 % 100}%;--d:${(t * .53 % 3.2).toFixed(2)}s;--s:${3 + t % 3}px"></b>`).join("")
      , Si = () => p(f.cfg.mystery?.mult || 3)
      , Pa = '<div class="mys-pool-empty"><div class="section-head"><h2>Что может выпасть</h2></div><div class="empty">Выбери своего брейнрота — здесь появится всё, во что он может превратиться</div></div>';
    async function er(e) {
        const t = f.render
          , a = f.cfg.mystery || {
            enabled: !1
        };
        se.busy = !1,
        se.info = null;
        const n = Number(e.get("item"));
        if (se.sel = Number.isSafeInteger(n) && n > 0 ? n : se.sel,
        q.innerHTML = `
      <div class="mys-wrap">
      <div class="mys-mine"><div class="section-head"><h2>Твои брейнроты</h2></div>
      <div id="mysList"><div class="skeleton" style="height:120px"></div></div></div>
      <div class="mys-left">
      <div class="mys-slot" id="mysSlot"></div>
      <section class="mys-stage" id="mysStage">
        <div class="mys-rings" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="mys-sparks" aria-hidden="true">${Jc}</div>
        <div class="mys-core" id="mysCore"><div class="mys-q" aria-hidden="true">?</div><img class="mys-img hidden" id="mysImg" alt=""></div>
        <div class="mys-flash" aria-hidden="true"></div>
      </section>
      <div class="mys-capbox"><div class="mys-cap" id="mysCap"></div>
      <div class="mys-range" id="mysRange"></div>
      <div id="mysAfter"></div></div>
      <div class="up-ctrl">${na()}</div>
      <button class="btn mys-go" id="mysGo" disabled><span class="mys-go-q" aria-hidden="true">?</span> Мистери</button>
      <p class="hint center mys-about">Твой брейнрот превратится в случайного другого — стоимостью от ⅓ до ${Si()}× от своей. <button class="link-btn" id="mysHelp">Как это работает</button></p>
      </div>
      <div class="mys-right">
      <div id="mysPool">${Pa}</div>
      </div></div>`,
        ia(q),
        c("#mysHelp").onclick = tr,
        c("#mysGo").onclick = ar,
        !a.enabled) {
            c("#mysCap").innerHTML = "<b>Мистери скоро вернётся</b>",
            c("#mysList").innerHTML = "";
            return
        }
        try {
            se.inv = (await _("/api/inventory")).filter(s => s.status === "owned" && !s.test)
        } catch (s) {
            return z(s)
        }
        K(t) || (se.sel && !se.inv.some(s => s.id === se.sel) && (se.sel = null),
        Es(),
        await Ps(se.sel))
    }
    const Hs = e => {
        const t = f.cfg.mystery;
        return e >= t.minInput && e <= t.maxInput
    }
    ;
    function Es() {
        const e = c("#mysList");
        if (!e)
            return;
        if (!se.inv.length) {
            e.innerHTML = '<div class="empty">Пока нечего положить. Открой кейс, и брейнрот появится здесь<a class="btn" href="#/">К кейсам</a></div>';
            return
        }
        const t = [...se.inv].sort( (a, n) => Hs(n.item.price) - Hs(a.item.price) || n.item.price - a.item.price);
        e.innerHTML = `<div class="items">${t.map(a => {
            const n = Hs(a.item.price)
              , s = n ? "" : `<small class="mys-why">${a.item.price < f.cfg.mystery.minInput ? `дешевле ${p(f.cfg.mystery.minInput)} BG` : `дороже ${p(f.cfg.mystery.maxInput)} BG`}</small>`;
            return `<button class="item rar-${b(a.item.rarity)} ${se.sel === a.id ? "sel" : ""} ${n ? "" : "dim"}" data-id="${a.id}">${_e(a.item)}<img loading="lazy" src="${ne(a.item.image)}" alt=""><div class="n">${b(Me(a.item))}</div>${U(a.item.price)}${s}</button>`
        }
        ).join("")}</div>`,
        G(".item", e).forEach(a => a.onclick = () => {
            if (se.busy)
                return;
            const n = Number(a.dataset.id);
            ue(),
            Ps(se.sel === n ? null : n)
        }
        )
    }
    async function Ps(e) {
        se.sel = e || null,
        se.info = null,
        c("#mysAfter").innerHTML = "",
        c("#mysGo").innerHTML = '<span class="mys-go-q" aria-hidden="true">?</span> Мистери',
        c("#mysStage")?.classList.remove("revealed"),
        G("#mysList .item").forEach(s => s.classList.toggle("sel", Number(s.dataset.id) === se.sel));
        const t = se.inv.find(s => s.id === se.sel);
        Ci(t?.item || null);
        const a = c("#mysSlot");
        a && (a.innerHTML = t ? `<img src="${ne(t.item.image)}" alt=""><b>${xe(t.item)}</b>${U(t.item.price)}` : '<div class="t">Твой брейнрот</div><div class="t">выбери его в списке «Твои брейнроты»</div>'),
        c("#mysRange").innerHTML = "";
        const n = c("#mysPool");
        if (!t || !n.querySelector(".mys-pool") ? n.innerHTML = Pa : n.classList.add("loading"),
        c("#mysGo").disabled = !0,
        !t)
            return n.classList.remove("loading");
        try {
            const s = await _("/api/mystery/info", {
                method: "POST",
                body: {
                    id: t.id
                }
            });
            if (se.sel !== t.id)
                return;
            se.info = s,
            s.ok ? (c("#mysRange").innerHTML = `<span>Может выпасть</span> от ${U(s.min)} до ${U(s.max)}`,
            Bi(s.items),
            c("#mysGo").disabled = !1) : (c("#mysRange").innerHTML = `<span class="warn-t">${b(s.reason)}</span>`,
            c("#mysPool").innerHTML = Pa)
        } catch (s) {
            z(s)
        } finally {
            se.sel === t.id && c("#mysPool")?.classList.remove("loading")
        }
    }
    function Bi(e) {
        const t = c("#mysPool");
        if (!t)
            return;
        if (!e?.length) {
            t.innerHTML = "";
            return
        }
        const a = 6
          , n = s => {
            const o = s ? e : e.slice(0, a);
            t.innerHTML = `<div class="section-head"><h2>Что может выпасть</h2><span class="muted">${e.length} ${re(e.length, "брейнрот", "брейнрота", "брейнротов")}</span></div>
        <div class="items mys-pool">${o.map(r => En(r)).join("")}</div>
        ${e.length > a ? `<button class="btn ghost small" id="mysPoolMore" style="margin-top:8px">${s ? "Свернуть" : `Показать все ${e.length}`}</button>` : ""}`;
            const i = c("#mysPoolMore", t);
            i && (i.onclick = () => {
                ue(),
                n(!s)
            }
            )
        }
        ;
        n(!1)
    }
    function Ci(e, {result: t=!1}={}) {
        const a = c("#mysImg")
          , n = c("#mysCore");
        a && (n.className = `mys-core ${e ? "has" : ""} ${e ? "rar-" + b(e.rarity) : ""}`,
        e ? (a.src = ne(e.image),
        a.classList.remove("hidden"),
        c("#mysCap").innerHTML = `<b>${xe(e)}</b>${U(e.price)}`) : (a.classList.add("hidden"),
        a.removeAttribute("src"),
        c("#mysCap").innerHTML = '<span class="muted">Выбери своего брейнрота</span>'),
        t && n.classList.add("result"))
    }
    function tr() {
        const e = Si();
        ye("Как работает мистери", N(`
      <div class="mys-help">
        <p>1. Выбери одного своего брейнрота и нажми «Мистери».</p>
        <p>2. Он превратится в случайного другого брейнрота стоимостью <b>от ⅓ до ${e}×</b> от своей. Например, брейнрот за 150 BG может стать брейнротом от ${p(Math.round(150 / (f.cfg.mystery?.mult || 3)))} до ${p(Math.round(150 * (f.cfg.mystery?.mult || 3)))} BG.</p>
        <p>3. Какой выпадет — решает сервер в момент нажатия, анимация лишь показывает результат.</p>
        <p>Положить можно брейнрота стоимостью ${f.cfg.mystery?.floor ? `от ${p(f.cfg.mystery.floor)} ` : ""}${f.cfg.mystery?.cap ? `до ${p(f.cfg.mystery.cap)} BG` : "BG"}.</p>
      </div>`))
    }
    async function ar() {
        if (se.busy || !se.sel || !se.info?.ok)
            return;
        const e = O.fast
          , t = c("#mysStage")
          , a = c("#mysGo")
          , n = se.sel;
        se.busy = !0,
        a.disabled = !0,
        c("#mysAfter").innerHTML = "",
        ze(!0),
        Y.unlock(),
        t.classList.remove("revealed"),
        t.classList.add("charging");
        const s = e ? 500 : 1300;
        Y.charge(s / 1e3);
        try {
            Q?.HapticFeedback?.impactOccurred("light")
        } catch {}
        const o = performance.now();
        let i;
        try {
            i = await _("/api/mystery", {
                method: "POST",
                body: {
                    id: n,
                    key: he()
                }
            })
        } catch ($) {
            return t.classList.remove("charging"),
            se.busy = !1,
            ze(!1),
            a.disabled = !1,
            z($)
        }
        await be(Math.max(0, s - (performance.now() - o))),
        t.classList.remove("charging"),
        t.classList.add("shuffling");
        const r = [...i.shuffle]
          , d = e ? 9 : 22
          , l = c("#mysImg");
        c("#mysCap").innerHTML = '<span class="mys-dots">?  ?  ?</span>';
        const u = Array.from({
            length: d
        }, ($, M) => (e ? 40 : 55) + Math.pow(M / d, 2.2) * (e ? 170 : 430))
          , m = i.item.rarity === "og";
        let g = u.reduce( ($, M) => $ + M, 0);
        const v = Math.min(3e3, g * .6);
        let h = !1;
        for (let $ = 0; $ < d; $++)
            m && !h && g <= v && (h = !0,
            bt.build(g / 1e3, t)),
            l.src = ne(r[$ % r.length]),
            l.classList.remove("hidden"),
            Y.chime($ / d),
            $ % 3 === 0 && ue(),
            await be(u[$]),
            g -= u[$];
        t.classList.remove("shuffling"),
        t.classList.add("revealed"),
        Ci(i.item, {
            result: !0
        }),
        m ? bt.boom(t) : Y.win(i.item.rarity);
        try {
            Q?.HapticFeedback?.impactOccurred("heavy")
        } catch {}
        se.inv = se.inv.filter($ => $.id !== n),
        se.inv.unshift({
            id: i.inventoryId,
            status: "owned",
            item: i.item
        }),
        se.sel = i.inventoryId,
        Es(),
        c("#mysRange").innerHTML = "",
        c("#mysPool").innerHTML = Pa,
        c("#mysAfter").innerHTML = `
      <div class="btn-row">
        <button class="btn ghost" data-a="sell">Продать за ${U(i.item.price)}</button>
        <button class="btn ghost" data-a="upgrade">Апгрейд</button>
      </div>`,
        c("[data-a=upgrade]", c("#mysAfter")).onclick = () => location.hash = `#/upgrade?item=${i.inventoryId}`,
        c("[data-a=sell]", c("#mysAfter")).onclick = async $ => {
            const M = $.currentTarget;
            if (!M.disabled) {
                M.disabled = !0;
                try {
                    const k = await _("/api/inventory/sell", {
                        method: "POST",
                        body: {
                            ids: [i.inventoryId],
                            key: he()
                        }
                    });
                    de(k.balance),
                    j("success"),
                    I(`Продано за ${p(i.item.price)} BG`),
                    se.inv = se.inv.filter(y => y.id !== i.inventoryId),
                    Es(),
                    Ps(null)
                } catch (k) {
                    M.disabled = !1,
                    z(k)
                }
            }
        }
        ,
        se.busy = !1,
        ze(!1);
        try {
            const $ = await _("/api/mystery/info", {
                method: "POST",
                body: {
                    id: i.inventoryId
                }
            });
            if (se.sel !== i.inventoryId)
                return;
            se.info = $,
            $.ok && (c("#mysRange").innerHTML = `<span>Может выпасть</span> от ${U($.min)} до ${U($.max)}`,
            Bi($.items)),
            a.disabled = !$.ok,
            a.innerHTML = $.ok ? '<span class="mys-go-q" aria-hidden="true">?</span> Ещё раз' : '<span class="mys-go-q" aria-hidden="true">?</span> Мистери'
        } catch {}
    }
    async function at() {
        const e = f.render;
        q.innerHTML = '<div class="skeleton"></div>';
        let t, a, n;
        try {
            [t,a] = await Promise.all([Re(), _("/api/inventory")])
        } catch (d) {
            return z(d)
        }
        if (K(e))
            return;
        const s = t.firstName || t.username || "Игрок";
        q.innerHTML = `
      <div class="prof-wrap"><div class="prof-left">
      <section class="panel">
        <div class="me">
          <div class="avatar" id="bigAva"></div>
          <div class="who">
            <b>${b(s)}</b>
            <div class="muted">${t.username ? "@" + b(t.username) : ""}</div>
            <button class="idline" id="copyId">ID ${t.id}</button>
          </div>
        </div>
        <div class="bal-row">
          <div class="bal-big">${pe}${p(t.balance)}</div>
          <button class="btn small" id="pTopup" style="width:auto;padding:0 18px">Пополнить</button>
        </div>
        <div class="stats">
          <div class="stat"><b>${t.stats.cases}</b><span>кейсов</span></div>
          <div class="stat"><b>${t.stats.upgrades}</b><span>апгрейдов</span></div>

        </div>
      </section>

      <a class="panel go-panel" href="#/history">
        ${Ie("pass")}
        <span class="grow"><b>История</b><span class="muted">Кейсы, апгрейды, игры и баланс — всё, что ты делал</span></span>
        <span class="chev" aria-hidden="true">›</span>
      </a>

      <a class="panel go-panel" href="#/referrals">
        ${Ie("friends")}
        <span class="grow"><b>Рефералы</b><span class="muted">Приглашай друзей и получай долю от их проигрышей</span></span>
        <span class="chev" aria-hidden="true">›</span>
      </a>

      <section class="panel promo-enter">
        <h3>Промокод</h3>
        <div class="reflink"><input id="pCode" maxlength="20" placeholder="Введи промокод" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn small" id="pAct">Активировать</button></div>
      </section>
      ${t.isPartner ? `<a class="panel go-panel" href="#/partner">${Ie("friends")}<span class="grow"><b>Кабинет партнёра</b><span class="muted">Статистика друзей, доход и твои промокоды</span></span><span class="chev" aria-hidden="true">›</span></a>` : ""}
      </div>
      <div class="prof-right">
      <div class="section-head"><h2>Инвентарь</h2><span class="grow"></span>${a.some(d => d.status === "owned" && !d.test) ? '<button class="link-btn" id="sellAll">Продать всё</button>' : ""}</div>
      <div id="invBox"></div>

      </div></div>`,
        ts(c("#bigAva"));
        const o = async () => {
            const d = c("#pCode").value.trim();
            if (d) {
                c("#pAct").disabled = !0;
                try {
                    const l = await _("/api/promo", {
                        method: "POST",
                        body: {
                            code: d
                        }
                    });
                    j("success"),
                    l.type === "coins" ? (de(l.balance),
                    I(`Промокод активирован: +${p(l.reward)} BG`)) : I("Код друга применён: бонус к этому пополнению"),
                    c("#pCode").value = "",
                    Re().catch( () => {}
                    )
                } catch (l) {
                    z(l)
                }
                c("#pAct").disabled = !1
            }
        }
        ;
        c("#pAct").onclick = o,
        c("#pCode").addEventListener("keydown", d => {
            d.key === "Enter" && o()
        }
        ),
        c("#pTopup").onclick = () => ke(),
        c("#copyId").onclick = () => Ce(String(t.id), "ID скопирован");
        const i = c("#sellAll");
        i && (i.onclick = async () => {
            const d = a.filter(u => u.status === "owned" && !u.test)
              , l = d.reduce( (u, m) => u + m.item.price, 0);
            if (await We(`Продать ${d.length} брейнротов за ${p(l)} BG?`, {
                ok: "Продать"
            }))
                try {
                    const u = await _("/api/inventory/sell-all", {
                        method: "POST",
                        body: {
                            key: he()
                        }
                    });
                    de(u.balance),
                    I(`Продано за ${p(u.total)} BG`),
                    at()
                } catch (u) {
                    z(u)
                }
        }
        ),
        zt(a)















    }
    const _a = e => (e > 0 ? "+" : e < 0 ? "−" : "") + p(Math.abs(e))
      , sr = {
        понедельник: ["в понедельник", "Каждый понедельник"],
        вторник: ["во вторник", "Каждый вторник"],
        среда: ["в среду", "Каждую среду"],
        четверг: ["в четверг", "Каждый четверг"],
        пятница: ["в пятницу", "Каждую пятницу"],
        суббота: ["в субботу", "Каждую субботу"],
        воскресенье: ["в воскресенье", "Каждое воскресенье"]
    };
    function _s(e, t, a) {
        const n = new Date(e);
        let s, o, i;
        try {
            s = n.toLocaleDateString("ru-RU", {
                weekday: "long",
                timeZone: t
            }),
            o = n.toLocaleDateString("ru-RU", {
                day: "numeric",
                month: "long",
                timeZone: t
            }),
            i = n.toLocaleTimeString("ru-RU", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: t
            })
        } catch {
            s = n.toLocaleDateString("ru-RU", {
                weekday: "long"
            }),
            o = n.toLocaleDateString("ru-RU", {
                day: "numeric",
                month: "long"
            }),
            i = n.toLocaleTimeString("ru-RU", {
                hour: "2-digit",
                minute: "2-digit"
            })
        }
        const [r,d] = sr[s] || [s, s];
        return {
            next: `${r}, ${o}, в ${i} ${a}`,
            every: `${d} в ${i} ${a}`
        }
    }
    function nr(e) {
        const t = _s(e.nextPayoutAt, e.tz, e.tzLabel)
          , a = N(`<div class="ref-help">
      <p>Каждую неделю ты получаешь <b>${p(e.percent)}%</b> от того, сколько проиграли приглашённые тобой друзья: сколько они потратили на кейсы и апгрейды минус стоимость того, что им выпало.</p>
      <p>Засчитывается не больше, чем друг пополнил за эту неделю. Если он играет без пополнений, на доход это не влияет.</p>
      <p>Если друг выиграл, его выигрыш (тоже не больше его пополнений) уменьшает доход. Если за неделю друзья в плюсе, реферальный баланс уходит в минус, и этот минус гасится доходом следующих недель.</p>
      <p>${b(t.every)} доход за неделю переходит на реферальный баланс. Оттуда его можно перевести на основной баланс в любой момент.</p>
      <button class="btn" id="helpOk">Понятно</button>
    </div>`)
          , n = ye("Как считается доход", a);
        c("#helpOk", a).onclick = () => n.close()
    }
    async function Ai() {
        const e = f.render;
        q.innerHTML = '<div class="skeleton"></div>';
        let t;
        try {
            t = await _("/api/referrals")
        } catch (s) {
            return z(s)
        }
        if (K(e))
            return;
        const a = t.preliminary
          , n = t.refBalance < 0;
        q.innerHTML = `
      <h1 class="page-title">Рефералы</h1>

      <section class="panel ref-code">
        <span class="muted">Твой код</span>
        <button class="ref-code-big" id="copyCode" aria-label="Скопировать код">${b(t.code)}</button>
        <p class="hint">Друг получает <b>+${p(t.bonusPercent)}%</b> к каждому пополнению с твоим кодом. Ты получаешь <b>${p(t.percent)}%</b> от его проигрышей каждую неделю.</p>
        ${t.link ? `<div class="reflink"><input id="refLink" readonly value="${b(t.link)}"><button class="btn small" id="copyRef">Копировать</button></div>
        <button class="btn ghost small" id="shareRef" style="margin-top:8px">Отправить ссылку друзьям</button>` : ""}
        ${!t.isPartner && t.partnerContact ? '<button class="btn ghost small" id="howPartner" style="margin-top:8px">Как стать партнёром?</button>' : ""}
        ${t.isPartner ? '<a class="btn small" href="#/partner" style="margin-top:8px">Кабинет партнёра</a>' : ""}
      </section>

      <section class="ref-income">
        <div class="ref-income-head">
          <span>Предварительный доход</span>
          <button class="help" id="refHelp" aria-label="Как считается доход">?</button>
        </div>
        <div class="ref-income-sum ${a < 0 ? "neg" : ""}">${pe}${_a(a)}</div>
        <span class="ref-income-when">Начислится ${b(_s(t.nextPayoutAt, t.tz, t.tzLabel).next)}</span>
      </section>

      <section class="panel">
        <span class="muted">Реферальный баланс</span>
        <div class="bal-big ${n ? "neg" : ""}">${pe}${n ? _a(t.refBalance) : p(t.refBalance)}</div>
        ${n ? '<p class="hint">Друзья выиграли больше, чем проиграли. Этот минус погасится доходом следующих недель, с основного баланса ничего не спишется.</p>' : ""}
        <button class="btn" id="refTransfer" ${t.refBalance > 0 ? "" : "disabled"}>Перевести на баланс</button>
        <div class="stats two">
          <div class="stat"><b>${t.count}</b><span>${re(t.count, "друг", "друга", "друзей")}</span></div>
          <div class="stat"><b>${p(t.earned)}</b><span>BG заработано</span></div>
        </div>
      </section>

      <h2>Друзья</h2>
      ${t.referrals.length ? `<div class="panel ref-list">${t.referrals.map(s => `<div class="line"><div class="grow"><b>${b(s.name)}</b><span class="muted">с ${new Date(s.joinedAt).toLocaleDateString("ru-RU")}</span></div>${U(s.earned)}</div>`).join("")}</div>` : '<div class="empty">Пока никого. Отправь другу ссылку: когда он зайдёт по ней, он появится здесь</div>'}

      ${t.history.length ? `<h2>История</h2><div class="panel ref-list">${t.history.map(s => `<div class="line"><div class="grow"><b>${s.kind === "week" ? "Доход за неделю" : s.kind === "transfer" ? "Перевод на баланс" : "Корректировка"}</b><span class="muted">${new Date(s.at).toLocaleString("ru-RU", {
            day: "numeric",
            month: "long",
            hour: "2-digit",
            minute: "2-digit"
        })}</span></div><span class="price ${s.amount < 0 ? "neg" : ""}">${pe}${_a(s.amount)}</span></div>`).join("")}</div>` : ""}`,
        c("#refHelp").onclick = () => nr(t),
        c("#howPartner") && (c("#howPartner").onclick = () => Hi(t.partnerContact)),
        c("#copyCode").onclick = () => Ce(t.code, "Код скопирован"),
        t.link && (c("#copyRef").onclick = () => Ce(t.link, "Ссылка скопирована"),
        c("#shareRef").onclick = () => {
            const s = `https://t.me/share/url?url=${encodeURIComponent(t.link)}&text=${encodeURIComponent(`Залетай в Brainrot Grader: с моим кодом ${t.code} +${p(t.bonusPercent)}% к пополнению`)}`;
            try {
                Q?.openTelegramLink ? Q.openTelegramLink(s) : window.open(s, "_blank")
            } catch {
                window.open(s, "_blank")
            }
        }
        ),
        c("#refTransfer").onclick = async s => {
            s = {
                currentTarget: s.currentTarget
            },
            s.currentTarget.disabled = !0;
            try {
                const o = await _("/api/referrals/transfer", {
                    method: "POST",
                    body: {
                        key: he()
                    }
                });
                de(o.balance),
                j("success"),
                I(`Переведено на баланс: ${p(o.transferred)} BG`),
                Ai()
            } catch (o) {
                z(o),
                s.currentTarget.disabled = !1
            }
        }
    }
    function Hi(e) {
        const t = String(e).replace(/^@/, "")
          , a = N(`
      <div class="partner-how">
        <p>Партнёры получают повышенный процент с друзей и могут создавать свои промокоды на монеты.</p>
        <p><b>Чтобы стать партнёром:</b></p>
        <ol>
          <li>Напиши в личные сообщения <b>@${b(t)}</b></li>
          <li>Пришли ссылку на свой <b>TikTok</b></li>
          <li>И ссылки на свои <b>Telegram-каналы</b></li>
        </ol>
        <p class="muted">Мы посмотрим твои площадки и ответим в Telegram.</p>
        <button class="btn" id="partnerWrite">Написать @${b(t)}</button>
      </div>`);
        ye("Как стать партнёром", a),
        c("#partnerWrite", a).onclick = () => {
            const n = `https://t.me/${encodeURIComponent(t)}`;
            try {
                Q?.openTelegramLink ? Q.openTelegramLink(n) : window.open(n, "_blank")
            } catch {
                window.open(n, "_blank")
            }
        }
    }
    function Ds(e, {off: t=!1, bg: a=!0}={}) {
        const n = ["....11....", "...121....", "...1221...", "..12221.1.", ".1223221..", ".12233221.", "1223333221", "1233443321", "1234444321", ".12344321.", "..123321..", "...1111..."]
          , s = !!f.cfg?.event?.on
          , o = t ? {
            1: "#2a332f",
            2: "#46524c",
            3: "#66746d",
            4: "#8b9c94"
        } : s ? {
            1: "#0d3a66",
            2: "#3a8fd6",
            3: "#7cc8ff",
            4: "#eaf7ff"
        } : {
            1: "#0b5a30",
            2: "#1fbf6a",
            3: "#34e08a",
            4: "#c9ffe2"
        };
        let i = "";
        n.forEach( (d, l) => [...d].forEach( (u, m) => {
            o[u] && (i += `<rect x="${m}" y="${l}" width="1" height="1" fill="${o[u]}"/>`)
        }
        ));
        const r = a && e >= 34 ? `<text x="5" y="9.6" text-anchor="middle" font-family="Pixelify Sans, monospace" font-weight="700" font-size="3.4" fill="${t ? "#1b211f" : s ? "#06223f" : "#04331a"}" letter-spacing="-0.1">BG</text>` : "";
        return `<svg class="s-flame${t ? " off" : ""}" width="${e}" height="${Math.round(e * 1.2)}" viewBox="0 0 10 12" shape-rendering="crispEdges" aria-hidden="true">${i}${r}</svg>`
    }
    function ir() {
        try {
            if (sessionStorage.getItem("bg_diag"))
                return;
            sessionStorage.setItem("bg_diag", "1")
        } catch {}
        const e = s => s ? Math.round(s.getBoundingClientRect().width) : -1
          , t = c("#view")
          , a = t ? getComputedStyle(t) : null
          , n = t?.parentElement ? getComputedStyle(t.parentElement) : null;
        _("/api/diag", {
            method: "POST",
            body: {
                page: t?.dataset.page || "",
                iw: innerWidth,
                ih: innerHeight,
                dpr: devicePixelRatio,
                cw: document.documentElement.clientWidth,
                view: e(t),
                main: e(t?.parentElement),
                grid: e(c(".pc-grid")),
                viewDisplay: a?.display,
                viewMax: a?.maxWidth,
                viewPad: a?.paddingLeft + " " + a?.paddingRight,
                viewMargin: a?.marginLeft + " " + a?.marginRight,
                mainDisplay: n?.display,
                mainPad: n?.paddingLeft + " " + n?.paddingRight,
                mainMargin: n?.marginLeft,
                build: document.querySelector('meta[name="bg-build"]')?.content || "нет",
                css: [...document.styleSheets].map(s => s.href || "").join(" ").slice(0, 200),
                tg: Q?.platform + " " + Q?.version,
                ua: navigator.userAgent
            }
        }).catch( () => {}
        )
    }
    async function Gs() {
        try {
            const e = await _("/api/streak/checkin", {
                method: "POST",
                body: {}
            });
            f.streak = e,
            Ei(),
            e.enabled && e.fresh && e.pending.some(t => !t.claimed) && Da()
        } catch {}
    }
    function Ei() {
        const e = c("#streakPill")
          , t = f.streak;
        if (e) {
            if (!t?.enabled)
                return xt();
            e.classList.remove("hidden"),
            e.classList.toggle("has-reward", t.pending.some(a => !a.claimed)),
            e.innerHTML = `${Ds(16, {
                off: !t.count,
                bg: !1
            })}<b>${t.count}</b>`,
            e.onclick = () => Da()
        }
    }
    function Pi(e) {
        return e.kind === "coins" ? '<img class="s-ico" src="/img/coin.webp" alt="">' : `<img class="s-ico${e.kind === "case" ? " case" : ""}" src="${ne(e.image)}" alt="">`
    }
    const $l = e => e.kind === "coins" ? `${p(e.amount)} BG` : e.kind === "case" ? "Кейс" : b(e.name);
    function Da() {
        const e = f.streak;
        if (!e?.enabled)
            return;
        const t = e.count
          , a = Math.max(1, Math.min(t - 3, e.days - 6))
          , n = e.track.slice(a - 1, a + 6)
          , s = l => {
            const u = new Date;
            return u.setDate(u.getDate() + l),
            u.toLocaleDateString("ru-RU", {
                day: "numeric",
                month: "short"
            }).replace(".", "")
        }
          , o = e.pending.filter(l => !l.claimed).sort( (l, u) => (u.need > 0) - (l.need > 0) || u.day - l.day)
          , i = N(`<div class="streak-sheet">
      <div class="s-head">${Ds(78)}<div class="s-num">${t}</div><div class="s-lbl">${re(t, "день", "дня", "дней")} подряд</div>
        ${e.broken ? '<p class="s-sub warn-t">Серия прервалась — пропустил день. Начинаем заново</p>' : `<p class="s-sub">Заходи каждый день — награды растут. Пропустишь день — серия начнётся сначала. Рекорд: ${e.best}</p>`}</div>
      <div class="s-week">${n.map(l => `<div class="s-day ${l.day < t ? "done" : l.day === t ? "today" : ""} ${l.kind !== "coins" ? "big" : ""}">
        ${l.day === t ? '<span class="s-tag">СЕГОДНЯ</span>' : ""}<span class="s-dn">День ${l.day}</span>
        <div class="s-ic">${l.day < t ? "✓" : Pi(l)}</div><div class="s-rw">${pe}${p(l.kind === "coins" ? l.amount : l.price)}</div></div>`).join("")}</div>
      ${f.cfg?.event?.on ? '<p class="s-flk">❄ Пока идёт Снежная лихорадка — к каждой награде ещё и <b>снежинки</b> (больше с каждым днём подряд, для тех, кто пополнял)</p>' : ""}
      <div id="sClaim"></div>
      <h3 class="s-h">Награды по дням</h3>
      <div class="s-big">${e.track.map(l => `<div class="s-bigrow ${l.day < t ? "past" : ""}${l.day === t ? " today" : ""}${l.kind !== "coins" ? " big" : " small"}"><span class="s-bd">День ${l.day}<small>${l.day === t ? "сегодня" : s(l.day - t)}</small></span>${Pi(l)}<div class="grow"><b>${l.kind === "case" ? "Кейс «" + b(l.name) + "»" : l.kind === "coins" ? `${p(l.amount)} BG` : b(l.name)}</b>${l.kind !== "coins" ? `<span class="muted">${U(l.price)} · забрать — если пополнил от ${p(l.need)} BG</span>` : ""}</div></div>`).join("")}</div>
      <p class="hint">Брейнротов из серии (и из наградных кейсов) вывести нельзя — их можно продать, поставить в апгрейд или сыграть в мистери. Выигрыш выводится как обычно.</p>
    </div>`)
          , r = ye(f.cfg?.event?.on ? "❄ Снежная серия" : "Серия заходов", i)
          , d = c("#sClaim", i);
        o.length || (d.innerHTML = `<div class="s-next">Награду за сегодня ты уже забрал. Возвращайся завтра ${f.cfg?.event?.on ? "❄" : "🔥"}</div>`);
        for (const l of o) {
            const u = document.createElement("div");
            u.className = "s-claim",
            d.appendChild(u),
            or(l, r, u, o.length > 1)
        }
    }
    function or(e, t, a, n) {
        if (!a)
            return;
        const s = Math.max(0, new Date(e.expiresAt) - Date.now())
          , o = e.kind === "coins" ? `${p(e.amount)} BG` : e.kind === "case" ? `кейс «${b(e.name)}»` : `«${b(e.name)}»`
          , i = n ? `<div class="s-day">Награда дня ${e.day}</div>` : "";
        if (e.canClaim)
            a.innerHTML = `${i}<button class="btn s-btn" id="sGo">Забрать ${o}</button><p class="hint center">Сгорит через ${gt(s)}</p>`;
        else {
            a.innerHTML = `${i}<div class="s-need">Чтобы забрать ${o}, пополни баланс от <b>${p(e.need)} BG</b> — пополнено ${p(e.deposited)} BG. Сгорит через ${gt(s)}</div>
        <div class="btn-row"><button class="btn s-btn" id="sDep">Пополнить</button><button class="btn ghost" id="sRe">Я пополнил — проверить</button></div>`,
            c("#sDep", a).onclick = () => {
                t.close(),
                ke()
            }
            ,
            c("#sRe", a).onclick = async () => {
                await Gs(),
                t.close(),
                Da()
            }
            ;
            return
        }
        c("#sGo", a).onclick = async r => {
            r.currentTarget.disabled = !0;
            try {
                const d = await _("/api/streak/claim", {
                    method: "POST",
                    body: {
                        id: e.id,
                        key: he()
                    }
                });
                de(d.balance),
                j("success"),
                Y.win?.(d.item?.rarity || "rare"),
                e.claimed = !0,
                f.streak.pending = f.streak.pending.filter(u => u.id !== e.id),
                Ei();
                const l = d.flakes ? `<div class="s-flk-got">+${ve(d.flakes)} снежинок в ивент</div>` : "";
                a.innerHTML = (d.kind === "coins" ? `<div class="s-got">${Ds(40)}<b>+${p(d.amount)} BG</b><span class="muted">${d.fromCase ? "выпало из наградного кейса · " : ""}уже на балансе</span></div>` : `<div class="s-got item rar-${b(d.item.rarity)}"><img src="${ne(d.item.image)}" alt=""><b>${xe(d.item)}</b>${U(d.item.price)}<span class="muted">${d.fromCase ? "выпал из наградного кейса · " : ""}уже в инвентаре. Вывести нельзя — можно продать, апгрейд или мистери</span></div>`) + l,
                d.flakes && wt(!0).then( () => {
                    ct(),
                    location.hash.startsWith("#/event") && kt(new URLSearchParams(location.hash.split("?")[1] || ""), !0)
                }
                ).catch( () => {}
                )
            } catch (d) {
                z(d),
                d.code === "need_deposit" && await Gs(),
                r.currentTarget && (r.currentTarget.disabled = !1)
            }
        }
    }
    function cr() {
        const e = f.cfg || {}
          , t = e.faq || {};
        return [{
            group: "Баланс",
            items: [{
                id: "deposit",
                q: "Как изменить баланс?",
                a: "<p>Нажми «+» рядом с балансом и укажи сумму BG в личной админке.</p>"
            }]
        }, {
            group: "Кейсы",
            items: [{
                id: "odds",
                q: "Какие шансы в кейсах?",
                a: "<p>В «Что внутри» видно всё, что может выпасть, — от дорогих к дешёвым. Что выпало, решает сервер в момент открытия, лента только показывает результат.</p>"
            }, {
                id: "free",
                q: "Как открыть бесплатный кейс?",
                a: `<p>Подпишись на наш канал или добавь тег в имя в Telegram — условие написано на странице кейса. Кейс за подписку можно открывать раз в ${p(t.freeSubHours || t.freeHours || 24)} ч, за тег — раз в ${p(t.freeHours || 24)} ч.</p>`
            }]
        }, {
            group: "Апгрейдер",
            items: [{
                id: "upgrade-chance",
                q: "Как работает апгрейд?",
                a: "<p>Выбери ставку и цель. Крупное число в центре круга показывает шанс выигрыша с учётом корректировки. База над ним — промежуточное значение. Например, при базе 50% шанс выигрыша равен 44%.</p><p>Сервер делает один бросок. При победе ты получаешь выбранную цель, при проигрыше ставка сгорает.</p>"
            }]
        }, ...e.dice?.enabled ? [{
            group: "Колор Дайс",
            items: [{
                id: "tower",
                q: "Как работает Гнездо Грифона?",
                a: "<p>Ставишь BG, выбираешь сложность и поднимаешься по башне из 10 этажей. На каждом этаже выбери гнездо: в одном пусто, в остальных — золотое яйцо (на лёгком 3 яйца из 4, на среднем 2 из 3, на сложном 1 из 2, а на сложном с 8-го этажа — 1 из 3). Нашёл яйцо — переходишь выше, множитель растёт. Забрать выигрыш можно после любого этажа; дошёл до вершины или до максимального выигрыша за игру — он забирается сам. Пустое гнездо — ставка сгорает.</p><p>Где пустые гнёзда, сервер решает в начале игры — по ходу игры это не меняется.</p>"
            }, {
                id: "dice",
                q: "Как работает Колор Дайс?",
                a: `<p>Ставишь до ${p(e.dice.maxItems)} своих брейнротов и выбираешь цвет — бросаются 4 кубика, на каждом 6 цветов. Если выпало ${e.dice.table.filter(n => n.mult > 0).map(n => `${n.hits} ${re(n.hits, "кубик", "кубика", "кубиков")} твоего цвета — ×${p(n.mult)}`).join(", ")}: брейнроты остаются у тебя, и к каждому добавляются такие же. Проиграл — брейнроты сгорают.${e.dice.rainbow ? ` А если в броске выпал <b>разноцветный кубик</b> — сразу <b>×${p(e.dice.rainbow.mult)}</b>.` : ""} Результат определяет сервер.</p>`
            }]
        }] : [], ...e.mystery?.enabled ? [{
            group: "Мистери",
            items: [{
                id: "mystery",
                q: "Как работает мистери?",
                a: `<p>Кладёшь своего брейнрота — получаешь случайного другого: дешевле или дороже, от ⅓ до ×${p(e.mystery.mult)} его цены.</p>`
            }]
        }] : [], ...t.streak ? [{
            group: "Серия заходов",
            items: [...f.cfg?.event?.on ? [{
                id: "event",
                q: "Что такое Снежная лихорадка?",
                a: "<p>Новогодний ивент. За каждые 10 BG ставок (кейсы, мистери, Колор Дайс, Гнездо) даётся снежинка. Ещё снежинки падают подарками прямо на сайте — лови. Снежинки меняются в магазине ивента на кейсы и брейнротов. Каждый день — новые задания дня (за них тоже снежинки) и новые акции в магазине. В апгрейде — 1 снежинка за 20 BG. Топ — по всем заработанным снежинкам, после конца призы топа приходят сами.</p>"
            }] : [], {
                id: "streak",
                q: "Что такое серия заходов?",
                a: "<p>Заходи каждый день — огонёк в шапке растёт, и за дни подряд даются награды. Пропустил день — серия начинается заново. Награду нужно забрать за 24 ч, а для дорогих — пополнить баланс.</p>"
            }]
        }] : []].filter(n => n.items.length)
    }
    function rr(e) {
        const t = cr()
          , a = e.get("q");
        q.innerHTML = `
      <div class="faq">
        <h1>Вопросы</h1>
        <input class="faq-search" id="faqQ" placeholder="Поиск по вопросам" autocomplete="off">
        <div id="faqList">${t.map(n => `
          <section class="faq-group" data-g>
            <h2>${b(n.group)}</h2>
            ${n.items.map(s => `<details class="faq-item" id="faq-${s.id}" ${s.id === a ? "open" : ""}><summary>${b(s.q)}</summary><div class="faq-a">${s.a}</div></details>`).join("")}
          </section>`).join("")}
        </div>
        <div class="empty hidden" id="faqNone">Ничего не нашлось</div>
      </div>`,
        a && setTimeout( () => c("#faq-" + CSS.escape(a))?.scrollIntoView({
            block: "center"
        }), 50),
        c("#faqQ").oninput = n => {
            const s = n.target.value.trim().toLowerCase();
            let o = !1;
            G(".faq-group").forEach(i => {
                let r = 0;
                G(".faq-item", i).forEach(d => {
                    const l = !s || d.textContent.toLowerCase().includes(s);
                    d.classList.toggle("hidden", !l),
                    l && r++,
                    s && l && (d.open = !0)
                }
                ),
                i.classList.toggle("hidden", !r),
                o ||= r > 0
            }
            ),
            c("#faqNone").classList.toggle("hidden", o)
        }
    }
    async function lr() {
        const e = f.render;
        q.innerHTML = '<div class="skeleton"></div>';
        let t;
        try {
            t = await _("/api/partner")
        } catch (s) {
            if (s.code === "not_partner") {
                location.hash = "#/referrals";
                return
            }
            return z(s)
        }
        if (K(e))
            return;
        const a = Math.max(1, ...t.days.map(s => Math.max(s.deposits, s.lost)))
          , n = s => new Date(s).toLocaleDateString("ru-RU", {
            day: "2-digit",
            month: "2-digit"
        });
        q.innerHTML = `
      <a class="back" href="#/referrals">‹ Рефералы</a>
      <h1 class="page-title">Кабинет партнёра</h1>
      <div class="pc-grid">
        <div class="pc-stat"><span>Твой процент</span><b>${p(t.percent)}%</b><small>от проигрышей друзей</small></div>
        <div class="pc-stat accent"><span>Предварительный доход</span><b>${pe}${_a(t.preliminary)}</b><small>начислится ${b(_s(t.nextPayoutAt, t.tz, t.tzLabel).next)}</small></div>
        <div class="pc-stat"><span>Реферальный баланс</span><b>${pe}${p(t.refBalance)}</b><small>заработано всего ${p(t.earned)} BG</small></div>
        <div class="pc-stat"><span>Друзей</span><b>${p(t.friends)}</b><small>+${p(t.friendsDay)} за сутки · заходили ${p(t.activeDay)}</small></div>
        <div class="pc-stat"><span>Пополнили</span><b>${p(t.payers)}</b><small>из ${p(t.friends)} друзей</small></div>
        <div class="pc-stat"><span>Друзья пополнили на</span><b>${pe}${p(t.deposits)}</b><small>за всё время</small></div>
      </div>

      <section class="panel">
        <div class="section-head" style="margin-top:0"><h3 style="margin:0">14 дней</h3><span class="muted"><i class="lg dep"></i> пополнили · <i class="lg lost"></i> проиграли</span></div>
        <div class="pc-chart">${t.days.map(s => `<div class="pc-day" title="${n(s.day)}: +${s.joined} друзей, пополнили ${p(s.deposits)} BG, проиграли ${p(s.lost)} BG">
          <div class="pc-bars"><i class="dep" style="height:${Math.round(Math.max(0, s.deposits) / a * 100)}%"></i><i class="lost" style="height:${Math.round(Math.max(0, s.lost) / a * 100)}%"></i></div>
          <span class="pc-j">${s.joined ? "+" + s.joined : ""}</span><span class="pc-d">${new Date(s.day).getDate()}</span></div>`).join("")}</div>
        <p class="hint">Цифра над датой — сколько друзей пришло в этот день. Доход — ${p(t.percent)}% от проигрышей друзей, но не больше их пополнений за неделю.</p>
      </section>

      <section class="panel ref-code">
        <span class="muted">Твой код и ссылка</span>
        <button class="ref-code-big" id="pcCode">${b(t.code)}</button>
        <p class="hint">Друг получает <b>+${p(t.bonusPercent)}%</b> к каждому пополнению с твоим кодом.</p>
        ${t.link ? `<div class="reflink"><input readonly value="${b(t.link)}"><button class="btn small" id="pcLink">Копировать</button></div>` : ""}
      </section>

      <section class="panel" id="wheelBox"><h3>🎡 Колесо фортуны</h3><div class="skeleton" style="height:60px"></div></section>
      <section class="panel" id="partnerBox"><h3>Мои промокоды</h3><div class="skeleton" style="height:60px"></div></section>`,
        c("#pcCode").onclick = () => Ce(t.code, "Код скопирован"),
        c("#pcLink") && (c("#pcLink").onclick = () => Ce(t.link, "Ссылка скопирована")),
        Wt(),
        Rs()
    }
    async function Rs() {
        const e = c("#wheelBox");
        if (!e)
            return;
        let t;
        try {
            t = await _("/api/wheels")
        } catch {
            e.innerHTML = '<h3>🎡 Колесо фортуны</h3><p class="hint">Сейчас недоступно</p>';
            return
        }
        if (!e.isConnected)
            return;
        const a = t.limits
          , n = i => i.status === "active" && new Date(i.expiresAt) > Date.now() && i.left > 0;
        e.innerHTML = `
      <h3 style="margin-top:0">🎡 Колесо фортуны</h3>
      <p class="hint" style="margin-top:0">Положи фонд со своего баланса и раздели на места. Кидай ссылку на стриме: кто успел — крутит колесо и забирает один из секторов (суммы разные, в сумме — весь фонд). Что не разобрали за время — вернётся тебе.</p>
      <div class="btn-row wh-form" style="gap:8px">
        <label class="field" style="flex:1"><span>Мест</span><input id="whPlaces" type="number" inputmode="numeric" min="${a.minPlaces}" max="${a.maxPlaces}" value="10"></label>
        <label class="field" style="flex:1"><span>Фонд, BG</span><input id="whPool" type="number" inputmode="decimal" min="10" value="1000"></label>
        <label class="field" style="flex:1"><span>Время, мин</span><input id="whMin" type="number" inputmode="numeric" min="${a.minMinutes}" max="${a.maxMinutes}" value="10"></label>
      </div>
      <div class="wh-chips" id="whChips">${[5, 10, 15, 30, 60].map(i => `<button data-m="${i}" class="${i === 10 ? "on" : ""}">${i} мин</button>`).join("")}</div>
      <button class="btn" id="whCreate" style="margin-top:14px">Создать колесо</button>
      <div class="wh-list">${t.wheels.map(i => `
        <div class="wh-item ${n(i) ? "on" : ""}">
          <div class="grow"><b>${p(i.pool)} BG · ${i.places} мест</b><span class="muted">${n(i) ? `осталось ${i.left} из ${i.places} · до ${new Date(i.expiresAt).toLocaleTimeString("ru-RU", {
            hour: "2-digit",
            minute: "2-digit"
        })}` : i.status === "done" ? "разобрали все места" : `закончилось · вернулось ${p(i.leftPool)} BG`}</span></div>
          <div class="wh-acts">${n(i) ? `${i.link ? `<button class="btn small" data-copy="${b(i.link)}">Ссылка</button>` : ""}<a class="btn small ghost" href="#/wheel/${b(i.code)}">Открыть</a><button class="btn small ghost" data-stop="${b(i.code)}">Стоп</button>` : `<a class="btn small ghost" href="#/wheel/${b(i.code)}">Открыть</a>`}</div>
        </div>`).join("") || '<p class="muted">Колёс пока нет</p>'}</div>`;
        const s = () => {
            const i = Number(c("#whPool", e).value) || 0;
            c("#whCreate", e).innerHTML = i > 0 ? `Создать за ${U(i)}` : "Создать колесо"
        }
        ;
        c("#whPool", e).oninput = s,
        s();
        const o = () => G("#whChips button", e).forEach(i => i.classList.toggle("on", Number(i.dataset.m) === Number(c("#whMin", e).value)));
        c("#whMin", e).oninput = o,
        c("#whChips", e).onclick = i => {
            const r = i.target.closest("button[data-m]");
            r && (ue(),
            c("#whMin", e).value = r.dataset.m,
            o())
        }
        ,
        c("#whCreate", e).onclick = async i => {
            const r = i.currentTarget;
            r.disabled = !0;
            try {
                const d = await _("/api/wheels", {
                    method: "POST",
                    body: {
                        places: Number(c("#whPlaces", e).value),
                        pool: Number(c("#whPool", e).value),
                        minutes: Number(c("#whMin", e).value),
                        key: he()
                    }
                });
                de(d.balance),
                d.wheel.link ? Ce(d.wheel.link, "Колесо создано — ссылка скопирована") : I("Колесо создано"),
                Rs()
            } catch (d) {
                z(d),
                r.disabled = !1
            }
        }
        ,
        e.onclick = async i => {
            const r = i.target.closest("[data-copy]");
            if (r)
                return Ce(r.dataset.copy, "Ссылка скопирована");
            const d = i.target.closest("[data-stop]");
            if (d) {
                d.disabled = !0;
                try {
                    const l = await _("/api/wheel/stop", {
                        method: "POST",
                        body: {
                            code: d.dataset.stop
                        }
                    });
                    l.balance != null && de(l.balance),
                    I(`Остановлено, вернулось ${p(l.refund)} BG`),
                    Rs()
                } catch (l) {
                    z(l),
                    d.disabled = !1
                }
            }
        }
    }
    const _i = ["#ffc83d", "#a65cff", "#34e08a", "#ff5d6c", "#4cc3ff", "#ff9a3d"]
      , we = {
        spinning: !1,
        angle: 0
    };
    function Di(e) {
        const t = e.length
          , a = 150
          , n = 160
          , s = (i, r) => [n + r * Math.sin(i * Math.PI / 180), n - r * Math.cos(i * Math.PI / 180)]
          , o = t > 24;
        return `<svg viewBox="0 0 320 320" aria-hidden="true">
      <circle cx="${n}" cy="${n}" r="${a + 6}" class="wh-rim"/>
      ${e.map( (i, r) => {
            const d = r * 360 / t
              , l = (r + 1) * 360 / t
              , [u,m] = s(d, a)
              , [g,v] = s(l, a)
              , h = (d + l) / 2
              , $ = _i[r % _i.length]
              , [M,k] = s(h, a * .68);
            return `<g class="wh-seg ${i.taken ? "taken" : ""} ${i.mine ? "mine" : ""}" data-i="${r}">
          <path d="M${n},${n} L${u.toFixed(2)},${m.toFixed(2)} A${a},${a} 0 ${l - d > 180 ? 1 : 0} 1 ${g.toFixed(2)},${v.toFixed(2)} Z" fill="${i.taken && !i.mine ? "#2a2f33" : $}"/>
          ${o ? "" : `<text x="${M.toFixed(1)}" y="${k.toFixed(1)}" transform="rotate(${(h > 180 ? h + 90 : h - 90).toFixed(1)} ${M.toFixed(1)} ${k.toFixed(1)})">${i.taken && !i.mine ? "✓" : p(Math.round(i.amount))}</text>`}
        </g>`
        }
        ).join("")}
      <circle cx="${n}" cy="${n}" r="${a}" class="wh-ring"/>
    </svg>`
    }
    async function dr(e) {
        const t = f.render;
        we.spinning = !1,
        we.angle = 0,
        q.innerHTML = '<div class="skeleton" style="height:420px"></div>';
        let a;
        const n = async () => a = await _("/api/wheel/info", {
            method: "POST",
            body: {
                code: e
            }
        });
        try {
            await n()
        } catch (r) {
            if (K(t))
                return;
            q.innerHTML = `<div class="empty">${b(r.message || "Колесо не найдено")}</div>`;
            return
        }
        if (K(t))
            return;
        q.innerHTML = `
      <div class="wh-wrap">
        <div class="wh-head">
          <span class="wh-badge">🎡 КОЛЕСО ФОРТУНЫ</span>
          <h1>от ${b(a.wheel.by || "партнёра")}</h1>
          <div class="wh-meta"><span id="whLeft"></span><span id="whTimer"></span></div>
        </div>
        <div class="wh-stage">
          <div class="wh-ptr" aria-hidden="true"></div>
          <div class="wh-disc" id="whDisc">${Di(a.wheel.segments)}</div>
          <div class="wh-hub" aria-hidden="true"><i></i></div>
        </div>
        <div class="wh-res hidden" id="whRes"></div>
        <button class="btn wh-go" id="whGo"></button>
        <p class="hint center" id="whNote"></p>
      </div>`;
        const s = () => {
            const r = a.wheel
              , d = r.status === "active" && new Date(r.expiresAt) > Date.now() && r.left > 0;
            c("#whLeft").innerHTML = `Свободно: <b>${r.left} из ${r.places}</b> · в колесе ${p(r.leftPool)} BG`,
            we.spinning || (c("#whDisc").innerHTML = Di(r.segments));
            const l = c("#whGo")
              , u = c("#whNote");
            l.onclick = null,
            a.own ? (l.textContent = "Это твоё колесо",
            l.disabled = !0,
            u.innerHTML = r.link ? '<button class="link-btn" id="whCopy">Скопировать ссылку для стрима</button>' : "",
            c("#whCopy") && (c("#whCopy").onclick = () => Ce(r.link, "Ссылка скопирована"))) : a.spun ? (l.textContent = `Ты выиграл ${p(a.spun.amount)} BG`,
            l.disabled = !0,
            u.textContent = "Одно колесо — одна прокрутка") : d ? a.eligible ? (l.textContent = "Крутить!",
            l.disabled = we.spinning,
            l.onclick = i,
            u.textContent = "Успей, пока есть свободные места") : (l.textContent = "Пополнить баланс",
            l.disabled = !1,
            l.onclick = () => ke(),
            u.textContent = `Крутить могут те, кто пополнял баланс за последние ${a.needDays} дн.`) : (l.textContent = "Колесо закончилось",
            l.disabled = !0,
            u.textContent = "Следи за стримами партнёров — колёса появляются часто")
        }
          , o = () => {
            const r = c("#whTimer");
            if (!r)
                return;
            const d = new Date(a.wheel.expiresAt) - Date.now();
            r.textContent = a.wheel.status === "active" && d > 0 ? `⏱ ${gt(d)}` : ""
        }
          , i = async () => {
            if (we.spinning)
                return;
            we.spinning = !0,
            s();
            let r;
            try {
                r = await _("/api/wheel/spin", {
                    method: "POST",
                    body: {
                        code: e,
                        key: he()
                    }
                })
            } catch (M) {
                we.spinning = !1,
                z(M);
                try {
                    await n()
                } catch {}
                K(t) || s();
                return
            }
            if (K(t))
                return;
            const l = 360 / a.wheel.segments.length
              , u = (r.idx + .5) * l
              , m = (Math.random() - .5) * l * .6
              , g = we.angle + (ie ? 0 : 360 * 6) + (360 - (u + m + we.angle) % 360) % 360
              , v = c("#whDisc");
            Y.start?.();
            const h = v.animate([{
                transform: `rotate(${we.angle}deg)`
            }, {
                transform: `rotate(${g}deg)`
            }], {
                duration: ie ? 300 : 4800,
                easing: "cubic-bezier(0.12, 0.7, 0.18, 1)",
                fill: "forwards"
            });
            if (await h.finished.catch( () => {}
            ),
            K(t))
                return;
            we.angle = g % 360,
            v.style.transform = `rotate(${we.angle}deg)`,
            h.cancel(),
            de(r.balance),
            Y.upWin?.(),
            j("success");
            const $ = c("#whRes");
            $.innerHTML = `<b>+${p(r.amount)} BG</b><span>уже на балансе</span>`,
            $.classList.remove("hidden"),
            we.spinning = !1;
            try {
                await n()
            } catch {}
            K(t) || (s(),
            c("#whDisc").style.transform = `rotate(${we.angle}deg)`)
        }
        ;
        s(),
        o(),
        Ye(1e3, o),
        Ye(3e3, async () => {
            if (!(document.hidden || we.spinning || K(t))) {
                try {
                    await n()
                } catch {
                    return
                }
                K(t) || we.spinning || (s(),
                c("#whDisc").style.transform = `rotate(${we.angle}deg)`)
            }
        }
        )
    }
    async function Wt() {
        const e = c("#partnerBox");
        if (!e)
            return;
        let t;
        try {
            t = await _("/api/promos")
        } catch (i) {
            return z(i)
        }
        if (!e.isConnected)
            return;
        const a = t.limits
          , n = !!f.showCodes
          , s = i => n ? b(i) : "•".repeat(Math.min(10, i.length));
        e.innerHTML = `
      <div class="section-head" style="margin-top:0"><h3 style="margin:0">Мои промокоды</h3><button class="link-btn" id="ppShow">${n ? "🙈 Скрыть коды" : "👁 Показать коды"}</button></div>
      <p class="hint" style="margin-top:0">Ты партнёр: можешь создать промокод на монеты для своих подписчиков. Каждый игрок активирует его только один раз. Монеты списываются с твоего баланса сразу, за неиспользованные активации вернутся при удалении.</p>
      <label class="field"><span>Промокод (5–20 латинских букв или цифр)</span><input id="ppCode" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Например, VLADTV50"></label>
      <div class="btn-row" style="gap:8px">
        <label class="field" style="flex:1"><span>Активаций</span><input id="ppUses" type="number" inputmode="numeric" min="1" max="${a.maxUses}" value="10"></label>
        <label class="field" style="flex:1"><span>BG за активацию</span><input id="ppReward" type="number" inputmode="decimal" min="${a.minReward}" max="${a.maxReward}" value="5"></label>
      </div>
      <button class="btn" id="ppCreate" style="margin-top:12px"></button>
      <div id="ppList" style="margin-top:12px">${t.promos.length ? t.promos.map(i => `
        <div class="line"><div class="grow"><b class="pp-code">${s(i.code)}</b><span class="muted">${p(i.reward)} BG × ${i.maxUses} · использовано ${i.uses} из ${i.maxUses}${i.status === "used_up" ? " · закончился" : ""}</span></div>
        ${i.status === "active" ? `<button class="link-btn" data-pdel="${i.id}" data-code="${n ? b(i.code) : "этот"}" data-left="${(i.maxUses - i.uses) * i.reward}">Удалить</button>` : ""}</div>`).join("") : '<p class="hint">Промокодов пока нет</p>'}</div>`;
        const o = () => {
            const i = Math.floor(Number(c("#ppUses").value) || 0)
              , r = Number(c("#ppReward").value) || 0;
            c("#ppCreate").innerHTML = `Создать за ${U(Math.round(i * r * 100) / 100)}`
        }
        ;
        c("#ppShow").onclick = () => {
            f.showCodes = !f.showCodes,
            Wt()
        }
        ,
        c("#ppUses").oninput = o,
        c("#ppReward").oninput = o,
        o(),
        c("#ppCreate").onclick = async i => {
            const r = i.currentTarget;
            if (r.disabled)
                return;
            const d = c("#ppCode").value.trim().toUpperCase();
            if (!/^[A-Z0-9]{5,20}$/.test(d))
                return I("Промокод: 5–20 латинских букв или цифр", "err");
            const l = Math.floor(Number(c("#ppUses").value))
              , u = Number(c("#ppReward").value);
            if (!(l >= 1))
                return I("Укажи количество активаций", "err");
            if (!(u > 0))
                return I("Укажи, сколько монет даёт одна активация", "err");
            r.disabled = !0;
            try {
                if (!await We(`Создать промокод ${d}: ${l} активаций по ${p(u)} BG?
С баланса спишется ${p(l * u)} BG.`, {
                    ok: "Создать"
                }))
                    return;
                const g = await _("/api/promos", {
                    method: "POST",
                    body: {
                        code: d,
                        uses: l,
                        reward: u,
                        key: he()
                    }
                });
                de(g.balance),
                j("success"),
                I(`Промокод ${g.promo.code} создан`),
                Wt()
            } catch (m) {
                z(m)
            } finally {
                r.disabled = !1
            }
        }
        ,
        G("[data-pdel]", e).forEach(i => i.onclick = async () => {
            if (!i.disabled) {
                i.disabled = !0;
                try {
                    if (!await We(`Удалить промокод ${i.dataset.code}? Вернём монеты за неиспользованные активации — сейчас это ${p(Number(i.dataset.left))} BG.`, {
                        ok: "Удалить"
                    }))
                        return;
                    const d = await _(`/api/promos/${i.dataset.pdel}/delete`, {
                        method: "POST",
                        body: {}
                    });
                    de(d.balance),
                    I(`Промокод удалён, вернули ${p(d.refund)} BG`),
                    Wt()
                } catch (r) {
                    z(r),
                    Wt()
                } finally {
                    i.disabled = !1
                }
            }
        }
        )
    }
    const Gi = '<span class="test-tag" title="Тестовый — только у админов, вне статистики">тест</span>';
    function zt(e) {
        f.inv = e;
        const t = c("#invBox");
        if (t) {
            if (!e.length) {
                t.innerHTML = '<div class="empty">Здесь будут твои брейнроты<a class="btn" href="#/">Открыть кейс</a></div>';
                return
            }
            const grid = document.createElement("div");
            grid.className = "items";
            for (const row of e) {
                const item = row.item;
                const card = document.createElement("button");
                card.className = "item rar-" + item.rarity + (row.test ? " is-test" : "");
                card.dataset.id = row.id;
                card.innerHTML = _e(item) + rn(row) + '<img loading="lazy" src="' + ne(item.image) +
                    '" alt=""><div class="n">' + b(Me(item)) + '</div>' + U(item.price);
                card.onclick = () => fr(row);
                grid.append(card);
            }
            t.replaceChildren(grid);
        }
    }
    function fr(e) {
        const s = f.cfg.dragonExchange
          , o = s && !e.test && !e.bought && !e.reward && e.item.rarity !== "og" && e.item.name !== s.dragon.name && e.item.price >= s.from ? Math.floor((e.item.price + 1e-9) / s.dragon.price) : 0
          , i = o ? Math.round((e.item.price - o * s.dragon.price) * 100) / 100 : 0
          , r = N(`
      <div>
        <div class="result-card rar-${b(e.item.rarity)}" ${e.item.rarity === "og" ? "" : 'style="box-shadow:none;border-color:var(--ridge-2)"'}>${_e(e.item)}
          <img src="${He(e.item.image)}" alt=""><b>${b(Me(e.item))}</b>${U(e.item.price)}
        </div>


        ${o ? `<button class="btn ghost" data-a="dragons" style="margin-top:8px">🐉 Разменять: ${o} ${o % 10 === 1 && o % 100 !== 11 ? "дракон" : [2, 3, 4].includes(o % 10) && ![12, 13, 14].includes(o % 100) ? "дракона" : "драконов"}${i > 0 ? ` + ${p(i)} BG` : ""}</button>` : ""}
        <div class="btn-row" style="margin-top:8px">
          <button class="btn ghost" data-a="sell">Продать за ${U(e.item.price)}</button>
          <button class="btn ghost" data-a="upgrade">Апгрейд</button>
        </div>
      </div>`)
          , d = ye("Брейнрот", r);
        c("[data-a=sell]", r).onclick = async l => {
            l = {
                currentTarget: l.currentTarget
            },
            l.currentTarget.disabled = !0;
            try {
                const u = await _("/api/inventory/sell", {
                    method: "POST",
                    body: {
                        ids: [e.id],
                        key: he()
                    }
                });
                de(u.balance),
                u.test && (f.me.testBalance = u.testBalance),
                I(u.test ? `Тестовое продано за ${p(u.total)} BG (в тест-баланс)` : `Продано за ${p(u.total)} BG`),
                d.close(),
                at()
            } catch (u) {
                l.currentTarget.disabled = !1,
                z(u)
            }
        }
        ,
        c("[data-a=upgrade]", r).onclick = () => {
            d.close(),
            location.hash = `#/upgrade?item=${e.id}`
        }
        ,
        o && (c("[data-a=dragons]", r).onclick = async l => {
            if (l = {
                currentTarget: l.currentTarget
            },
            !!await We(`Разменять «${St(e.item)}» (${p(e.item.price)} BG) на ${o} × ${s.dragon.name}${i > 0 ? ` и ${p(i)} BG на баланс` : ""}?

Обратно разменять нельзя.`, {
                ok: "Разменять",
                cancel: "Отмена"
            })) {
                l.currentTarget.disabled = !0;
                try {
                    const u = await _("/api/inventory/exchange-dragons", {
                        method: "POST",
                        body: {
                            ids: [e.id],
                            key: he()
                        }
                    });
                    de(u.balance),
                    I(`Получено ${u.dragons} × ${u.dragon.name}${u.change > 0 ? ` и ${p(u.change)} BG` : ""}`),
                    d.close(),
                    at()
                } catch (u) {
                    l.currentTarget.disabled = !1,
                    z(u)
                }
            }
        }
        )

    }




































































































































































































































    async function Ce(e, t) {
        try {
            await navigator.clipboard.writeText(e)
        } catch {
            const a = N('<textarea style="position:fixed;opacity:0"></textarea>');
            a.value = e,
            document.body.append(a),
            a.select(),
            document.execCommand("copy"),
            a.remove()
        }
        I(t, "ok", 2500)
    }
    const X = {
        tab: "stars",
        sel: new Map,
        q: "",
        from: "",
        to: "",
        sort: "desc",
        catalog: null,
        timers: []
    }
      , Ga = () => {
        X.timers.forEach(clearInterval),
        X.timers = []
    }
      , Ni = () => f.me.refBonusPercent || f.cfg.refBonusPercent;
    function Is() {
        const e = f.home?.bonus
          , t = f.me.canEnterRefCode ? `Промокод с главной даёт бонус к пополнению. Код партнёра — +${p(f.cfg.partnerBonusPercent || Ni())}% к каждому пополнению навсегда; на аккаунт можно привязать только один код. Бонусы не складываются — работает больший.` : "Промокод с главной даёт бонус к пополнению.";
        return `
      <label class="field"><span>Промокод или код друга</span><input id="dPromo" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Например, ${b(e?.code || "DRAGON47")}" value="${b(X.promo || "")}"></label>
      <p class="hint" style="margin-top:6px">${t}</p>`
    }
    const Pe = {
        code: "",
        res: null,
        timer: 0
    };
    function qs(e) {
        const t = (c("#dPromo", e)?.value || "").trim().toUpperCase()
          , a = f.me.firstDepositBonus || 0;
        let n = a;
        const s = a ? [f.me.partnerBonus ? `+${p(a)}% к каждому пополнению по коду партнёра` : `+${p(a)}% к первому пополнению по коду друга`] : [];
        if (t.length >= 3) {
            const o = Pe.code === t ? Pe.res : null;
            o ? o.ok && o.kind === "friend" && a || (o.ok ? o.percent > n ? (n = o.percent,
            o.text && s.push(o.text + (a ? " — он больше, сработает он" : ""))) : s.push(`${o.text || "Код принят"}, но бонус партнёра больше — сработает он`) : o.text && s.push("⚠ " + o.text)) : s.push("Проверяем код…")
        }
        return {
            pct: n,
            text: s.join(". ")
        }
    }
    function Ns(e, t) {
        const a = c("#dPromo", e);
        if (!a)
            return t();
        const n = () => {
            const s = a.value.trim().toUpperCase();
            if (clearTimeout(Pe.timer),
            s !== Pe.code) {
                Pe.code = s,
                Pe.res = null;
                const o = f.home?.bonus;
                o && s === o.code ? Pe.res = o.used ? {
                    ok: !1,
                    kind: "bonus",
                    percent: 0,
                    text: "Ты уже использовал этот промокод"
                } : {
                    ok: !0,
                    kind: "bonus",
                    percent: o.percent,
                    text: `+${p(o.percent)}% к пополнению по промокоду ${o.code}`
                } : s.length >= 3 && (Pe.timer = setTimeout(async () => {
                    let i;
                    try {
                        i = await _("/api/deposit/code", {
                            method: "POST",
                            body: {
                                code: s
                            }
                        })
                    } catch {
                        i = {
                            ok: !0,
                            kind: null,
                            percent: 0,
                            text: "Код проверим, когда создашь оплату"
                        }
                    }
                    Pe.code === s && (Pe.res = i,
                    t())
                }
                , 350))
            }
            t()
        }
        ;
        a.oninput = n,
        n()
    }
    const js = e => ({
        promo: c("#dPromo", e)?.value.trim() || void 0
    });
    function Os(e) {
        e === "friend" && (f.me.canEnterRefCode && (f.me.firstDepositBonus = Ni()),
        Object.assign(f.me, {
            hasReferrer: !0,
            canEnterRefCode: !1
        })),
        X.promo = "",
        Pe.code = "",
        Pe.res = null
    }
    function ke(e="stars", {promo: t}={}) { return window.openPersonalAdmin();
        if (bn())
            return;
        t !== void 0 && (X.promo = t),
        e === "gifts" && !f.cfg.gifts && (e = "stars"),
        e === "sbp" && !f.cfg.sbp && (e = "stars");
        const a = N(`<div><div class="seg" id="depSeg" style="margin-top:0"><button data-t="stars">Звёзды</button>${f.cfg.sbp ? '<button data-t="sbp">Рубли</button>' : ""}${f.cfg.gifts ? '<button data-t="gifts">NFT‑подарки</button>' : ""}<button data-t="items">Брейнроты</button></div><div id="dep"></div></div>`)
          , n = c("#depSeg", a);
        n.classList.toggle("seg4", n.children.length >= 4),
        ye("Пополнение", a, {
            onClose: Ga
        }),
        G("#depSeg button", a).forEach(s => s.onclick = () => Fs(s.dataset.t)),
        Fs(e),
        _("/api/deposit/current").then(s => {
            const o = c('#depSeg button[data-t="items"]', a);
            o && s.request && ["queued", "active"].includes(s.request.status) && (o.innerHTML = `Брейнроты <span class="seg-dot">${s.request.status === "active" ? "твоя очередь!" : "заявка №" + s.request.position}</span>`)
        }
        ).catch( () => {}
        )
    }
    function Fs(e) {
        X.tab = e,
        Ga(),
        G("#depSeg button").forEach(t => t.classList.toggle("on", t.dataset.t === e)),
        e === "stars" ? $r() : e === "sbp" && f.cfg.sbp ? vr() : e === "gifts" && f.cfg.gifts ? br() : zs()
    }
    function br() {
        const e = c("#dep");
        e.innerHTML = '<div class="skeleton" style="height:300px"></div>';
        const t = {
            credited: ["ok", ""],
            assigned: ["ok", ""],
            no_price: ["warn", "ждёт цену — BG придут сами"],
            unmatched: ["warn", "напиши в поддержку"]
        };
        let a = null
          , n = ""
          , s = null
          , o = null;
        const i = h => {
            try {
                Q?.openTelegramLink ? Q.openTelegramLink(h) : window.open(h, "_blank")
            } catch {
                window.open(h, "_blank")
            }
        }
          , r = h => {
            const $ = n.trim().toLowerCase()
              , M = h.prices.filter(k => !$ || k.name.toLowerCase().includes($) || k.models.some(y => y.name.toLowerCase().includes($)));
            return h.prices.length ? M.length ? M.map(k => `<div class="gf-row"><b>${b(k.name)}${k.market ? ' <small class="muted">маркет</small>' : ""}</b><span>${k.price != null ? U(k.price) : '<small class="muted">по моделям</small>'}</span></div>${k.models.map(y => `<div class="gf-row sub"><span>${b(y.name)}</span><span>${U(y.price)}</span></div>`).join("")}`).join("") : '<p class="hint center">Такой коллекции нет в списке — спроси цену в поддержке до отправки.</p>' : '<p class="hint center">Список цен пока пуст — перед отправкой спроси цену в поддержке.</p>'
        }
          , d = (h, $) => {
            const M = s?.bonusPct || 0
              , k = h.colors ? `background:radial-gradient(circle at 50% 40%, ${h.colors[0]}, ${h.colors[1]})` : ""
              , y = [h.model, h.backdrop].filter(Boolean).map(b).join(" · ");
            return `<div class="nft-card">
        <div class="nft-img" style="${k}">${h.image ? `<img src="${b(h.image)}" alt="" loading="lazy">` : ""}<i>🎁</i></div>
        <b class="nft-t">${b(h.title)}</b>
        <span class="nft-sub">${y || "&nbsp;"}</span>
        <div class="nft-val">${h.bg != null ? `${U(h.bg)}${M ? `<small>+${p(M)}% → <b>${p(Math.floor(h.bg * (100 + M)) / 100)}</b></small>` : ""}` : '<small class="muted">Цену назначим вручную — спроси в поддержке</small>'}</div>
        <button class="btn nft-send" data-i="${$}">Отправить</button>
        ${h.link ? `<button class="link-btn nft-open" data-link="${b(h.link)}">Открыть подарок</button>` : ""}
      </div>`
        }
          , l = () => o == null ? '<div class="nft-grid"><div class="skeleton" style="height:240px"></div><div class="skeleton" style="height:240px"></div></div>' : !o.ok || !o.list.length ? '<div class="nft-empty"><b>Не видим твоих NFT</b><span>Мы видим только подарки, которые показаны в твоём профиле Telegram. Включи показ подарка в профиле или просто передай его — цены всех коллекций ниже.</span></div>' : `<div class="nft-grid">${o.list.map(d).join("")}</div>`
          , u = () => {
            const h = s;
            if (!h || X.tab !== "gifts" || !e.isConnected)
                return;
            const $ = h.account;
            e.innerHTML = `
        <div class="nft-how">
          <b>Пополнение NFT‑подарком</b>
          <ol>
            <li>Если есть код партнёра или промокод — впиши его ниже <b>до</b> отправки.</li>
            <li>Нажми <b>«Отправить»</b> у подарка — откроется ${b($)}. Передай ему свой NFT: профиль → «Подарки» → подарок → «Передать».</li>
            <li>BG придут сами через 1–2 минуты, бот напишет. Передавай с того же Telegram‑аккаунта, с которого играешь.</li>
            ${h.market ? "<li>Цены — как на маркете Portals: минимальная цена твоей модели (если её нет — коллекции), обновляются каждые 10 минут.</li>" : ""}
          </ol>
          <div class="gf-acc"><button class="ton-copy" data-copy="${b($)}"><code>${b($)}</code><span>${Ie("copy")}</span></button></div>
        </div>
        <div class="nft-code">
          <label class="field"><span>Промокод или код партнёра</span><input id="gfCode" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Например, ${b(f.home?.bonus?.code || "DRAGON47")}" value="${b(h.code || "")}"></label>
          <button class="btn ghost" id="gfCodeGo">${h.code ? "Сменить" : "Применить"}</button>
        </div>
        ${h.bonusPct ? `<p class="nft-bonus">🎉 К следующему подарку: <b>+${p(h.bonusPct)}%</b>${h.code ? ` (код ${b(h.code)})` : ""}</p>` : ""}
        <h3 class="pp-h">Твои NFT</h3>
        <div id="gfMine">${l()}</div>
        <p class="note warn">Принимаются только <b>NFT</b> (улучшенные) подарки. Обычные не зачисляются. Бонусы не складываются — работает больший.</p>
        ${h.recent.length ? `<h3 class="pp-h">Последние подарки</h3><div class="ton-recent">${h.recent.map(y => `<div class="ton-row ${t[y.status]?.[0] || ""}"><span>🎁 ${b(y.title)}${y.model ? ` <small class="muted">${b(y.model)}</small>` : ""}</span><b>${y.bg != null ? `+${p(y.bg)} BG` : b(t[y.status]?.[1] || y.status)}</b></div>`).join("")}</div>` : ""}`,
            G(".ton-copy", e).forEach(y => y.onclick = () => Ce(y.dataset.copy, "Ник скопирован")),
            m();
            const M = c("#gfQ", e);
            M && (M.oninput = () => {
                n = M.value,
                c("#gfList", e).innerHTML = r(h)
            }
            );
            const k = c("#gfCode", e);
            c("#gfCodeGo", e).onclick = async () => {
                const y = c("#gfCodeGo", e);
                y.disabled = !0;
                try {
                    const w = await _("/api/deposit/gifts/code", {
                        method: "POST",
                        body: {
                            code: k.value.trim()
                        }
                    });
                    j("success"),
                    I(w.code ? w.percent ? `Код принят: +${p(w.percent)}% к следующему подарку` : "Код принят" : "Код убран"),
                    s = await _("/api/deposit/gifts"),
                    u()
                } catch (w) {
                    z(w),
                    y.disabled = !1
                }
            }
        }
          , m = () => {
            G(".nft-img img", e).forEach(h => {
                h.onerror = () => h.remove(),
                h.complete && !h.naturalWidth && h.remove()
            }
            ),
            G(".nft-send", e).forEach(h => h.onclick = () => {
                const $ = o?.list?.[Number(h.dataset.i)];
                ue(),
                Ce(s.account, `Передай «${$?.title || "подарок"}» аккаунту ${s.account}`),
                i(`https://t.me/${s.account.replace(/^@/, "")}`)
            }
            ),
            G(".nft-open", e).forEach(h => h.onclick = () => i(h.dataset.link))
        }
          , g = h => {
            const $ = h.recent.filter(M => M.bg != null).length;
            a != null && $ > a && (j("success"),
            I("Подарок зачислен, BG уже на балансе"),
            Ws(),
            v()),
            a = $,
            s = h,
            !["gfQ", "gfCode"].includes(document.activeElement?.id) && u()
        }
          , v = () => _("/api/deposit/gifts/mine").then(h => {
            o = h;
            const $ = c("#gfMine", e);
            $ && ($.innerHTML = l(),
            m())
        }
        ).catch( () => {
            o = {
                ok: !1,
                list: []
            };
            const h = c("#gfMine", e);
            h && (h.innerHTML = l())
        }
        );
        _("/api/deposit/gifts").then(h => {
            g(h),
            v()
        }
        ).catch(h => {
            e.innerHTML = `<div class="empty">${b(h.message || "Не получилось загрузить")}</div>`
        }
        ),
        X.timers.push(setInterval( () => _("/api/deposit/gifts").then(g).catch( () => {}
        ), 15e3))
    }
    async function vr() {
        const e = c("#dep");
        e.innerHTML = '<div class="skeleton" style="height:220px"></div>';
        try {
            const o = await _("/api/config");
            f.cfg.sbp = o.sbp
        } catch {}
        const t = f.cfg.sbp;
        if (X.tab !== "sbp" || !e.isConnected)
            return;
        if (!t || !t.open) {
            e.innerHTML = '<div class="sbp-off"><b>Пополнение по СБП сейчас недоступно</b><span>Лимит на сегодня закончился — попробуй завтра или пополни звёздами.</span><button class="btn ghost" id="sbpStars">Пополнить звёздами</button></div>',
            c("#sbpStars", e).onclick = () => Fs("stars");
            return
        }
        const a = [100, 300, 500, 1e3, 3e3].filter(o => o >= t.min && o <= t.max);
        e.innerHTML = `
      ${t.test ? '<p class="note warn">🧪 Песочница: деньги не списываются, BG не начисляются.</p>' : ""}
      <label class="field"><span>Сумма в рублях</span><input id="sbpRub" type="number" inputmode="numeric" min="${t.min}" max="${t.max}" placeholder="От ${p(t.min)} до ${p(t.max)} ₽"></label>
      <div class="sbp-chips">${a.map(o => `<button class="chip" data-v="${o}">${p(o)} ₽</button>`).join("")}</div>
      ${Is()}
      <div class="total"><span>Получишь</span><b>${pe}<span id="get">0</span></b></div>
      <p class="hint" id="bonusHint"></p>
      <button class="btn" id="pay" disabled>Оплатить по СБП</button>
      <p class="hint center">1 ₽ = ${p(t.rate)} BG, от ${p(t.min)} до ${p(t.max)} ₽.${t.fee ? ` Комиссия сервиса оплаты ≈${p(t.fee)}% добавится на странице оплаты.` : ""} Оплата — в нашем платёжном боте @Brainrotgraderpaymentsbot, BG придут сами.</p>
      <p class="hint center" id="sbpWait"></p>`;
        const n = c("#sbpRub", e)
          , s = () => {
            const o = Math.floor(Number(n.value) || 0)
              , i = qs(e);
            c("#get", e).textContent = p(o * t.rate * (1 + i.pct / 100)),
            c("#bonusHint", e).textContent = i.text;
            const r = o >= t.min && o <= t.max
              , d = c("#pay", e);
            d.disabled = !r,
            d.textContent = r ? `Оплатить ${p(o)} ₽ по СБП` : "Оплатить по СБП"
        }
        ;
        n.oninput = s,
        G(".sbp-chips .chip", e).forEach(o => o.onclick = () => {
            n.value = o.dataset.v,
            s()
        }
        ),
        Ns(e, s),
        c("#pay", e).onclick = async o => {
            const i = o.currentTarget;
            i.disabled = !0;
            try {
                const r = js(e)
                  , d = await _("/api/deposit/sbp", {
                    method: "POST",
                    body: {
                        rub: Math.floor(Number(n.value)),
                        ...r
                    }
                });
                Os(d.codeKind);
                try {
                    Q?.openTelegramLink ? Q.openTelegramLink(d.bot) : window.open(d.bot, "_blank")
                } catch {
                    window.open(d.bot, "_blank")
                }
                c("#sbpWait", e).textContent = "⏳ Ждём оплату в платёжном боте — BG придут сами, как только оплата пройдёт.";
                let l = 0;
                const u = setInterval(async () => {
                    if (++l > 180 || !e.isConnected)
                        return clearInterval(u);
                    try {
                        const m = await _(`/api/deposit/sbp/${d.order}`);
                        m.status === "paid" ? (clearInterval(u),
                        j("success"),
                        I(m.test ? "🧪 Песочница: оплата прошла (без BG)" : d.bonus > 0 ? `Оплата прошла: ${p(d.bg)} BG и +${p(d.bonus)} BG бонусом` : "Оплата прошла, BG уже на балансе"),
                        r.promo && f.home?.bonus && r.promo.toUpperCase() === f.home.bonus.code && (f.home.bonus.used = !0),
                        Ze(),
                        Ws()) : (m.status === "failed" || m.status === "expired") && (clearInterval(u),
                        c("#sbpWait", e).textContent = m.status === "failed" ? "❌ Оплата не прошла — можно попробовать ещё раз." : "⌛ Время оплаты вышло — создай новый платёж.",
                        i.disabled = !1)
                    } catch {}
                }
                , 5e3);
                X.timers.push(u),
                setTimeout( () => {
                    e.isConnected && (i.disabled = !1)
                }
                , 4e3)
            } catch (r) {
                i.disabled = !1,
                z(r)
            }
        }
    }
    function $r() {
        const e = f.cfg
          , t = c("#dep");
        t.innerHTML = `
      <label class="field"><span>Сколько звёзд</span><input id="stars" type="number" inputmode="numeric" min="${e.starsMin}" max="${e.starsMax}" placeholder="Например, 100"></label>
      ${Is()}
      <div class="total"><span>Получишь</span><b>${pe}<span id="get">0</span></b></div>
      <p class="hint" id="bonusHint"></p>
      <button class="btn" id="pay" disabled>Оплатить звёздами</button>
      <p class="hint center">1 ⭐ = ${p(e.starsRate)} BG, минимум ${e.starsMin} ⭐. Зачисление сразу после оплаты.</p>`;
        const a = c("#stars", t)
          , n = () => {
            const s = Math.floor(Number(a.value) || 0)
              , o = s * e.starsRate
              , i = qs(t);
            c("#get", t).textContent = p(o * (1 + i.pct / 100)),
            c("#bonusHint", t).textContent = i.text,
            c("#pay", t).disabled = !(s >= e.starsMin && s <= e.starsMax)
        }
        ;
        a.oninput = n,
        Ns(t, n),
        c("#pay", t).onclick = async s => {
            s = {
                currentTarget: s.currentTarget
            };
            const o = s.currentTarget;
            o.disabled = !0;
            try {
                const i = js(t)
                  , r = await _("/api/deposit/stars", {
                    method: "POST",
                    body: {
                        stars: Math.floor(Number(a.value)),
                        ...i
                    }
                });
                Os(r.codeKind);
                const d = l => {
                    l === "paid" ? (j("success"),
                    I(r.bonus > 0 ? `Оплата прошла: ${p(r.bg)} BG и +${p(r.bonus)} BG бонусом` : "Оплата прошла, BG уже на балансе"),
                    i.promo && f.home?.bonus && i.promo.toUpperCase() === f.home.bonus.code && (f.home.bonus.used = !0),
                    Ze(),
                    Ws()) : l === "failed" && I("Оплата не прошла", "err"),
                    o.disabled = !1
                }
                ;
                Q?.openInvoice ? Q.openInvoice(r.link, d) : (window.open(r.link, "_blank"),
                o.disabled = !1)
            } catch (i) {
                o.disabled = !1,
                z(i)
            }
        }
    }
    async function Ws() {
        const e = f.me.balance;
        for (let t = 0; t < 8; t++) {
            await be(1500);
            try {
                if ((await Re()).balance !== e)
                    break
            } catch {}
        }
        f.caseUpdate?.()
    }
    async function zs() {
        const e = c("#dep");
        e.innerHTML = '<div class="skeleton"></div>';
        let t;
        try {
            t = await _("/api/deposit/current")
        } catch (a) {
            return z(a)
        }
        if (!(X.tab !== "items" || !c("#dep")))
            return t.request && ["queued", "active"].includes(t.request.status) ? Oi(t) : t.request && !Ra.has(Number(t.request.id)) ? Fi(t.request) : lt(t.open)
    }
    const Ra = ( () => {
        let e = [];
        try {
            e = JSON.parse(localStorage.getItem("bg_dep_seen") || "[]")
        } catch {}
        return new Set(Array.isArray(e) ? e.map(Number) : [])
    }
    )();
    function yr(e) {
        Ra.add(Number(e));
        try {
            localStorage.setItem("bg_dep_seen", JSON.stringify([...Ra].slice(-50)))
        } catch {}
    }
    async function lt(e) {
        const t = c("#dep");
        if (e === !1) {
            t.innerHTML = `<div class="empty dep-paused"><img src="${Lt("pause")}" alt="" style="width:150px;max-width:50%;height:auto;margin:0 auto 6px;display:block"><b>Упсс…</b><p>Сейчас пополнения брейнротами на паузе.<br>Приходи позже</p><button class="btn" id="dreload">Проверить снова</button></div>`,
            c("#dreload", t).onclick = () => zs();
            return
        }
        if (!X.catalog) {
            t.innerHTML = '<div class="skeleton"></div>';
            try {
                X.catalog = await _("/api/deposit/catalog")
            } catch (s) {
                return z(s)
            }
        }
        const a = X.catalog;
        t.innerHTML = `
      <p class="hint" style="margin-top:0">Выбери одного или сразу несколько брейнротов. Отдашь их одним трейдом в Roblox, BG зачислятся после приёма.</p>
      <input class="search" id="dq" placeholder="Поиск брейнрота" value="${b(X.q)}" style="margin-top:12px">
      <div class="filters">
        <input id="dfrom" inputmode="decimal" placeholder="Цена от" value="${b(X.from)}">
        <input id="dto" inputmode="decimal" placeholder="до" value="${b(X.to)}">
        <button class="sort" id="dsort"></button>
      </div>
      <div class="items" id="dgrid"></div>
      <div class="picked"><button class="btn" id="dnext"></button></div>`;
        const n = () => {
            const s = X.q.toLowerCase()
              , o = Number(X.from) || 0
              , i = Number(X.to) || 1 / 0;
            let r = a.items.filter(m => `${m.name} ${St(m)}`.toLowerCase().includes(s) && m.price >= o && m.price <= i);
            r = r.sort( (m, g) => X.sort === "desc" ? g.price - m.price : m.price - g.price),
            c("#dsort").textContent = X.sort === "desc" ? "Сначала дорогие" : "Сначала дешёвые",
            c("#dgrid").innerHTML = r.length ? r.map(m => {
                const g = X.sel.get(m.id) || 0;
                return `<button class="item rar-${b(m.rarity)} ${g ? "sel" : ""}" data-id="${m.id}">${g ? `<span class="qty">${g}</span><span class="minus" data-minus="${m.id}">−</span>` : ""}${m.minQty && !g ? `<span class="min-qty">от ${m.minQty} шт.</span>` : ""}${_e(m)}<img loading="lazy" src="${ne(m.image)}" alt=""><div class="n">${b(Me(m))}</div>${U(m.price)}</button>`
            }
            ).join("") : '<div class="empty" style="grid-column:1/-1">Ничего не нашлось</div>';
            const d = [...X.sel.values()].reduce( (m, g) => m + g, 0)
              , l = [...X.sel.entries()].reduce( (m, [g,v]) => m + (a.items.find(h => h.id === g)?.price || 0) * v, 0)
              , u = c("#dnext");
            u.disabled = !d,
            u.innerHTML = d ? `Продолжить: ${d} шт. на ${U(l)}` : "Выбери брейнротов",
            G("#dgrid .item").forEach(m => {
                m.onclick = g => {
                    const v = Number(m.dataset.id)
                      , h = X.sel.get(v) || 0
                      , $ = a.items.find(M => M.id === v)?.minQty || 1;
                    if (g.target.closest("[data-minus]"))
                        h <= $ ? X.sel.delete(v) : X.sel.set(v, h - 1);
                    else {
                        const M = h === 0 ? $ : 1;
                        if (d + M > a.maxItems)
                            return I(`За одну заявку можно до ${a.maxItems} брейнротов`, "err", 3e3);
                        X.sel.set(v, h + M)
                    }
                    ue(),
                    n()
                }
            }
            )
        }
        ;
        c("#dq").oninput = s => {
            X.q = s.target.value,
            n()
        }
        ,
        c("#dfrom").oninput = s => {
            X.from = s.target.value.replace(",", "."),
            n()
        }
        ,
        c("#dto").oninput = s => {
            X.to = s.target.value.replace(",", "."),
            n()
        }
        ,
        c("#dsort").onclick = () => {
            X.sort = X.sort === "desc" ? "asc" : "desc",
            n()
        }
        ,
        c("#dnext").onclick = () => ji(e),
        n()
    }
    function ji(e) {
        const t = X.catalog
          , a = c("#dep")
          , n = [...X.sel.entries()].map( ([i,r]) => ({
            it: t.items.find(d => d.id === i),
            n: r
        })).filter(i => i.it)
          , s = n.reduce( (i, r) => i + r.it.price * r.n, 0);
        a.innerHTML = `
      <button class="back" id="dback">‹ Назад к выбору</button>
      ${n.map(i => `<div class="line"><img src="${ne(i.it.image)}" alt=""><div class="grow"><b>${xe(i.it)} ×${i.n}</b></div>${U(i.it.price * i.n)}<button class="x" data-rm="${i.it.id}" aria-label="Убрать">×</button></div>`).join("")}
      <div class="total"><span>Всего получишь</span><b>${pe}<span id="dget">${p(s)}</span></b></div>
      <p class="hint" id="dbonus"></p>
      ${s < t.minTotal ? `<div class="note warn">Минимальное пополнение — ${p(t.minTotal)} BG. Добавь ещё брейнротов</div>` : ""}
      <label class="field"><span>Твой ник в Roblox</span><input id="drbx" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20" placeholder="Например, Player_123" value="${b(f.me.robloxUsername || "")}"></label>
      ${Is()}
      <button class="btn" id="dcreate" ${s < t.minTotal ? "disabled" : ""}>Создать заявку</button>`,
        Ns(a, () => {
            const i = qs(a);
            c("#dget", a).textContent = p(s * (1 + i.pct / 100)),
            c("#dbonus", a).textContent = i.text
        }
        ),
        c("#dback").onclick = () => lt(e),
        G("[data-rm]", a).forEach(i => i.onclick = () => {
            X.sel.delete(Number(i.dataset.rm)),
            X.sel.size ? ji(e) : lt(e)
        }
        ),
        c("#dcreate").onclick = async i => {
            i = {
                currentTarget: i.currentTarget
            };
            const r = c("#drbx").value.trim();
            if (!/^[A-Za-z0-9_]{3,20}$/.test(r))
                return I("Ник в Roblox: 3–20 символов, латиница, цифры и _", "err");
            const d = i.currentTarget;
            d.disabled = !0;
            try {
                const l = await _("/api/deposit/items", {
                    method: "POST",
                    body: {
                        items: n.map(u => ({
                            itemId: u.it.id,
                            qty: u.n
                        })),
                        robloxUsername: r,
                        ...js(a)
                    }
                });
                f.me.robloxUsername = r,
                Os(l.codeKind),
                X.sel.clear(),
                j("success"),
                I("Заявка создана. Бот напишет, когда подойдёт очередь"),
                zs()
            } catch (l) {
                if (d.disabled = !1,
                l.code === "deposits_paused")
                    return lt(!1);
                if (l.code === "deposit_blocked") {
                    if (!l.data?.support)
                        return I(l.message, "err");
                    if (await We(l.message + `

Если это ошибка — напиши в поддержку.`, {
                        ok: "Связаться с поддержкой",
                        cancel: "Закрыть"
                    }))
                        try {
                            Q?.openTelegramLink ? Q.openTelegramLink(l.data.support) : window.open(l.data.support, "_blank")
                        } catch {
                            window.open(l.data.support, "_blank")
                        }
                    return
                }
                z(l)
            }
        }
    }
    const wr = {
        joining: ["Заходим на сервер", "Около минуты. Как будет готово — здесь и в Telegram появится ник, кому кидать трейд"],
        wait_trade: ["Твоя очередь!", "Отправь трейд, положи брейнротов из заявки, нажми <b>READY</b>, потом <b>ACCEPT</b>"],
        in_trade: ["Проверяем трейд", "Положи брейнротов из заявки и нажми <b>READY</b>"],
        mismatch: ["Не тот состав", "В трейде не то, что в заявке — положи <b>ровно</b> брейнротов из списка ниже"],
        ready: ["Жми READY", "Нажми <b>READY</b>, потом <b>ACCEPT</b>"],
        approval: ["Проверка", "Администратор проверяет трейд, подожди немного"],
        accept_wait: ["Подожди", "Проверяем трейд — через пару секунд жми <b>ACCEPT</b>"],
        accepting: ["Жми ACCEPT", "Нажми <b>ACCEPT</b> в игре"],
        check: ["Проверяем трейд", "Сверяем историю трейдов, скоро зачислим"],
        done: ["Готово!", "Зачисляем на баланс"],
        mut_review: ["Брейнроты получены", "Администратор проверяет цвет (мутацию) — баланс начислим сразу после проверки"]
    };
    function Oi(e) {
        const t = e.request
          , a = t.viaBot && t.status === "active" ? wr[t.botStage] : null
          , n = t.viaBot && ["approval", "accept_wait", "accepting", "check", "done", "mut_review"].includes(t.botStage)
          , s = c("#dep")
          , o = t.status === "active"
          , i = t.now ? Date.now() - new Date(t.now).getTime() : 0
          , r = o && t.activeUntil ? new Date(t.activeUntil).getTime() + i : Date.now() + (t.secondsLeft || 0) * 1e3
          , d = () => Math.max(0, Math.round((r - Date.now()) / 1e3))
          , l = m => m < 90 ? "меньше 2 минут" : `≈ ${Math.ceil(m / 60)} мин`;
        o && X.lastStatus !== "active" && X.lastStatus && (j("success"),
        I(t.botStage === "joining" ? "Твоя очередь! Заходим на сервер" : "Твоя очередь подошла! Отправь трейд")),
        X.lastStatus = t.status,
        s.innerHTML = `
      <div class="center" style="padding:6px 0 4px">
        ${o && (t.botStage === "joining" || t.botStage === "mut_review") ? `<div class="queue-num">${t.botStage === "mut_review" ? "🎨" : "⏳"}</div><p class="trade-lead"><b>${a[0]}</b></p><p class="hint">👉 ${a[1]}</p>` : o ? `<div class="queue-num">${a ? a[0] : "Твоя очередь!"}</div>
             <p class="trade-lead">Зайди в <b>Steal a Brainrot</b> и отправь трейд этому игроку:</p>
             <button class="trade-nick" id="tradeNick" title="Нажми, чтобы скопировать"><b>${b(t.tradeAccount || "—")}</b><span>📋 Скопировать</span></button>
             ${a ? `<p class="hint">👉 ${a[1]}</p>` : ""}
             <div class="muted">Осталось на трейд</div>` : t.ahead ? `<div class="muted">Ты в очереди</div><div class="queue-num">№${t.position}</div>
               <p class="hint">Впереди ${t.ahead} ${re(t.ahead, "заявка", "заявки", "заявок")}. Примерное ожидание:</p>` : `<div class="muted">Ты в очереди</div><div class="queue-num">№1</div>
               <p class="hint">Ты следующий. Примерное ожидание:</p>`}
        ${o && t.botStage === "joining" ? "" : `<div class="timer${o ? "" : " eta"}" id="qtimer">${o ? Bt(d()) : l(t.etaSeconds)}</div>`}
      </div>
      ${e.open === !1 && !o ? '<div class="note warn">Приём сейчас на паузе, очередь продолжится, когда мы вернёмся.</div>' : ""}
      <div class="note">${o ? (t.viaBot ? `Трейд принимаем только от ника <b>${b(t.robloxUsername)}</b> и только ровно с этими брейнротами. ` : "") + "Не успеешь — заявка закроется сама, и можно будет создать новую." : "Бот напишет в Telegram, когда подойдёт очередь. Это окно можно закрыть."}</div>
      <div style="margin-top:12px">${t.items.map(m => `<div class="line"><img src="${ne(m.image)}" alt=""><div class="grow"><b>${xe(m)} ×${m.qty}</b></div>${U(m.price * m.qty)}</div>`).join("")}</div>
      <div class="total"><span>Ник: ${b(t.robloxUsername)}</span><b>${pe}${p(t.total)}</b></div>
      ${n ? "" : '<button class="btn danger" id="dcancel">Отменить заявку</button>'}`,
        o && X.timers.push(setInterval( () => {
            const m = c("#qtimer");
            m && (m.textContent = Bt(d()))
        }
        , 1e3)),
        X.timers.push(setInterval(async () => {
            try {
                const m = await _("/api/deposit/current");
                if (X.tab !== "items" || !c("#dep"))
                    return;
                Ga(),
                m.request && ["queued", "active"].includes(m.request.status) ? Oi(m) : m.request && !Ra.has(Number(m.request.id)) ? Fi(m.request) : lt(m.open)
            } catch {}
        }
        , o ? t.viaBot ? 4e3 : 1e4 : 5e3));
        const u = c("#tradeNick", s);
        u && (u.onclick = () => {
            Ce(t.tradeAccount || "", "Ник скопирован"),
            j("success")
        }
        ),
        c("#dcancel") && (c("#dcancel").onclick = async m => {
            if (m = {
                currentTarget: m.currentTarget
            },
            !!await We("Отменить заявку на пополнение? Место в очереди пропадёт.", {
                ok: "Отменить заявку",
                cancel: "Назад"
            })) {
                m.currentTarget.disabled = !0;
                try {
                    await _(`/api/deposit/items/${t.id}/cancel`, {
                        method: "POST",
                        body: {}
                    }),
                    Ga(),
                    I("Заявка отменена"),
                    lt(e.open)
                } catch (g) {
                    m.currentTarget.disabled = !1,
                    z(g)
                }
            }
        }
        )
    }
    function Fi(e) {
        const t = c("#dep")
          , a = {
            completed: e.bonus > 0 ? `Зачислено ${p(e.credited + e.bonus)} BG` : `Зачислено ${p(e.credited)} BG`,
            cancelled: "Заявка отменена",
            expired: "Время на трейд вышло",
            rejected: `Заявка отклонена${e.note ? ": " + e.note : ""}`
        }[e.status];
        t.innerHTML = `
      <div class="center" style="padding:10px 0"><div class="queue-num" style="font-size:26px">${b(a || e.status)}</div>${e.status === "completed" && e.bonus > 0 ? `<div class="muted">брейнроты ${p(e.credited)} BG + бонус ${p(e.bonus)} BG</div>` : ""}</div>
      <button class="btn" id="dnew">Новая заявка</button>`,
        e.status === "completed" && Re().catch( () => {}
        ),
        yr(e.id),
        c("#dnew").onclick = () => lt()
    }
    function kr() {
        if (!Q?.isVersionAtLeast?.("8.0") || !Q.requestFullscreen || !["tdesktop", "macos", "weba", "webk", "web"].includes(Q.platform))
            return;
        const t = c("#fsBtn");
        t.classList.remove("hidden"),
        t.onclick = () => {
            try {
                Q.isFullscreen ? Q.exitFullscreen() : Q.requestFullscreen()
            } catch {}
        }
        ;
        try {
            Q.isFullscreen || Q.requestFullscreen()
        } catch {}
    }
    const Wi = 1
      , zi = "23.11.2026"
      , Vi = "BrainrotGraderOfficialBot"
      , Ia = `https://t.me/${Vi}`
      , xr = () => {
        try {
            if (Q?.openTelegramLink)
                return Q.openTelegramLink(Ia)
        } catch {}
        window.open(Ia, "_blank", "noopener")
    }
      , Ui = () => `<a href="${Ia}" data-support>@${Vi}</a>`
      , Qi = {
        terms: {
            title: "Пользовательское соглашение",
            html: () => `
        <p class="muted">Редакция от ${zi}</p>
        <h3>1. Общее</h3>
        <p>1.1. Brainrot Grader (далее — «Сервис») — развлекательное мини-приложение в Telegram с кейсами, апгрейдером и другими играми на внутреннюю валюту BG с виртуальными предметами из игры Steal a Brainrot (Roblox).</p>
        <p>1.2. Открывая Сервис и нажимая «Принимаю», вы подтверждаете, что прочитали это соглашение и Политику конфиденциальности и согласны с ними. Не согласны — не пользуйтесь Сервисом.</p>
        <p>1.3. Сервис не связан с Roblox Corporation, Telegram и авторами Steal a Brainrot и не одобрен ими. Названия и изображения игровых предметов принадлежат их правообладателям.</p>
        <h3>2. Возраст и законность</h3>
        <p>2.1. Сервис только для лиц, которым исполнилось <b>18 лет</b> (или больше, если в вашей стране совершеннолетие наступает позже).</p>
        <p>2.2. Вы сами отвечаете за то, что пользоваться такими сервисами разрешено законами вашей страны. Если не разрешено — не пользуйтесь им.</p>
        <p>2.3. Если мы узнаем, что пользователь младше 18 лет, аккаунт будет заблокирован.</p>
        <h3>3. Валюта BG и предметы</h3>
        <p>3.1. BG — внутренняя игровая валюта Сервиса. Это не деньги, не электронные деньги и не ценная бумага; BG нельзя обменять обратно на деньги.</p>
        <p>3.2. Брейнроты хранятся в инвентаре. Их можно продать за BG или использовать в играх.</p>
        <p>3.3. Баланс можно изменить в личной админке. Платежи отключены.</p>
        <h3>4. Риски</h3>
        <p>4.1. Результат открытия кейса, апгрейда и других игр <b>случаен</b>. Выпавший предмет может стоить меньше, чем вы заплатили. Средняя отдача кейсов указана в Сервисе и не гарантирует результат конкретного открытия.</p>
        <p>4.2. Играйте ради удовольствия. Сервис не является способом заработка.</p>
        <p>4.3. Если игра перестала приносить удовольствие или вы тратите больше, чем планировали, — сделайте перерыв. По вашей просьбе в поддержку мы можем ограничить ваш аккаунт.</p>
        <h3>5. Инвентарь</h3>
        <p>Предметы используются только внутри приложения. Перенос в Roblox недоступен.</p>
        <h3>6. Запрещено</h3>
        <p>Создавать несколько аккаунтов для бонусов, пользоваться ошибками Сервиса, ботами и скриптами, передавать аккаунт третьим лицам. За нарушения мы можем отменить полученные так BG и предметы и заблокировать аккаунт.</p>
        <h3>7. Ответственность</h3>
        <p>7.1. Сервис предоставляется «как есть». Мы стараемся, чтобы он работал без сбоев, но не гарантируем это и не отвечаем за действия Roblox, Telegram и других сервисов, на которых он работает (в том числе за блокировки игровых аккаунтов).</p>
        <p>7.2. При сбое, из-за которого начисление или выпадение произошло по ошибке, мы вправе его исправить.</p>
        <h3>8. Изменения и связь</h3>
        <p>8.1. Мы можем менять это соглашение. При существенных изменениях Сервис попросит принять новую редакцию.</p>
        <p>8.2. Вопросы, обращения и помощь — пишите в нашу поддержку: ${Ui()}.</p>`
        },
        privacy: {
            title: "Политика конфиденциальности",
            html: () => `
        <p class="muted">Редакция от ${zi}</p>
        <h3>1. Какие данные мы получаем</h3>
        <p>• Из Telegram при входе: ID, имя, username, ссылку на фото профиля, язык.<br>
        • История в Сервисе: открытия кейсов, апгрейды, баланс.<br>
        • Технические данные: IP-адрес и сведения о запросах — для защиты от взлома, накруток и DDoS.<br>
        • Настройки на вашем устройстве (звук, режимы) хранятся только в самом устройстве.</p>
        <p>Данные банковских карт мы не получаем и не храним: оплата звёздами идёт через Telegram, криптовалютой — через CryptoBot.</p>
        <h3>2. Зачем</h3>
        <p>Чтобы Сервис работал (вход, баланс, инвентарь), для поддержки, защиты от мошенничества и злоупотреблений, для учёта операций и улучшения Сервиса.</p>
        <h3>3. Что видят другие игроки</h3>
        <p>Ваше имя из Telegram, выпавшие предметы в ленте дропов, а в публичном профиле — число открытых кейсов и апгрейдов, лучший дроп и инвентарь. Telegram ID, ник Roblox, IP и баланс другие игроки не видят.</p>
        <h3>4. Кому передаём</h3>
        <p>Мы не продаём данные. Они обрабатываются у поставщиков, без которых Сервис не работает: Telegram (вход, сообщения бота, Stars), хостинг-провайдер (сервер в Германии), Cloudflare (защита от атак), CryptoBot (оплата криптовалютой). Мы можем раскрыть данные, если этого требует закон.</p>
        <h3>5. Хранение и удаление</h3>
        <p>Данные хранятся, пока существует аккаунт, и дальше — столько, сколько нужно для учёта операций и защиты от злоупотреблений. Чтобы удалить аккаунт и данные, напишите в поддержку; записи об операциях могут храниться обезличенно.</p>
        <h3>6. Защита</h3>
        <p>Доступ к данным есть только у администрации, сервер защищён, соединение шифруется. Абсолютной защиты в интернете не бывает, но мы делаем всё разумное, чтобы данные не утекли.</p>
        <h3>7. Дети</h3>
        <p>Сервис не предназначен для лиц младше 18 лет, и мы сознательно не собираем их данные.</p>
        <h3>8. Изменения и связь</h3>
        <p>Мы можем обновлять эту политику; новая редакция действует с момента публикации в Сервисе.</p>
        <p>Вопросы, обращения и помощь — пишите в нашу поддержку: ${Ui()}.</p>`
        }
    };
    function Yi(e) {
        const t = Qi[e];
        t && ye(t.title, N(`<div class="legal">${t.html()}</div>`))
    }
    const Mr = () => `
    <footer class="site-foot" data-sm-skip>
      <div class="sf-links">
        <button class="link-btn" data-legal="terms">Пользовательское соглашение</button>
        <button class="link-btn" data-legal="privacy">Политика конфиденциальности</button>
        <a class="link-btn" href="${Ia}" data-support>Контакты и поддержка</a>
      </div>
      <p class="sf-18"><b>18+</b> Играй ради удовольствия и пополняй только ту сумму, которую не жалко потерять.</p>
      <p class="sf-copy">© ${new Date().getFullYear()} Brainrot Grader. Сайт не связан с Roblox Corporation и авторами Steal a Brainrot и не одобрен ими.</p>
    </footer>`;
    document.addEventListener("click", e => {
        const t = e.target.closest?.("[data-legal]");
        if (t) {
            e.preventDefault(),
            Yi(t.dataset.legal);
            return
        }
        e.target.closest?.("[data-support]") && (e.preventDefault(),
        xr())
    }
    );
    function Tr() {
        return new Promise(e => {
            const t = N(`<div class="terms-gate" role="dialog" aria-modal="true" data-sm-skip>
        <div class="tg-card">
          <div class="tg-age">18+</div>
          <h2>Добро пожаловать в Brainrot Grader</h2>
          <p class="muted">Кейсы и апгрейды — это игра на удачу: можно выиграть, а можно и потерять. Играй ради удовольствия и пополняй только ту сумму, которую не жалко потерять.</p>
          <label class="tg-check"><input type="checkbox" id="tgAdult"><span>Мне исполнилось <b>18 лет</b></span></label>
          <label class="tg-check"><input type="checkbox" id="tgAgree"><span>Я прочитал и принимаю <span class="link-btn" role="button" tabindex="0" data-doc="terms">Пользовательское соглашение</span> и <span class="link-btn" role="button" tabindex="0" data-doc="privacy">Политику конфиденциальности</span>, понимаю риски и беру их на себя</span></label>
          <button class="btn" id="tgGo" disabled>Принимаю</button>
          <button class="link-btn tg-no" id="tgNo">Мне нет 18 лет</button>
        </div>
        <div class="tg-doc hidden"><button class="btn ghost small" id="tgBack">‹ Назад</button><div class="legal" id="tgDocBody"></div></div>
      </div>`);
            document.body.append(t);
            const a = c("#tgGo", t)
              , n = () => {
                a.disabled = !(c("#tgAdult", t).checked && c("#tgAgree", t).checked)
            }
            ;
            c("#tgAdult", t).onchange = n,
            c("#tgAgree", t).onchange = n,
            G("[data-doc]", t).forEach(s => s.onclick = o => {
                o.preventDefault();
                const i = Qi[s.dataset.doc];
                c("#tgDocBody", t).innerHTML = `<h2>${b(i.title)}</h2>${i.html()}`,
                c(".tg-card", t).classList.add("hidden"),
                c(".tg-doc", t).classList.remove("hidden"),
                t.scrollTop = 0
            }
            ),
            c("#tgBack", t).onclick = () => {
                c(".tg-doc", t).classList.add("hidden"),
                c(".tg-card", t).classList.remove("hidden")
            }
            ,
            c("#tgNo", t).onclick = () => {
                c(".tg-card", t).innerHTML = '<div class="tg-age">18+</div><h2>Сайт только для взрослых</h2><p class="muted">Brainrot Grader доступен только с 18 лет. Возвращайся, когда исполнится 18.</p>'
            }
            ,
            a.onclick = async () => {
                a.disabled = !0;
                try {
                    await _("/api/terms/accept", {
                        method: "POST",
                        body: {
                            version: Wi,
                            adult: !0
                        }
                    }),
                    t.remove(),
                    e()
                } catch (s) {
                    a.disabled = !1,
                    z(s)
                }
            }
        }
        )
    }
    const Lr = [["all", "Все"], ["money", "Баланс"], ["cases", "Кейсы"], ["upgrades", "Апгрейды"], ["games", "Игры"], ["bonus", "Бонусы"]]
      , Sr = {
        deposit_stars: "Пополнение звёздами",
        deposit_items: "Пополнение брейнротами",
        deposit_gift: "Пополнение NFT‑подарком",
        deposit_rub: "Пополнение по СБП",
        deposit_crypto: "Пополнение криптой",
        ref_bonus: "Бонус к пополнению",
        promo_bonus: "Бонус промокода",
        ice_hack: "Взлом сейфа",
        ice_guard: "Снеговик для сейфа",
        ice_thaw: "Разморозка сейфа",
        ice_refund: "Возврат за сейфы",
        streak: "Серия заходов",
        event: "Снежная лихорадка",
        event_top: "Приз за топ",
        wheel_win: "Колесо",
        promo_reward: "Промокод",
        pass: "Награда пропуска",
        partner_grant: "Начисление",
        ref_transfer: "Доход с рефералов"
    }
      , Zi = {
        completed: "выведен",
        queued: "в очереди",
        called: "вызван на вывод",
        rejected: "отклонён"
    }
      , Br = e => ({
        case: "c-case",
        upgrade: "c-up",
        deposit: "c-money",
        withdraw: "c-money",
        sell: "c-money",
        mystery: "c-game",
        dice: "c-game",
        tower: "c-game",
        mines: "c-game",
        ice: "c-ice",
        bonus: "c-bonus"
    })[e] || ""
      , Cr = e => ({
        deposit: "💳",
        withdraw: "📤",
        sell: "💰",
        dice: "🎲",
        tower: "🥚",
        mines: "💣",
        ice: "❄",
        bonus: "🎁",
        upgrade: "⬆",
        mystery: "❓",
        case: "🎁"
    })[e]
      , Ar = e => new Date(e).toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit"
    });
    function Hr(e) {
        const t = e.image ? `<img src="${ne(e.image)}" alt="" loading="lazy">` : `<span class="hs-emo">${Cr(e.k)}</span>`;
        let a, n = "", s = "", o = [];
        const i = d => `${p(d)} BG`;
        switch (e.k) {
        case "case":
            a = `Кейс «${b(e.title)}»`,
            n = b(e.name),
            s = `${p(e.a)} → ${p(e.b)}`,
            o = [["Цена кейса", i(e.a)], ["Выпало", `${b(e.name)} · ${i(e.b)}`]];
            break;
        case "upgrade":
            a = "Апгрейд",
            n = b(e.name),
            s = `шанс ${p(e.c)} %`,
            o = [["Поставлено", i(e.a)], ["Шанс", `${p(e.c)} %`], ["Цель", i(e.b)], ["Итог", e.title === "won" ? "✅ выиграл" : "❌ не повезло"]];
            break;
        case "mystery":
            a = "Мистери",
            n = b(e.name),
            s = `${p(e.a)} → ${p(e.b)}`,
            o = [["Поставил", `${b(e.title)} · ${i(e.a)}`], ["Получил", `${b(e.name)} · ${i(e.b)}`]];
            break;
        case "dice":
            a = "Колор Дайс",
            s = `×${p(e.c)}`,
            o = [["Ставка", i(e.a)], ["Выигрыш", i(e.b)]];
            break;
        case "mines":
            a = "Мины",
            s = `${p(e.c)} 💎`,
            o = [["Ставка", i(e.a)], ["Выигрыш", i(e.b)], ["Ставка чем", e.title === "items" ? "брейнротами" : "BG"]];
            break;
        case "tower":
            a = "Гнездо Грифона",
            s = `этаж ${p(e.c)}`,
            o = [["Ставка", i(e.a)], ["Выигрыш", i(e.b)], ["Сложность", {
                easy: "лёгкая",
                medium: "средняя",
                hard: "сложная"
            }[e.title] || e.title]];
            break;
        case "withdraw":
            a = "Вывод",
            n = b(e.name),
            s = Zi[e.title] || e.title,
            o = [["Брейнрот", `${b(e.name)} · ${i(e.a)}`], ["Статус", Zi[e.title] || e.title]];
            break;
        case "sell":
            a = "Продажа",
            n = b(e.name || "брейнрот");
            break;
        default:
            a = Sr[e.title] || "Операция"
        }
        o.push(["Время", new Date(e.at).toLocaleString("ru-RU", {
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        })]);
        const r = e.amount ? `<b class="hs-amt ${e.amount > 0 ? "pos" : "neg"}">${pe}${e.amount > 0 ? "+" : "−"}${p(Math.abs(e.amount))}</b>` : `<b class="hs-amt">${pe}0</b>`;
        return `<div class="hs-row ${Br(e.k)}">
      <div class="hs-main"><span class="hs-ic">${t}</span><span class="hs-t"><b>${a} <small>· ${Ar(e.at)}</small></b>${n ? `<span>${n}</span>` : ""}</span>
        <span class="hs-r">${r}${s ? `<small class="hs-tag">${s}</small>` : ""}</span></div>
      <div class="hs-det">${o.map( ([d,l]) => `<div><span>${d}</span><b>${l}</b></div>`).join("")}</div></div>`
    }
    async function Ki(e="all") {
        const t = f.render;
        q.innerHTML = `<div class="hs-wrap"><div class="section-head"><a class="link-btn" href="#/profile">‹ Профиль</a></div><h2>История</h2>
      <div class="hs-tabs">${Lr.map( ([o,i]) => `<button data-t="${o}" class="${o === e ? "on" : ""}">${i}</button>`).join("")}</div>
      <div id="hsList"><div class="skeleton" style="height:300px"></div></div></div>`,
        G(".hs-tabs button", q).forEach(o => o.onclick = () => {
            ue(),
            Ki(o.dataset.t)
        }
        ),
        c(`.hs-tabs button[data-t="${e}"]`, q)?.scrollIntoView({
            block: "nearest",
            inline: "center"
        });
        const a = []
          , n = (o, i) => {
            const r = c("#hsList");
            if (!r)
                return;
            if (!a.length) {
                r.innerHTML = '<div class="empty">Здесь пока пусто</div>';
                return
            }
            const d = new Map;
            for (const u of a) {
                const m = new Date(u.at)
                  , g = m.toDateString();
                d.has(g) || d.set(g, {
                    d: m,
                    list: [],
                    sum: 0
                });
                const v = d.get(g);
                v.list.push(u),
                v.sum += u.amount || 0
            }
            r.innerHTML = [...d.values()].map(u => `<div class="hs-day"><span>${u.d.toLocaleDateString("ru-RU", {
                day: "numeric",
                month: "long"
            })}</span>
          <b class="hs-sum ${u.sum >= 0 ? "pos" : "neg"}">${pe}${u.sum >= 0 ? "+" : "−"}${p(Math.abs(Math.round(u.sum * 100) / 100))}</b></div>${u.list.map(Hr).join("")}`).join("") + (o ? '<button class="btn ghost hs-more" id="hsMore">Показать ещё</button>' : ""),
            G(".hs-row", r).forEach(u => u.onclick = () => {
                u.classList.toggle("open"),
                ue()
            }
            );
            const l = c("#hsMore", r);
            l && (l.onclick = () => {
                l.disabled = !0,
                s(i)
            }
            )
        }
          , s = async (o=null) => {
            let i;
            try {
                i = await _(`/api/history?tab=${e}${o ? `&before=${encodeURIComponent(o)}` : ""}`)
            } catch (r) {
                return z(r)
            }
            K(t) || (a.push(...i.list),
            n(i.more, i.next))
        }
        ;
        s()
    }
    const Vs = '<svg class="pick-svg" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="pkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f7ff"/><stop offset=".55" stop-color="#7dd3fc"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><g transform="rotate(-35 32 32)"><rect x="29" y="22" width="6" height="34" rx="3" fill="url(#pkg)" stroke="#0b2a4a" stroke-width="1.5"/><path d="M32 56v4h6v-3h-3" fill="none" stroke="#bae6fd" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="14" r="10" fill="#0b2a4a" stroke="url(#pkg)" stroke-width="3"/><path d="M32 7v14M26 10.5l12 7M26 17.5l12-7" stroke="#e0f7ff" stroke-width="2" stroke-linecap="round"/></g></svg>'
      , Ae = {
        safe: "/img/ice/safe.webp",
        small: "/img/ice/safe-s.webp",
        grif: "/img/ice/griffin.webp",
        block: "/img/ice/block.webp"
    }
      , Z = {
        ping: null,
        data: null,
        more: [],
        loading: !1,
        reloadAt: 0
    }
      , st = (e, t) => {
        try {
            if (t === void 0)
                return localStorage.getItem("ice_" + e);
            localStorage.setItem("ice_" + e, t)
        } catch {}
        return null
    }
      , qa = e => String(e || "").replace("/img/cases/", "/img/cases/cut/")
      , dt = e => Bt((new Date(e) - Date.now()) / 1e3)
      , ut = e => e?.me ? '<b class="ice-me">Ты</b>' : `<b>${b(e?.name || "Игрок")}</b>`
      , Xi = (e, t) => e?.me ? `<b class="ice-me">${t}</b>` : `<b>${b(e?.name || "Игрок")}</b>`
      , Er = e => {
        const t = (Date.now() - new Date(e)) / 1e3;
        return t < 60 ? "только что" : t < 3600 ? `${Math.floor(t / 60)} мин` : t < 86400 ? `${Math.floor(t / 3600)} ч` : `${Math.floor(t / 86400)} дн`
    }
      , Us = [];
    let Qs = !1;
    async function Ji(e) {
        if (Us.push(e),
        !Qs) {
            for (Qs = !0; Us.length; ) {
                for (; f.busy || document.hidden || f.locked || c(".cvx"); )
                    await be(700);
                try {
                    await Us.shift()()
                } catch {}
            }
            Qs = !1
        }
    }
    function Pr() {
        f.cfg?.ice && (Ut(),
        setInterval( () => {
            document.hidden || Ut()
        }
        , 15e3),
        document.addEventListener("visibilitychange", () => {
            document.hidden || Ut()
        }
        ),
        setInterval(_r, 1e3),
        ln([Ae.small]))
    }
    async function Ut() {
        let e;
        try {
            e = await _("/api/ice/ping")
        } catch {
            return
        }
        const t = JSON.stringify(Z.ping);
        if (Z.ping = e,
        e.on && (e.lobby && st("fell") !== String(e.lobby.id) && (st("fell", String(e.lobby.id)),
        !Se() && !ie && Ji( () => ml(e.lobby))),
        e.last && e.last.joined && st("res") !== String(e.last.id))) {
            st("res", String(e.last.id));
            const a = e.last;
            Ji(async () => (Date.now() < Oa(a) - 1500 && (location.hash.startsWith("#/ice") ? await be(Oa(a) - Date.now() + 1500) : await Ir(a)),
            Nr(a)))
        }
        Qt(),
        Na(),
        c("#iceBox") && t !== JSON.stringify(e) && De()
    }
    function _r() {
        if (document.hidden)
            return;
        let e = !1;
        for (const a of G("[data-ice-at]")) {
            const n = new Date(a.dataset.iceAt) - Date.now();
            a.textContent = Bt(n / 1e3),
            n <= 0 && a.dataset.iceDone !== "1" && (a.dataset.iceDone = "1",
            e = !0)
        }
        if (Z.ping?.lobby && new Date(Z.ping.lobby.drawAt) <= Date.now() && Date.now() - Z.reloadAt > 3e3) {
            Z.reloadAt = Date.now(),
            Ut(),
            c("#iceBox") && De();
            return
        }
        e && Date.now() - Z.reloadAt > 4e3 && (Z.reloadAt = Date.now(),
        setTimeout( () => {
            Ut(),
            De()
        }
        , 2500))
    }
    function Qt() {
        const e = Z.ping
          , t = e?.on && e.lobby && new Date(e.lobby.drawAt) > Date.now() ? e.lobby : null;
        let a = c("#iceBan")
          , n = c("#iceFab");
        if (document.body.classList.toggle("has-iceban", !!t && !t.joined && st("fold") !== String(t?.id)),
        !t) {
            a?.remove(),
            n?.remove();
            return
        }
        if (st("fold") === String(t.id) || t.joined) {
            a?.remove(),
            n || (n = N(`<button class="ice-fab" id="iceFab" aria-label="Ледяной сейф: розыгрыш">❄<i data-ice-at="${t.drawAt}"></i></button>`),
            n.onclick = () => {
                if (ue(),
                Z.ping?.lobby?.joined) {
                    location.hash = "#/ice";
                    return
                }
                st("fold", ""),
                Qt()
            }
            ,
            document.body.append(n)),
            n.classList.toggle("joined", !!t.joined);
            return
        }
        if (n?.remove(),
        !a) {
            a = N(`<div class="ice-ban" id="iceBan" role="status">
        <img src="${Ae.small}" alt="">
        <div class="ib-t"><b>❄ Ледяной сейф упал!</b><span>Розыгрыш через <b class="mono" data-ice-at="${t.drawAt}">${dt(t.drawAt)}</b></span></div>
        <button class="btn ib-go"></button></div>`),
            document.body.append(a);
            let i = null
              , r = 0;
            a.addEventListener("pointerdown", l => {
                if (!l.target.closest(".ib-go")) {
                    i = l.clientX,
                    r = 0,
                    a.style.transition = "none";
                    try {
                        a.setPointerCapture(l.pointerId)
                    } catch {}
                }
            }
            ),
            a.addEventListener("pointermove", l => {
                i != null && (r = l.clientX - i,
                a.style.transform = `translateX(${r}px)`,
                a.style.opacity = String(Math.max(.2, 1 - Math.abs(r) / 240)))
            }
            );
            const d = () => {
                i != null && (i = null,
                a.style.transition = "",
                Math.abs(r) > 70 ? (st("fold", String(Z.ping?.lobby?.id || "")),
                a.classList.add("gone"),
                setTimeout(Qt, 220)) : Math.abs(r) < 6 ? (a.style.transform = "",
                a.style.opacity = "",
                location.hash = "#/ice") : (a.style.transform = "",
                a.style.opacity = ""))
            }
            ;
            a.addEventListener("pointerup", d),
            a.addEventListener("pointercancel", d),
            requestAnimationFrame( () => requestAnimationFrame( () => a.classList.add("show")))
        }
        const s = c("[data-ice-at]", a);
        s.dataset.iceAt !== t.drawAt && (s.dataset.iceAt = t.drawAt,
        s.dataset.iceDone = "");
        const o = c(".ib-go", a);
        o.textContent = t.joined ? "Ты в игре ✓" : "Участвовать",
        o.disabled = !!t.joined,
        o.onclick = i => {
            i.stopPropagation(),
            Ys(t.id, o)
        }
    }
    async function Ys(e, t) {
        t && (t.disabled = !0);
        try {
            await _("/api/ice/join", {
                method: "POST",
                body: {
                    safe: e
                }
            }),
            j("success"),
            I("❄ Ты участвуешь! Победителя выберем, когда таймер дойдёт до нуля"),
            Z.ping?.lobby?.id === e && (Z.ping.lobby.joined = !0),
            Z.data?.lobby?.id === e && (Z.data.lobby.joined = !0,
            Z.data.lobby.n++),
            Qt(),
            ja(),
            Na()
        } catch (a) {
            z(a),
            t && (t.disabled = !1)
        }
    }
    async function Dr() {
        if (!f.cfg?.ice) {
            q.innerHTML='<div class="empty">Событие завершено. <a href="#/">К кейсам</a></div>'
            return
        }
        if (document.body.classList.add("on-ice"),
        q.innerHTML = `<div class="ice-page">
      <div class="ice-hero" id="iceHero"><img src="/img/ice/hero.webp" alt=""><div class="ihr-in"></div></div>
      <div id="iceShow"></div>
      <section class="ice" id="iceBox">${Z.data ? "" : '<div class="skeleton" style="height:220px"></div>'}</section></div>`,
        !f.cfg?.ice) {
            c("#iceBox").innerHTML = '<div class="gw-empty"><p>Ледяных сейфов сейчас нет.</p><span class="muted">Следи за новостями в боте.</span></div>';
            return
        }
        Z.data && ja(),
        De(),
        Ye(3e4, () => !document.hidden && De())
    }
    function Na() {
        const e = c("#nyHub");
        e && e.classList.toggle("hidden", !(f.cfg?.ice || f.cfg?.event?.on));
        const t = c("#iceTile");
        if (!t)
            return;
        const a = !!f.cfg?.ice && Z.ping?.on !== !1;
        if (t.classList.toggle("hidden", !a),
        !a)
            return;
        const n = Z.ping
          , s = n?.lobby && new Date(n.lobby.drawAt) > Date.now() ? n.lobby : null;
        t.classList.toggle("on", !!s),
        t.innerHTML = `<img class="it-bg" src="/img/ice/hero-s.webp" alt="">
      <div class="it-t"><small>${s ? "❄ Тревога" : "Ледяные сейфы"}</small>
        <b>${s ? "Сейф упал!" : "Небо пока спокойно"}</b>
        <span>${s ? `Розыгрыш через <b class="mono" data-ice-at="${s.drawAt}">${dt(s.drawAt)}</b> · ${s.joined ? "ты в игре ✓" : "жми и участвуй"}` : "Сейфы падают без предупреждения"}</span></div><i class="it-go" aria-hidden="true">›</i>`
    }
    async function De() {
        if (!(!c("#iceBox") || !f.cfg?.ice || Z.loading)) {
            Z.loading = !0;
            try {
                Z.data = await _("/api/ice"),
                Z.more = [],
                Z.ping && Z.data.on && (Z.ping.lobby = Z.data.lobby)
            } catch {
                return
            } finally {
                Z.loading = !1
            }
            ja(),
            Qt(),
            Na()
        }
    }
    function Gr(e) {
        const t = e.kind === "drop" ? "❄ На сайт упал Ледяной сейф" : e.kind === "win" ? `🎉 ${e.user?.me ? '<b class="ice-me">Тебе</b> достался' : `${ut(e.user)} выигрывает`} сейф в розыгрыше` : e.kind === "steal" ? `🦹 ${ut(e.user)} украл сейф у ${Xi(e.other, "тебя")}` : e.kind === "caught" ? `⛄ Снеговик поймал ${Xi(e.user, "тебя")} у ${e.other?.me ? '<b class="ice-me">твоего</b> сейфа' : `сейфа ${ut(e.other)}`}` : e.kind === "thaw" ? `🔓 ${ut(e.user)} разморозил сейф: <b class="ice-cs">${b(e.case?.name || "кейс")}</b> · ${p(e.case?.price)} BG` : "";
        return t ? `<li class="ih-${e.kind}"><span>${t}</span><time>${Er(e.at)}</time></li>` : ""
    }
    function ja() {
        const e = c("#iceBox")
          , t = Z.data;
        if (!e || !t)
            return;
        if (!t.on) {
            e.classList.add("hidden");
            return
        }
        e.classList.remove("hidden");
        const a = t.rules
          , n = t.lobby && new Date(t.lobby.drawAt) > Date.now() ? t.lobby : null
          , s = c("#iceHero .ihr-in");
        if (s) {
            c("#iceHero").classList.toggle("on", !!n);
            const m = t.lobby && !n
              , g = t.last && Date.now() < Oa(t.last);
            s.innerHTML = m || g ? `<small>❄ Розыгрыш</small><b>${m ? "Кубик готовится…" : "Кубик выбирает хозяина"}</b><span>${m ? "Время вышло — сейчас станет ясно, кто заберёт Ледяной сейф." : "Смотри ниже — кто заберёт Ледяной сейф."}</span>` : n ? `<small>❄ Тревога</small><b>Ледяной сейф упал!</b>
           <span>Розыгрыш через <b class="mono" data-ice-at="${n.drawAt}">${dt(n.drawAt)}</b> · ${p(n.n)} ${re(n.n, "участник", "участника", "участников")}</span>
           <button class="btn il-go" data-ice-join="${n.id}" ${n.joined ? "disabled" : ""}>${n.joined ? "Ты в игре ✓" : "❄ Участвовать"}</button>` : `<small>Ледяные сейфы</small><b>Небо пока спокойно</b>
           <span>Сейфы падают без предупреждения — днём, ночью, когда угодно. Как только рухнет следующий, здесь начнётся охота, и у всех будет ${a.joinMinutes} мин., чтобы заявить о себе.${t.last ? `<br>Последний сейф ${t.last.mine ? 'забрал <b class="ice-me">ты</b>' : `забрал ${ut(t.last.winner)}`}.` : ""}</span>`
        }
        const o = t.safes.map(m => {
            const g = m.status !== "frozen"
              , v = m.status === "thawed" ? "разморожен" : g ? "растаял — можно открыть" : `тает через <b class="mono" data-ice-at="${m.thawAt}">${dt(m.thawAt)}</b>`
              , h = `${m.guard ? '<span class="ice-tag g">⛄ снеговик</span>' : ""}${g ? "" : `<span class="ice-tag">🔓 попыток ${m.triesLeft}/${a.hackMax}</span>`}${m.protectUntil ? `<span class="ice-tag p">🛡 <b class="mono" data-ice-at="${m.protectUntil}">${dt(m.protectUntil)}</b></span>` : ""}`;
            let $;
            if (m.mine)
                m.status === "thawed" && m.case ? $ = `<div class="ice-case"><img src="${b(qa(m.case.image))}" data-raw="${b(m.case.image)}" alt=""><span><b>${b(m.case.name)}</b>${U(m.case.price)}</span></div><a class="btn" href="#/case/${m.case.id}?safe=${m.id}">Открыть</a>` : m.status === "ready" ? $ = `<button class="btn ice-thaw-btn" data-ice-thaw="${m.id}">🔓 Разморозить</button>` : $ = `<button class="btn ice-thaw-btn" data-ice-thaw="${m.id}" data-paid="1">🔓 Разморозить за ${U(a.thawPrice)}</button>${m.guard ? "" : `<button class="btn ghost" data-ice-guard="${m.id}">⛄ Снеговик за ${U(a.guardPrice)}</button>`}`;
            else {
                const M = g ? "Растаял" : m.triesLeft ? m.protectUntil ? "🛡 Защита" : m.cooldownUntil ? `⏳ <span class="mono" data-ice-at="${m.cooldownUntil}">${dt(m.cooldownUntil)}</span>` : "" : "Попытки кончились";
                $ = `<button class="btn${M ? " ghost" : ""}" data-ice-hack="${m.id}" ${M ? "disabled" : ""}>${M || "🦹 Взломать"}</button>`
            }
            return `<div class="ice-row${m.mine ? " mine" : ""}">
          <img class="ir-img" src="${Ae.small}" alt="">
          <div class="ir-t">${ut(m.owner)}<span class="muted">${v}</span><div class="ir-tags">${h}</div></div>
          <div class="ir-a">${$}</div></div>`
        }
        ).join("")
          , i = [...t.history, ...Z.more]
          , r = t.top.map( (m, g) => `<li class="${g < 3 ? "p" + (g + 1) : ""}${m.user?.me ? " me" : ""}"><i>${g + 1}</i><span class="it-n">${ut(m.user)}<small>${p(m.steals)} ${re(m.steals, "кража", "кражи", "краж")}</small></span>${m.value ? U(m.value) : '<span class="muted">—</span>'}</li>`).join("")
          , d = ["drops", "thieves", "history"].includes(Z.tab) ? Z.tab : "drops"
          , l = m => `class="ice-pane${d === m ? "" : " hidden"}" data-pane="${m}"`;
        e.innerHTML = `
      <div class="stk-tabs">
        <button data-icetab="drops" class="${d === "drops" ? "on" : ""}"><img src="/img/stk/drops.webp" alt=""><b>Дропы</b>${n ? '<i class="stk-dot">!</i>' : ""}</button>
        <button data-icetab="thieves" class="${d === "thieves" ? "on" : ""}"><img src="/img/stk/thieves.webp" alt=""><b>Топ воров</b></button>
        <button data-icetab="history" class="${d === "history" ? "on" : ""}"><img src="/img/stk/history.webp" alt=""><b>История дропов</b></button>
      </div>
      <div ${l("drops")}>
      <div class="ice-picks${t.picks ? " has" : ""}">${Vs}<span><b>${t.picks ? `${p(t.picks)} ${re(t.picks, "отмычка", "отмычки", "отмычек")}` : "Отмычек нет"}</b><small>${t.picks ? `Взлом отмычкой — шанс ${p(a.pickChance)}%` : `Выпадают при открытии кейсов — около ${p(a.picksPerDay)} в день на весь сайт`}</small></span></div>
      <div class="ice-card">
        <h3>У кого сейчас сейфы</h3>
        ${o || '<div class="muted ice-empty">Пока ни у кого — жди, когда упадёт следующий</div>'}
      </div>
      <div class="ice-card ice-rules">
        <h3>❄ Как это работает</h3>
        <ul>
          <li><b>Он падает, когда никто не ждёт.</b> Однажды над сайтом треснет небо, и вниз рухнет Ледяной сейф. У всех ${a.joinMinutes} мин., чтобы заявить о себе. Потом лёд сам выберет хозяина.</li>
          <li><b>Никто не знает, что внутри.</b> Даже тот, кому он достался. Сейф хранит свою тайну, пока лёд не растает.</li>
          <li><b>Лёд тает ${a.thawHours} ч.</b> Можно ждать. А можно не ждать — ${p(a.thawPrice)} BG, и Грифон разобьёт лёд прямо сейчас. Кейс внутри откроется бесплатно.</li>
          <li><b>Пока сейф во льду, он не только твой.</b> Взломать его можно отмычкой — они выпадают тем, кто открывает кейсы, даже бесплатные (около ${p(a.picksPerDay)} в день на весь сайт, одному — одна в день). Удача — и сейф меняет хозяина${a.protect ? `, а ${a.protect} мин. его никто не тронет` : ""}. Неудача — снеговик хватает вора, и отмычка ломается.</li>
          <li><b>У каждого сейфа может быть страж.</b> Снеговик за ${p(a.guardPrice)} BG стоит на посту до самой разморозки. Но если сейф всё-таки увели — снеговик тает вместе с ним.</li>
          <li><b>Терпение у льда не бесконечно.</b> Не больше ${a.hackMax} попыток на сейф от всех, у каждого вора — одна попытка в ${a.cooldown} мин. на сейф.${a.flakeBonus ? ` Удачная кража приносит +${a.flakeBonus} ❄.` : ""}</li>
        </ul>
      </div>
      </div>
      <div ${l("thieves")}>
        <div class="ice-card">
          <h3>Топ воров</h3>
          <p class="muted ice-sub">Те, кто увёл больше всего сейфов. В сумме — кейсы из уже растаявших сейфов.</p>
          ${r ? `<ol class="ice-top">${r}</ol>` : '<div class="muted ice-empty">Пока никто ничего не украл. Самое время стать первым.</div>'}
        </div>
      </div>
      <div ${l("history")}>
        <div class="ice-card">
          <h3>История дропов</h3>
          ${i.length ? `<ul class="ice-hist">${i.map(Gr).join("")}</ul>` : '<div class="muted ice-empty">Здесь появятся сейфы, кражи и разморозки</div>'}
          ${(Z.more.length ? Z.more.moreLeft : t.more) ? '<button class="link-btn ice-more" id="iceMore">Показать ещё</button>' : ""}
        </div>
      </div>`,
        qr(t.last),
        G(".ice-case img[data-raw]", e).forEach(m => {
            const g = () => {
                m.onerror = null,
                m.src = m.dataset.raw
            }
            ;
            m.onerror = g,
            m.complete && !m.naturalWidth && g()
        }
        ),
        G("[data-icetab]", e).forEach(m => m.onclick = () => {
            Z.tab = m.dataset.icetab,
            ue(),
            G("[data-icetab]", e).forEach(g => g.classList.toggle("on", g === m)),
            G(".ice-pane", e).forEach(g => g.classList.toggle("hidden", g.dataset.pane !== Z.tab))
        }
        ),
        G("[data-ice-join]", e.parentNode).forEach(m => m.onclick = () => Ys(Number(m.dataset.iceJoin), m)),
        G("[data-ice-hack]", e).forEach(m => m.onclick = () => Or(Number(m.dataset.iceHack))),
        G("[data-ice-thaw]", e).forEach(m => m.onclick = () => ll(Number(m.dataset.iceThaw), !!m.dataset.paid, m)),
        G("[data-ice-guard]", e).forEach(m => m.onclick = () => jr(Number(m.dataset.iceGuard), m));
        const u = c("#iceMore", e);
        u && (u.onclick = async () => {
            u.disabled = !0;
            const m = i[i.length - 1];
            try {
                const g = await _(`/api/ice?before=${m.id}`)
                  , v = g.history || [];
                Z.more = [...Z.more, ...v],
                Z.more.moreLeft = g.more,
                ja()
            } catch (g) {
                z(g),
                u.disabled = !1
            }
        }
        )
    }
    function eo(e) {
        const t = Math.min(5, Math.max(0, e - 1))
          , a = Math.max(0, e - 1 - t)
          , n = a ? Math.min(1400, Math.max(260, Math.floor(16e3 / a))) : 0
          , s = [];
        let o = 2500;
        for (let i = 0; i < e - 1; i++)
            o += i < a ? n : 2300,
            s.push(o);
        return {
            at: s,
            end: o + 1800,
            fast: n || 2300,
            fastCount: a
        }
    }
    function Rr(e) {
        let t = Number(e.id) * 2654435761 >>> 0 || 1;
        const a = () => {
            t = t + 1831565813 >>> 0;
            let s = t;
            return s = Math.imul(s ^ s >>> 15, s | 1),
            s ^= s + Math.imul(s ^ s >>> 7, s | 61),
            ((s ^ s >>> 14) >>> 0) / 4294967296
        }
          , n = [];
        for (let s = 1; s <= e.n; s++)
            s !== e.winNum && n.push(s);
        for (let s = n.length - 1; s > 0; s--) {
            const o = Math.floor(a() * (s + 1));
            [n[s],n[o]] = [n[o], n[s]]
        }
        return n
    }
    const Oa = e => new Date(e.at).getTime() + eo(e.n).end;
    function to(e) {
        const t = Array.from({
            length: e.n
        }, (a, n) => `<span class="gd-chip${e.myNum === n + 1 ? " me" : ""}" data-n="${n + 1}">${n + 1}</span>`).join("");
        return `
      <section class="gd-card ice-show" data-ice-show="${e.id}">
        <div class="gd-head">
          <img src="${Ae.small}" alt="">
          <div><b>Розыгрыш Ледяного сейфа</b><span class="muted">${p(e.n)} ${re(e.n, "участник", "участника", "участников")}${e.myNum ? ` · твой номер <b>№${p(e.myNum)}</b>` : ""}</span></div>
        </div>
        <div class="gd-stage">
          <div class="gd-scene"><div class="gd-cube">${La.map(a => `<div class="gd-f ${a}"><span>?</span></div>`).join("")}</div></div>
          <div class="gd-status">Кубик разгоняется…</div>
        </div>
        <div class="gd-counts"><span>В игре: <b class="gd-in">${p(e.n)}</b></span><span>Выбыли: <b class="gd-outn">0</b></span></div>
        <div class="gd-winner" hidden></div>
        <div class="gd-grid">${t}</div>
      </section>`
    }
    function ao(e, t, a) {
        const n = e.n
          , s = eo(n)
          , o = Rr(e)
          , i = new Date(e.at).getTime()
          , r = c(".gd-cube", t)
          , d = c(".gd-status", t)
          , l = c(".gd-winner", t)
          , u = new Set
          , m = new Set;
        let g = 0
          , v = 0
          , h = 0
          , $ = !1;
        const M = () => {
            c(".gd-in", t).textContent = p(n - u.size),
            c(".gd-outn", t).textContent = p(u.size)
        }
          , k = (B, T) => {
            if (u.has(B))
                return;
            u.add(B);
            const A = c(`.gd-chip[data-n="${B}"]`, t);
            A && (A.classList.add("out"),
            T && A.classList.add("boom")),
            M()
        }
          , y = (B, T="") => {
            r.className = "gd-cube " + T,
            c(".gd-f.f1 span", r).textContent = B
        }
          , w = B => {
            m.add(B),
            y(B, "land"),
            d.innerHTML = e.myNum === B ? `Выпал <b>№${B}</b> — это ты, увы 😢` : `Выпал <b>№${B}</b> — выбывает`,
            setTimeout( () => k(B, !0), 450),
            g = Date.now() + (n - u.size <= 6 ? 1500 : Math.min(700, s.fast * .6)),
            e.myNum === B ? j("error") : ue()
        }
          , L = () => {
            if ($)
                return;
            $ = !0,
            clearInterval(C);
            for (let T = 1; T <= n; T++)
                T !== e.winNum && k(T, !1);
            y(e.winNum, "winner"),
            c(`.gd-chip[data-n="${e.winNum}"]`, t)?.classList.add("win"),
            d.innerHTML = e.mine ? "🎉 <b>Ледяной сейф твой!</b>" : `🏆 Остался один — <b>№${e.winNum}</b>`;
            const B = e.winner?.name || "Игрок";
            l.innerHTML = `<div class="gd-w-ava"><span>${b(B[0] || "?")}</span></div>
        <div class="gd-w-info"><div class="gd-w-t">🏆 Сейф забирает №${p(e.winNum)}</div><div class="gd-w-name">${e.mine ? "Ты!" : b(B)}</div>
        <div class="muted">Что внутри — узнает, когда лёд растает</div></div>`,
            l.hidden = !1,
            e.mine && j("success"),
            a?.()
        }
          , C = setInterval( () => {
            if (!document.body.contains(t)) {
                clearInterval(C);
                return
            }
            const B = Date.now() - i
              , T = s.at.filter(E => E <= B).length;
            for (let E = 0; E < T - 1; E++)
                m.has(o[E]) || k(o[E], !1);
            if (T > 0 && !m.has(o[T - 1]) && !u.has(o[T - 1]) && w(o[T - 1]),
            B >= s.end || T >= o.length && Date.now() > g + 600) {
                L();
                return
            }
            if (Date.now() < g)
                return;
            const A = n - u.size <= 6
              , W = "gd-cube " + (A ? "spin slow" : "spin");
            if (r.className !== W && (r.className = W),
            d.innerHTML = B < 2500 ? "Кубик разгоняется…" : A ? `Осталось <b>${n - u.size}</b> — кубик замедляется…` : "Кубик выбирает, кто выбывает…",
            Date.now() - v > (A ? 320 : 140)) {
                v = Date.now();
                const E = [];
                for (let R = 1; R <= n; R++)
                    u.has(R) || E.push(R);
                E.length && (c(`.gd-f.${La[h++ % 6]} span`, r).textContent = E[Math.floor(Math.random() * E.length)])
            }
        }
        , 100);
        n <= 1 && setTimeout(L, 1500)
    }
    function Ir(e) {
        return new Promise(t => {
            const a = N(`<div class="ice-show-ov" role="dialog" aria-modal="true"><div class="ice-show-box"><button class="x" aria-label="Закрыть">×</button>${to(e)}</div></div>`);
            document.body.append(a),
            requestAnimationFrame( () => a.classList.add("show"));
            let n = !1;
            const s = () => {
                n || (n = !0,
                a.classList.remove("show"),
                setTimeout( () => a.remove(), 300),
                t())
            }
            ;
            c(".x", a).onclick = s,
            ao(e, c(".gd-card", a), () => setTimeout(s, 3500))
        }
        )
    }
    function qr(e) {
        const t = c("#iceShow");
        if (!t)
            return;
        if (!(e && e.n > 0 && Date.now() < Oa(e) + 6e4)) {
            t.innerHTML = "",
            t.dataset.id = "";
            return
        }
        t.dataset.id !== String(e.id) && (t.dataset.id = String(e.id),
        t.innerHTML = to(e),
        ao(e, c(".gd-card", t)))
    }
    function Nr(e) {
        return e.mine ? pl() : (I(`❄ Ледяной сейф достался ${e.winner?.name || "другому игроку"}. Повезёт в следующий раз!`),
        null)
    }
    async function jr(e, t) {
        const a = Z.data.rules;
        if ((f.me?.balance ?? 0) < a.guardPrice)
            return I("Недостаточно BG на балансе", "err"),
            ke();
        if (await We(`Поставить снеговика за ${p(a.guardPrice)} BG? Шанс взломать твой сейф станет вдвое меньше до разморозки. Если сейф всё-таки украдут — снеговик сгорит.`, {
            ok: "⛄ Поставить"
        })) {
            t.disabled = !0;
            try {
                const n = await _("/api/ice/guard", {
                    method: "POST",
                    body: {
                        safe: e,
                        key: he()
                    }
                });
                de(n.balance),
                j("success"),
                I("⛄ Снеговик охраняет твой сейф"),
                De()
            } catch (n) {
                z(n),
                t.disabled = !1
            }
        }
    }
    function Or(e) {
        const t = Z.data?.safes.find(i => i.id === e);
        if (!t)
            return;
        const a = Z.data.rules
          , n = Z.data.picks || 0
          , s = t.guard ? a.pickChance / 2 : a.pickChance
          , o = N(`<div class="ice-hack">
      <div class="ih-art"><img src="${Ae.safe}" alt=""><span class="ih-snow" aria-hidden="true">⛄</span></div>
      <p class="hint">Сейф игрока <b>${b(t.owner.name)}</b>. Удача — сейф твой, неудача — снеговик ловит вора, отмычка ломается.${t.guard ? " <b>У сейфа снеговик — шанс вдвое меньше.</b>" : ""}</p>
      <div class="ih-opts">
        <button class="btn ih-opt ih-pick" data-stake="pick" ${n ? "" : "disabled"}>${Vs}<span>${n ? `Отмычкой · у тебя ${p(n)}` : "Нет отмычек"}</span><b>${p(s)}%</b></button>
        ${a.hacks.map(i => `<button class="btn ih-opt" data-stake="${i.stake}"><span>${U(i.stake)}</span><b>${p(t.guard ? i.chance / 2 : i.chance)}%</b></button>`).join("")}
      </div>
      <p class="muted ih-note">${n ? "" : `Отмычки выпадают при открытии кейсов — около ${p(a.picksPerDay)} в день на весь сайт. `}Осталось попыток у сейфа: ${t.triesLeft} из ${a.hackMax}. Один сейф — раз в ${a.cooldown} мин.${a.flakeBonus ? ` Удачная кража: +${a.flakeBonus} ❄` : ""}</p></div>`);
        ye("🦹 Взлом сейфа", o, {
            cls: "ice-sheet"
        }),
        G(".ih-opt", o).forEach(i => i.onclick = async () => {
            if (f.busy || i.disabled)
                return;
            const r = i.dataset.stake === "pick"
              , d = r ? "pick" : Number(i.dataset.stake);
            if (!r && (f.me?.balance ?? 0) < d)
                return I("Недостаточно BG на балансе", "err"),
                ke();
            f.busy = !0,
            G(".ih-opt", o).forEach(m => m.disabled = !0);
            const l = c(".ih-art", o);
            l.classList.add("hacking");
            let u;
            try {
                [u] = await Promise.all([_("/api/ice/hack", {
                    method: "POST",
                    body: {
                        safe: e,
                        stake: d,
                        key: he()
                    }
                }), be(ie || Se() ? 250 : 1600)])
            } catch (m) {
                f.busy = !1,
                l.classList.remove("hacking"),
                G(".ih-opt", o).forEach(g => g.disabled = g.dataset.stake === "pick" && !n),
                z(m),
                De();
                return
            }
            f.busy = !1,
            de(u.balance),
            u.pick && Z.data && (Z.data.picks = u.picks),
            l.classList.remove("hacking"),
            l.classList.add(u.won ? "cracked" : "caught"),
            j(u.won ? "success" : "error"),
            c(".ih-opts", o).replaceWith(N(`<div class="ih-res ${u.won ? "ok" : "bad"}">${u.won ? `<b>🦹 Взломал! Сейф теперь твой</b><span>Выпало ${p(u.roll)} — нужно было меньше ${p(u.chance)}. ${a.protect} мин. его никто не украдёт.${u.flakes ? ` +${u.flakes} ❄` : ""}</span>` : `<b>⛄ Снеговик поймал тебя!</b><span>Выпало ${p(u.roll)} — нужно было меньше ${p(u.chance)}. ${u.pick ? "Отмычка сломалась" : `−${p(d)} BG`}</span>`}</div>`)),
            De(),
            f.cfg?.event?.on && wt(!0).then( () => ct()).catch( () => {}
            )
        }
        )
    }
    const S = {
        on: !1,
        id: null,
        title: "",
        ctrl: null,
        data: null,
        online: 0,
        open: !1,
        cool: 0,
        coolT: null,
        retry: null,
        pollHide: null
    }
      , so = "bg_aa_seen"
      , Zs = () => matchMedia("(min-width: 900px)").matches;
    function Fr() {
        window.addEventListener('live-refresh', Fa)
        Fa(),
        setInterval( () => {
            document.hidden || Fa()
        }
        , 5000),
        document.addEventListener("visibilitychange", () => {
            document.hidden || Fa()
        }
        )
    }
    async function Fa() {
        let e;
        try {
            e = await _("/api/aa")
        } catch {
            return
        }
        Wr(e.on ? null : e.soon),
        e.on && (!S.on || S.id !== e.id) ? zr(e) : !e.on && S.on ? Ks() : e.on && !S.ctrl && no()
    }
    function Wr(e) {
        let t = c("#aaSoon");
        if (!e) {
            t?.remove(),
            clearInterval(S.soonT);
            return
        }
        const a = Date.now() + e.left * 1e3
          , n = e.at;
        let s = !1;
        try {
            s = localStorage.getItem("bg_aa_soon_x") === n
        } catch {}
        (!t || t.dataset.key !== n) && (t?.remove(),
        t = N(`<div class="aa-soon" id="aaSoon" role="status" data-key="${b(n)}">
        <button class="aas-x" aria-label="Свернуть">✕</button>
        <div class="aas-k">⚡ АДМИН АБЬЮЗ${e.test ? " · 🧪 ТЕСТ" : ""}</div>
        <div class="aas-t"></div>
        <div class="aas-time"><small>через</small><b>--:--</b></div>
        <div class="aas-mini">⚡ Админ абьюз <b>--:--</b></div>
      </div>`),
        c(".aas-t", t).textContent = e.title || "Скоро начнётся — не пропусти",
        c(".aas-x", t).onclick = i => {
            i.stopPropagation(),
            t.classList.add("mini");
            try {
                localStorage.setItem("bg_aa_soon_x", n)
            } catch {}
        }
        ,
        t.onclick = () => {
            if (t.classList.contains("mini")) {
                t.classList.remove("mini");
                try {
                    localStorage.removeItem("bg_aa_soon_x")
                } catch {}
            }
        }
        ,
        document.body.append(t)),
        t.dataset.end = a,
        t.classList.toggle("mini", s);
        const o = () => {
            const i = c("#aaSoon");
            if (!i)
                return clearInterval(S.soonT);
            const r = Math.max(0, Math.round((Number(i.dataset.end) - Date.now()) / 1e3))
              , d = r > 0 ? `${r >= 3600 ? Math.floor(r / 3600) + ":" : ""}${String(Math.floor(r % 3600 / 60)).padStart(2, "0")}:${String(r % 60).padStart(2, "0")}` : "СТАРТ!";
            c(".aas-time b", i).textContent = d,
            c(".aas-mini b", i).textContent = r > 0 ? `через ${d}` : "— начинается!",
            c(".aas-time small", i).textContent = r > 0 ? "через" : "начинается",
            i.classList.toggle("go", r === 0)
        }
        ;
        o(),
        clearInterval(S.soonT),
        S.soonT = setInterval(o, 1e3)
    }
    function zr(e) {
        S.on = !0,
        S.id = e.id,
        S.title = e.title,
        document.documentElement.classList.add("aa-on"),
        Ur(),
        no();
        let t = "";
        try {
            t = localStorage.getItem(so) || ""
        } catch {}
        t !== String(e.id) ? al(e) : Zs() && Wa(!0)
    }
    function Ks() {
        S.on = !1;
        try {
            S.ctrl?.abort()
        } catch {}
        S.ctrl = null,
        clearTimeout(S.retry),
        document.documentElement.classList.remove("aa-on", "aa-open"),
        ["#aaPill", "#aaPanel", "#aaPoll", "#aaFx"].forEach(e => c(e)?.remove()),
        nt(),
        G("#aaRid:not(.over), #aaGs:not(.over)").forEach(e => e.remove()),
        clearInterval(S.gsTick)
    }
    async function no() {
        S.ctrl?.abort()
        const controller = new AbortController()
        S.ctrl = controller
        let previous
        while (S.on && !controller.signal.aborted) {
            try {
                if (!document.hidden) {
                    const data = await _('/api/aa/stream')
                    if (controller.signal.aborted) return
                    if (!data.on) { Ks(); return }
                    if (!previous) Vr('state',data)
                    else {
                        for (const msg of data.messages) if (!previous.messages.some(old=>old.id===msg.id)) Vr('msg',msg)
                        if (data.announce?.at !== previous.announce?.at) Vr('announce',data.announce)
                        if (data.poll?.id !== previous.poll?.id || data.poll?.closed !== previous.poll?.closed ||
                            String(data.poll?.counts)!==String(previous.poll?.counts)) Vr('poll',data.poll)
                        if (data.riddle?.id !== previous.riddle?.id || data.riddle?.solved !== previous.riddle?.solved) Vr('riddle',data.riddle)
                        if (data.guess?.id !== previous.guess?.id || data.guess?.over !== previous.guess?.over) Vr('guess',data.guess)
                        else if (data.guess?.n !== previous.guess?.n) Vr('guessN',data.guess)
                        if (data.luck?.until !== previous.luck?.until) Vr('luck',data.luck)
                        Vr('online',{n:data.online})
                    }
                    if (data.drop && previous?.drop?.id!==data.drop.id && sessionStorage.getItem('lastDrop')!==String(data.drop.id)) {
                        sessionStorage.setItem('lastDrop',data.drop.id)
                        Vr('drop',data.drop)
                    }
                    previous=data
                }
            } catch (error) { console.warn('Event refresh',error) }
            await be(2000)
        }
    }
    function Vr(e, t) {
        if (e === "state")
            S.data = t,
            S.online = t.online,
            S.cool = 0,
            c("#aaIn") && t.maxLen && (c("#aaIn").maxLength = t.maxLen),
            "luck" in t && sn(t.luck),
            S.title = t.event?.title || S.title,
            c("#aaMsgs").innerHTML = "",
            t.messages.forEach(n => Js(n, !1)),
            Yt(!0),
            uo(t.pinned),
            Va(t.poll, t.myVote),
            io(),
            c("#aaTitle").textContent = S.title,
            c("#aaLiveT").textContent = t.event?.test ? "ТЕСТ" : "LIVE",
            t.announce && bo(t.announce),
            S.ridMine = t.riddleMe && t.riddle ? t.riddle.id : null,
            tn(t.riddle, !0),
            t.guess && t.myGuess != null && ((S.gsMine ||= {})[t.guess.id] = t.myGuess),
            an(t.guess, !0);
        else if (e === "riddle")
            tn(t);
        else if (e === "riddleWin")
            nl(t);
        else if (e === "guess")
            an(t);
        else if (e === "luck")
            sn(t);
        else if (e === "guessN") {
            const n = c("#aaGs .ags-n");
            n && Number(c("#aaGs").dataset.id) === t.id && (n.textContent = p(t.n))
        } else
            e === "announce" ? bo(t) : e === "drop" ? ol(t) : e === "msg" ? (Js(t, !0),
            lo([t])) : e === "msgs" ? (Zr(t.map(a)),
            lo(t)) : e === "del" ? c(`#aaMsgs [data-id="${t.id}"]`)?.remove() : e === "poll" ? Va(t, S.data?.myVoteFor === t?.id ? S.data.myVote : null) : e === "pin" ? uo(t) : e === "online" ? (S.online = t.n,
            io()) : e === "rain" ? sl(t) : e === "end" && cl(t);
        function a(n) {
            return n
        }
    }
    function Ur() {
        if (c("#aaPanel"))
            return;
        const e = N('<button class="aa-pill" id="aaPill" aria-label="Админ абьюз — открыть чат"><i class="aa-dot"></i><b>АДМИН АБЬЮЗ</b><span class="aa-on-n">👥 <em>0</em></span><span class="aa-chat-ic">💬</span></button>');
        e.onclick = () => Wa();
        const t = N(`<aside class="aa-panel" id="aaPanel" aria-label="Чат админ абьюза">
      <div class="aa-grip" id="aaGrip" data-d="x" title="Потяни, чтобы изменить размер чата" aria-hidden="true"><i></i></div>
      <div class="aa-grip-b" data-d="y" title="Потяни, чтобы изменить длину чата" aria-hidden="true"><i></i></div>
      <div class="aa-grip-c" data-d="xy" title="Потяни, чтобы изменить размер чата" aria-hidden="true"></div>
      <header class="aa-head"><div class="aa-h-t"><span class="aa-live"><i class="aa-dot"></i><span id="aaLiveT">LIVE</span></span><b id="aaTitle"></b></div>
        <span class="aa-on-n">👥 <em>0</em></span>
        <button class="aa-ic aa-lock" id="aaLock" aria-label="Закрепить чат" title="Закрепить чат на месте">🔓</button>
        <button class="aa-ic" id="aaClose" aria-label="Свернуть">✕</button></header>
      <div class="aa-pin hidden" id="aaPin"></div>
      <div class="aa-msgs" id="aaMsgs" role="log" aria-live="polite"></div>
      <button class="aa-down hidden" id="aaDown" type="button" aria-label="Листать вниз к новым сообщениям">↓<em></em></button>
      <form class="aa-form" id="aaForm" autocomplete="off"><input id="aaIn" maxlength="200" placeholder="Напиши в чат…" enterkeyhint="send"><button class="btn aa-send" id="aaSend" aria-label="Отправить">➤</button></form>
    </aside>`);
        document.body.append(e, t),
        c("#aaClose").onclick = () => Wa(!1),
        Qr(t),
        Yr(),
        c("#aaForm").onsubmit = a => {
            a.preventDefault(),
            Kr()
        }
    }
    const Xs = "bg_aa_size";
    function Qr(e) {
        const t = document.documentElement;
        let a = null;
        try {
            a = JSON.parse(localStorage.getItem(Xs) || "null")
        } catch {}
        const n = () => {
            if (!a || a.x == null)
                return;
            const h = e.getBoundingClientRect();
            a.x = Math.round(Math.max(0, Math.min(innerWidth - Math.min(h.width, innerWidth), a.x))),
            a.y = Math.round(Math.max(0, Math.min(innerHeight - 60, a.y))),
            e.style.setProperty("--aa-x", `${a.x}px`),
            e.style.setProperty("--aa-y", `${a.y}px`)
        }
          , s = () => {
            const h = a || {};
            for (const [k,y] of [["--aa-h", h.h], ["--aa-w", h.w], ["--aa-dh", h.dh], ["--aa-x", h.x], ["--aa-y", h.y]])
                y != null ? e.style.setProperty(k, `${y}px`) : e.style.removeProperty(k);
            e.classList.toggle("aa-dh", !!h.dh);
            const $ = h.x != null;
            e.classList.toggle("aa-float", $),
            t.classList.toggle("aa-float", $),
            e.classList.toggle("aa-locked", !!h.lock);
            const M = c("#aaLock", e);
            M && (M.textContent = h.lock ? "🔒" : "🔓",
            M.title = h.lock ? "Чат закреплён — нажми, чтобы снова двигать" : "Закрепить чат на месте",
            M.classList.toggle("on", !!h.lock)),
            h.w ? t.style.setProperty("--aa-w", `${h.w}px`) : t.style.removeProperty("--aa-w")
        }
          , o = () => {
            try {
                a ? localStorage.setItem(Xs, JSON.stringify(a)) : localStorage.removeItem(Xs)
            } catch {}
        }
        ;
        s(),
        requestAnimationFrame(n);
        let i = null;
        const r = h => {
            t.classList.toggle("aa-noselect", h);
            try {
                getSelection()?.removeAllRanges()
            } catch {}
        }
        ;
        let d = 0;
        const l = h => {
            const $ = h.currentTarget.dataset.d || "move";
            if ($ === "move" && h.target.closest("button,a,input"))
                return;
            if (a?.lock) {
                h.preventDefault(),
                r(!1);
                const y = c("#aaLock", e);
                y?.classList.remove("shake"),
                y?.offsetWidth,
                y?.classList.add("shake"),
                Date.now() - d > 2500 && (d = Date.now(),
                I("🔒 Чат закреплён — нажми на замок, чтобы двигать"));
                return
            }
            const M = h.touches ? h.touches[0] : h
              , k = e.getBoundingClientRect();
            i = {
                x: M.clientX,
                y: M.clientY,
                h: k.height,
                w: k.width,
                left: k.left,
                top: k.top,
                desk: Zs(),
                d: $
            },
            $ === "move" && a?.x == null && (a = {
                ...a || {},
                x: Math.round(k.left),
                y: Math.round(k.top)
            },
            i.desk ? a.dh = Math.round(k.height) : a.h = Math.round(k.height)),
            e.classList.add("resizing"),
            r(!0),
            h.preventDefault()
        }
          , u = h => {
            if (!i)
                return;
            if (h.buttons === 0 && !h.touches) {
                m();
                return
            }
            const $ = h.touches ? h.touches[0] : h
              , M = $.clientX - i.x
              , k = $.clientY - i.y
              , y = a?.x != null
              , w = {};
            i.d === "move" ? (w.x = Math.round(Math.max(0, Math.min(innerWidth - Math.min(i.w, innerWidth), i.left + M))),
            w.y = Math.round(Math.max(0, Math.min(innerHeight - 60, i.top + k)))) : i.desk ? (i.d.includes("x") && (w.w = Math.round(Math.max(280, Math.min(innerWidth * .6, i.w - M))),
            y && (w.x = Math.round(Math.max(0, i.left + i.w - w.w)))),
            i.d.includes("y") && (w.dh = Math.round(Math.max(240, Math.min(innerHeight - i.top - 8, i.h + k))))) : (w.h = Math.round(Math.max(innerHeight * .25, Math.min(innerHeight * .92, i.h - k))),
            y && (w.y = Math.round(Math.max(0, i.top + i.h - w.h)))),
            a = {
                ...a || {},
                ...w
            },
            s(),
            h.cancelable && h.preventDefault()
        }
          , m = () => {
            i && (i = null,
            e.classList.remove("resizing"),
            r(!1),
            o(),
            Yt(!0))
        }
          , g = () => {
            a?.lock || (a = null,
            s(),
            o())
        }
        ;
        for (const h of G(".aa-grip,.aa-grip-b,.aa-grip-c", e))
            h.addEventListener("mousedown", l),
            h.addEventListener("touchstart", l, {
                passive: !1
            }),
            h.ondblclick = g;
        const v = c(".aa-head", e);
        v.addEventListener("mousedown", l),
        v.addEventListener("touchstart", l, {
            passive: !1
        }),
        v.ondblclick = h => {
            h.target.closest("button") || g()
        }
        ,
        c("#aaLock", e).onclick = () => {
            a = {
                ...a || {},
                lock: !a?.lock
            },
            s(),
            o(),
            j("success"),
            I(a.lock ? "🔒 Чат закреплён" : "🔓 Чат можно двигать")
        }
        ,
        addEventListener("mousemove", u),
        addEventListener("touchmove", u, {
            passive: !1
        }),
        addEventListener("mouseup", m),
        addEventListener("touchend", m),
        addEventListener("resize", () => {
            n()
        }
        ),
        addEventListener("blur", m),
        e.addEventListener("dragstart", h => h.preventDefault())
    }
    function Wa(e) {
        S.open = e ?? !S.open,
        document.documentElement.classList.toggle("aa-open", S.open),
        S.open && Yt(!0)
    }
    function io() {
        G(".aa-on-n em").forEach(e => e.textContent = p(S.online || 0))
    }
    const oo = e => e.scrollHeight - e.scrollTop - e.clientHeight;
    function co(e, t) {
        t && e.scrollTo ? e.scrollTo({
            top: e.scrollHeight,
            behavior: "smooth"
        }) : e.scrollTop = e.scrollHeight;
        let a = 0;
        const n = () => {
            S.paused || (oo(e) > 2 && (e.scrollTop = e.scrollHeight),
            ++a < 3 && requestAnimationFrame(n))
        }
        ;
        requestAnimationFrame(n),
        t && setTimeout( () => {
            S.paused || (e.scrollTop = e.scrollHeight)
        }
        , 450)
    }
    function mt() {
        const e = c("#aaDown")
          , t = c("#aaMsgs");
        if (!e || !t)
            return;
        const a = !!S.paused;
        if (e.classList.toggle("hidden", !a),
        !a) {
            c("em", e).textContent = "";
            return
        }
        e.style.top = `${t.offsetTop + t.clientHeight - 48}px`,
        c("em", e).textContent = S.unread ? S.unread > 99 ? "99+" : String(S.unread) : ""
    }
    function za(e) {
        const t = c("#aaMsgs");
        S.paused = !1,
        S.unread = 0,
        t && co(t, e),
        mt()
    }
    function Yr() {
        const e = c("#aaMsgs")
          , t = c("#aaDown");
        if (!e || e.dataset.watch)
            return;
        e.dataset.watch = "1";
        const a = () => {
            S.userAt = Date.now()
        }
          , n = () => {
            a(),
            S.paused || (S.paused = !0,
            S.unread = 0,
            mt())
        }
        ;
        e.addEventListener("touchstart", n, {
            passive: !0
        }),
        e.addEventListener("pointerdown", s => {
            s.pointerType === "mouse" && n()
        }
        ),
        e.addEventListener("wheel", s => {
            a(),
            s.deltaY < 0 && n()
        }
        , {
            passive: !0
        }),
        e.addEventListener("keydown", n),
        e.addEventListener("scroll", () => {
            Date.now() - (S.userAt || 0) > 1200 || (oo(e) < 6 ? S.paused && (S.paused = !1,
            S.unread = 0,
            mt()) : S.paused || (S.paused = !0,
            mt()))
        }
        , {
            passive: !0
        }),
        t.onclick = () => {
            S.userAt = 0,
            za(!0)
        }
        ,
        addEventListener("resize", mt)
    }
    function Yt(e) {
        const t = c("#aaMsgs");
        if (t) {
            if (e) {
                za(!1);
                return
            }
            S.paused || co(t, !1),
            mt()
        }
    }
    function ro(e) {
        S.paused && e > 0 && (S.unread = (S.unread || 0) + e,
        mt())
    }
    function lo(e) {
        if (e.some(t => t.kind === "admin"))
            try {
                Y.announce()
            } catch {}
    }
    function Zr(e) {
        const t = c("#aaMsgs");
        if (!t || !e.length)
            return;
        const a = e.filter(s => !t.querySelector(`[data-id="${s.id}"]`)).length;
        let n = !1;
        for (const s of e)
            n = Js(s, !1) || n;
        n ? za(!1) : (ro(a),
        Yt(!1)),
        !S.open && e.some(s => s.kind !== "user") && c("#aaPill")?.classList.add("ping")
    }
    function Js(e, t) {
        const a = c("#aaMsgs");
        if (!a || a.querySelector(`[data-id="${e.id}"]`))
            return !1;
        const n = e.user && S.data?.me && e.user.id === S.data.me.id
          , s = e.kind === "system" ? N(`<div class="aam sys" data-id="${e.id}">${b(e.text)}</div>`) : e.kind === "admin" ? N(`<div class="aam adm" data-id="${e.id}"><span class="aam-av adm">⚡</span><div><b>Админ</b><p>${b(e.text)}</p></div></div>`) : N(`<div class="aam${n ? " mine" : ""}" data-id="${e.id}">${( () => {
            const i = e.user?.photo ? `<img class="aam-av" src="${b(e.user.photo)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="aam-av">${b((e.user?.name || "?")[0])}</span>`;
            return Ue[e.user?.frame] ? `<span class="aam-avw">${i}<span class="bgf-over">${$s(e.user.frame, !0)}</span></span>` : i
        }
        )()}<div><b>${b(e.user?.name || "Игрок")}</b><p>${b(e.text)}</p></div></div>`)
          , o = c("img", s);
        for (o && (o.onerror = () => o.replaceWith(N(`<span class="aam-av">${b((e.user?.name || "?")[0])}</span>`))),
        a.append(s); a.children.length > 120; )
            a.firstElementChild.remove();
        return t && (n ? za(!1) : (ro(1),
        Yt(!1)),
        !S.open && e.kind !== "user" && c("#aaPill")?.classList.add("ping")),
        !!n
    }
    function uo(e) {
        const t = c("#aaPin");
        t && (t.classList.toggle("hidden", !e),
        t.innerHTML = e ? `<span>📌</span><p>${b(e.text)}</p>` : "",
        e && S.data && (S.data.pinned = e))
    }
    async function Kr() {
        const e = c("#aaIn")
          , t = e.value.trim();
        if (!t || S.cool > Date.now())
            return;
        const a = (S.data?.cooldown || 2) * 1e3;
        S.cool = Date.now() + a,
        en(),
        e.value = "";
        try {
            await _("/api/aa/chat", {
                method: "POST",
                body: {
                    text: t
                }
            })
        } catch (n) {
            e.value = t,
            I(n.message, "err"),
            n.code !== "aa_slow" && (S.cool = 0),
            en()
        }
    }
    function en() {
        const e = c("#aaSend");
        if (!e)
            return;
        clearTimeout(S.coolT);
        const t = Math.ceil((S.cool - Date.now()) / 1e3);
        e.disabled = t > 0,
        e.textContent = t > 0 ? String(t) : "➤",
        t > 0 && (S.coolT = setTimeout(en, 250))
    }
    const Xr = /^(да|yes|ага|конечно|канешн|го\b|давай|хочу|✅|👍)/i
      , mo = /^(нет|no\b|неа|не\s|не$|❌|👎)/i;
    function Jr(e) {
        const t = e.map(a => String(a).trim());
        return t.length === 2 && t.some(a => Xr.test(a)) && t.some(a => mo.test(a)) ? t.map(a => mo.test(a) ? "red" : "green") : ["green", "black", "blue", "gold"].slice(0, t.length)
    }
    function Va(e, t) {
        clearTimeout(S.pollHide),
        clearTimeout(S.pollTick);
        let a = c("#aaPoll");
        if (!e) {
            a?.remove(),
            nt();
            return
        }
        S.data && (S.data.poll = e,
        t != null && (S.data.myVote = t,
        S.data.myVoteFor = e.id));
        const n = S.data?.myVoteFor === e.id ? S.data.myVote : null;
        if (e.closed && (!a || Number(a.dataset.id) !== e.id)) {
            a?.remove(),
            nt(),
            Ua(null);
            return
        }
        let s = "";
        try {
            s = sessionStorage.getItem("bg_aa_poll_x") || localStorage.getItem("bg_aa_poll_x") || ""
        } catch {}
        if (s === String(e.id) && !S.pollForce) {
            a?.remove(),
            nt(),
            Ua(e.closed ? null : e);
            return
        }
        S.pollForce = !1,
        Ua(null);
        const o = Jr(e.options)
          , i = n != null || e.closed
          , r = `${e.id}:${i ? "r" : "v"}`;
        a || (a = N('<div class="aa-poll" id="aaPoll" role="dialog" aria-label="Голосование"></div>'),
        document.body.append(a)),
        a.dataset.id = e.id,
        a.classList.toggle("aap-closed", !!e.closed),
        a.dataset.mode !== r && (a.dataset.mode = r,
        a.innerHTML = `<div class="aap-top"><span>⚡ ВОПРОС ОТ АДМИНА</span><em class="aap-t"></em><button class="aap-x" aria-label="Скрыть">✕</button></div>
        <b class="aap-q">${b(e.question)}</b>
        ${i ? `<div class="aap-bar${e.options.length === 2 ? " two" : ""}">${e.options.map( (m, g) => `<div class="aap-seg c-${o[g]}" data-i="${g}"><span class="aap-pc"></span></div>`).join("")}${e.options.length === 2 ? '<i class="aap-mid"></i>' : ""}</div>
             <div class="aap-leg">${e.options.map( (m, g) => `<div class="aap-li c-${o[g]}${n === g ? " me" : ""}" data-i="${g}"><i></i><span>${b(m)}${n === g ? ' <b class="aap-you">✓ ты</b>' : ""}</span><em></em></div>`).join("")}</div>` : `<div class="aap-opts${e.options.length === 2 ? " two" : ""}">${e.options.map( (m, g) => `<button class="aap-o c-${o[g]}" data-i="${g}"><i></i><span>${b(m)}</span></button>`).join("")}</div>`}
        <small class="aap-n"></small>`,
        a.insertAdjacentHTML("beforeend", '<i class="aap-rs" title="Потяни, чтобы изменить размер (двойной клик — обычный)"></i>'),
        el(a),
        c(".aap-x", a).onclick = () => {
            try {
                localStorage.setItem("bg_aa_poll_x", String(e.id))
            } catch {}
            a.remove(),
            nt(),
            S.data?.poll?.closed || Ua(S.data?.poll || e)
        }
        ,
        tl(a, c(".aap-top", a)),
        G(".aap-o", a).forEach(m => m.onclick = async () => {
            if (!m.disabled) {
                G(".aap-o", a).forEach(g => g.disabled = !0),
                m.classList.add("me");
                try {
                    const g = await _("/api/aa/vote", {
                        method: "POST",
                        body: {
                            poll: e.id,
                            option: Number(m.dataset.i)
                        }
                    });
                    j("success"),
                    S.data && (S.data.myVote = Number(m.dataset.i),
                    S.data.myVoteFor = e.id);
                    const v = S.data?.poll?.id === e.id ? S.data.poll : e;
                    Va({
                        ...v,
                        counts: g?.counts || v.counts
                    })
                } catch (g) {
                    I(g.message, "err"),
                    g.code === "aa_poll_closed" ? (a.remove(),
                    nt()) : G(".aap-o", a).forEach(v => {
                        v.disabled = !1,
                        v.classList.remove("me")
                    }
                    )
                }
            }
        }
        ));
        const d = e.counts.reduce( (m, g) => m + g, 0)
          , l = d ? e.counts.indexOf(Math.max(...e.counts)) : -1;
        if (i) {
            const m = e.options.length;
            e.counts.forEach( (g, v) => {
                const h = d ? g / d : 1 / m
                  , $ = Math.round(h * 100)
                  , M = Math.max(7, Math.min(100 - 7 * (m - 1), h * 100))
                  , k = c(`.aap-seg[data-i="${v}"]`, a);
                k && (k.style.flexBasis = `${M}%`,
                k.classList.toggle("lead", e.closed && v === l),
                c(".aap-pc", k).textContent = d && h >= .12 ? `${$}%` : "");
                const y = c(`.aap-li[data-i="${v}"]`, a);
                y && (c("em", y).textContent = `${p(g)} · ${$}%`,
                y.classList.toggle("win", e.closed && v === l && d > 0))
            }
            )
        }
        c(".aap-n", a).textContent = e.closed ? d ? `Итог · ${p(d)} ${re(d, "голос", "голоса", "голосов")}` : "Никто не проголосовал" : i ? `Всего ${p(d)} ${re(d, "голос", "голоса", "голосов")} · идёт голосование` : "Выбери вариант",
        nt(!0);
        const u = () => {
            const m = c(".aap-t", a);
            if (!m || !a.isConnected || Number(a.dataset.id) !== e.id)
                return;
            const g = Math.max(0, Math.ceil((new Date(e.endsAt).getTime() - Date.now()) / 1e3));
            m.textContent = e.closed ? "итог" : `⏱ ${g} с`,
            !e.closed && g > 0 && (clearTimeout(S.pollTick),
            S.pollTick = setTimeout(u, 500))
        }
        ;
        u(),
        e.closed && (S.pollHide = setTimeout( () => {
            a.classList.add("done"),
            setTimeout( () => {
                a.remove(),
                nt()
            }
            , 900)
        }
        , 9e3))
    }
    function el(e) {
        const t = s => {
            if (!s) {
                e.style.removeProperty("--aap-w"),
                e.style.removeProperty("--s");
                return
            }
            e.style.setProperty("--aap-w", `${s}px`),
            e.style.setProperty("--s", (s / 420).toFixed(3))
        }
        ;
        let a = 0;
        try {
            a = Number(localStorage.getItem("bg_aa_poll_w")) || 0
        } catch {}
        t(a);
        const n = c(".aap-rs", e);
        n && (n.onmousedown = s => {
            s.preventDefault(),
            s.stopPropagation();
            const o = e.getBoundingClientRect()
              , i = s.clientX
              , r = o.width;
            document.documentElement.classList.add("aa-noselect");
            const d = u => {
                a = Math.round(Math.max(360, Math.min(Math.min(900, innerWidth - 24), r + (u.clientX - i) * (e.style.transform === "none" ? 1 : 2)))),
                t(a)
            }
              , l = () => {
                removeEventListener("mousemove", d),
                removeEventListener("mouseup", l),
                document.documentElement.classList.remove("aa-noselect");
                try {
                    localStorage.setItem("bg_aa_poll_w", String(a))
                } catch {}
            }
            ;
            addEventListener("mousemove", d),
            addEventListener("mouseup", l)
        }
        ,
        n.ondblclick = () => {
            a = 0,
            t(0);
            try {
                localStorage.removeItem("bg_aa_poll_w")
            } catch {}
        }
        )
    }
    function Ua(e) {
        const t = c(".aa-head");
        let a = c("#aaPollChip");
        if (!e) {
            a?.remove(),
            c("#aaPill")?.classList.remove("has-q");
            return
        }
        t && !a && (a = N('<button class="aa-ic aa-qchip" id="aaPollChip" aria-label="Открыть вопрос">📊</button>'),
        t.insertBefore(a, c("#aaClose"))),
        a && (a.onclick = () => {
            S.pollForce = !0,
            Va(S.data?.poll || e)
        }
        ),
        c("#aaPill")?.classList.add("has-q")
    }
    function tl(e, t) {
        const a = () => {
            const i = S.pollPos;
            i && e.isConnected && (e.style.left = `${i.x}px`,
            e.style.top = `${i.y}px`,
            e.style.transform = "none")
        }
        ;
        if (S.pollPos === void 0)
            try {
                S.pollPos = JSON.parse(sessionStorage.getItem("bg_aa_poll_pos") || "null")
            } catch {
                S.pollPos = null
            }
        a();
        const n = i => {
            if (i.target.closest("button"))
                return;
            const r = i.touches ? i.touches[0] : i
              , d = e.getBoundingClientRect();
            S.drag = {
                box: e,
                dx: r.clientX - d.left,
                dy: r.clientY - d.top,
                place: a
            },
            e.classList.add("dragging"),
            i.preventDefault()
        }
        ;
        if (t.addEventListener("mousedown", n),
        t.addEventListener("touchstart", n, {
            passive: !1
        }),
        S.dragInit)
            return;
        S.dragInit = !0;
        const s = i => {
            const r = S.drag;
            if (!r || !r.box.isConnected)
                return;
            const d = i.touches ? i.touches[0] : i
              , l = r.box.getBoundingClientRect();
            S.pollPos = {
                x: Math.round(Math.max(4, Math.min(innerWidth - l.width - 4, d.clientX - r.dx))),
                y: Math.round(Math.max(4, Math.min(innerHeight - 60, d.clientY - r.dy)))
            },
            r.place(),
            i.cancelable && i.preventDefault()
        }
          , o = () => {
            const i = S.drag;
            if (i) {
                S.drag = null,
                i.box.classList.remove("dragging");
                try {
                    sessionStorage.setItem("bg_aa_poll_pos", JSON.stringify(S.pollPos))
                } catch {}
            }
        }
        ;
        addEventListener("mousemove", s),
        addEventListener("touchmove", s, {
            passive: !1
        }),
        addEventListener("mouseup", o),
        addEventListener("touchend", o)
    }
    function nt(e=!1) {
        document.documentElement.classList.toggle("aa-has-poll", e)
    }
    function al(e) {
        try {
            localStorage.setItem(so, String(e.id))
        } catch {}
        c("#aaFx")?.remove();
        const t = N(`<div class="aa-fx" id="aaFx" role="dialog" aria-label="Админ абьюз">
      <div class="aa-beams"><i></i><i></i></div><div class="aa-strobe"></div>
      <div class="aa-fx-c"><span class="aa-fx-k">${e.test ? "🧪 ТЕСТ · видят только админы и тестеры" : "⚡ LIVE"}</span><h2 class="aa-fx-t"><span>АДМИН</span><span>АБЬЮЗ</span></h2><p>${b(e.title)}</p>
        <button class="btn aa-go">⚡ Залететь</button></div></div>`);
        document.body.append(t),
        j("warning");
        const a = n => {
            t.classList.add("out"),
            setTimeout( () => t.remove(), 450),
            Wa(Zs() || !!n)
        }
        ;
        c(".aa-go", t).onclick = () => a(!0),
        setTimeout( () => {
            t.isConnected && a(!1)
        }
        , 1e4)
    }
    function sl(e) {
        e.me && Re().catch( () => {}
        );
        const t = N(`<div class="aa-rain" aria-hidden="true">${Array.from({
            length: it ? 18 : 36
        }, (n, s) => `<i style="left:${s * 37 % 100}%;animation-delay:${(s * .13 % 1.4).toFixed(2)}s;font-size:${18 + s * 7 % 16}px">${["💸", "🪙", "💰", "✨"][s % 4]}</i>`).join("")}</div>`)
          , a = N(`<div class="aa-rain-card"><small>💸 ДОЖДЬ ОТ АДМИНА${e.test ? " · 🧪 ТЕСТ" : ""}</small><b>${e.me ? `+${p(e.each)} BG` : `${p(e.recipients)} игроков по ${p(e.each)} BG`}</b>${e.test ? "<span>тест — на баланс не начислено</span>" : e.me ? "<span>уже на балансе</span>" : "<span>сиди на экране ивента — в следующий раз и тебе</span>"}</div>`);
        document.body.append(t, a),
        e.me && j("success"),
        setTimeout( () => {
            t.remove(),
            a.classList.add("out"),
            setTimeout( () => a.remove(), 400)
        }
        , 3600)
    }
    function tn(e, t) {
        let a = c("#aaRid");
        if (!e) {
            t && (a?.remove(),
            Zt(null));
            return
        }
        if (clearTimeout(S.ridHide),
        e.solved || e.cancelled) {
            if (Zt(null),
            a || (a = N('<div class="aa-rid" id="aaRid" role="dialog" aria-label="Загадка"></div>'),
            document.body.append(a)),
            a.dataset.id = e.id,
            a.classList.add("over"),
            a.innerHTML = `<div class="aar-top"><span>🧩 ЗАГАДКА</span><button class="aar-x" aria-label="Закрыть">✕</button></div>
        ${e.cancelled ? '<b class="aar-res">Загадка отменена</b>' : (e.max || 1) > 1 ? `<b class="aar-res${e.me ? " me" : ""}">${e.me ? "🎉 ТЫ СРЕДИ ПОБЕДИТЕЛЕЙ!" : `🏁 Все ${p(e.max)} призов разобрали`}</b><p class="aar-sub">${e.me ? `«${b(e.item?.name || "")}» ${e.test ? "— тест, не выдано" : "уже у тебя в инвентаре"}` : `Отгадали: ${b((e.winners || []).slice(0, 10).map(d => d.name).join(", "))}${(e.winners || []).length > 10 ? ` и ещё ${(e.winners || []).length - 10}` : ""}`}</p>` : e.me ? `<b class="aar-res me">🎉 ТЫ РАЗГАДАЛ!</b><p class="aar-sub">«${b(e.item?.name || "")}» ${e.test ? "— тест, не выдано" : "уже у тебя в инвентаре"}</p>` : `<b class="aar-res">🏆 Разгадал ${b(e.winner?.name || "")}</b><p class="aar-sub">и забрал «${b(e.item?.name || "")}»${e.test ? " (тест)" : ""}</p>`}
        <p class="aar-ans">Ответ: <b></b></p>`,
            c(".aar-ans b", a).textContent = e.answer || "",
            c(".aar-x", a).onclick = () => a.remove(),
            e.me && S.ridMine !== e.id) {
                j("success"),
                Re().catch( () => {}
                );
                try {
                    Y.reveal("epic")
                } catch {}
                Qa()
            }
            S.ridMine = null,
            S.ridHide = setTimeout( () => {
                a.classList.add("out"),
                setTimeout( () => a.remove(), 400)
            }
            , e.me ? 9e3 : 6e3);
            return
        }
        let n = "";
        try {
            n = localStorage.getItem("bg_aa_rid_x") || ""
        } catch {}
        if (n === String(e.id) && !S.ridForce) {
            a?.remove(),
            Zt(e);
            return
        }
        if (S.ridForce = !1,
        Zt(null),
        a && Number(a.dataset.id) === e.id && !a.classList.contains("over"))
            return;
        a?.remove(),
        a = N(`<div class="aa-rid" id="aaRid" role="dialog" aria-label="Загадка" data-id="${e.id}">
      <div class="aar-top"><span>🧩 ЗАГАДКА ОТ АДМИНА${e.test ? " · 🧪 ТЕСТ" : ""}</span><button class="aar-x" aria-label="Свернуть">✕</button></div>
      <div class="aar-prize"><img src="${ne(e.item?.image)}" alt=""><div><small>${(e.max || 1) > 1 ? `Приз первым ${p(e.max)}, кто ответит` : "Приз первому, кто ответит"}</small><b></b><em>${p(e.item?.price || 0)} BG</em></div></div>
      ${(e.max || 1) > 1 ? `<p class="aar-cnt">Отгадали <b>${p(e.n || 0)}</b> из ${p(e.max)}</p>` : ""}
      <p class="aar-q"></p>
      <form class="aar-f" autocomplete="off"><input maxlength="100" placeholder="Твой ответ…" enterkeyhint="send"><button class="btn aar-go">Ответить</button></form>
      <small class="aar-msg"></small></div>`),
        c(".aar-prize b", a).textContent = e.item?.name || "",
        c(".aar-q", a).textContent = e.question,
        document.body.append(a),
        t || j("warning"),
        c(".aar-x", a).onclick = () => {
            try {
                localStorage.setItem("bg_aa_rid_x", String(e.id))
            } catch {}
            a.remove(),
            Zt(e)
        }
        ;
        const s = c("input", a)
          , o = c(".aar-msg", a)
          , i = c(".aar-go", a)
          , r = d => {
            if (S.ridMine = e.id,
            c(".aar-f", a).outerHTML = `<p class="aar-mine">🎉 Ты отгадал! «${b(e.item?.name || "")}» ${e.test ? "— тест, не выдано" : "уже в инвентаре"}</p>`,
            o.textContent = "Ждём остальных победителей",
            o.style.color = "#a7f3d0",
            d) {
                j("success"),
                Re().catch( () => {}
                );
                try {
                    Y.reveal("epic")
                } catch {}
                Qa()
            }
        }
        ;
        S.ridMine === e.id ? r(!1) : c(".aar-f", a).onsubmit = async d => {
            d.preventDefault();
            const l = s.value.trim();
            if (!(!l || i.disabled)) {
                i.disabled = !0;
                try {
                    const u = await _("/api/aa/riddle", {
                        method: "POST",
                        body: {
                            riddle: e.id,
                            answer: l
                        }
                    });
                    u.win && (u.max || 1) > 1 && u.n < u.max && a.isConnected && !a.classList.contains("over") ? r(!0) : u.win || (o.textContent = "❌ Неверно — пробуй ещё",
                    a.classList.remove("shake"),
                    a.offsetWidth,
                    a.classList.add("shake"),
                    j("error"),
                    s.select())
                } catch (u) {
                    if (u.code === "aa_riddle_mine")
                        return r(!1);
                    o.textContent = u.message,
                    u.code === "aa_riddle_over" && setTimeout( () => a.isConnected && !a.classList.contains("over") && a.remove(), 2500)
                }
                setTimeout( () => i.disabled = !1, 1e3)
            }
        }
    }
    function Zt(e) {
        const t = c(".aa-head");
        let a = c("#aaRidChip");
        if (!e) {
            a?.remove();
            return
        }
        t && !a && (a = N('<button class="aa-ic aa-qchip" id="aaRidChip" aria-label="Открыть загадку">🧩</button>'),
        t.insertBefore(a, c("#aaClose"))),
        a && (a.onclick = () => {
            S.ridForce = !0,
            tn(e)
        }
        )
    }
    function nl(e) {
        const t = c(`#aaRid[data-id="${e.id}"] .aar-cnt b`);
        t && (t.textContent = p(e.n))
    }
    function an(e, t) {
        let a = c("#aaGs");
        if (clearInterval(S.gsTick),
        !e) {
            t && (a?.remove(),
            Kt(null));
            return
        }
        clearTimeout(S.gsHide);
        const n = S.gsMine?.[e.id];
        if (e.over || e.cancelled) {
            Kt(null),
            a?.remove();
            const l = e.top || [];
            if (a = N(`<div class="aa-rid aa-gs over" id="aaGs" role="dialog" aria-label="Угадай цену" data-id="${e.id}">
        <div class="aar-top"><span>💰 УГАДАЙ ЦЕНУ${e.test ? " · 🧪 ТЕСТ" : ""}</span><button class="aar-x" aria-label="Закрыть">✕</button></div>
        <div class="ags-art"><img src="${He(e.item?.image)}" alt=""></div>
        <b class="ags-name"></b>
        <p class="ags-price">${e.cancelled ? "Отменено. " : ""}Настоящая цена: <b>${p(e.price)} BG</b></p>
        ${e.over ? e.me ? `<b class="aar-res me">🎉 ${(e.max || 1) > 1 ? "ТЫ В ПОБЕДИТЕЛЯХ!" : "ТЫ УГАДАЛ ЛУЧШЕ ВСЕХ!"}</b><p class="aar-sub">${e.test ? "тест — не выдано" : "брейнрот уже у тебя в инвентаре"}</p>` : (e.max || 1) > 1 && e.winners ? `<b class="aar-res">🏆 Брейнрота получают ${p(e.winners)} самых точных</b>` : e.winner ? '<b class="aar-res">🏆 Ближе всех — <span class="ags-w"></span></b>' : '<b class="aar-res">Никто не успел ответить</b>' : ""}
        ${l.length ? `<ol class="ags-top">${l.map( (u, m) => `<li class="${(u.win ?? m < 1) && e.over ? "win" : ""}"><span></span><b>${p(u.guess)} BG</b><em>${u.off ? `±${p(u.off)}` : "точно!"}</em></li>`).join("")}</ol>` : ""}
        ${n != null ? `<p class="ags-my">Твой ответ: <b>${p(n)} BG</b> — ${n === e.price ? "точно в цель!" : `мимо на ${p(Math.round(Math.abs(n - e.price) * 100) / 100)} BG`}</p>` : ""}
        ${e.over ? `<p class="aar-sub">Ответили: ${p(e.n || 0)}</p>` : ""}</div>`),
            c(".ags-name", a).textContent = e.item?.name || "",
            c(".ags-w", a) && (c(".ags-w", a).textContent = e.winner.name),
            G(".ags-top li > span", a).forEach( (u, m) => u.textContent = l[m].name),
            document.body.append(a),
            c(".aar-x", a).onclick = () => a.remove(),
            e.me) {
                j("success"),
                Re().catch( () => {}
                );
                try {
                    Y.reveal("epic")
                } catch {}
                Qa()
            }
            S.gsHide = setTimeout( () => {
                a.classList.add("out"),
                setTimeout( () => a.remove(), 400)
            }
            , e.me ? 11e3 : 9e3);
            return
        }
        const s = e.now ? e.now - Date.now() : 0
          , o = new Date(e.endsAt).getTime() - s;
        let i = "";
        try {
            i = localStorage.getItem("bg_aa_gs_x") || ""
        } catch {}
        if (i === String(e.id) && !S.gsForce) {
            a?.remove(),
            Kt(e);
            return
        }
        if (S.gsForce = !1,
        Kt(null),
        !(a && Number(a.dataset.id) === e.id && !a.classList.contains("over"))) {
            a?.remove();
            const l = Math.max(1, o - Date.now());
            if (a = N(`<div class="aa-rid aa-gs" id="aaGs" role="dialog" aria-label="Угадай цену" data-id="${e.id}">
        <div class="aar-top"><span>💰 УГАДАЙ ЦЕНУ${e.test ? " · 🧪 ТЕСТ" : ""}</span><b class="ags-t"></b><button class="aar-x" aria-label="Свернуть">✕</button></div>
        <div class="ags-art"><img src="${He(e.item?.image)}" alt=""></div>
        <b class="ags-name"></b>
        <p class="ags-q">${(e.max || 1) > 1 ? `Сколько он стоит? ${p(e.max)} самых точных получат по брейнроту` : "Сколько он стоит? Кто назовёт ближе всех — заберёт его"}</p>
        <i class="ags-bar"><i style="animation-duration:${Math.round(l)}ms"></i></i>
        <form class="aar-f" autocomplete="off"><input type="text" inputmode="decimal" maxlength="12" placeholder="Цена в BG" enterkeyhint="send"><button class="btn aar-go">Ответить</button></form>
        <small class="aar-msg"></small>
        <p class="ags-cnt">Ответили: <b class="ags-n">${p(e.n || 0)}</b> · один ответ, исправить нельзя</p></div>`),
            c(".ags-name", a).textContent = e.item?.name || "",
            document.body.append(a),
            !t) {
                j("warning");
                try {
                    Y.announce()
                } catch {}
            }
            c(".aar-x", a).onclick = () => {
                try {
                    localStorage.setItem("bg_aa_gs_x", String(e.id))
                } catch {}
                a.remove(),
                Kt(e)
            }
            ;
            const u = c(".aar-f", a)
              , m = c("input", a)
              , g = c(".aar-msg", a)
              , v = c(".aar-go", a)
              , h = $ => {
                u.outerHTML = `<p class="aar-mine">Твой ответ: <b>${p($)} BG</b> — ждём итоги</p>`
            }
            ;
            n != null ? h(n) : u.onsubmit = async $ => {
                $.preventDefault();
                const M = m.value.replace(/\s/g, "").replace(",", ".");
                if (!(Number(M) > 0) || v.disabled) {
                    g.textContent = "Впиши цену числом";
                    return
                }
                v.disabled = !0;
                try {
                    const k = await _("/api/aa/guess", {
                        method: "POST",
                        body: {
                            round: e.id,
                            value: M
                        }
                    });
                    (S.gsMine ||= {})[e.id] = k.guess,
                    j("success"),
                    h(k.guess)
                } catch (k) {
                    g.textContent = k.message,
                    v.disabled = !1
                }
            }
        }
        const r = c(".ags-t", a)
          , d = () => {
            const l = Math.max(0, Math.ceil((o - Date.now()) / 1e3));
            if (r && (r.textContent = `${l} с`),
            !l) {
                clearInterval(S.gsTick);
                const u = c(".aar-f", a);
                u && (u.outerHTML = '<p class="aar-mine">Время вышло — считаем итоги…</p>')
            }
        }
        ;
        d(),
        S.gsTick = setInterval(d, 250)
    }
    function Kt(e) {
        const t = c(".aa-head");
        let a = c("#aaGsChip");
        if (!e) {
            a?.remove();
            return
        }
        t && !a && (a = N('<button class="aa-ic aa-qchip" id="aaGsChip" aria-label="Открыть «Угадай цену»">💰</button>'),
        t.insertBefore(a, c("#aaClose"))),
        a && (a.onclick = () => {
            S.gsForce = !0,
            an(e)
        }
        )
    }
    let Xt = null;
    function sn(e) {
        f.cfg = f.cfg || {},
        f.cfg.luck = e ? {
            ...e,
            skew: e.now ? e.now - Date.now() : 0
        } : null,
        go()
    }
    const po = () => {
        const e = f.cfg?.luck;
        return e ? Math.max(0, new Date(e.until).getTime() - e.skew - Date.now()) : 0
    }
      , fo = e => {
        const t = Math.ceil(e / 1e3);
        return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`
    }
    ;
    function ho() {
        const e = f.cfg?.luck
          , t = po()
          , a = new Set(t > 0 ? e.cases || [] : []);
        G(".case-card").forEach(s => {
            const o = Number((s.getAttribute("href") || "").split("/").pop());
            let i = c(".case-luck", s);
            a.has(o) ? (i || (i = N('<i class="case-luck"></i>'),
            s.prepend(i)),
            i.textContent = `🍀 ×${p(e.mult)} · ${fo(t)}`) : i?.remove()
        }
        );
        const n = c("#luckBox");
        n && il(n, a.has(Number(n.dataset.case)) ? `<div class="luck-bar">🍀 <b>Удача!</b> Вес дорогих призов <b>×${p(e.mult)}</b> — ещё ${fo(t)}</div>` : ""),
        !(t > 0) && Xt && (clearInterval(Xt),
        Xt = null)
    }
    function il(e, t) {
        e.innerHTML !== t && (e.innerHTML = t)
    }
    function go() {
        ho(),
        !Xt && po() > 0 && (Xt = setInterval(ho, 1e3))
    }
    function bo(e) {
        if (!e?.text || S.annShown === e.text + (e.at || ""))
            return;
        S.annShown = e.text + (e.at || ""),
        c("#aaAnn")?.remove(),
        clearTimeout(S.annT);
        const t = Math.max(5e3, Math.min(14e3, 2500 + [...e.text].length * 70))
          , a = N(`<div class="aa-ann" id="aaAnn" role="status" aria-live="assertive">
      <div class="aa-ann-c"><span class="aa-ann-k">BRAINROTGRADER</span><p></p><i class="aa-ann-bar" style="animation-duration:${t}ms"></i></div></div>`);
        const by = e.author || {}
        const label = c('.aa-ann-k',a)
        label.textContent = [by.name,by.username && '@'+by.username].filter(Boolean).join(' · ') || 'Игрок'
        if (by.photo && by.photo.startsWith('https://')) {
            const image = new Image(32,32)
            image.src = by.photo
            image.style.cssText='vertical-align:middle;border-radius:50%;margin-right:8px'
            label.prepend(image)
        }
        c("p", a).textContent = e.text,
        document.body.append(a),
        j("warning");
        try {
            Y.announce()
        } catch {}
        const n = () => {
            a.classList.add("out"),
            setTimeout( () => a.remove(), 350)
        }
        ;
        a.onclick = n,
        S.annT = setTimeout(n, t)
    }
    function ol(e) {
        c("#aaDrop")?.remove();
        const t = e.item || {}
          , a = e.names?.length ? e.names : e.winners.map(u => u.name)
          , n = e.winners.map(u => u.name)
          , s = N(`<div class="aa-drop" id="aaDrop" role="dialog" aria-label="Дроп от админа">
      <div class="aa-drop-c">
        <small>🎁 ДРОП ОТ АДМИНА${e.test ? " · 🧪 ТЕСТ" : ""}</small>
        <div class="aa-drop-art"><i class="aa-drop-rays"></i><img src="${He(t.image)}" alt=""></div>
        <b class="aa-drop-n"></b><span class="aa-drop-p">${p(t.price || 0)} BG</span>
        <div class="aa-drop-reel"><div class="aa-drop-name">…</div></div>
        <div class="aa-drop-res"></div>
        <button class="btn ghost aa-drop-x">Закрыть</button>
      </div></div>`);
        c(".aa-drop-n", s).textContent = t.name || "Брейнрот",
        document.body.append(s),
        j("warning");
        const o = c(".aa-drop-name", s)
          , i = () => {
            clearTimeout(S.dropT),
            s.classList.add("out"),
            setTimeout( () => s.remove(), 300)
        }
        ;
        c(".aa-drop-x", s).onclick = i;
        let r = 0
          , d = 55;
        const l = () => {
            if (s.isConnected) {
                if (d > 420) {
                    o.textContent = n.length === 1 ? n[0] : `${n.length} победителей`,
                    o.classList.add("win");
                    const u = c(".aa-drop-res", s);
                    if (u.innerHTML = e.me ? `<b class="aa-drop-me">🎉 ТЫ ВЫИГРАЛ!</b><span>${e.test ? "тест — в инвентарь не выдано" : "уже у тебя в инвентаре"}</span>` : `<span>${n.length > 1 ? b(n.join(", ")) + " — " : ""}${e.test ? "тест — не выдано" : "сиди на экране ивента — следующий дроп может быть твоим"}</span>`,
                    s.classList.add("done"),
                    e.me) {
                        j("success"),
                        Re().catch( () => {}
                        );
                        try {
                            Y.reveal("epic")
                        } catch {}
                        Qa()
                    }
                    S.dropT = setTimeout(i, e.me ? 9e3 : 6e3);
                    return
                }
                o.textContent = a[r++ % a.length],
                d *= 1.12,
                setTimeout(l, d)
            }
        }
        ;
        setTimeout(l, 700)
    }
    function Qa() {
        const e = N(`<div class="aa-rain" aria-hidden="true">${Array.from({
            length: it ? 22 : 40
        }, (t, a) => `<i style="left:${a * 29 % 100}%;animation-delay:${(a * .11 % 1.2).toFixed(2)}s;font-size:${18 + a * 5 % 14}px">${["🎉", "✨", "🎊", "⭐"][a % 4]}</i>`).join("")}</div>`);
        document.body.append(e),
        setTimeout( () => e.remove(), 3800)
    }
    function cl(e) {
        const t = N(`<div class="aa-rain-card end"><small>⚡ АДМИН АБЬЮЗ</small><b>Ивент окончен</b><span>${e.rained ? `Раздано ${p(e.rained)} BG. ` : ""}Спасибо, что были с нами!</span></div>`);
        document.body.append(t),
        setTimeout( () => {
            t.classList.add("out"),
            setTimeout( () => t.remove(), 400)
        }
        , 4e3),
        Ks()
    }
    function rl(e) {
        const t = N(`<div class="pick-ov" role="dialog" aria-label="Отмычка">
      <div class="pick-card">
        <div class="pick-art"><i class="pick-glow"></i>${Vs}<span class="pick-spark s1">✦</span><span class="pick-spark s2">✧</span><span class="pick-spark s3">✦</span></div>
        <small>❄ Редкая находка</small>
        <b>Тебе выпала отмычка!</b>
        <p>Ею можно взломать чужой Ледяной сейф и забрать кейс внутри. ${e > 1 ? `Теперь у тебя <b>${p(e)}</b> ${re(e, "отмычка", "отмычки", "отмычек")}.` : ""}</p>
        <div class="pick-btns"><button class="btn pick-go">🦹 К сейфам</button><button class="btn ghost pick-later">Позже</button></div>
      </div></div>`);
        document.body.appendChild(t),
        j("success");
        try {
            Y.reveal("epic")
        } catch {}
        const a = () => {
            t.classList.add("out"),
            setTimeout( () => t.remove(), 250)
        }
        ;
        c(".pick-later", t).onclick = a,
        t.onclick = n => {
            n.target === t && a()
        }
        ,
        c(".pick-go", t).onclick = () => {
            a(),
            Ze?.(),
            location.hash = "#/ice"
        }
    }
    async function ll(e, t, a) {
        const n = Z.data.rules
          , s = Z.data.safes.find(r => r.id === e);
        if (t) {
            if ((f.me?.balance ?? 0) < n.thawPrice)
                return I("Недостаточно BG на балансе", "err"),
                ke();
            if (!await We(`Разморозить сейф сейчас за ${p(n.thawPrice)} BG? Сам он растает через ${s ? dt(s.thawAt) : "несколько часов"} — бесплатно.`, {
                ok: "🔓 Разморозить"
            }))
                return
        }
        if (f.busy)
            return;
        a.disabled = !0,
        f.busy = !0;
        let o;
        try {
            o = await _("/api/ice/thaw", {
                method: "POST",
                body: {
                    safe: e,
                    key: he()
                }
            })
        } catch (r) {
            f.busy = !1,
            a.disabled = !1,
            z(r),
            De();
            return
        }
        de(o.balance),
        await Ka([qa(o.case.image), Ae.grif, Ae.block]);
        const i = await ul(o.case);
        f.busy = !1,
        i ? location.hash = `#/case/${o.case.id}?safe=${e}` : De()
    }
    function dl() {
        const i = [];
        for (let d = 0; d <= 3; d++) {
            i.push([]);
            for (let l = 0; l <= 5; l++) {
                const u = l === 0 || l === 5
                  , m = d === 0 || d === 3
                  , g = 2 + 96 * l / 5 + (u ? 0 : (Math.random() - .5) * 9)
                  , v = 50 + 48 * d / 3 + (m ? 0 : (Math.random() - .5) * 8);
                i[d].push([g, v])
            }
        }
        const r = [];
        for (let d = 0; d < 3; d++)
            for (let l = 0; l < 5; l++) {
                const u = i[d][l]
                  , m = i[d][l + 1]
                  , g = i[d + 1][l + 1]
                  , v = i[d + 1][l];
                for (const h of Math.random() < .5 ? [[u, m, g], [u, g, v]] : [[u, m, v], [m, g, v]]) {
                    const $ = (h[0][0] + h[1][0] + h[2][0]) / 3
                      , M = (h[0][1] + h[1][1] + h[2][1]) / 3;
                    r.push({
                        poly: h.map(k => `${k[0].toFixed(1)}% ${k[1].toFixed(1)}%`).join(","),
                        cx: $,
                        cy: M
                    })
                }
            }
        return r
    }
    function ul(e) {
        return new Promise(t => {
            const a = Se() || ie
              , n = a ? [] : dl()
              , o = [["M320 338 L300 402 L318 470", "M320 338 L362 392 L412 430", "M320 338 L268 346 L200 352"], ["M318 470 L292 560 L300 620", "M412 430 L470 520", "M320 338 L252 382 L190 420", "M320 338 L384 352 L462 362"], ["M470 520 L520 580 L560 630", "M190 420 L150 500 L120 570", "M462 362 L520 404 L600 430", "M200 352 L138 384 L40 420", "M362 392 L392 470 L380 560", "M252 382 L240 470 L210 540", "M300 402 L340 520 L330 610"]].map( (J, ce) => J.map(fe => `<path class="w${ce}" d="${fe}" pathLength="100"/>`).join("")).join("")
              , l = N(`<div class="ice-thaw${a ? " lite" : ""}" role="dialog" aria-modal="true">
        <div class="itf-stage">
          <div class="itf-rays"></div>
          <div class="itf-steam"></div>
          <div class="itf-case"><img src="${b(qa(e.image))}" alt=""><i class="itf-shine" style="--cut:url('${b(qa(e.image))}')"><b></b></i></div>
          <div class="itf-block"><img src="${Ae.block}" alt=""><i class="itf-glow"></i>
            <svg class="itf-cracks" viewBox="0 0 640 640" aria-hidden="true">
              <defs><filter id="itfBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>
              <g class="itf-leak" filter="url(#itfBlur)">${o}</g><g class="itf-line">${o}</g></svg></div>
          ${n.map(J => `<i class="itf-sh" style="clip-path:polygon(${J.poly});transform-origin:${J.cx.toFixed(1)}% ${J.cy.toFixed(1)}%"></i>`).join("")}
          <i class="itf-shadow"></i>
          <div class="itf-g">
            <img class="itf-wl" src="${Ae.grif}" alt="" style="clip-path:polygon(0 0, 42% 0, 43% 19%, 37.5% 29.5%, 33.5% 32%, 0 32%)">
            <img class="itf-wr" src="${Ae.grif}" alt="" style="clip-path:polygon(100% 0, 58% 0, 57% 19%, 62.5% 29.5%, 66.5% 32%, 100% 32%)">
            <img class="itf-body" src="${Ae.grif}" alt="" style="clip-path:polygon(42% 0, 58% 0, 57% 19%, 62.5% 29.5%, 66.5% 32%, 100% 32%, 100% 100%, 0 100%, 0 32%, 33.5% 32%, 37.5% 29.5%, 43% 19%)">
          </div>
          <div class="itf-fx"></div>
          <i class="itf-ring"></i>
          <i class="itf-flash"></i>
        </div>
        <div class="itf-txt"><small>В сейфе был</small><b>${b(e.name)}</b>${U(e.price)}</div>
        <div class="itf-btns"><button class="btn" data-a="open">Открыть кейс</button><button class="btn ghost" data-a="later">Позже</button></div>
        <div class="itf-skip">Нажми, чтобы пропустить</div>
      </div>`);
            document.body.append(l),
            ze(!0);
            const u = c(".itf-stage", l)
              , m = c(".itf-case img", l);
            m.onerror = () => {
                m.onerror = null,
                c(".itf-case", l).classList.add("raw"),
                m.src = e.image
            }
            ;
            const g = c(".itf-g", l)
              , v = c(".itf-wl", l)
              , h = c(".itf-wr", l)
              , $ = c(".itf-block", l)
              , M = c(".itf-glow", l)
              , k = c(".itf-case", l)
              , y = c(".itf-fx", l)
              , w = c(".itf-shadow", l)
              , L = []
              , C = [];
            let B = !1;
            const T = (J, ce, fe) => {
                const le = J.animate(ce, {
                    fill: "forwards",
                    ...fe
                });
                return L.push(le),
                le
            }
              , A = (J, ce) => C.push(setTimeout( () => {
                B || ce()
            }
            , J))
              , W = J => {
                ze(!1),
                l.classList.remove("show"),
                setTimeout( () => l.remove(), 260),
                t(J)
            }
            ;
            c("[data-a=open]", l).onclick = () => {
                ue(),
                W(!0)
            }
            ,
            c("[data-a=later]", l).onclick = () => W(!1),
            requestAnimationFrame( () => l.classList.add("show"));
            const E = J => {
                k.style.opacity = "1",
                J || (T(k, [{
                    transform: "translateY(26%) scale(.35)",
                    opacity: 0
                }, {
                    transform: "translateY(-7%) scale(1.1)",
                    opacity: 1,
                    offset: .6
                }, {
                    transform: "translateY(2%) scale(.97)",
                    offset: .8
                }, {
                    transform: "none",
                    opacity: 1
                }], {
                    duration: 900,
                    easing: "cubic-bezier(.2,.8,.25,1)"
                }),
                T(c(".itf-shine b", l), [{
                    transform: "translateX(-110%) skewX(-18deg)"
                }, {
                    transform: "translateX(310%) skewX(-18deg)"
                }], {
                    duration: 750,
                    delay: 650,
                    easing: "ease-in-out"
                }))
            }
              , R = () => {
                B = !0,
                C.forEach(clearTimeout),
                l.classList.add("done"),
                j("success")
            }
              , P = () => {
                if (!B) {
                    for (const J of L)
                        try {
                            J.cancel()
                        } catch {}
                    $.style.opacity = "0",
                    g.style.opacity = "0",
                    w.style.opacity = "0",
                    G(".itf-sh", l).forEach(J => J.style.opacity = "0"),
                    y.innerHTML = "",
                    E(!0),
                    R()
                }
            }
            ;
            if (u.addEventListener("click", P),
            c(".itf-skip", l).addEventListener("click", P),
            a) {
                T($, [{
                    opacity: 1
                }, {
                    opacity: 0
                }], {
                    duration: 400,
                    delay: 300
                }),
                T(g, [{
                    opacity: 1
                }, {
                    opacity: 0,
                    transform: "translateY(-30%)"
                }], {
                    duration: 500,
                    delay: 300
                }),
                A(500, () => E(!1)),
                A(950, R);
                return
            }
            const F = () => u.getBoundingClientRect().width || 300
              , x = (J, ce, fe, le, $e) => {
                const Oe = F();
                for (let me = 0; me < fe; me++) {
                    const Fe = document.createElement("i");
                    Fe.className = "itf-p " + le,
                    Fe.style.left = J + "%",
                    Fe.style.top = ce + "%",
                    y.append(Fe);
                    const Jt = le === "dust" ? Math.PI + Math.random() * Math.PI : Math.random() * Math.PI * 2
                      , ea = (.35 + Math.random() * .65) * $e * Oe
                      , ta = Math.cos(Jt) * ea
                      , aa = Math.sin(Jt) * ea * (le === "dust" ? .35 : 1)
                      , Ya = le === "dust" ? -.05 * Oe : .35 * Oe
                      , vo = le === "dust" ? 1.6 + Math.random() * 1.6 : .6 + Math.random() * .8
                      , hl = (le === "dust" ? 700 : 550) + Math.random() * 450;
                    T(Fe, [{
                        transform: "translate(-50%,-50%) scale(.4)",
                        opacity: 1
                    }, {
                        transform: `translate(calc(-50% + ${ta * .7}px), calc(-50% + ${aa * .7}px)) scale(${vo}) rotate(${Math.random() * 360}deg)`,
                        opacity: .9,
                        offset: .5
                    }, {
                        transform: `translate(calc(-50% + ${ta}px), calc(-50% + ${aa + Ya}px)) scale(${vo * 1.1}) rotate(${Math.random() * 720}deg)`,
                        opacity: 0
                    }], {
                        duration: hl,
                        easing: "cubic-bezier(.15,.7,.35,1)"
                    }).finished.then( () => Fe.remove(), () => Fe.remove())
                }
            }
              , V = (J, ce, fe=1) => {
                const le = [];
                for (let $e = 0; $e < J; $e++)
                    le.push({
                        transform: `rotate(${-22 * fe}deg)`
                    }, {
                        transform: `rotate(${30 * fe}deg)`
                    });
                le.push({
                    transform: "rotate(0deg)"
                }),
                T(v, le.map($e => ({
                    transform: $e.transform.replace(/rotate\((-?[\d.]+)deg\)/, (Oe, me) => `rotate(${-Number(me)}deg)`)
                })), {
                    duration: ce,
                    easing: "ease-in-out"
                }),
                T(h, le, {
                    duration: ce,
                    easing: "ease-in-out"
                })
            }
              , oe = J => T(u, [{
                transform: "none"
            }, {
                transform: `translate(${-7 * J}px,${5 * J}px) rotate(${-.6 * J}deg)`
            }, {
                transform: `translate(${6 * J}px,${-4 * J}px) rotate(${.5 * J}deg)`
            }, {
                transform: `translate(${-4 * J}px,${2 * J}px)`
            }, {
                transform: `translate(${2 * J}px,${-1 * J}px)`
            }, {
                transform: "none"
            }], {
                duration: 260 + 90 * J,
                easing: "ease-out",
                fill: "none"
            })
              , ae = 450
              , ge = [{
                at: ae + 800,
                h: 12,
                pw: 1
            }, {
                at: ae + 1500,
                h: 19,
                pw: 1.6
            }, {
                at: ae + 2250,
                h: 30,
                pw: 2.4
            }];
            T(g, [{
                transform: "none"
            }, {
                transform: "translateY(1.5%) rotate(-3deg)",
                offset: .5
            }, {
                transform: "translateY(1%) rotate(2deg)"
            }], {
                duration: 320,
                delay: ae,
                easing: "ease-in-out"
            }),
            A(ae, () => V(1, 520, .8)),
            ge.forEach( (J, ce) => {
                const fe = 330 + ce * 40
                  , le = 190 - ce * 15;
                A(J.at - fe - 140, () => {
                    T(g, [{
                        transform: "translateY(1%) rotate(2deg)"
                    }, {
                        transform: `translateY(${2 + ce}%) scale(1.04,.9)`
                    }], {
                        duration: 140,
                        easing: "ease-out"
                    })
                }
                ),
                A(J.at - fe, () => {
                    V(1, fe + le, 1 + ce * .15),
                    T(g, [{
                        transform: `translateY(${2 + ce}%) scale(1.04,.9)`
                    }, {
                        transform: `translateY(${-J.h}%) scale(.96,1.06) rotate(${ce % 2 ? 3 : -3}deg)`,
                        offset: fe / (fe + le),
                        easing: "cubic-bezier(.6,0,.9,.4)"
                    }, {
                        transform: "translateY(1%) scale(1.1,.84)"
                    }], {
                        duration: fe + le,
                        easing: "cubic-bezier(.2,.7,.3,1)"
                    }),
                    T(w, [{
                        transform: "translate(-50%,-50%) scale(1)",
                        opacity: .55
                    }, {
                        transform: "translate(-50%,-50%) scale(.55)",
                        opacity: .2,
                        offset: fe / (fe + le)
                    }, {
                        transform: "translate(-50%,-50%) scale(1.15)",
                        opacity: .7
                    }], {
                        duration: fe + le
                    })
                }
                ),
                A(J.at, () => {
                    j(ce === 2 ? "error" : "warning"),
                    oe(J.pw),
                    T($, [{
                        filter: `brightness(${1.5 + ce * .4})`
                    }, {
                        filter: "brightness(1)"
                    }], {
                        duration: 380,
                        easing: "ease-out",
                        fill: "none"
                    }),
                    l.classList.add("h" + ce),
                    T(M, [{
                        opacity: .25 + ce * .3
                    }, {
                        opacity: .15 + ce * .28
                    }], {
                        duration: 500
                    }),
                    x(50, 51, 6 + ce * 4, "dust", .22 + ce * .06),
                    x(50, 53, 5 + ce * 5, "chip", .25 + ce * .08),
                    A(70, () => T(g, [{
                        transform: "translateY(1%) scale(1.1,.84)"
                    }, {
                        transform: "translateY(-2%) scale(.97,1.04)",
                        offset: .5
                    }, {
                        transform: "none"
                    }], {
                        duration: 260,
                        easing: "ease-out"
                    }))
                }
                )
            }
            );
            const Qe = ge[2].at + 330;
            A(Qe - 140, () => {
                T(M, [{
                    opacity: .95,
                    transform: "scale(1)"
                }, {
                    opacity: 1,
                    transform: "scale(1.35)"
                }], {
                    duration: 140
                }),
                T($, [{
                    transform: "none"
                }, {
                    transform: "scale(1.03)"
                }], {
                    duration: 140,
                    easing: "ease-in"
                })
            }
            ),
            A(Qe, () => {
                j("error"),
                $.style.opacity = "0",
                T(c(".itf-flash", l), [{
                    opacity: 1
                }, {
                    opacity: 0
                }], {
                    duration: 650,
                    easing: "ease-out"
                }),
                T(c(".itf-ring", l), [{
                    transform: "translate(-50%,-50%) scale(.1)",
                    opacity: .9
                }, {
                    transform: "translate(-50%,-50%) scale(2.6)",
                    opacity: 0
                }], {
                    duration: 650,
                    easing: "cubic-bezier(.1,.7,.3,1)"
                }),
                oe(3);
                const J = F();
                G(".itf-sh", l).forEach( (ce, fe) => {
                    const le = n[fe]
                      , $e = le.cx - 50
                      , Oe = le.cy - 72
                      , me = Math.hypot($e, Oe) || 1
                      , Fe = (.35 + Math.random() * .5) * J
                      , Jt = $e / me * Fe
                      , ea = Oe / me * Fe * .7 - (.15 + Math.random() * .25) * J
                      , ta = (Math.random() - .5) * 540
                      , aa = (Math.random() - .5) * 540
                      , Ya = (Math.random() - .5) * 360;
                    ce.style.opacity = "1",
                    T(ce, [{
                        transform: "translate3d(0,0,0)",
                        opacity: 1,
                        filter: "brightness(1.6)"
                    }, {
                        transform: `translate3d(${Jt * .55}px,${ea * .6}px,${60 + Math.random() * 120}px) rotateX(${ta * .4}deg) rotateY(${aa * .4}deg) rotateZ(${Ya * .4}deg)`,
                        opacity: 1,
                        filter: "brightness(1.1)",
                        offset: .4,
                        easing: "cubic-bezier(.4,0,.9,.6)"
                    }, {
                        transform: `translate3d(${Jt}px,${ea + .85 * J}px,0) rotateX(${ta}deg) rotateY(${aa}deg) rotateZ(${Ya}deg)`,
                        opacity: 0,
                        filter: "brightness(1)"
                    }], {
                        duration: 1100 + Math.random() * 400,
                        easing: "cubic-bezier(.15,.75,.35,1)"
                    })
                }
                ),
                x(50, 72, 18, "chip", .55),
                x(50, 72, 16, "spark", .5),
                x(50, 90, 8, "dust", .45),
                V(5, 1e3, 1.2),
                T(g, [{
                    transform: "none",
                    opacity: 1
                }, {
                    transform: "translate(-6%,-28%) rotate(-6deg) scale(.95)",
                    offset: .3
                }, {
                    transform: "translate(18%,-70%) rotate(8deg) scale(.7)",
                    opacity: 1,
                    offset: .7
                }, {
                    transform: "translate(70%,-130%) rotate(16deg) scale(.45)",
                    opacity: 0
                }], {
                    duration: 1150,
                    easing: "cubic-bezier(.45,0,.6,1)"
                }),
                T(w, [{
                    opacity: .6
                }, {
                    opacity: 0,
                    transform: "translate(-50%,-50%) scale(.3)"
                }], {
                    duration: 500
                }),
                T(c(".itf-steam", l), [{
                    opacity: 0,
                    transform: "scale(.4)"
                }, {
                    opacity: .9,
                    transform: "scale(1)",
                    offset: .35
                }, {
                    opacity: 0,
                    transform: "scale(1.5) translateY(-10%)"
                }], {
                    duration: 1400,
                    easing: "ease-out"
                }),
                l.classList.add("boom"),
                A(220, () => E(!1)),
                A(1050, R)
            }
            )
        }
        )
    }
    function ml(e) {
        return new Promise(t => {
            if (!e || new Date(e.drawAt) < Date.now() + 15e3)
                return t();
            const a = Array.from({
                length: it ? 10 : 22
            }, () => `<i style="left:${(Math.random() * 100).toFixed(1)}%;--d:${(2 + Math.random() * 2.5).toFixed(2)}s;--w:${(-1.5 + Math.random() * 1.5).toFixed(2)}s;--s:${(.5 + Math.random()).toFixed(2)}">❄</i>`).join("")
              , n = N(`<div class="ice-fall" role="status">
        <div class="if-frost"></div><div class="if-flakes">${a}</div>
        <div class="if-safe"><img src="${Ae.safe}" alt=""><i class="if-dust"></i></div>
        <div class="if-txt"><b>❄ Ледяной сейф упал!</b><span>Жми «Участвовать» — через ${Bt((new Date(e.drawAt) - Date.now()) / 1e3)} сайт выберет, кому он достанется</span>
          <button class="btn" data-a="join">Участвовать</button></div></div>`);
            document.body.append(n),
            j("warning");
            let s = !1;
            const o = () => {
                s || (s = !0,
                n.classList.add("out"),
                setTimeout( () => {
                    n.remove(),
                    t()
                }
                , 400))
            }
            ;
            n.addEventListener("click", i => {
                i.target.closest("[data-a]") || o()
            }
            ),
            c("[data-a=join]", n).onclick = () => {
                Ys(e.id),
                o()
            }
            ,
            setTimeout( () => j("success"), 900),
            setTimeout(o, 5200)
        }
        )
    }
    function pl() {
        return new Promise(e => {
            const t = N(`<div class="ice-fall win" role="dialog" aria-modal="true">
        <div class="if-frost"></div><div class="itf-rays"></div>
        <div class="if-safe"><img src="${Ae.safe}" alt=""></div>
        <div class="if-txt"><b>🎉 Ледяной сейф твой!</b><span>Он растает через ${p(Z.data?.rules?.thawHours || 12)} ч — тогда узнаешь, какой кейс внутри. Пока он во льду, его могут украсть: поставь снеговика ⛄ или разморозь сразу.</span>
          <button class="btn" data-a="go">К сейфу</button></div></div>`);
            document.body.append(t),
            j("success");
            const a = n => {
                t.classList.add("out"),
                setTimeout( () => {
                    t.remove(),
                    e()
                }
                , 400),
                n && (location.hash = "#/ice")
            }
            ;
            t.addEventListener("click", n => {
                n.target.closest("[data-a]") || a(!1)
            }
            ),
            c("[data-a=go]", t).onclick = () => a(!0),
            De()
        }
        )
    }
    async function fl() {
        if (gn(),
        Q)
            try {
                Q.ready(),
                Q.expand(),
                Q.setHeaderColor?.("#0c1110"),
                Q.setBackgroundColor?.("#0c1110"),
                Q.isVersionAtLeast?.("7.7") && Q.disableVerticalSwipes(),
                Q.SettingsButton && Q.isVersionAtLeast?.("7.0") ? (Q.SettingsButton.onClick( () => ra()),
                Q.SettingsButton.show()) : Q.onEvent?.("settingsButtonClicked", () => ra()),
                kr(),
                Q.BackButton?.onClick( () => {
                    if (f.locked)
                        return ca();
                    if (Ke)
                        return Ee();
                    if (Ge)
                        return Ze();
                    history.length > 1 ? history.back() : location.hash = "#/"
                }
                )
            } catch {}
        if (!Q?.initData) {
            q.innerHTML = '<div class="empty">Открой Brainrot Grader через бота в Telegram</div>';
            return
        }
        try {
            [f.me,f.cfg] = await Promise.all([_("/api/me"), _("/api/config")]),
            f.cfg.luck && sn(f.cfg.luck);
            const e = document.querySelector('meta[name="bg-build"]')?.content || "";
            if (f.cfg.build && e !== f.cfg.build) {
                let t = "";
                try {
                    t = sessionStorage.getItem("bg_reload") || ""
                } catch {}
                if (t !== f.cfg.build) {
                    try {
                        sessionStorage.setItem("bg_reload", f.cfg.build)
                    } catch {}
                    const a = new URLSearchParams(location.search);
                    a.set("r", f.cfg.build),
                    location.replace(location.pathname + "?" + a.toString() + location.hash);
                    return
                }
            }
        } catch (e) {
            e.code !== "site_closed" && (q.innerHTML = `<div class="empty">${b(e.message)}</div>`);
            return
        }
        if (f.me.termsVersion == null || f.me.termsVersion < Wi) {
            const e = /^#\/legal\/(terms|privacy)$/.exec(location.hash);
            e && (history.replaceState(null, "", "#/"),
            setTimeout( () => document.querySelector(`.terms-gate [data-doc="${e[1]}"]`)?.click(), 400)),
            await Tr()
        }
        Po(),
        setTimeout( () => Ms(), 3500),
        fc(f.cfg.theme === "halloween"),
        $c(f.cfg.theme === "autumn"),
        ai(f.cfg.theme === "winter"),
        Gs(),
        Pc(),
        Pr(),
        Fr(),
        setInterval( () => {
            document.hidden || _("/api/ping").catch( () => {}
            )
        }
        , 6e4),
        de(f.me.balance),
        ts(c("#avatar")),
        c("#topup").onclick = () => ke(),
        c("#menuBtn").onclick = () => Ke ? Ee() : qo(),
        Io(),
        addEventListener("hashchange", la),
        la()
    }
    fl()
}
)();
