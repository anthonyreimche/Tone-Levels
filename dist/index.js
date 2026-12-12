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
}))], ne = g.map((e) => e.key), _ = new Map(g.map((e) => [e.key, e])), v = (e) => `${c}.${e}`;
function re(e) {
	let t = e.processVersion;
	return typeof t == "number" && Number.isFinite(t) ? t : 1;
}
var y = (e, t) => t >= 2 ? e.full : e, ie = (e) => e >= 2 ? p : f;
function b(e, t, n) {
	let i = _.get(t);
	if (!i) throw Error(`[tone-levels] unknown key ${t}`);
	let a = e[v(t)], { min: o, max: s } = y(i, n);
	return typeof a == "number" && Number.isFinite(a) ? r(a, o, s) : i.default;
}
function x(e, t = 1) {
	let n = (n) => ({
		lowInput: b(e, h(n, "LowInput"), t),
		highInput: b(e, h(n, "HighInput"), t),
		gamma: b(e, h(n, "Gamma"), t),
		lowOutput: b(e, h(n, "LowOutput"), t),
		highOutput: b(e, h(n, "HighOutput"), t)
	});
	return {
		channels: {
			value: n("value"),
			red: n("red"),
			green: n("green"),
			blue: n("blue")
		},
		clampInput: b(e, "clampInput", t) > .5,
		clampOutput: b(e, "clampOutput", t) > .5,
		linear: b(e, "linear", t) > .5
	};
}
function ae(t) {
	let n = {};
	for (let r of e) for (let e of l) n[v(h(r, e))] = t.channels[r][d[e]];
	return n[v("clampInput")] = +!!t.clampInput, n[v("clampOutput")] = +!!t.clampOutput, n[v("linear")] = +!!t.linear, n;
}
function S() {
	let e = {};
	for (let t of g) e[v(t.key)] = t.default;
	return e;
}
var C = (e) => Math.round(e * 255 * 10) / 10, oe = [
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
var E = (e) => Math.round(e * 255) / 255;
function se(e, n, i, a = f) {
	let o = r(i, a.min, a.max);
	if (n === "low") return {
		...e,
		lowInput: Math.min(E(o), e.highInput)
	};
	if (n === "high") return {
		...e,
		highInput: Math.max(E(o), e.lowInput)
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
		lowOutput: E(i)
	} : {
		...e,
		highOutput: E(i)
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
	return [e.lowOutput, e.highOutput];
}
function de(e) {
	return {
		min: Math.min(0, e.lowInput, e.highInput),
		max: Math.max(1, e.lowInput, e.highInput)
	};
}
var D = (e, t) => e.min + t * (e.max - e.min);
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
var pe = Array.from({ length: 256 }, (e, t) => fe(t));
function O(e) {
	let t = /* @__PURE__ */ new Float64Array(256);
	for (let n = 0; n < 256; n++) {
		let r = e[n];
		if (r !== 0) for (let { bin: e, share: i } of pe[n]) t[e] += r * i;
	}
	return t;
}
function me(e, t, n, r) {
	let i = /* @__PURE__ */ new Float64Array(256), a = /* @__PURE__ */ new Float64Array(256), o = /* @__PURE__ */ new Float64Array(256), s = /* @__PURE__ */ new Float64Array(256);
	for (let r = 0, c = t * n; r < c; r++) {
		let t = r * 4, n = e[t], c = e[t + 1], l = e[t + 2];
		a[n]++, o[c]++, s[l]++, i[Math.max(n, c, l)]++;
	}
	return r ? {
		value: O(i),
		red: O(a),
		green: O(o),
		blue: O(s)
	} : {
		value: i,
		red: a,
		green: o,
		blue: s
	};
}
function k(e, t) {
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
var A = (e) => Math.round(e * 10) / 10;
function j(e, t, n) {
	let r = e.length, i = "";
	for (let a = 0; a < r; a++) {
		let o = e[a];
		if (o <= 0) continue;
		let s = A(a * t / r), c = A((a + 1) * t / r);
		i += `M${s} ${n}V${A(n * (1 - o))}H${c}V${n}Z`;
	}
	return i;
}
//#endregion
//#region src/runtime.ts
var M = null;
function he(e) {
	M = e;
}
function N() {
	if (!M) throw Error("[tone-levels] api() called before activate()");
	return M;
}
function P(e, t, ...n) {
	return N().react.createElement(e, t, ...n);
}
//#endregion
//#region src/Bars.ts
var F = {
	value: "#ffffff",
	red: "#ff0000",
	green: "#00ff00",
	blue: "#0000ff"
}, I = (e) => Math.floor(r(e, 0, 1) * 255.999);
function ge(e, t, n = f, r = 33) {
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
		a.push(`rgb(${I(l)}, ${I(u)}, ${I(d)}) ${(s * 100).toFixed(2)}%`);
	}
	return `linear-gradient(to right, ${a.join(", ")})`;
}
function _e(e) {
	return `linear-gradient(to right, #000000, ${F[e]})`;
}
var L = 64;
function ve({ bins: e, scale: t, channel: n, axis: r = f }) {
	let { useMemo: i } = N().react, { tokens: a } = N().ui, o = N().i18n.useT(), s = n === "value" ? a.textSecondary : F[n], c = i(() => e ? j(k(e, t), 256, L) : null, [e, t]);
	return P("svg", {
		role: "img",
		"aria-label": o("Histogram"),
		viewBox: `${r.min * 256} 0 ${(r.max - r.min) * 256} ${L}`,
		preserveAspectRatio: "none",
		style: {
			display: "block",
			width: "100%",
			height: L
		}
	}, c === null ? null : P("path", {
		d: c,
		style: { fill: s }
	}));
}
//#endregion
//#region src/store.ts
var R = null;
function ye() {
	R = N().stores.create((e) => ({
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
function z() {
	if (!R) throw Error("[tone-levels] store() called before activate()");
	return R;
}
var B = `${c}.`;
function V(e) {
	if (!e.photoId) return null;
	let t = {};
	for (let n of Object.keys(e.paramBag)) n.startsWith(B) || (t[n] = e.paramBag[n]);
	return {
		photoId: e.photoId,
		params: e.previewParams ?? e.params,
		bag: t
	};
}
function H(e, t) {
	if (e.photoId !== t.photoId || e.params !== t.params) return !1;
	let n = Object.keys(e.bag);
	return n.length === Object.keys(t.bag).length && n.every((n) => Object.prototype.hasOwnProperty.call(t.bag, n) && e.bag[n] === t.bag[n]);
}
function U(e) {
	if (typeof e != "object" || !e || !("bag" in e)) return null;
	let t = e.bag;
	return typeof t != "object" || !t ? null : Object.keys(t).some((e) => e.startsWith(B)) ? {
		mask: e,
		bag: t
	} : null;
}
function W(e) {
	let t = e.masks;
	if (!Array.isArray(t) || !t.some((e) => U(e) !== null)) return e;
	let n = S();
	return {
		...e,
		masks: t.map((e) => {
			let t = U(e);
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
function G(e) {
	let t = N(), n = t.stores.useDevelopStore.getState();
	return t.develop.captureFrame(W(e ?? n.previewParams ?? n.params), { paramBag: S() });
}
var K = {
	encoding: "perceptual",
	primaries: "rec709"
}, be = {
	encoding: "linear",
	primaries: "rec709"
};
async function xe(e) {
	let t = N();
	if (!t.develop.captureFloatFrame) return null;
	let n = t.stores.useDevelopStore.getState();
	try {
		return await t.develop.captureFloatFrame(W(n.previewParams ?? n.params), {
			point: "pre-output",
			space: e ? be : K,
			paramBag: S()
		});
	} catch (e) {
		return console.warn("[tone-levels] float capture failed:", e), null;
	}
}
function q(e) {
	let t = N(), n = t.stores.useDevelopStore.getState();
	return n.photoId ? t.develop.renderPhotoFrame(n.photoId, W(e ?? n.previewParams ?? n.params), {
		...n.paramBag,
		...S()
	}) : Promise.resolve(null);
}
var J = null;
function Y(e, t) {
	return J ??= new OffscreenCanvas(e, t), J.width !== e && (J.width = e), J.height !== t && (J.height = t), J.getContext("2d", { willReadFrequently: !0 });
}
function Se(e, t = 640) {
	let { width: n, height: r } = e;
	if (n < 2 || r < 2) return null;
	let i = Math.min(1, t / Math.max(n, r)), a = Math.max(1, Math.round(n * i)), o = Math.max(1, Math.round(r * i)), s = Y(a, o);
	return s ? (s.clearRect(0, 0, a, o), s.drawImage(e, 0, 0, a, o), {
		data: s.getImageData(0, 0, a, o).data,
		width: a,
		height: o
	}) : null;
}
async function Ce() {
	let e = V(N().stores.useDevelopStore.getState());
	if (!e) return null;
	let t = await q();
	if (!t) return null;
	try {
		let n = Se(t);
		return n ? {
			photoId: e.photoId,
			readback: n,
			signature: e
		} : null;
	} finally {
		t.close();
	}
}
function X(e) {
	let t = e.throttleMs ?? 150, n = !1, r = !1, i = !1, a = null, o = -Infinity, s = null, c = e.develop.getState(), l = !1, u = (t) => {
		s = t?.signature ?? null, e.publish(t);
	}, d = (e) => {
		let t = V(e), n = V(c);
		return e.paramBag !== c.paramBag && !!t && !!n && H(t, n);
	}, f = () => {
		a = null;
		let t = e.develop.getState(), d = V(t);
		if (n || !d || !l && s && H(s, d)) return;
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
function we() {
	return X({
		develop: N().stores.useDevelopStore,
		capture: (e) => q(e),
		readback: (e) => Se(e),
		publish: (e) => z().getState().setFrame(e)
	});
}
var Z = [
	.2224884,
	.71690369,
	.06060791
], Q = [
	"red",
	"green",
	"blue"
];
function Te(e, t) {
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
function Ee(e, t) {
	let r = o(e, "value", n);
	for (let e of Q) r = o(r, e, Te(r.channels[e], t[e]));
	return r;
}
function De(e, t) {
	switch (e) {
		case "value": return Math.max(Math.max(t[0], t[1]), t[2]);
		case "red": return t[0];
		case "green": return t[1];
		case "blue": return t[2];
	}
}
function Oe(e, n, i, a) {
	if (i === "black") return {
		...e,
		lowInput: De(n, a)
	};
	if (i === "white") return {
		...e,
		highInput: De(n, a)
	};
	let o = a[0] * Z[0] + a[1] * Z[1] + a[2] * Z[2], s = e.highInput - e.lowInput;
	if (s <= 0) return e;
	let c = De(n, a) - e.lowInput;
	if (c < 0) return e;
	let l = c / s, u = o / s;
	return u <= 1e-4 || u >= .9999 ? e : {
		...e,
		gamma: r(Math.log(l) / Math.log(u), t, 10)
	};
}
function ke(e, t, n, r, i) {
	if (n === "channel") return o(e, r, Oe(e.channels[r], r, t, i));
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
	for (let e of Q) s = o(s, e, Oe(s.channels[e], e, t, i));
	return s;
}
function Ae(e, t) {
	return o(e, t, n);
}
//#endregion
//#region src/Panel.ts
var je = {
	value: "Value",
	red: "Red",
	green: "Green",
	blue: "Blue"
}, Me = {
	black: "#000000",
	grey: "#808080",
	white: "#ffffff"
}, Ne = {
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
}, Pe = (t) => e.find((e) => e === t) ?? "value", Fe = (e) => String(C(e)), Ie = (e) => (t) => t !== e.lowInput && t !== e.highInput && t === w(e) ? String(Math.round(e.gamma * 100) / 100) : Fe(t), Le = [
	"Low input handle",
	"Gamma handle",
	"High input handle"
], Re = ["Low output handle", "High output handle"];
function ze(e) {
	let t = e.trim(), n = Number(t.replace(",", "."));
	return t !== "" && Number.isFinite(n) ? n : null;
}
function Be(e, t, n) {
	let r = Number((e / t).toFixed(6)), i = n ? Math.floor(r) + 1 : Math.ceil(r) - 1;
	return Number((i * t).toFixed(2));
}
var Ve = (e) => [...e].reduce((e, t) => e + (t === "." ? .5 : t === "-" ? .7 : 1), 0), He = Ve("255.5"), Ue = .5, We = 4, Ge = 2;
function Ke(e) {
	let t = Math.max(He, ...e.map(Ve)) + Ue;
	return `calc(${Math.round(t * 10) / 10}ch + 8px)`;
}
var qe = [
	"Low input",
	"Gamma",
	"High input",
	"Low output",
	"High output"
];
function Je() {
	let { useEffect: n, useMemo: i, useRef: a, useState: s } = N().react, { Button: c, Row: l, Section: u, SegmentedControl: d, Select: f, Stack: p, TextInput: m, Toggle: ee, tokens: te } = N().ui, { AutoButton: h, PickerIcon: g, MarkerStrip: ne } = N().components, _ = N().stores.useDevelopStore, v = N().i18n.useT(), y = N().develop.useParamScope(), b = y.maskId !== null, S = _((e) => e.photoId), w = _((e) => re(e.params)), T = ie(w), E = z()((e) => e.frame), D = z()((e) => e.channel), fe = z()((e) => e.scale), pe = z()((e) => e.picking), O = N().develop.usePickDragHeld(), k = a(null), [A, j] = s(null), [M, he] = s(null);
	n(() => b ? void 0 : we(), [b]), n(() => b ? void 0 : () => z().getState().setPicking(null), [b]), n(() => {
		!b && !O && z().getState().setPicking(null);
	}, [b, O]);
	let F = x(y.getParams(), w), I = F.channels[D], L = M ?? de(I), R = E && E.photoId === S ? E.readback : null, ye = i(() => R ? me(R.data, R.width, R.height, F.linear) : null, [R, F.linear]), B = () => x(y.getParams(), w), U = (e) => y.setParams(ae(e)), W = (e, t) => y.commit(`Tone Levels ${e}`, t ? { detail: t } : void 0), G = je[D], K = (e) => {
		let t = B();
		U(o(t, D, e(t.channels[D])));
	}, be = (e) => {
		let t = k.current;
		if (t?.label !== e) return;
		k.current = null, j(null);
		let n = ze(t.text);
		n !== null && (K((e) => t.set(e, n)), W(e.toLowerCase()));
	}, xe = {
		"Low input": C(I.lowInput),
		Gamma: Math.round(I.gamma * 100) / 100,
		"High input": C(I.highInput),
		"Low output": C(I.lowOutput),
		"High output": C(I.highOutput)
	}, q = (e) => A?.label === e ? A.text : String(xe[e]), J = Ke(qe.map(q)), Y = (e, t, n) => {
		let r = (t) => {
			k.current = {
				label: e,
				text: t,
				set: n
			}, j({
				label: e,
				text: t
			});
		};
		return P(m, {
			"aria-label": v(e),
			title: v(e),
			inputMode: "decimal",
			value: q(e),
			"data-own-escape": "",
			style: {
				width: J,
				flex: "0 1 auto",
				minWidth: 0,
				padding: We,
				textOverflow: Ve(q(e)) > He ? "ellipsis" : void 0
			},
			onChange: r,
			onBlur: () => be(e),
			onKeyDown: (n) => {
				if (n.key === "Enter") be(e);
				else if (n.key === "Escape") n.stopPropagation(), k.current = null, j(null), n.currentTarget.blur();
				else if (n.key === "ArrowUp" || n.key === "ArrowDown") {
					n.preventDefault();
					let i = ze(k.current?.label === e ? k.current.text : q(e)) ?? xe[e];
					r(String(Be(i, t, n.key === "ArrowUp")));
				}
			}
		});
	}, Se = (e) => P("span", { style: {
		display: "inline-block",
		width: 9,
		height: 9,
		background: Me[e],
		border: `1px solid ${te.border}`
	} }), X = (e, t) => {
		let n = pe?.point === e && pe.scope === t;
		return P(c, {
			size: "sm",
			active: n,
			"aria-pressed": n,
			title: v("{action} (Esc cancels)", { action: v(Ne[t][e]) }),
			"aria-label": v(Ne[t][e]),
			onClick: () => z().getState().setPicking(n ? null : {
				point: e,
				scope: t
			})
		}, P(l, {
			gap: 4,
			align: "center"
		}, P(g, { size: 12 }), Se(e)));
	}, Z = async () => {
		let e = V(_.getState());
		if (!e) return;
		let t = z().getState().frame, n = t && H(t.signature, e) ? t.readback : null;
		if (!n) {
			let e = await Ce(), t = V(_.getState());
			if (!e || !t || !H(e.signature, t)) return;
			n = e.readback;
		}
		let r = B();
		U(Ee(r, me(n.data, n.width, n.height, r.linear))), W("auto input levels", "All channels");
	}, Q = (e) => P("div", { style: { padding: "0 5px" } }, e);
	return P(p, {
		gap: 6,
		style: b ? void 0 : { padding: 12 }
	}, b ? null : P(h, {
		title: v("Auto input levels for all channels"),
		disabled: !S,
		onClick: () => void Z()
	}), P(l, { gap: 6 }, P("div", { style: {
		flex: "1 1 auto",
		minWidth: 0
	} }, P(f, {
		value: D,
		ariaLabel: v("Channel"),
		options: e.map((e) => ({
			value: e,
			label: v(je[e])
		})),
		onChange: (e) => z().getState().setChannel(Pe(e))
	})), P(c, {
		size: "sm",
		title: v("Reset this channel's levels"),
		onClick: () => {
			U(Ae(B(), D)), W("reset channel", G);
		}
	}, v("Reset"))), P(d, {
		size: "sm",
		value: F.linear ? "linear" : "perceptual",
		options: [{
			value: "perceptual",
			label: v("Perceptual"),
			title: v("Work on display-encoded values")
		}, {
			value: "linear",
			label: v("Linear"),
			title: v("Work on linear light")
		}],
		onChange: (e) => {
			let t = e === "linear";
			t !== B().linear && (U({
				...B(),
				linear: t
			}), W(t ? "linear" : "perceptual"));
		}
	}), P(u, {
		title: v("Input Levels"),
		right: b ? void 0 : P(d, {
			size: "sm",
			value: fe,
			options: [{
				value: "linear",
				label: v("Lin"),
				title: v("Linear histogram")
			}, {
				value: "log",
				label: v("Log"),
				title: v("Logarithmic histogram")
			}],
			onChange: (e) => z().getState().setScale(e === "log" ? "log" : "linear")
		})
	}, Q(P(ne, {
		label: v("Input levels"),
		handleLabels: Le.map((e) => v(e)),
		values: le(I),
		min: L.min,
		max: L.max,
		keyStep: 1 / 255,
		formatValue: Ie(I),
		gradient: ge(F, D, L),
		backdrop: b ? void 0 : P(ve, {
			bins: ye ? ye[D] : null,
			scale: fe,
			channel: D,
			axis: L
		}),
		onChange: (e, t) => {
			t !== "span" && (he((e) => e ?? L), K((n) => se(n, oe[t], e[t], T)));
		},
		onCommit: () => {
			he(null);
			let e = B().channels[D];
			W("input levels", `${G} input ${C(e.lowInput)}–${C(e.highInput)} · gamma ${Math.round(e.gamma * 100) / 100}`);
		}
	})), P(l, {
		gap: Ge,
		justify: "space-between"
	}, Y("Low input", 1, (e, t) => ({
		...e,
		lowInput: r(t / 255, T.min, e.highInput)
	})), Y("Gamma", .01, (e, n) => ({
		...e,
		gamma: r(n, t, 10)
	})), Y("High input", 1, (e, t) => ({
		...e,
		highInput: r(t / 255, e.lowInput, T.max)
	}))), b ? null : P(l, {
		gap: 4,
		justify: "space-between"
	}, X("black", "channel"), X("white", "channel")), P(ee, {
		checked: F.clampInput,
		label: v("Clamp input"),
		onChange: (e) => {
			U({
				...B(),
				clampInput: e
			}), W("clamp input");
		}
	})), P(u, { title: v("Output Levels") }, Q(P(ne, {
		label: v("Output levels"),
		handleLabels: Re.map((e) => v(e)),
		values: ue(I),
		min: 0,
		max: 1,
		keyStep: 1 / 255,
		formatValue: Fe,
		gradient: _e(D),
		onChange: (e, t) => {
			t !== "span" && K((n) => ce(n, t === 0 ? "low" : "high", e[t]));
		},
		onCommit: () => {
			let e = B().channels[D];
			W("output levels", `${G} output ${C(e.lowOutput)}–${C(e.highOutput)}`);
		}
	})), P(l, {
		gap: 4,
		justify: "space-between"
	}, Y("Low output", 1, (e, t) => ({
		...e,
		lowOutput: r(t / 255, 0, 1)
	})), Y("High output", 1, (e, t) => ({
		...e,
		highOutput: r(t / 255, 0, 1)
	}))), P(ee, {
		checked: F.clampOutput,
		label: v("Clamp output"),
		onChange: (e) => {
			U({
				...B(),
				clampOutput: e
			}), W("clamp output");
		}
	})), b ? null : P(u, { title: v("All Channels") }, P(l, {
		gap: 4,
		justify: "space-between"
	}, X("black", "all"), X("grey", "all"), X("white", "all"))));
}
//#endregion
//#region src/picker.ts
function Ye(e, t, n) {
	if (t < 2 || n < 2) return null;
	let r = e.x / t, i = e.y / n;
	return r < 0 || r > 1 || i < 0 || i > 1 ? null : {
		x: r,
		y: i
	};
}
function Xe(e, t, n, r, i, a) {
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
function Ze(e, t, n, r, i, o) {
	return Xe(e, t, n, r, i, o ? (e) => a(e / 255) : (e) => e / 255);
}
var Qe = (e, t, n) => ({
	px: Math.min(t - 1, Math.floor(e.x * t)),
	py: Math.min(n - 1, Math.floor(e.y * n))
});
function $e(e, t) {
	let { px: n, py: r } = Qe(t, e.width, e.height);
	return Xe(e.data, e.width, e.height, n, r, (e) => e);
}
var et = {
	black: "black point",
	grey: "grey point",
	white: "white point"
};
function tt(e, t) {
	let n = N().stores.useDevelopStore.getState(), r = z().getState(), i = x(n.paramBag, re(n.params));
	n.setDynParams(ae(ke(i, e.point, e.scope, r.channel, t))), n.commitEdit(`Tone Levels pick ${et[e.point]}`), r.setPicking(null);
}
function nt(e, t) {
	let { width: n, height: r } = e, { px: i, py: a } = Qe(t, n, r), o = Math.max(0, i - 2), s = Math.max(0, a - 2), c = Math.min(n - 1, i + 2) - o + 1, l = Math.min(r - 1, a + 2) - s + 1, u = new OffscreenCanvas(c, l).getContext("2d", { willReadFrequently: !0 });
	return u ? (u.drawImage(e, o, s, c, l, 0, 0, c, l), {
		data: u.getImageData(0, 0, c, l).data,
		width: c,
		height: l,
		cx: i - o,
		cy: a - s
	}) : null;
}
function rt(e, t) {
	return z().getState().picking === e && N().stores.useDevelopStore.getState().photoId === t;
}
async function it(e, t) {
	let [n, r] = await Promise.all([G(), xe(t)]);
	try {
		let i = Ye(e, n.width, n.height);
		if (!i) return null;
		if (r) return $e(r, i);
		let a = nt(n, i);
		return a && Ze(a.data, a.width, a.height, a.cx, a.cy, t);
	} finally {
		n.close();
	}
}
async function at(e, t) {
	try {
		let n = N().stores.useDevelopStore.getState(), r = await it(e, x(n.paramBag).linear);
		r && rt(t, n.photoId) && tt(t, r);
	} catch (e) {
		console.warn("[tone-levels] pick failed:", e);
	}
}
function ot(e) {
	return { onPress: (t) => void at(t, e) };
}
function st() {
	return z().subscribe((e, t) => {
		e.picking !== t.picking && N().develop.setPickDrag(e.picking ? ot(e.picking) : null);
	});
}
//#endregion
//#region src/stage.ts
function ct(e) {
	let t = e.toPrecision(10);
	if (!t.includes("e")) return t.includes(".") ? t : `${t}.0`;
	let [n, r] = t.split("e");
	return `${n.includes(".") ? n : `${n}.0`}e${r}`;
}
var lt = "\nfloat tlMap(float v, float lo, float hi, float ci, float ig, float olo, float ohi, float co) {\n  v = hi != lo ? (v - lo) / (hi - lo) : v - lo;\n  if (ci > 0.5) v = clamp(v, 0.0, 1.0);\n  if (ig != 1.0 && v > 0.0) v = pow(v, ig);\n  v = ohi >= olo ? v * (ohi - olo) + olo : olo - v * (olo - ohi);\n  if (co > 0.5) v = clamp(v, 0.0, 1.0);\n  return v;\n}\nvec3 tlDecode(vec3 y) {\n  vec3 a = abs(y);\n  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));\n}\nvec3 tlEncode(vec3 x) {\n  vec3 a = abs(x);\n  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));\n}\n", ut = (e, t) => {
	let n = g.find((t) => t.key === e);
	if (!n) throw Error(`[tone-levels] no spec for ${e}`);
	let { min: r, max: i } = y(n, t);
	return `clamp(${e}, ${ct(r)}, ${ct(i)})`;
}, $ = (e, t, n) => {
	let r = (t) => ut(`${e}${t}`, n);
	return `tlMap(${t}, ${r("LowInput")}, ${r("HighInput")}, clampInput, 1.0 / ${r("Gamma")}, ${r("LowOutput")}, ${r("HighOutput")}, clampOutput)`;
}, dt = (e) => `    v = vec3(${$("red", "v.r", e)}, ${$("green", "v.g", e)}, ${$("blue", "v.b", e)});
    v = vec3(${$("value", "v.r", e)}, ${$("value", "v.g", e)}, ${$("value", "v.b", e)});`, ft = `
{
  if (${g.map((e) => `${e.key} != ${ct(e.default)}`).join(" || ")}) {
    vec3 v = linear > 0.5 ? tlDecode(c) : c;
#if SL_PROCESS_VERSION >= 2
${dt(2)}
#else
${dt(1)}
#endif
    c = linear > 0.5 ? tlEncode(v) : v;
  }
}
`, pt = (e) => u.includes(e) ? { options: ["Off", "On"] } : e.endsWith("Gamma") ? void 0 : {
	scale: 255,
	decimals: 1
};
function mt() {
	return g.map((e) => {
		let t = pt(e.key);
		return {
			key: e.key,
			glslType: "float",
			default: e.default,
			range: {
				...e.full,
				step: e.step
			},
			label: e.label,
			...t ? { display: t } : {}
		};
	});
}
function ht() {
	return {
		id: c,
		name: "Tone Levels",
		phase: "display-adjust",
		glsl: ft,
		helpers: lt,
		uniforms: mt(),
		presetScope: "global",
		space: { encoding: "perceptual" },
		mask: { maskable: !0 },
		dormantWhen: Object.fromEntries(g.map((e) => [e.key, e.default]))
	};
}
//#endregion
//#region src/index.ts
var gt = `${s}.panel`, _t = null, vt = null;
function yt() {
	let e = N().stores.useDevelopStore.getState();
	e.setDynParams(S()), e.commitEdit("Tone Levels reset", { detail: "All settings" });
}
function bt(e) {
	he(e), ye(), _t = e, e.registerProcessingStage(ht()), e.registerPanel({
		id: gt,
		title: "Tone Levels",
		component: Je,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 6.5,
			width: 268
		},
		modules: ["develop"],
		onReset: yt,
		mask: {
			component: Je,
			owns: ne.map(v)
		}
	}), vt = st();
}
function xt() {
	let e = _t;
	if (e) {
		_t = null;
		try {
			z().getState().setPicking(null), vt?.(), vt = null, e.unregisterProcessingStage(c);
		} catch (e) {
			console.warn("[tone-levels] deactivate failed:", e);
		}
	}
}
//#endregion
export { bt as activate, xt as deactivate };

//# sourceMappingURL=index.js.map