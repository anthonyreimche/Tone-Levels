//#region src/model.ts
var e = [
	"value",
	"red",
	"green",
	"blue"
], t = .1, n = Object.freeze({
	lowInput: 0,
	highInput: 1,
	gamma: 1,
	lowOutput: 0,
	highOutput: 1
});
Object.freeze({
	channels: Object.freeze({
		value: n,
		red: n,
		green: n,
		blue: n
	}),
	clampInput: !1,
	clampOutput: !1,
	linear: !1
});
var r = (e, t, n) => e > n ? n : e < t ? t : e;
function i(e, t) {
	let n = e.highInput === e.lowInput ? t - e.lowInput : (t - e.lowInput) / (e.highInput - e.lowInput);
	return e.gamma !== 0 && n > 0 && (n **= 1 / e.gamma), n;
}
function a(e) {
	let t = Math.abs(e), n = t < .04045 ? t / 12.92 : ((t + .055) / 1.055) ** 2.4;
	return Math.sign(e) * n;
}
function o(e, t, n) {
	return {
		...e,
		channels: {
			...e.channels,
			[t]: n
		}
	};
}
//#endregion
//#region src/params.ts
var s = "tone-levels", c = `${s}.levels`, l = [
	"LowInput",
	"HighInput",
	"Gamma",
	"LowOutput",
	"HighOutput"
], u = [
	"clampInput",
	"clampOutput",
	"linear"
], d = {
	LowInput: "lowInput",
	HighInput: "highInput",
	Gamma: "gamma",
	LowOutput: "lowOutput",
	HighOutput: "highOutput"
}, f = {
	min: 0,
	max: 1
}, p = {
	min: -64,
	max: 64
}, m = {
	LowInput: {
		...f,
		full: p,
		step: .001,
		label: "low input"
	},
	HighInput: {
		...f,
		full: p,
		step: .001,
		label: "high input"
	},
	Gamma: {
		min: t,
		max: 10,
		full: {
			min: t,
			max: 10
		},
		step: .01,
		label: "gamma"
	},
	LowOutput: {
		...f,
		full: f,
		step: .001,
		label: "low output"
	},
	HighOutput: {
		...f,
		full: f,
		step: .001,
		label: "high output"
	}
}, ee = {
	value: "Value",
	red: "Red",
	green: "Green",
	blue: "Blue"
}, te = {
	clampInput: "Clamp input",
	clampOutput: "Clamp output",
	linear: "Linear"
}, h = (e, t) => `${e}${t}`, g = [...e.flatMap((e) => l.map((t) => ({
	key: h(e, t),
	default: n[d[t]],
	min: m[t].min,
	max: m[t].max,
	full: m[t].full,
	step: m[t].step,
	label: `${ee[e]} ${m[t].label}`
}))), ...u.map((e) => ({
	key: e,
	default: 0,
	...f,
	full: f,
	step: 1,
	label: te[e]
}))], _ = g.map((e) => e.key), v = new Map(g.map((e) => [e.key, e])), y = (e) => `${c}.${e}`;
function ne(e) {
	let t = e.processVersion;
	return typeof t == "number" && Number.isFinite(t) ? t : 1;
}
var b = (e, t) => t >= 2 ? e.full : e, re = (e) => e >= 2 ? p : f;
function x(e, t, n) {
	let i = v.get(t);
	if (!i) throw Error(`[tone-levels] unknown key ${t}`);
	let a = e[y(t)], { min: o, max: s } = b(i, n);
	return typeof a == "number" && Number.isFinite(a) ? r(a, o, s) : i.default;
}
function S(e, t = 1) {
	let n = (n) => ({
		lowInput: x(e, h(n, "LowInput"), t),
		highInput: x(e, h(n, "HighInput"), t),
		gamma: x(e, h(n, "Gamma"), t),
		lowOutput: x(e, h(n, "LowOutput"), t),
		highOutput: x(e, h(n, "HighOutput"), t)
	});
	return {
		channels: {
			value: n("value"),
			red: n("red"),
			green: n("green"),
			blue: n("blue")
		},
		clampInput: x(e, "clampInput", t) > .5,
		clampOutput: x(e, "clampOutput", t) > .5,
		linear: x(e, "linear", t) > .5
	};
}
function ie(t) {
	let n = {};
	for (let r of e) for (let e of l) n[y(h(r, e))] = t.channels[r][d[e]];
	return n[y("clampInput")] = +!!t.clampInput, n[y("clampOutput")] = +!!t.clampOutput, n[y("linear")] = +!!t.linear, n;
}
function C() {
	let e = {};
	for (let t of g) e[y(t.key)] = t.default;
	return e;
}
var ae = [
	"low",
	"gamma",
	"high"
];
function w(e) {
	if (e.highInput === e.lowInput) return e.lowInput;
	let t = e.lowInput * 255, n = (e.highInput * 255 - t) / 2;
	return (t + n + n * Math.log10(1 / e.gamma)) / 255;
}
function T(e, t) {
	let n = e.lowInput * 255, i = e.highInput * 255, a = r(t * 255, n, i), o = (i - n) / 2;
	if (!(o >= .5)) return null;
	let s = 1 / 10 ** ((a - (n + o)) / o);
	return Math.floor(s * 100 + .5) / 100;
}
function oe(e, t) {
	let n = -1, r = Infinity;
	return e.forEach((e, i) => {
		if (e === null) return;
		let a = t - e;
		(Math.abs(a) < r || Math.abs(a) === r && a > 0) && (n = i, r = Math.abs(a));
	}), n;
}
function se(e, n, i, a = f) {
	let o = r(i, a.min, a.max);
	if (n === "low") return {
		...e,
		lowInput: Math.min(o, e.highInput)
	};
	if (n === "high") return {
		...e,
		highInput: Math.max(o, e.lowInput)
	};
	let s = T(e, o);
	return s === null ? e : {
		...e,
		gamma: r(s, t, 10)
	};
}
function ce(e, t, n) {
	let i = r(n, 0, 1);
	return t === "low" ? {
		...e,
		lowOutput: i
	} : {
		...e,
		highOutput: i
	};
}
function le(e) {
	return [
		e.lowInput,
		w(e),
		e.highInput
	];
}
function ue(e) {
	return [
		e.lowOutput,
		null,
		e.highOutput
	];
}
function de(e) {
	return {
		min: Math.min(0, e.lowInput, e.highInput),
		max: Math.max(1, e.lowInput, e.highInput)
	};
}
var E = (e, t) => (t - e.min) / (e.max - e.min), D = (e, t) => e.min + t * (e.max - e.min);
function O(e, t) {
	return t.width <= 0 ? 0 : r((e - t.left) / t.width, 0, 1);
}
function fe(e) {
	let t = a(Math.max(0, e - .5) / 255) * 255, n = a(Math.min(255, e + .5) / 255) * 255, r = [];
	for (let e = Math.floor(t + .5); e <= Math.min(255, Math.floor(n + .5)); e++) {
		let i = Math.min(n, e + .5) - Math.max(t, e - .5);
		i > 0 && r.push({
			bin: e,
			share: i / (n - t)
		});
	}
	return r;
}
var k = Array.from({ length: 256 }, (e, t) => fe(t));
function A(e) {
	let t = /* @__PURE__ */ new Float64Array(256);
	for (let n = 0; n < 256; n++) {
		let r = e[n];
		if (r !== 0) for (let { bin: e, share: i } of k[n]) t[e] += r * i;
	}
	return t;
}
function pe(e, t, n, r) {
	let i = /* @__PURE__ */ new Float64Array(256), a = /* @__PURE__ */ new Float64Array(256), o = /* @__PURE__ */ new Float64Array(256), s = /* @__PURE__ */ new Float64Array(256);
	for (let r = 0, c = t * n; r < c; r++) {
		let t = r * 4, n = e[t], c = e[t + 1], l = e[t + 2];
		a[n]++, o[c]++, s[l]++, i[Math.max(n, c, l)]++;
	}
	return r ? {
		value: A(i),
		red: A(a),
		green: A(o),
		blue: A(s)
	} : {
		value: i,
		red: a,
		green: o,
		blue: s
	};
}
function me(e, t) {
	let n = 0;
	for (let t = 0; t < e.length; t++) e[t] > n && (n = e[t]);
	let r = new Float64Array(e.length), i = t === "log" ? n > 0 ? Math.log(n) : 1 : n;
	for (let n = 0; n < e.length; n++) {
		let a = e[n];
		if (a <= 0) continue;
		let o = t === "log" ? i > 0 ? Math.log(a) / i : 1 : a / i;
		r[n] = Math.max(0, o);
	}
	return r;
}
var j = (e) => Math.round(e * 10) / 10;
function M(e, t, n) {
	let r = e.length, i = "";
	for (let a = 0; a < r; a++) {
		let o = e[a];
		if (o <= 0) continue;
		let s = j(a * t / r), c = j((a + 1) * t / r);
		i += `M${s} ${n}V${j(n * (1 - o))}H${c}V${n}Z`;
	}
	return i;
}
//#endregion
//#region src/runtime.ts
var N = null;
function P(e) {
	N = e;
}
function F() {
	if (!N) throw Error("[tone-levels] api() called before activate()");
	return N;
}
function I(e, t, ...n) {
	return F().react.createElement(e, t, ...n);
}
//#endregion
//#region src/Bars.ts
var L = {
	value: "#ffffff",
	red: "#ff0000",
	green: "#00ff00",
	blue: "#0000ff"
}, R = (e) => Math.floor(r(e, 0, 1) * 255.999);
function he(e, t, n = f, r = 33) {
	let a = [];
	for (let o = 0; o < r; o++) {
		let s = o / (r - 1), c = D(n, s), [l, u, d] = t === "value" ? [
			0,
			0,
			0
		].map(() => i(e.channels.value, c)) : [
			i(e.channels.red, c),
			i(e.channels.green, c),
			i(e.channels.blue, c)
		];
		a.push(`rgb(${R(l)}, ${R(u)}, ${R(d)}) ${(s * 100).toFixed(2)}%`);
	}
	return `linear-gradient(to right, ${a.join(", ")})`;
}
function ge(e) {
	return `linear-gradient(to right, #000000, ${L[e]})`;
}
var z = 64;
function _e({ bins: e, scale: t, channel: n, axis: r = f }) {
	let { useMemo: i } = F().react, { tokens: a } = F().ui, o = n === "value" ? a.textSecondary : L[n], s = i(() => e ? M(me(e, t), 256, z) : null, [e, t]);
	return I("svg", {
		role: "img",
		"aria-label": "Histogram",
		viewBox: `${r.min * 256} 0 ${(r.max - r.min) * 256} ${z}`,
		preserveAspectRatio: "none",
		style: {
			display: "block",
			width: "100%",
			height: z,
			background: a.surface0,
			border: `1px solid ${a.border}`,
			boxSizing: "border-box"
		}
	}, s === null ? null : I("path", {
		d: s,
		style: { fill: o }
	}));
}
function ve({ background: e, label: t }) {
	return I("div", {
		role: "img",
		"aria-label": t,
		style: {
			height: 8,
			background: e,
			border: `1px solid ${F().ui.tokens.border}`
		}
	});
}
var B = [
	"#000000",
	"#808080",
	"#ffffff"
], V = 5;
function ye({ label: e, positions: t, axis: n = f, onDrag: r, onRelease: i }) {
	let { useRef: a } = F().react, { tokens: o } = F().ui, s = a(null), c = a(null), l = (e) => D(n, O(e.clientX, (c.current ?? e.currentTarget).getBoundingClientRect())), u = () => {
		s.current !== null && (s.current = null, i());
	};
	return I("div", {
		role: "group",
		"aria-label": e,
		style: {
			position: "relative",
			height: 10,
			marginLeft: -5,
			marginRight: -5,
			touchAction: "none"
		},
		onPointerDown: (e) => {
			if (e.button !== 0) return;
			let n = l(e), i = oe(t, n);
			i < 0 || (s.current = i, e.currentTarget.setPointerCapture(e.pointerId), r(i, n));
		},
		onPointerMove: (e) => {
			s.current !== null && r(s.current, l(e));
		},
		onPointerUp: (e) => {
			s.current !== null && (e.currentTarget.releasePointerCapture(e.pointerId), u());
		},
		onLostPointerCapture: u
	}, I("div", {
		ref: c,
		"data-track": "",
		style: {
			position: "absolute",
			top: 0,
			bottom: 0,
			left: V,
			right: V,
			pointerEvents: "none"
		}
	}, ...t.map((e, t) => e === null ? null : I("svg", {
		key: t,
		"data-handle": t,
		"data-pos": e,
		width: 10,
		height: 9,
		viewBox: "0 0 10 9",
		style: {
			position: "absolute",
			top: 0,
			left: `${E(n, e) * 100}%`,
			marginLeft: -5,
			overflow: "visible",
			pointerEvents: "none"
		}
	}, I("path", {
		d: "M5 0.5L9.5 8.5H0.5Z",
		style: {
			fill: B[t],
			stroke: o.textSecondary,
			strokeWidth: 1
		}
	})))));
}
//#endregion
//#region src/store.ts
var H = null;
function be() {
	H = F().stores.create((e) => ({
		frame: null,
		channel: "value",
		scale: "linear",
		picking: null,
		setFrame: (t) => e({ frame: t }),
		setChannel: (t) => e({ channel: t }),
		setScale: (t) => e({ scale: t }),
		setPicking: (t) => e({ picking: t })
	}));
}
function U() {
	if (!H) throw Error("[tone-levels] store() called before activate()");
	return H;
}
var W = `${c}.`;
function G(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(W) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function K(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.prototype.hasOwnProperty.call(t.bag, n) && e.bag[n] === t.bag[n]);
}
function xe(e) {
	if (typeof e != "object" || !e || !("bag" in e)) return null;
	let t = e.bag;
	return typeof t != "object" || !t ? null : Object.keys(t).some((e) => e.startsWith(W)) ? {
		mask: e,
		bag: t
	} : null;
}
function q(e) {
	let t = e.masks;
	if (!Array.isArray(t) || !t.some((e) => xe(e) !== null)) return e;
	let n = C();
	return {
		...e,
		masks: t.map((e) => {
			let t = xe(e);
			return t === null ? e : {
				...t.mask,
				bag: {
					...t.bag,
					...n
				}
			};
		})
	};
}
function Se(e) {
	let t = F(), n = t.stores.useDevelopStore.getState();
	return t.develop.captureFrame(q(e ?? n.previewParams ?? n.params), { paramBag: C() });
}
var J = {
	encoding: "perceptual",
	primaries: "rec709"
}, Ce = {
	encoding: "linear",
	primaries: "rec709"
};
async function we(e) {
	let t = F();
	if (!t.develop.captureFloatFrame) return null;
	let n = t.stores.useDevelopStore.getState();
	try {
		return await t.develop.captureFloatFrame(q(n.previewParams ?? n.params), {
			point: "pre-output",
			space: e ? Ce : J,
			paramBag: C()
		});
	} catch (e) {
		return console.warn("[tone-levels] float capture failed:", e), null;
	}
}
function Te(e) {
	let t = F(), n = t.stores.useDevelopStore.getState();
	return n.photoId ? t.develop.renderPhotoFrame(n.photoId, q(e ?? n.previewParams ?? n.params), {
		...n.paramBag,
		...C()
	}) : Promise.resolve(null);
}
var Y = null;
function Ee(e, t) {
	return Y ??= new OffscreenCanvas(e, t), Y.width !== e && (Y.width = e), Y.height !== t && (Y.height = t), Y.getContext("2d", { willReadFrequently: !0 });
}
function De(e, t = 640) {
	let { width: n, height: r } = e;
	if (n < 2 || r < 2) return null;
	let i = Math.min(1, t / Math.max(n, r)), a = Math.max(1, Math.round(n * i)), o = Math.max(1, Math.round(r * i)), s = Ee(a, o);
	return s ? (s.clearRect(0, 0, a, o), s.drawImage(e, 0, 0, a, o), {
		data: s.getImageData(0, 0, a, o).data,
		width: a,
		height: o
	}) : null;
}
async function Oe() {
	let e = G(F().stores.useDevelopStore.getState());
	if (!e) return null;
	let t = await Te();
	if (!t) return null;
	try {
		let n = De(t);
		return n ? {
			photoId: e.photoId,
			readback: n,
			signature: e
		} : null;
	} finally {
		t.close();
	}
}
function ke(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t) => {
		s = t?.signature ?? null, e.publish(t);
	}, d = (e) => {
		let t = G(e), n = G(c);
		return e.paramBag !== c.paramBag && !!t && !!n && K(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = G(t);
		if (n || !d || !l && s && K(s, d)) return;
		l = !1, c = t;
		let f = d.photoId, m = () => !n && e.develop.getState().photoId === f;
		r = !0, o = Date.now(), e.capture(d.params).then((t) => {
			if (!t) {
				m() && u(null);
				return;
			}
			try {
				if (m()) {
					let n = e.readback(t);
					u(n ? {
						photoId: f,
						readback: n,
						signature: d
					} : null);
				}
			} finally {
				t.close();
			}
		}).catch((e) => {
			console.warn("[tone-levels] histogram capture failed:", e), m() && u(null);
		}).finally(() => {
			r = !1, i && !n && (i = !1, p());
		});
	}, p = () => {
		if (!n) {
			if (r) {
				i = !0;
				return;
			}
			a === null && (a = setTimeout(f, Math.max(0, t - (Date.now() - o))));
		}
	}, m = e.develop.subscribe((e, t) => {
		if (e.photoId !== t.photoId && !e.photoId) {
			i = !1, a !== null && (clearTimeout(a), a = null), u(null);
			return;
		}
		e.photoId && (e.histogram !== t.histogram || e.photoId !== t.photoId) && (d(e) || (l = !0), c = e, p());
	});
	return p(), () => {
		n = !0, m(), a !== null && clearTimeout(a), a = null;
	};
}
function Ae() {
	return ke({
		develop: F().stores.useDevelopStore,
		capture: (e) => Te(e),
		readback: (e) => De(e),
		publish: (e) => U().getState().setFrame(e)
	});
}
var je = [
	.2224884,
	.71690369,
	.06060791
], Me = [
	"red",
	"green",
	"blue"
];
function Ne(e, t) {
	let n = t.length, r = 0;
	for (let e = 0; e < n; e++) r += t[e];
	let i = {
		...e,
		gamma: 1,
		lowOutput: 0,
		highOutput: 1
	};
	if (r === 0) return {
		...i,
		lowInput: 0,
		highInput: 0
	};
	let a = e.lowInput, o = 0;
	for (let e = 0; e < n - 1; e++) {
		o += t[e];
		let i = o / r, s = (o + t[e + 1]) / r;
		if (Math.abs(i - .006) < Math.abs(s - .006)) {
			a = (e + 1) / (n - 1);
			break;
		}
	}
	let s = e.highInput;
	o = 0;
	for (let e = n - 1; e > 0; e--) {
		o += t[e];
		let i = o / r, a = (o + t[e - 1]) / r;
		if (Math.abs(i - .006) < Math.abs(a - .006)) {
			s = (e - 1) / (n - 1);
			break;
		}
	}
	return {
		...i,
		lowInput: a,
		highInput: s
	};
}
function Pe(e, t) {
	let r = o(e, "value", n);
	for (let e of Me) r = o(r, e, Ne(r.channels[e], t[e]));
	return r;
}
function Fe(e, t) {
	switch (e) {
		case "value": return Math.max(Math.max(t[0], t[1]), t[2]);
		case "red": return t[0];
		case "green": return t[1];
		case "blue": return t[2];
	}
}
function Ie(e, n, i, a) {
	if (i === "black") return {
		...e,
		lowInput: Fe(n, a)
	};
	if (i === "white") return {
		...e,
		highInput: Fe(n, a)
	};
	let o = a[0] * je[0] + a[1] * je[1] + a[2] * je[2], s = e.highInput - e.lowInput;
	if (s <= 0) return e;
	let c = Fe(n, a) - e.lowInput;
	if (c < 0) return e;
	let l = c / s, u = o / s;
	return u <= 1e-4 || u >= .9999 ? e : {
		...e,
		gamma: r(Math.log(l) / Math.log(u), t, 10)
	};
}
function Le(e, t, n, r, i) {
	if (n === "channel") return o(e, r, Ie(e.channels[r], r, t, i));
	let a = e.channels.value, s = o(e, "value", t === "black" ? {
		...a,
		lowInput: 0
	} : t === "grey" ? {
		...a,
		gamma: 1
	} : {
		...a,
		highInput: 1
	});
	for (let e of Me) s = o(s, e, Ie(s.channels[e], e, t, i));
	return s;
}
function Re(e, t) {
	return o(e, t, n);
}
//#endregion
//#region src/Panel.ts
var ze = {
	value: "Value",
	red: "Red",
	green: "Green",
	blue: "Blue"
}, Be = {
	black: "#000000",
	grey: "#808080",
	white: "#ffffff"
}, Ve = {
	channel: {
		black: "Pick black point for the selected channel",
		grey: "Pick grey point for the selected channel",
		white: "Pick white point for the selected channel"
	},
	all: {
		black: "Pick black point for all channels",
		grey: "Pick grey point for all channels",
		white: "Pick white point for all channels"
	}
}, He = (t) => e.find((e) => e === t) ?? "value", X = (e) => Math.round(e * 255 * 10) / 10;
function Ue(e) {
	let t = e.trim(), n = Number(t.replace(",", "."));
	return t !== "" && Number.isFinite(n) ? n : null;
}
function We(e, t, n) {
	let r = Number((e / t).toFixed(6)), i = n ? Math.floor(r) + 1 : Math.ceil(r) - 1;
	return Number((i * t).toFixed(2));
}
var Ge = (e) => [...e].reduce((e, t) => e + (t === "." ? .5 : t === "-" ? .7 : 1), 0), Ke = Ge("255.5"), qe = .5, Je = 4, Ye = 2;
function Xe(e) {
	let t = Math.max(Ke, ...e.map(Ge)) + qe;
	return `calc(${Math.round(t * 10) / 10}ch + 8px)`;
}
var Ze = [
	"Low input",
	"Gamma",
	"High input",
	"Low output",
	"High output"
];
function Qe() {
	let { useEffect: n, useMemo: i, useRef: a, useState: s } = F().react, { Button: c, Row: l, Section: u, SegmentedControl: d, Select: f, Stack: p, TextInput: m, Toggle: ee, tokens: te } = F().ui, { AutoButton: h, PickerIcon: g } = F().components, _ = F().stores.useDevelopStore, v = F().develop.useParamScope(), y = v.maskId !== null, b = _((e) => e.photoId), x = _((e) => ne(e.params)), C = re(x), w = U()((e) => e.frame), T = U()((e) => e.channel), oe = U()((e) => e.scale), E = U()((e) => e.picking), D = F().develop.usePickDragHeld(), O = a(null), [fe, k] = s(null), [A, me] = s(null);
	n(() => y ? void 0 : Ae(), [y]), n(() => y ? void 0 : () => U().getState().setPicking(null), [y]), n(() => {
		!y && !D && U().getState().setPicking(null);
	}, [y, D]);
	let j = S(v.getParams(), x), M = j.channels[T], N = A ?? de(M), P = w && w.photoId === b ? w.readback : null, L = i(() => P ? pe(P.data, P.width, P.height, j.linear) : null, [P, j.linear]), R = () => S(v.getParams(), x), z = (e) => v.setParams(ie(e)), B = (e) => v.commit(`Tone Levels ${e}`), V = (e) => {
		let t = R();
		z(o(t, T, e(t.channels[T])));
	}, H = (e) => {
		let t = O.current;
		if (t?.label !== e) return;
		O.current = null, k(null);
		let n = Ue(t.text);
		n !== null && (V((e) => t.set(e, n)), B(e.toLowerCase()));
	}, be = {
		"Low input": X(M.lowInput),
		Gamma: Math.round(M.gamma * 100) / 100,
		"High input": X(M.highInput),
		"Low output": X(M.lowOutput),
		"High output": X(M.highOutput)
	}, W = (e) => fe?.label === e ? fe.text : String(be[e]), xe = Xe(Ze.map(W)), q = (e, t, n) => {
		let r = (t) => {
			O.current = {
				label: e,
				text: t,
				set: n
			}, k({
				label: e,
				text: t
			});
		};
		return I(m, {
			"aria-label": e,
			title: e,
			inputMode: "decimal",
			value: W(e),
			"data-own-escape": "",
			style: {
				width: xe,
				flex: "0 1 auto",
				minWidth: 0,
				padding: Je,
				textOverflow: Ge(W(e)) > Ke ? "ellipsis" : void 0
			},
			onChange: r,
			onBlur: () => H(e),
			onKeyDown: (n) => {
				if (n.key === "Enter") H(e);
				else if (n.key === "Escape") n.stopPropagation(), O.current = null, k(null), n.currentTarget.blur();
				else if (n.key === "ArrowUp" || n.key === "ArrowDown") {
					n.preventDefault();
					let i = Ue(O.current?.label === e ? O.current.text : W(e)) ?? be[e];
					r(String(We(i, t, n.key === "ArrowUp")));
				}
			}
		});
	}, Se = (e) => I("span", { style: {
		display: "inline-block",
		width: 9,
		height: 9,
		background: Be[e],
		border: `1px solid ${te.border}`
	} }), J = (e, t) => {
		let n = E?.point === e && E.scope === t;
		return I(c, {
			size: "sm",
			active: n,
			"aria-pressed": n,
			title: `${Ve[t][e]} (Esc cancels)`,
			"aria-label": Ve[t][e],
			onClick: () => U().getState().setPicking(n ? null : {
				point: e,
				scope: t
			})
		}, I(l, {
			gap: 4,
			align: "center"
		}, I(g, { size: 12 }), Se(e)));
	}, Ce = async () => {
		let e = G(_.getState());
		if (!e) return;
		let t = U().getState().frame, n = t && K(t.signature, e) ? t.readback : null;
		if (!n) {
			let e = await Oe(), t = G(_.getState());
			if (!e || !t || !K(e.signature, t)) return;
			n = e.readback;
		}
		let r = R();
		z(Pe(r, pe(n.data, n.width, n.height, r.linear))), B("auto input levels");
	}, we = (...e) => I(p, {
		gap: 2,
		style: { padding: "0 5px" }
	}, ...e);
	return I(p, {
		gap: 6,
		style: y ? void 0 : { padding: 12 }
	}, y ? null : I(h, {
		title: "Auto input levels for all channels",
		disabled: !b,
		onClick: () => void Ce()
	}), I(l, { gap: 6 }, I("div", { style: {
		flex: "1 1 auto",
		minWidth: 0
	} }, I(f, {
		value: T,
		ariaLabel: "Channel",
		options: e.map((e) => ({
			value: e,
			label: ze[e]
		})),
		onChange: (e) => U().getState().setChannel(He(e))
	})), I(c, {
		size: "sm",
		title: "Reset this channel's levels",
		onClick: () => {
			z(Re(R(), T)), B("reset channel");
		}
	}, "Reset")), I(d, {
		size: "sm",
		value: j.linear ? "linear" : "perceptual",
		options: [{
			value: "perceptual",
			label: "Perceptual",
			title: "Work on display-encoded values"
		}, {
			value: "linear",
			label: "Linear",
			title: "Work on linear light"
		}],
		onChange: (e) => {
			let t = e === "linear";
			t !== R().linear && (z({
				...R(),
				linear: t
			}), B(t ? "linear" : "perceptual"));
		}
	}), I(u, {
		title: "Input Levels",
		right: y ? void 0 : I(d, {
			size: "sm",
			value: oe,
			options: [{
				value: "linear",
				label: "Lin",
				title: "Linear histogram"
			}, {
				value: "log",
				label: "Log",
				title: "Logarithmic histogram"
			}],
			onChange: (e) => U().getState().setScale(e === "log" ? "log" : "linear")
		})
	}, we(y ? null : I(_e, {
		bins: L ? L[T] : null,
		scale: oe,
		channel: T,
		axis: N
	}), I(ve, {
		background: he(j, T, N),
		label: "Input levels"
	}), I(ye, {
		label: "Input levels handles",
		positions: le(M),
		axis: N,
		onDrag: (e, t) => {
			me((e) => e ?? N), V((n) => se(n, ae[e], t, C));
		},
		onRelease: () => {
			me(null), B("input levels");
		}
	})), I(l, {
		gap: Ye,
		justify: "space-between"
	}, q("Low input", 1, (e, t) => ({
		...e,
		lowInput: r(t / 255, C.min, e.highInput)
	})), q("Gamma", .01, (e, n) => ({
		...e,
		gamma: r(n, t, 10)
	})), q("High input", 1, (e, t) => ({
		...e,
		highInput: r(t / 255, e.lowInput, C.max)
	}))), y ? null : I(l, {
		gap: 4,
		justify: "space-between"
	}, J("black", "channel"), J("white", "channel")), I(ee, {
		checked: j.clampInput,
		label: "Clamp input",
		onChange: (e) => {
			z({
				...R(),
				clampInput: e
			}), B("clamp input");
		}
	})), I(u, { title: "Output Levels" }, we(I(ve, {
		background: ge(T),
		label: "Output levels"
	}), I(ye, {
		label: "Output levels handles",
		positions: ue(M),
		onDrag: (e, t) => V((n) => ce(n, e === 0 ? "low" : "high", t)),
		onRelease: () => B("output levels")
	})), I(l, {
		gap: 4,
		justify: "space-between"
	}, q("Low output", 1, (e, t) => ({
		...e,
		lowOutput: r(t / 255, 0, 1)
	})), q("High output", 1, (e, t) => ({
		...e,
		highOutput: r(t / 255, 0, 1)
	}))), I(ee, {
		checked: j.clampOutput,
		label: "Clamp output",
		onChange: (e) => {
			z({
				...R(),
				clampOutput: e
			}), B("clamp output");
		}
	})), y ? null : I(u, { title: "All Channels" }, I(l, {
		gap: 4,
		justify: "space-between"
	}, J("black", "all"), J("grey", "all"), J("white", "all"))));
}
//#endregion
//#region src/picker.ts
function $e(e, t, n) {
	if (t < 2 || n < 2) return null;
	let r = e.x / t, i = e.y / n;
	return r < 0 || r > 1 || i < 0 || i > 1 ? null : {
		x: r,
		y: i
	};
}
function et(e, t, n, r, i, a) {
	let o = [
		0,
		0,
		0
	], s = 0;
	for (let c = Math.max(0, i - 2); c <= Math.min(n - 1, i + 2); c++) for (let n = Math.max(0, r - 2); n <= Math.min(t - 1, r + 2); n++) {
		let r = (c * t + n) * 4;
		for (let t = 0; t < 3; t++) o[t] += a(e[r + t]);
		s++;
	}
	return s === 0 ? null : [
		o[0] / s,
		o[1] / s,
		o[2] / s
	];
}
function tt(e, t, n, r, i, o) {
	return et(e, t, n, r, i, o ? (e) => a(e / 255) : (e) => e / 255);
}
var nt = (e, t, n) => ({
	px: Math.min(t - 1, Math.floor(e.x * t)),
	py: Math.min(n - 1, Math.floor(e.y * n))
});
function rt(e, t) {
	let { px: n, py: r } = nt(t, e.width, e.height);
	return et(e.data, e.width, e.height, n, r, (e) => e);
}
var it = {
	black: "black point",
	grey: "grey point",
	white: "white point"
};
function at(e, t) {
	let n = F().stores.useDevelopStore.getState(), r = U().getState(), i = S(n.paramBag, ne(n.params));
	n.setDynParams(ie(Le(i, e.point, e.scope, r.channel, t))), n.commitEdit(`Tone Levels pick ${it[e.point]}`), r.setPicking(null);
}
function ot(e, t) {
	let { width: n, height: r } = e, { px: i, py: a } = nt(t, n, r), o = Math.max(0, i - 2), s = Math.max(0, a - 2), c = Math.min(n - 1, i + 2) - o + 1, l = Math.min(r - 1, a + 2) - s + 1, u = new OffscreenCanvas(c, l).getContext("2d", { willReadFrequently: !0 });
	return u ? (u.drawImage(e, o, s, c, l, 0, 0, c, l), {
		data: u.getImageData(0, 0, c, l).data,
		width: c,
		height: l,
		cx: i - o,
		cy: a - s
	}) : null;
}
function st(e, t) {
	return U().getState().picking === e && F().stores.useDevelopStore.getState().photoId === t;
}
async function ct(e, t) {
	let [n, r] = await Promise.all([Se(), we(t)]);
	try {
		let i = $e(e, n.width, n.height);
		if (!i) return null;
		if (r) return rt(r, i);
		let a = ot(n, i);
		return a && tt(a.data, a.width, a.height, a.cx, a.cy, t);
	} finally {
		n.close();
	}
}
async function lt(e, t) {
	try {
		let n = F().stores.useDevelopStore.getState(), r = await ct(e, S(n.paramBag).linear);
		r && st(t, n.photoId) && at(t, r);
	} catch (e) {
		console.warn("[tone-levels] pick failed:", e);
	}
}
function ut(e) {
	return { onPress: (t) => void lt(t, e) };
}
function dt() {
	return U().subscribe((e, t) => {
		e.picking !== t.picking && F().develop.setPickDrag(e.picking ? ut(e.picking) : null);
	});
}
//#endregion
//#region src/stage.ts
function ft(e) {
	let t = e.toPrecision(10);
	if (!t.includes("e")) return t.includes(".") ? t : `${t}.0`;
	let [n, r] = t.split("e");
	return `${n.includes(".") ? n : `${n}.0`}e${r}`;
}
var pt = "\nfloat tlMap(float v, float lo, float hi, float ci, float ig, float olo, float ohi, float co) {\n  v = hi != lo ? (v - lo) / (hi - lo) : v - lo;\n  if (ci > 0.5) v = clamp(v, 0.0, 1.0);\n  if (ig != 1.0 && v > 0.0) v = pow(v, ig);\n  v = ohi >= olo ? v * (ohi - olo) + olo : olo - v * (olo - ohi);\n  if (co > 0.5) v = clamp(v, 0.0, 1.0);\n  return v;\n}\nvec3 tlDecode(vec3 y) {\n  vec3 a = abs(y);\n  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));\n}\nvec3 tlEncode(vec3 x) {\n  vec3 a = abs(x);\n  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));\n}\n", mt = (e, t) => {
	let n = g.find((t) => t.key === e);
	if (!n) throw Error(`[tone-levels] no spec for ${e}`);
	let { min: r, max: i } = b(n, t);
	return `clamp(${e}, ${ft(r)}, ${ft(i)})`;
}, Z = (e, t, n) => {
	let r = (t) => mt(`${e}${t}`, n);
	return `tlMap(${t}, ${r("LowInput")}, ${r("HighInput")}, clampInput, 1.0 / ${r("Gamma")}, ${r("LowOutput")}, ${r("HighOutput")}, clampOutput)`;
}, ht = (e) => `    v = vec3(${Z("red", "v.r", e)}, ${Z("green", "v.g", e)}, ${Z("blue", "v.b", e)});
    v = vec3(${Z("value", "v.r", e)}, ${Z("value", "v.g", e)}, ${Z("value", "v.b", e)});`, gt = `
{
  if (${g.map((e) => `${e.key} != ${ft(e.default)}`).join(" || ")}) {
    vec3 v = linear > 0.5 ? tlDecode(c) : c;
#if SL_PROCESS_VERSION >= 2
${ht(2)}
#else
${ht(1)}
#endif
    c = linear > 0.5 ? tlEncode(v) : v;
  }
}
`;
function _t() {
	return g.map((e) => ({
		key: e.key,
		glslType: "float",
		default: e.default,
		range: {
			...e.full,
			step: e.step
		},
		label: e.label
	}));
}
function vt() {
	return {
		id: c,
		name: "Tone Levels",
		phase: "display-adjust",
		glsl: gt,
		helpers: pt,
		uniforms: _t(),
		presetScope: "global",
		space: { encoding: "perceptual" },
		mask: { maskable: !0 },
		dormantWhen: Object.fromEntries(g.map((e) => [e.key, e.default]))
	};
}
//#endregion
//#region src/index.ts
var yt = `${s}.panel`, Q = null, $ = null;
function bt() {
	let e = F().stores.useDevelopStore.getState();
	e.setDynParams(C()), e.commitEdit("Tone Levels reset");
}
function xt(e) {
	P(e), be(), Q = e, e.registerProcessingStage(vt()), e.registerPanel({
		id: yt,
		title: "Tone Levels",
		component: Qe,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 6.5,
			width: 268
		},
		modules: ["develop"],
		onReset: bt,
		mask: {
			component: Qe,
			owns: _.map(y)
		}
	}), $ = dt();
}
function St() {
	let e = Q;
	if (e) {
		Q = null;
		try {
			U().getState().setPicking(null), $?.(), $ = null, e.unregisterProcessingStage(c);
		} catch (e) {
			console.warn("[tone-levels] deactivate failed:", e);
		}
	}
}
//#endregion
export { xt as activate, St as deactivate };

//# sourceMappingURL=index.js.map