( () => {
    "use strict";
    const w = new WeakMap
      , M = (n, i) => {
        let e = w.get(n);
        if (e && e.out === i)
            return e;
        const a = Math.floor(n.sampleRate * 2.4)
          , s = n.createBuffer(2, a, n.sampleRate);
        for (let r = 0; r < 2; r++) {
            const V = s.getChannelData(r);
            for (let m = 0; m < a; m++)
                V[m] = (Math.random() * 2 - 1) * Math.pow(1 - m / a, 3.4)
        }
        const c = n.createConvolver();
        c.buffer = s;
        const u = n.createGain();
        u.gain.value = .32,
        c.connect(u).connect(i);
        const o = Math.floor(n.sampleRate * 3.5)
          , f = n.createBuffer(1, o, n.sampleRate)
          , p = f.getChannelData(0);
        for (let r = 0; r < o; r++)
            p[r] = Math.random() * 2 - 1;
        const T = new Float32Array(1024);
        for (let r = 0; r < 1024; r++) {
            const V = r / 1023 * 2 - 1;
            T[r] = Math.tanh(V * 2.6)
        }
        return e = {
            out: i,
            verb: c,
            noise: f,
            curve: T
        },
        w.set(n, e),
        e
    }
      , y = (n, i, e, a, s, c=1e-4) => {
        n.gain.setValueAtTime(1e-4, i),
        n.gain.exponentialRampToValueAtTime(e, i + a),
        n.gain.exponentialRampToValueAtTime(c, i + a + s)
    }
      , b = (n, i, e, a, s=Math.random() * 2) => {
        const c = n.createBufferSource();
        return c.buffer = i.noise,
        c.start(e, s, a + .05),
        c
    }
      , E = (n, i, e, a, s=120, c=45, u=.18) => {
        const o = n.createOscillator()
          , f = n.createGain();
        o.type = "sine",
        o.frequency.setValueAtTime(s, e),
        o.frequency.exponentialRampToValueAtTime(c, e + u * .8),
        y(f, e, a, .004, u),
        o.connect(f).connect(i.out),
        o.start(e),
        o.stop(e + u + .05)
    }
      , k = (n, i, e, a) => {
        const s = b(n, i, e, .08)
          , c = n.createBiquadFilter();
        c.type = "highpass",
        c.frequency.value = 1400;
        const u = n.createGain();
        y(u, e, a, .002, .06),
        s.connect(c).connect(u),
        u.connect(i.out),
        u.connect(i.verb);
        const o = n.createOscillator()
          , f = n.createGain();
        o.type = "triangle",
        o.frequency.setValueAtTime(240, e),
        o.frequency.exponentialRampToValueAtTime(160, e + .05),
        y(f, e, a * .6, .002, .06),
        o.connect(f).connect(i.out),
        o.start(e),
        o.stop(e + .1)
    }
    ;
    function S(n, i, e, a=3) {
        const s = M(n, i)
          , c = n.createGain()
          , u = n.createGain();
        c.connect(s.out),
        u.connect(s.verb);
        const o = {
            ...s,
            out: c,
            verb: u
        }
          , p = e + a - .07
          , T = n.createBiquadFilter();
        T.type = "lowpass",
        T.Q.value = 5,
        T.frequency.setValueAtTime(260, e),
        T.frequency.exponentialRampToValueAtTime(5200, p);
        const r = n.createGain();
        r.gain.setValueAtTime(1e-4, e),
        r.gain.exponentialRampToValueAtTime(.05, e + a * .6),
        r.gain.exponentialRampToValueAtTime(.085, p - .02),
        r.gain.exponentialRampToValueAtTime(1e-4, p),
        T.connect(r),
        r.connect(o.out),
        r.connect(o.verb),
        [-14, 0, 11].forEach(l => {
            const t = n.createOscillator();
            t.type = "sawtooth",
            t.detune.value = l,
            t.frequency.setValueAtTime(98, e),
            t.frequency.exponentialRampToValueAtTime(392, p),
            t.connect(T),
            t.start(e),
            t.stop(p + .02)
        }
        );
        const V = b(n, o, e, a)
          , m = n.createBiquadFilter();
        m.type = "bandpass",
        m.Q.value = 1.4,
        m.frequency.setValueAtTime(350, e),
        m.frequency.exponentialRampToValueAtTime(7500, p);
        const v = n.createGain();
        v.gain.setValueAtTime(1e-4, e),
        v.gain.exponentialRampToValueAtTime(.16, p - .02),
        v.gain.exponentialRampToValueAtTime(1e-4, p),
        V.connect(m).connect(v).connect(o.out);
        const A = a - Math.min(.6, a * .25);
        for (let l = .02; l < A; ) {
            const t = l / a;
            E(n, o, e + l, .45 + t * .4),
            l += .5 - t * .36
        }
        for (let l = A; l < a - .09; ) {
            const t = (l - A) / (a - A);
            k(n, o, e + l, .12 + t * .22),
            l += .07 - t * .035
        }
        return {
            stop() {
                const l = n.currentTime;
                [c, u].forEach(t => {
                    t.gain.cancelScheduledValues(l),
                    t.gain.setValueAtTime(t.gain.value, l),
                    t.gain.linearRampToValueAtTime(0, l + .06)
                }
                )
            }
        }
    }
    function C(n, i, e) {
        const a = M(n, i)
          , s = n.createOscillator()
          , c = n.createWaveShaper();
        c.curve = a.curve;
        const u = n.createGain();
        s.type = "sine",
        s.frequency.setValueAtTime(170, e),
        s.frequency.exponentialRampToValueAtTime(36, e + .55),
        y(u, e, .75, .005, .75),
        s.connect(c).connect(u).connect(a.out),
        s.start(e),
        s.stop(e + .85);
        const o = b(n, a, e, .02)
          , f = n.createGain();
        y(f, e, .5, .001, .018),
        o.connect(f).connect(a.out);
        const p = n.createOscillator()
          , T = n.createGain();
        p.type = "sine",
        p.frequency.setValueAtTime(58, e),
        p.frequency.exponentialRampToValueAtTime(41, e + 1.4),
        y(T, e, .42, .02, 1.4),
        p.connect(T).connect(a.out),
        p.start(e),
        p.stop(e + 1.5);
        const r = b(n, a, e, 1.2)
          , V = n.createBiquadFilter();
        V.type = "lowpass",
        V.frequency.setValueAtTime(5e3, e),
        V.frequency.exponentialRampToValueAtTime(180, e + 1.1);
        const m = n.createGain();
        y(m, e, .42, .006, 1.15),
        r.connect(V).connect(m),
        m.connect(a.out),
        m.connect(a.verb);
        const v = b(n, a, e, 2.2)
          , A = n.createBiquadFilter();
        A.type = "highpass",
        A.frequency.value = 5200;
        const l = n.createGain();
        y(l, e, .2, .004, 2.1),
        v.connect(A).connect(l),
        l.connect(a.out),
        l.connect(a.verb);
        const t = n.createBiquadFilter();
        t.type = "lowpass",
        t.Q.value = 2,
        t.frequency.setValueAtTime(500, e),
        t.frequency.exponentialRampToValueAtTime(4200, e + .06),
        t.frequency.exponentialRampToValueAtTime(900, e + 1.8);
        const d = n.createGain();
        y(d, e, .2, .03, 1.9),
        t.connect(d),
        d.connect(a.out),
        d.connect(a.verb),
        [130.81, 261.63, 329.63, 392, 523.25].forEach(g => {
            [-9, 8].forEach(q => {
                const h = n.createOscillator();
                h.type = "sawtooth",
                h.frequency.value = g,
                h.detune.value = q,
                h.connect(t),
                h.start(e),
                h.stop(e + 2)
            }
            )
        }
        );
        const B = (g, q, h, O) => {
            [1, 2.76, 5.4].forEach( (Q, F) => {
                const R = n.createOscillator()
                  , G = n.createGain();
                R.type = "sine",
                R.frequency.value = g * Q,
                y(G, q, h / (1 + F * 2.2), .003, O / (1 + F)),
                R.connect(G),
                G.connect(a.out),
                G.connect(a.verb),
                R.start(q),
                R.stop(q + O + .05)
            }
            )
        }
        ;
        [1046.5, 1318.51, 1567.98, 2093, 2637.02].forEach( (g, q) => B(g, e + .1 + q * .075, .09, 1.1));
        for (let g = 0; g < 12; g++)
            B(2200 + Math.random() * 2600, e + .55 + g * .075 + Math.random() * .04, .03, .35)
    }
    window.BGOgSound = {
        rise: S,
        boom: C
    }
}
)();
