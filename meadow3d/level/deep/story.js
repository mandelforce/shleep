var e = (e, t, n) => Math.max(t, Math.min(n, e));
function t(e, t) {
	let n = e.characters[t];
	if (!n) throw Error(`unknown character "${t}"`);
	return n;
}
function n(e, t, n) {
	if (e.includes(t)) return [];
	let r = [...e];
	return e.push(t), [{
		path: n,
		before: r,
		after: [...e]
	}];
}
var r = {
	setFlag: (e, t) => {
		let n = e.progression.flags[t.key];
		return e.progression.flags[t.key] = t.value, [{
			path: `flags.${t.key}`,
			before: n,
			after: t.value
		}];
	},
	incrementCounter: (e, t) => {
		let n = e.progression.counters[t.key] ?? 0;
		return e.progression.counters[t.key] = n + t.by, [{
			path: `counters.${t.key}`,
			before: n,
			after: n + t.by
		}];
	},
	changeRelationship: (n, r) => {
		let i = t(n, r.character), a = i.relationship;
		return i.relationship = e(a + r.by, -5, 10), [{
			path: `characters.${r.character}.relationship`,
			before: a,
			after: i.relationship
		}];
	},
	addCharacterMemory: (e, n, r) => {
		let i = t(e, n.character), a = {
			id: `m${r.seq}_${i.memories.length}`,
			at: r,
			...n.memory
		};
		return i.memories.push(a), [{
			path: `characters.${n.character}.memories`,
			before: i.memories.length - 1,
			after: a
		}];
	},
	setCharacterKnowledge: (e, n) => {
		let r = t(e, n.character), i = r.knowledge[n.fact];
		return r.knowledge[n.fact] = n.value, [{
			path: `characters.${n.character}.knowledge.${n.fact}`,
			before: i,
			after: n.value
		}];
	},
	setCharacterAvailability: (e, n) => {
		let r = t(e, n.character), i = r.location;
		return r.location = n.location, [{
			path: `characters.${n.character}.location`,
			before: i,
			after: n.location
		}];
	},
	giveObject: (e, t) => {
		let n = e.village.objects[t.object];
		return e.village.objects[t.object] = {
			location: "inventory",
			visible: !1
		}, [{
			path: `village.objects.${t.object}`,
			before: n,
			after: e.village.objects[t.object]
		}];
	},
	unlockLocation: (e, t) => n(e.village.unlockedLocations, t.location, "village.unlockedLocations"),
	unlockActivity: (e, t) => n(e.village.availableActivities, t.activity, "village.availableActivities"),
	completeActivity: (e, t) => n(e.progression.completedActivities, t.activity, "progression.completedActivities"),
	addDreamIngredient: (e, t, n) => {
		let r = {
			ingredient: t.ingredient,
			source: t.source,
			strength: t.strength ?? 1,
			at: n
		};
		return e.dreams.pendingIngredients.push(r), [{
			path: "dreams.pendingIngredients",
			before: null,
			after: r
		}];
	},
	openThread: (e, t, n) => {
		let r = e.history.threads[t.thread];
		return e.history.threads[t.thread] = {
			openedAt: n,
			note: t.note
		}, [{
			path: `history.threads.${t.thread}`,
			before: r,
			after: e.history.threads[t.thread]
		}];
	},
	resolveThread: (e, t, n) => {
		let r = e.history.threads[t.thread];
		if (!r) return [];
		let i = { ...r };
		return r.resolvedAt = n, [{
			path: `history.threads.${t.thread}`,
			before: i,
			after: { ...r }
		}];
	},
	recordDiscovery: (e, t, n) => e.history.discoveries.some((e) => e.key === t.discovery) ? [] : (e.history.discoveries.push({
		key: t.discovery,
		at: n
	}), [{
		path: "history.discoveries",
		before: null,
		after: t.discovery
	}]),
	queueEvent: (e, t) => {
		let n = {
			event: t.event,
			when: t.when ?? "now"
		};
		return e.progression.eventQueue.push(n), [{
			path: "progression.eventQueue",
			before: null,
			after: n
		}];
	},
	setEnvironment: (e, t) => {
		let n = e.village.environment[t.key];
		return e.village.environment[t.key] = t.value, [{
			path: `environment.${t.key}`,
			before: n,
			after: t.value
		}];
	},
	raiseIntrusion: (e, t) => {
		let n = e.octopus.intrusionLevel;
		return t.to <= n ? [] : (e.octopus.intrusionLevel = t.to, [{
			path: "octopus.intrusionLevel",
			before: n,
			after: t.to
		}]);
	},
	setRefusing: (e, t) => {
		let n = e.counting.refusing, r = [...n], i = n.includes(t.character);
		return t.refusing && !i && n.push(t.character), !t.refusing && i && n.splice(n.indexOf(t.character), 1), r.length === n.length ? [] : [{
			path: "counting.refusing",
			before: r,
			after: [...n]
		}];
	},
	removeFromLine: (e, t) => {
		let n = [...e.counting.line];
		return e.counting.line = e.counting.line.filter((e) => e !== t.character), e.counting.removed.includes(t.character) || e.counting.removed.push(t.character), [{
			path: "counting.line",
			before: n,
			after: [...e.counting.line]
		}];
	},
	setCountingTarget: (e, t) => {
		let n = e.counting.target;
		return e.counting.target = t.target, [{
			path: "counting.target",
			before: n,
			after: t.target
		}];
	},
	recordChoice: (e, t, n) => {
		let r = {
			id: `c${e.player.choices.length + 1}`,
			at: n,
			context: t.context,
			option: t.option,
			silent: t.silent
		};
		return e.player.choices.push(r), [{
			path: "player.choices",
			before: null,
			after: r
		}];
	}
};
Object.keys(r);
function i(e, t, n) {
	let i = r[t.type];
	if (!i) throw Error(`unsupported effect type "${t.type}"`);
	return i(e, t, n);
}
// src/engine/state/store.ts
var a = 2e3, o = class {
	_state;
	listeners = /* @__PURE__ */ new Set();
	nextLogId = 1;
	constructor(e) {
		this._state = e;
		let t = e.history.effectLog.at(-1);
		this.nextLogId = t ? t.id + 1 : 1;
	}
	get state() {
		return this._state;
	}
	stamp() {
		return {
			day: this._state.progression.day,
			phase: this._state.progression.phase,
			seq: this._state.seq
		};
	}
	apply(e, t) {
		if (e.length === 0) return [];
		let n = structuredClone(this._state);
		n.seq += 1;
		let r = {
			day: n.progression.day,
			phase: n.progression.phase,
			seq: n.seq
		}, o = [];
		for (let a of e) {
			let e = i(n, a, r);
			o.push({
				id: this.nextLogId++,
				at: r,
				effect: a,
				cause: t,
				diff: e
			});
		}
		return n.history.effectLog.push(...o), n.history.effectLog.length > 2e3 && n.history.effectLog.splice(0, n.history.effectLog.length - a), this.commit(n, o), o;
	}
	update(e) {
		let t = structuredClone(this._state);
		t.seq += 1, e(t), this.commit(t, []);
	}
	replace(e) {
		this.commit(structuredClone(e), []);
	}
	subscribe(e) {
		return this.listeners.add(e), () => this.listeners.delete(e);
	}
	commit(e, t) {
		this._state = e;
		for (let n of this.listeners) n(e, t);
	}
};
function s(e, t) {
	let n = {};
	for (let t of e.characters) n[t.id] = {
		relationship: 0,
		knowledge: { ...t.initialKnowledge ?? {} },
		goals: t.initialGoals.map((e) => ({
			id: e,
			status: "active"
		})),
		concerns: [...t.initialConcerns],
		memories: [],
		location: t.defaultLocation
	};
	let r = {};
	for (let t of e.flags) r[t.key] = t.initial ?? !1;
	let i = {};
	for (let t of e.counters) i[t.key] = typeof t.initial == "number" ? t.initial : 0;
	return {
		schemaVersion: 1,
		seed: t,
		seq: 0,
		progression: {
			day: e.phases.initialDay,
			phase: e.phases.initial,
			unlockedAreas: [],
			completedActivities: [],
			flags: r,
			counters: i,
			eventQueue: []
		},
		characters: n,
		village: {
			objects: {},
			environment: {},
			availableActivities: [],
			unlockedLocations: e.locations.filter((e) => e.unlockedByDefault).map((e) => e.id)
		},
		counting: {
			active: !1,
			correlationId: null,
			nightId: null,
			target: 0,
			counted: 0,
			line: [],
			jumped: [],
			refusing: [],
			removed: []
		},
		player: {
			choices: [],
			responses: []
		},
		octopus: {
			intrusionLevel: 0,
			collected: [],
			inferences: [],
			adsShown: [],
			manipulationAttempts: [],
			dreamInterventions: [],
			resistance: {
				refusals: 0,
				fictions: 0,
				nonsense: 0,
				misleads: 0
			},
			profileConfidence: 0
		},
		dreams: {
			pendingIngredients: [],
			history: [],
			recurringCharacters: {},
			recurringMotifs: {},
			unresolvedThreads: []
		},
		history: {
			events: [],
			conversations: [],
			threads: {},
			discoveries: [],
			effectLog: []
		},
		ink: {}
	};
}
// src/engine/state/paths.ts
var c = {
	progression: (e, [t]) => t === "day" ? e.progression.day : t === "phase" ? e.progression.phase : void 0,
	flags: (e, [t]) => e.progression.flags[t],
	counters: (e, [t]) => e.progression.counters[t] ?? 0,
	characters: (e, [t, n, r]) => {
		let i = e.characters[t];
		if (i) {
			if (n === "relationship") return i.relationship;
			if (n === "knowledge") return i.knowledge[r];
			if (n === "available") return i.location !== null;
		}
	},
	counting: (e, [t]) => {
		if (t === "counted") return e.counting.counted;
		if (t === "target") return e.counting.target;
		if (t === "active") return e.counting.active;
		if (t === "refusingCount") return e.counting.refusing.length;
	},
	octopus: (e, [t]) => t === "intrusionLevel" ? e.octopus.intrusionLevel : t === "profileConfidence" ? e.octopus.profileConfidence : void 0,
	environment: (e, [t]) => e.village.environment[t]
}, l = {
	progression: ([e, ...t]) => (e === "day" || e === "phase") && t.length === 0,
	flags: (e) => e.length === 1,
	counters: (e) => e.length === 1,
	characters: ([e, t, n, ...r]) => !!e && r.length === 0 && ((t === "relationship" || t === "available") && n === void 0 || t === "knowledge" && !!n),
	counting: ([e, ...t]) => [
		"counted",
		"target",
		"active",
		"refusingCount"
	].includes(e) && t.length === 0,
	octopus: ([e, ...t]) => ["intrusionLevel", "profileConfidence"].includes(e) && t.length === 0,
	environment: (e) => e.length === 1
};
function u(e, t) {
	if (!function(e) {
		let [t, ...n] = e.split("."), r = l[t];
		return !!r && r(n);
	}(t)) throw Error(`State path "${t}" is not readable by content`);
	let [n, ...r] = t.split(".");
	return c[n](e, r);
}
// src/engine/rules/conditions.ts
function d(e, t, n) {
	switch (t) {
		case "equals": return e === n;
		case "notEquals": return e !== n;
		case "greaterThan": return typeof e == "number" && typeof n == "number" && e > n;
		case "greaterThanOrEqual": return typeof e == "number" && typeof n == "number" && e >= n;
		case "lessThan": return typeof e == "number" && typeof n == "number" && e < n;
		case "lessThanOrEqual": return typeof e == "number" && typeof n == "number" && e <= n;
	}
}
var f = {
	equals: "=",
	notEquals: "≠",
	greaterThan: ">",
	greaterThanOrEqual: "≥",
	lessThan: "<",
	lessThanOrEqual: "≤"
}, p = (e, t, n, r, i) => ({
	passed: t,
	condition: e,
	actual: n,
	reason: r,
	children: i
}), m = (e, t) => e.history.events.filter((e) => e.event === t).length, h = {
	flag: (e, t) => {
		let n = t.progression.flags[e.key] ?? !1;
		return p(e, d(n, e.operator, e.value), n, `flag ${e.key} = ${String(n)}, needs ${f[e.operator]} ${String(e.value)}`);
	},
	number: (e, t) => {
		let n = u(t, e.key) ?? 0;
		return p(e, d(n, e.operator, e.value), n, `${e.key} = ${String(n)}, needs ${f[e.operator]} ${e.value}`);
	},
	eventHappened: (e, t) => {
		let n = m(t, e.event), r = e.times ?? 1;
		return p(e, n >= r, n, `event ${e.event} happened ${n}×, needs ≥ ${r}`);
	},
	eventNotHappened: (e, t) => {
		let n = m(t, e.event);
		return p(e, n === 0, n, `event ${e.event} happened ${n}×, needs 0`);
	},
	relationship: (e, t) => {
		let n = t.characters[e.character]?.relationship ?? 0;
		return p(e, d(n, e.operator, e.value), n, `relationship(${e.character}) = ${n}, needs ${f[e.operator]} ${e.value}`);
	},
	hasObject: (e, t) => {
		let n = t.village.objects[e.object], r = n?.location === "inventory";
		return p(e, r, n?.location ?? "nowhere", `object ${e.object} is ${r ? "" : "not "}in the inventory`);
	},
	activityCompleted: (e, t) => {
		let n = t.progression.completedActivities.includes(e.activity);
		return p(e, n, n, `activity ${e.activity} ${n ? "completed" : "not completed"}`);
	},
	intrusionLevel: (e, t) => {
		let n = t.octopus.intrusionLevel;
		return p(e, d(n, e.operator, e.value), n, `intrusion level = ${n}, needs ${f[e.operator]} ${e.value}`);
	},
	dayRange: (e, t) => {
		let n = t.progression.day;
		return p(e, (e.min === void 0 || n >= e.min) && (e.max === void 0 || n <= e.max), n, `day = ${n}, needs ${e.min ?? "-∞"}..${e.max ?? "∞"}`);
	},
	phase: (e, t) => {
		let n = t.progression.phase;
		return p(e, e.in.includes(n), n, `phase = ${n}, needs one of ${e.in.join(", ")}`);
	},
	characterKnows: (e, t) => {
		let n = t.characters[e.character]?.knowledge[e.fact];
		return p(e, e.value === void 0 ? n !== void 0 : n === e.value, n, `${e.character} knows ${e.fact} = ${String(n)}${e.value === void 0 ? "" : `, needs ${String(e.value)}`}`);
	},
	refusingToJump: (e, t) => {
		let n = t.counting.refusing, r = t.progression.flags.strike === !0, i = e.character === "anyone" ? r || n.length > 0 : r || n.includes(e.character);
		return p(e, i, r ? "strike" : n, `${e.character} ${i ? "refuses" : "does not refuse"} to jump`);
	},
	all: (e, t) => {
		let n = e.of.map((e) => g(e, t)), r = n.every((e) => e.passed);
		return p(e, r, null, r ? "all passed" : `${n.filter((e) => !e.passed).length} of ${n.length} failed`, n);
	},
	any: (e, t) => {
		let n = e.of.map((e) => g(e, t)), r = n.some((e) => e.passed);
		return p(e, r, null, r ? "at least one passed" : "none passed", n);
	},
	not: (e, t) => {
		let n = g(e.condition, t);
		return p(e, !n.passed, null, `not (${n.reason})`, [n]);
	}
};
Object.keys(h);
function g(e, t) {
	let n = h[e.type];
	if (!n) return p(e, !1, null, `unsupported condition type "${e.type}"`);
	try {
		return n(e, t);
	} catch (t) {
		return p(e, !1, null, `error: ${t.message}`);
	}
}
function _(e, t) {
	let n = (e ?? []).map((e) => g(e, t));
	return {
		passed: n.every((e) => e.passed),
		results: n
	};
}
// src/engine/core/rng.ts
function v(e) {
	let t = 0x811c9dc5;
	for (let n = 0; n < e.length; n++) t ^= e.charCodeAt(n), t = Math.imul(t, 16777619) >>> 0;
	return t >>> 0;
}
function ee(e, ...t) {
	return v(`${e}|${t.join("|")}`);
}
function y(e) {
	let t = e >>> 0;
	return () => {
		t = t + 0x6d2b79f5 >>> 0;
		let e = t;
		return e = Math.imul(e ^ e >>> 15, e | 1), (((e ^= e + Math.imul(e ^ e >>> 7, e | 61)) ^ e >>> 14) >>> 0) / 4294967296;
	};
}
function b(e, t, n) {
	let r = e.reduce((e, n) => e + Math.max(0, t(n)), 0);
	if (e.length === 0 || r <= 0) return null;
	let i = n(), a = i * r;
	for (let n of e) if ((a -= Math.max(0, t(n))) < 0) return {
		item: n,
		draw: i
	};
	return {
		item: e[e.length - 1],
		draw: i
	};
}
// src/engine/director/director.ts
var x = { morning: ["WAKE"] }, S = (e) => e.essential === !0 || e.type === "mandatory_story";
function te(e, t, n = {}) {
	let r = [], i = function(e, t) {
		return e.history.events.filter((e) => e.event === t);
	}(t, e.id), a = e.once ? 1 : e.repeat?.max;
	a !== void 0 && i.length >= a && r.push(`already happened ${i.length}× (max ${a})`);
	let o = e.repeat?.cooldownSeqs, s = i.at(-1);
	o && s && t.seq - s.at.seq < o && r.push(`cooling down (${t.seq - s.at.seq}/${o})`);
	let c = e.phases ?? x[e.type];
	c && !c.includes(t.progression.phase) && r.push(`phase ${t.progression.phase} not in ${c.join(", ")}`);
	let l = t.progression.day;
	e.dayMin !== void 0 && l < e.dayMin && r.push(`day ${l} < dayMin ${e.dayMin}`), e.dayMax !== void 0 && l > e.dayMax && r.push(`day ${l} > dayMax ${e.dayMax}`), e.location && n.location && e.location !== n.location && r.push(`location ${n.location} ≠ ${e.location}`);
	let { passed: u, results: d } = _(e.conditions, t);
	return u || r.push(...d.filter((e) => !e.passed).map((e) => e.reason)), {
		event: e.id,
		eligible: r.length === 0,
		essential: S(e),
		priority: e.priority,
		blockedBy: r,
		conditions: d
	};
}
function ne(e, t, n) {
	let r = new Set(e.progression.eventQueue.filter((e) => e.when === "now").map((e) => e.event)), i = t.events.filter((e) => e.triggers.includes(n.trigger) || r.has(e.id)), a = i.map((t) => te(t, e, n)), o = i.filter((e, t) => a[t].eligible), s = o.map((e) => ({
		event: e.id,
		priority: e.priority,
		weight: e.weight,
		essential: S(e)
	})), c = {
		trigger: n.trigger,
		competing: s,
		selected: !0
	}, l = (e) => a.find((t) => t.event === e)?.conditions ?? [];
	if (o.length === 0) return {
		pick: null,
		explanation: null,
		candidates: a
	};
	let u = (e, n) => n.priority - e.priority || t.events.indexOf(e) - t.events.indexOf(n), d = o.filter(S).sort(u);
	if (d.length > 0) {
		let e = d[0];
		return {
			pick: e,
			candidates: a,
			explanation: {
				...c,
				event: e.id,
				why: r.has(e.id) ? "queued" : "essential",
				conditions: l(e.id)
			}
		};
	}
	let f = o.filter((e) => r.has(e.id)).sort(u);
	if (f.length > 0) {
		let e = f[0];
		return {
			pick: e,
			candidates: a,
			explanation: {
				...c,
				event: e.id,
				why: "queued",
				conditions: l(e.id)
			}
		};
	}
	let p = Math.max(...o.map((e) => e.priority)), m = o.filter((e) => e.priority === p);
	if (m.length === 1) {
		let e = m[0];
		return {
			pick: e,
			candidates: a,
			explanation: {
				...c,
				event: e.id,
				why: "highestPriority",
				conditions: l(e.id)
			}
		};
	}
	let h = b(m, (e) => e.weight ?? 1, y(ee(e.seed, "director", e.progression.day, e.seq, n.trigger)));
	return {
		pick: h.item,
		candidates: a,
		explanation: {
			...c,
			event: h.item.id,
			why: "weightedPick",
			conditions: l(h.item.id),
			rngDraw: h.draw
		}
	};
}
function re(e, t, n) {
	return t.events.filter((t) => S(t) && t.triggers.some((e) => n.includes(e)) && te(t, e).eligible);
}
// node_modules/inkjs/dist/ink.mjs
var C = class e {
	constructor() {
		if (this._components = [], this._componentsString = null, this._isRelative = !1, typeof arguments[0] == "string") {
			let e = arguments[0];
			this.componentsString = e;
		} else if (arguments[0] instanceof e.Component && arguments[1] instanceof e) {
			let e = arguments[0], t = arguments[1];
			this._components.push(e), this._components = this._components.concat(t._components);
		} else if (arguments[0] instanceof Array) {
			let e = arguments[0], t = !!arguments[1];
			this._components = this._components.concat(e), this._isRelative = t;
		}
	}
	get isRelative() {
		return this._isRelative;
	}
	get componentCount() {
		return this._components.length;
	}
	get head() {
		return this._components.length > 0 ? this._components[0] : null;
	}
	get tail() {
		if (this._components.length >= 2) {
			let t = this._components.slice(1, this._components.length);
			return new e(t);
		}
		return e.self;
	}
	get length() {
		return this._components.length;
	}
	get lastComponent() {
		let e = this._components.length - 1;
		return e >= 0 ? this._components[e] : null;
	}
	get containsNamedComponent() {
		for (let e = 0, t = this._components.length; e < t; e++) if (!this._components[e].isIndex) return !0;
		return !1;
	}
	static get self() {
		let t = new e();
		return t._isRelative = !0, t;
	}
	GetComponent(e) {
		return this._components[e];
	}
	PathByAppendingPath(t) {
		let n = new e(), r = 0;
		for (let e = 0; e < t._components.length && t._components[e].isParent; ++e) r++;
		for (let e = 0; e < this._components.length - r; ++e) n._components.push(this._components[e]);
		for (let e = r; e < t._components.length; ++e) n._components.push(t._components[e]);
		return n;
	}
	get componentsString() {
		return this._componentsString ?? (this._componentsString = this._components.join("."), this.isRelative && (this._componentsString = "." + this._componentsString)), this._componentsString;
	}
	set componentsString(t) {
		if (this._components.length = 0, this._componentsString = t, this._componentsString == null || this._componentsString == "") return;
		this._componentsString[0] == "." && (this._isRelative = !0, this._componentsString = this._componentsString.substring(1));
		let n = this._componentsString.split(".");
		for (let t of n) /^(\-|\+)?([0-9]+|Infinity)$/.test(t) ? this._components.push(new e.Component(parseInt(t))) : this._components.push(new e.Component(t));
	}
	toString() {
		return this.componentsString;
	}
	Equals(e) {
		if (e == null || e._components.length != this._components.length || e.isRelative != this.isRelative) return !1;
		for (let t = 0, n = e._components.length; t < n; t++) if (!e._components[t].Equals(this._components[t])) return !1;
		return !0;
	}
	PathByAppendingComponent(t) {
		let n = new e();
		return n._components.push(...this._components), n._components.push(t), n;
	}
}, w, T, E, ie;
function D(e, t) {
	return e instanceof t ? oe(e) : null;
}
function O(e, t) {
	if (e instanceof t) return oe(e);
	throw Error(`${e} is not of type ${t}`);
}
function k(e) {
	return e.hasValidName && e.name ? e : null;
}
function A(e) {
	return e === void 0 ? null : e;
}
function ae(e) {
	return typeof e == "object" && typeof e.Equals == "function";
}
function oe(e, t) {
	return e;
}
C.parentId = "^", function(e) {
	class t {
		constructor(e) {
			this.index = -1, this.name = null, typeof e == "string" ? this.name = e : this.index = e;
		}
		get isIndex() {
			return this.index >= 0;
		}
		get isParent() {
			return this.name == e.parentId;
		}
		static ToParent() {
			return new t(e.parentId);
		}
		toString() {
			return this.isIndex ? this.index.toString() : this.name;
		}
		Equals(e) {
			return e != null && e.isIndex == this.isIndex && (this.isIndex ? this.index == e.index : this.name == e.name);
		}
	}
	e.Component = t;
}(C ||= {}), function(e) {
	function t(e, t) {
		if (!e) throw t !== void 0 && console.warn(t), console.trace && console.trace(), /* @__PURE__ */ Error("");
	}
	e.AssertType = function(e, n, r) {
		t(e instanceof n, r);
	}, e.Assert = t;
}(w ||= {});
var se = class extends Error {};
function j(e) {
	throw new se(`${e} is null or undefined`);
}
var M = class {
	constructor() {
		this.parent = null, this._debugMetadata = null, this._path = null;
	}
	get debugMetadata() {
		return this._debugMetadata === null && this.parent ? this.parent.debugMetadata : this._debugMetadata;
	}
	set debugMetadata(e) {
		this._debugMetadata = e;
	}
	get ownDebugMetadata() {
		return this._debugMetadata;
	}
	DebugLineNumberOfPath(e) {
		if (e === null) return null;
		let t = this.rootContentContainer;
		if (t) {
			let n = t.ContentAtPath(e).obj;
			if (n) {
				let e = n.debugMetadata;
				if (e !== null) return e.startLineNumber;
			}
		}
		return null;
	}
	get path() {
		if (this._path == null) {
			if (this.parent == null) this._path = new C();
			else {
				let e = [], t = this, n = D(t.parent, K);
				for (; n !== null;) {
					let r = k(t);
					if (r != null && r.hasValidName) {
						if (r.name === null) return j("namedChild.name");
						e.unshift(new C.Component(r.name));
					} else e.unshift(new C.Component(n.content.indexOf(t)));
					t = n, n = D(n.parent, K);
				}
				this._path = new C(e);
			}
		}
		return this._path;
	}
	ResolvePath(e) {
		if (e === null) return j("path");
		if (e.isRelative) {
			let t = D(this, K);
			return t === null && (w.Assert(this.parent !== null, "Can't resolve relative path because we don't have a parent"), t = D(this.parent, K), w.Assert(t !== null, "Expected parent to be a container"), w.Assert(e.GetComponent(0).isParent), e = e.tail), t === null ? j("nearestContainer") : t.ContentAtPath(e);
		}
		{
			let t = this.rootContentContainer;
			return t === null ? j("contentContainer") : t.ContentAtPath(e);
		}
	}
	ConvertPathToRelative(e) {
		let t = this.path, n = Math.min(e.length, t.length), r = -1;
		for (let i = 0; i < n; ++i) {
			let n = t.GetComponent(i), a = e.GetComponent(i);
			if (!n.Equals(a)) break;
			r = i;
		}
		if (r == -1) return e;
		let i = t.componentCount - 1 - r, a = [];
		for (let e = 0; e < i; ++e) a.push(C.Component.ToParent());
		for (let t = r + 1; t < e.componentCount; ++t) a.push(e.GetComponent(t));
		return new C(a, !0);
	}
	CompactPathString(e) {
		let t = null, n = null;
		return e.isRelative ? (n = e.componentsString, t = this.path.PathByAppendingPath(e).componentsString) : (n = this.ConvertPathToRelative(e).componentsString, t = e.componentsString), n.length < t.length ? n : t;
	}
	get rootContentContainer() {
		let e = this;
		for (; e.parent;) e = e.parent;
		return D(e, K);
	}
	Copy() {
		throw Error("Not Implemented: Doesn't support copying");
	}
	SetChild(e, t, n) {
		e[t] && (e[t] = null), e[t] = n, e[t] && (e[t].parent = this);
	}
	Equals(e) {
		return e === this;
	}
}, N = class {
	constructor(e) {
		e = e === void 0 ? "" : e.toString(), this.string = e;
	}
	get Length() {
		return this.string.length;
	}
	Append(e) {
		e !== null && (this.string += e);
	}
	AppendLine(e) {
		e !== void 0 && this.Append(e), this.string += "\n";
	}
	AppendFormat(e) {
		var t = [...arguments].slice(1);
		this.string += e.replace(/{(\d+)}/g, ((e, n) => t[n] === void 0 ? e : t[n]));
	}
	toString() {
		return this.string;
	}
	Clear() {
		this.string = "";
	}
}, P = class e {
	constructor() {
		if (this.originName = null, this.itemName = null, arguments[1] !== void 0) {
			let e = arguments[0], t = arguments[1];
			this.originName = e, this.itemName = t;
		} else if (arguments[0]) {
			let e = arguments[0].toString().split(".");
			this.originName = e[0], this.itemName = e[1];
		}
	}
	static get Null() {
		return new e(null, null);
	}
	get isNull() {
		return this.originName == null && this.itemName == null;
	}
	get fullName() {
		return (this.originName === null ? "?" : this.originName) + "." + this.itemName;
	}
	toString() {
		return this.fullName;
	}
	Equals(t) {
		if (t instanceof e) {
			let e = t;
			return e.itemName == this.itemName && e.originName == this.originName;
		}
		return !1;
	}
	copy() {
		return new e(this.originName, this.itemName);
	}
	serialized() {
		return JSON.stringify({
			originName: this.originName,
			itemName: this.itemName
		});
	}
	static fromSerializedKey(t) {
		let n = JSON.parse(t);
		if (!e.isLikeInkListItem(n)) return e.Null;
		let r = n;
		return new e(r.originName, r.itemName);
	}
	static isLikeInkListItem(e) {
		return typeof e == "object" && !(!e.hasOwnProperty("originName") || !e.hasOwnProperty("itemName")) && (typeof e.originName == "string" || typeof e.originName === null) && (typeof e.itemName == "string" || typeof e.itemName === null);
	}
}, F = class e extends Map {
	constructor() {
		if (super(arguments[0] instanceof e ? arguments[0] : []), this.origins = null, this._originNames = [], arguments[0] instanceof e) {
			let e = arguments[0], t = e.originNames;
			t !== null && (this._originNames = t.slice()), e.origins !== null && (this.origins = e.origins.slice());
		} else if (typeof arguments[0] == "string") {
			let e = arguments[0], t = arguments[1];
			if (this.SetInitialOriginName(e), t.listDefinitions === null) return j("originStory.listDefinitions");
			let n = t.listDefinitions.TryListGetDefinition(e, null);
			if (!n.exists) throw Error("InkList origin could not be found in story when constructing new list: " + e);
			if (n.result === null) return j("def.result");
			this.origins = [n.result];
		} else if (typeof arguments[0] == "object" && arguments[0].hasOwnProperty("Key") && arguments[0].hasOwnProperty("Value")) {
			let e = arguments[0];
			this.Add(e.Key, e.Value);
		}
	}
	static FromString(t, n) {
		if (t == null || t == "") return new e();
		let r = n.listDefinitions?.FindSingleItemListWithName(t);
		if (r) return r.value === null ? j("listValue.value") : new e(r.value);
		throw Error("Could not find the InkListItem from the string '" + t + "' to create an InkList because it doesn't exist in the original list definition in ink.");
	}
	AddItem(t) {
		let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null;
		if (t instanceof P) {
			let e = t;
			if (e.originName == null) return void this.AddItem(e.itemName);
			if (this.origins === null) return j("this.origins");
			for (let t of this.origins) if (t.name == e.originName) {
				let n = t.TryGetValueForItem(e, 0);
				if (n.exists) return void this.Add(e, n.result);
				throw Error("Could not add the item " + e + " to this list because it doesn't exist in the original list definition in ink.");
			}
			throw Error("Failed to add item to list because the item was from a new list definition that wasn't previously known to this list. Only items from previously known lists can be used, so that the int value can be found.");
		}
		if (t !== null) {
			let r = t, i = null;
			if (this.origins === null) return j("this.origins");
			for (let e of this.origins) {
				if (r === null) return j("itemName");
				if (e.ContainsItemWithName(r)) {
					if (i != null) throw Error("Could not add the item " + r + " to this list because it could come from either " + e.name + " or " + i.name);
					i = e;
				}
			}
			if (i == null) {
				if (n == null) throw Error("Could not add the item " + r + " to this list because it isn't known to any list definitions previously associated with this list.");
				{
					let t = e.FromString(r, n).orderedItems[0];
					this.Add(t.Key, t.Value);
				}
			} else {
				let e = new P(i.name, r), t = i.ValueForItem(e);
				this.Add(e, t);
			}
		}
	}
	ContainsItemNamed(e) {
		for (let [t] of this) if (P.fromSerializedKey(t).itemName == e) return !0;
		return !1;
	}
	ContainsKey(e) {
		return this.has(e.serialized());
	}
	Add(e, t) {
		let n = e.serialized();
		if (this.has(n)) throw Error(`The Map already contains an entry for ${e}`);
		this.set(n, t);
	}
	Remove(e) {
		return this.delete(e.serialized());
	}
	get Count() {
		return this.size;
	}
	get originOfMaxItem() {
		if (this.origins == null) return null;
		let e = this.maxItem.Key.originName, t = null;
		return this.origins.every(((n) => n.name != e || (t = n, !1))), t;
	}
	get originNames() {
		if (this.Count > 0) {
			this._originNames == null && this.Count > 0 ? this._originNames = [] : (this._originNames ||= [], this._originNames.length = 0);
			for (let [e] of this) {
				let t = P.fromSerializedKey(e);
				if (t.originName === null) return j("item.originName");
				this._originNames.push(t.originName);
			}
		}
		return this._originNames;
	}
	SetInitialOriginName(e) {
		this._originNames = [e];
	}
	SetInitialOriginNames(e) {
		this._originNames = e == null ? null : e.slice();
	}
	get maxItem() {
		let e = {
			Key: P.Null,
			Value: 0
		};
		for (let [t, n] of this) {
			let r = P.fromSerializedKey(t);
			(e.Key.isNull || n > e.Value) && (e = {
				Key: r,
				Value: n
			});
		}
		return e;
	}
	get minItem() {
		let e = {
			Key: P.Null,
			Value: 0
		};
		for (let [t, n] of this) {
			let r = P.fromSerializedKey(t);
			(e.Key.isNull || n < e.Value) && (e = {
				Key: r,
				Value: n
			});
		}
		return e;
	}
	get inverse() {
		let t = new e();
		if (this.origins != null) for (let e of this.origins) for (let [n, r] of e.items) {
			let e = P.fromSerializedKey(n);
			this.ContainsKey(e) || t.Add(e, r);
		}
		return t;
	}
	get all() {
		let t = new e();
		if (this.origins != null) for (let e of this.origins) for (let [n, r] of e.items) {
			let e = P.fromSerializedKey(n);
			t.set(e.serialized(), r);
		}
		return t;
	}
	Union(t) {
		let n = new e(this);
		for (let [e, r] of t) n.set(e, r);
		return n;
	}
	Intersect(t) {
		let n = new e();
		for (let [e, r] of this) t.has(e) && n.set(e, r);
		return n;
	}
	HasIntersection(e) {
		for (let [t] of this) if (e.has(t)) return !0;
		return !1;
	}
	Without(t) {
		let n = new e(this);
		for (let [e] of t) n.delete(e);
		return n;
	}
	Contains(e) {
		if (typeof e == "string") return this.ContainsItemNamed(e);
		let t = e;
		if (t.size == 0 || this.size == 0) return !1;
		for (let [e] of t) if (!this.has(e)) return !1;
		return !0;
	}
	GreaterThan(e) {
		return this.Count != 0 && (e.Count == 0 || this.minItem.Value > e.maxItem.Value);
	}
	GreaterThanOrEquals(e) {
		return this.Count != 0 && (e.Count == 0 || this.minItem.Value >= e.minItem.Value && this.maxItem.Value >= e.maxItem.Value);
	}
	LessThan(e) {
		return e.Count != 0 && (this.Count == 0 || this.maxItem.Value < e.minItem.Value);
	}
	LessThanOrEquals(e) {
		return e.Count != 0 && (this.Count == 0 || this.maxItem.Value <= e.maxItem.Value && this.minItem.Value <= e.minItem.Value);
	}
	MaxAsList() {
		return this.Count > 0 ? new e(this.maxItem) : new e();
	}
	MinAsList() {
		return this.Count > 0 ? new e(this.minItem) : new e();
	}
	ListWithSubRange(t, n) {
		if (this.Count == 0) return new e();
		let r = this.orderedItems, i = 0, a = 2 ** 53 - 1;
		Number.isInteger(t) ? i = t : t instanceof e && t.Count > 0 && (i = t.minItem.Value), Number.isInteger(n) ? a = n : n instanceof e && n.Count > 0 && (a = n.maxItem.Value);
		let o = new e();
		o.SetInitialOriginNames(this.originNames);
		for (let e of r) e.Value >= i && e.Value <= a && o.Add(e.Key, e.Value);
		return o;
	}
	Equals(t) {
		if (t instanceof e == 0 || t.Count != this.Count) return !1;
		for (let [e] of this) if (!t.has(e)) return !1;
		return !0;
	}
	get orderedItems() {
		let e = [];
		for (let [t, n] of this) {
			let r = P.fromSerializedKey(t);
			e.push({
				Key: r,
				Value: n
			});
		}
		return e.sort(((e, t) => e.Key.originName === null ? j("x.Key.originName") : t.Key.originName === null ? j("y.Key.originName") : e.Value == t.Value ? e.Key.originName.localeCompare(t.Key.originName) : e.Value < t.Value ? -1 : +(e.Value > t.Value))), e;
	}
	get singleItem() {
		for (let e of this.orderedItems) return e.Key;
		return null;
	}
	toString() {
		let e = this.orderedItems, t = new N();
		for (let n = 0; n < e.length; n++) {
			n > 0 && t.Append(", ");
			let r = e[n].Key;
			if (r.itemName === null) return j("item.itemName");
			t.Append(r.itemName);
		}
		return t.toString();
	}
	valueOf() {
		return NaN;
	}
}, I = class extends Error {
	constructor(e) {
		super(e), this.useEndLineNumber = !1, this.message = e, this.name = "StoryException";
	}
};
function L(e, t, n) {
	if (e === null) return {
		result: n,
		exists: !1
	};
	let r = e.get(t);
	return r === void 0 ? {
		result: n,
		exists: !1
	} : {
		result: r,
		exists: !0
	};
}
var ce = class e extends M {
	static Create(e, t) {
		if (t) {
			if (t === T.Int && Number.isInteger(Number(e))) return new B(Number(e));
			if (t === T.Float && !isNaN(e)) return new V(Number(e));
		}
		return typeof e == "boolean" ? new z(!!e) : typeof e == "string" ? new H(String(e)) : Number.isInteger(Number(e)) ? new B(Number(e)) : isNaN(e) ? e instanceof C ? new U(O(e, C)) : e instanceof F ? new G(O(e, F)) : null : new V(Number(e));
	}
	Copy() {
		return O(e.Create(this.valueObject), M);
	}
	BadCastException(e) {
		return new I("Can't cast " + this.valueObject + " from " + this.valueType + " to " + e);
	}
}, R = class extends ce {
	constructor(e) {
		super(), this.value = e;
	}
	get valueObject() {
		return this.value;
	}
	toString() {
		return this.value === null ? j("Value.value") : this.value.toString();
	}
}, z = class extends R {
	constructor(e) {
		super(e || !1);
	}
	get isTruthy() {
		return !!this.value;
	}
	get valueType() {
		return T.Bool;
	}
	Cast(e) {
		if (this.value === null) return j("Value.value");
		if (e == this.valueType) return this;
		if (e == T.Int) return new B(+!!this.value);
		if (e == T.Float) return new V(+!!this.value);
		if (e == T.String) return new H(this.value ? "true" : "false");
		throw this.BadCastException(e);
	}
	toString() {
		return this.value ? "true" : "false";
	}
}, B = class extends R {
	constructor(e) {
		super(e || 0);
	}
	get isTruthy() {
		return this.value != 0;
	}
	get valueType() {
		return T.Int;
	}
	Cast(e) {
		if (this.value === null) return j("Value.value");
		if (e == this.valueType) return this;
		if (e == T.Bool) return new z(this.value !== 0);
		if (e == T.Float) return new V(this.value);
		if (e == T.String) return new H("" + this.value);
		throw this.BadCastException(e);
	}
}, V = class extends R {
	constructor(e) {
		super(e || 0);
	}
	get isTruthy() {
		return this.value != 0;
	}
	get valueType() {
		return T.Float;
	}
	Cast(e) {
		if (this.value === null) return j("Value.value");
		if (e == this.valueType) return this;
		if (e == T.Bool) return new z(this.value !== 0);
		if (e == T.Int) return new B(this.value);
		if (e == T.String) return new H("" + this.value);
		throw this.BadCastException(e);
	}
}, H = class extends R {
	constructor(e) {
		if (super(e || ""), this._isNewline = this.value == "\n", this._isInlineWhitespace = !0, this.value === null) return j("Value.value");
		this.value.length > 0 && this.value.split("").every(((e) => e == " " || e == "	" || (this._isInlineWhitespace = !1, !1)));
	}
	get valueType() {
		return T.String;
	}
	get isTruthy() {
		return this.value === null ? j("Value.value") : this.value.length > 0;
	}
	get isNewline() {
		return this._isNewline;
	}
	get isInlineWhitespace() {
		return this._isInlineWhitespace;
	}
	get isNonWhitespace() {
		return !this.isNewline && !this.isInlineWhitespace;
	}
	Cast(e) {
		if (e == this.valueType) return this;
		if (e == T.Int) {
			let t = function(e) {
				let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0, n = parseInt(e);
				return Number.isNaN(n) ? {
					result: t,
					exists: !1
				} : {
					result: n,
					exists: !0
				};
			}(this.value);
			if (t.exists) return new B(t.result);
			throw this.BadCastException(e);
		}
		if (e == T.Float) {
			let t = function(e) {
				let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0, n = parseFloat(e);
				return Number.isNaN(n) ? {
					result: t,
					exists: !1
				} : {
					result: n,
					exists: !0
				};
			}(this.value);
			if (t.exists) return new V(t.result);
			throw this.BadCastException(e);
		}
		throw this.BadCastException(e);
	}
}, U = class extends R {
	constructor() {
		super(arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null);
	}
	get valueType() {
		return T.DivertTarget;
	}
	get targetPath() {
		return this.value === null ? j("Value.value") : this.value;
	}
	set targetPath(e) {
		this.value = e;
	}
	get isTruthy() {
		throw Error("Shouldn't be checking the truthiness of a divert target");
	}
	Cast(e) {
		if (e == this.valueType) return this;
		throw this.BadCastException(e);
	}
	toString() {
		return "DivertTargetValue(" + this.targetPath + ")";
	}
}, W = class e extends R {
	constructor(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1;
		super(e), this._contextIndex = t;
	}
	get contextIndex() {
		return this._contextIndex;
	}
	set contextIndex(e) {
		this._contextIndex = e;
	}
	get variableName() {
		return this.value === null ? j("Value.value") : this.value;
	}
	set variableName(e) {
		this.value = e;
	}
	get valueType() {
		return T.VariablePointer;
	}
	get isTruthy() {
		throw Error("Shouldn't be checking the truthiness of a variable pointer");
	}
	Cast(e) {
		if (e == this.valueType) return this;
		throw this.BadCastException(e);
	}
	toString() {
		return "VariablePointerValue(" + this.variableName + ")";
	}
	Copy() {
		return new e(this.variableName, this.contextIndex);
	}
}, G = class e extends R {
	get isTruthy() {
		return this.value === null ? j("this.value") : this.value.Count > 0;
	}
	get valueType() {
		return T.List;
	}
	Cast(e) {
		if (this.value === null) return j("Value.value");
		if (e == T.Int) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new B(0) : new B(e.Value);
		}
		if (e == T.Float) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new V(0) : new V(e.Value);
		}
		if (e == T.String) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new H("") : new H(e.Key.toString());
		}
		if (e == this.valueType) return this;
		throw this.BadCastException(e);
	}
	constructor(e, t) {
		super(null), e || t ? e instanceof F ? this.value = new F(e) : e instanceof P && typeof t == "number" && (this.value = new F({
			Key: e,
			Value: t
		})) : this.value = new F();
	}
	static RetainListOriginsForAssignment(t, n) {
		let r = D(t, e), i = D(n, e);
		return i && i.value === null ? j("newList.value") : r && r.value === null ? j("oldList.value") : void (r && i && i.value.Count == 0 && i.value.SetInitialOriginNames(r.value.originNames));
	}
};
{
	let e = T ||= {};
	e[e.Bool = -1] = "Bool", e[e.Int = 0] = "Int", e[e.Float = 1] = "Float", e[e.List = 2] = "List", e[e.String = 3] = "String", e[e.DivertTarget = 4] = "DivertTarget", e[e.VariablePointer = 5] = "VariablePointer";
}
var le = class e {
	constructor() {
		this.obj = null, this.approximate = !1;
	}
	get correctObj() {
		return this.approximate ? null : this.obj;
	}
	get container() {
		return this.obj instanceof K ? this.obj : null;
	}
	copy() {
		let t = new e();
		return t.obj = this.obj, t.approximate = this.approximate, t;
	}
}, K = class e extends M {
	constructor() {
		super(...arguments), this.name = null, this._content = [], this.namedContent = /* @__PURE__ */ new Map(), this.visitsShouldBeCounted = !1, this.turnIndexShouldBeCounted = !1, this.countingAtStartOnly = !1, this._pathToFirstLeafContent = null;
	}
	get hasValidName() {
		return this.name != null && this.name.length > 0;
	}
	get content() {
		return this._content;
	}
	set content(e) {
		this.AddContent(e);
	}
	get namedOnlyContent() {
		let e = /* @__PURE__ */ new Map();
		for (let [t, n] of this.namedContent) {
			let r = O(n, M);
			e.set(t, r);
		}
		for (let t of this.content) {
			let n = k(t);
			n != null && n.hasValidName && e.delete(n.name);
		}
		return e.size == 0 && (e = null), e;
	}
	set namedOnlyContent(e) {
		let t = this.namedOnlyContent;
		if (t != null) for (let [e] of t) this.namedContent.delete(e);
		if (e != null) for (let [, t] of e) {
			let e = k(t);
			e != null && this.AddToNamedContentOnly(e);
		}
	}
	get countFlags() {
		let t = 0;
		return this.visitsShouldBeCounted && (t |= e.CountFlags.Visits), this.turnIndexShouldBeCounted && (t |= e.CountFlags.Turns), this.countingAtStartOnly && (t |= e.CountFlags.CountStartOnly), t == e.CountFlags.CountStartOnly && (t = 0), t;
	}
	set countFlags(t) {
		let n = t;
		(n & e.CountFlags.Visits) > 0 && (this.visitsShouldBeCounted = !0), (n & e.CountFlags.Turns) > 0 && (this.turnIndexShouldBeCounted = !0), (n & e.CountFlags.CountStartOnly) > 0 && (this.countingAtStartOnly = !0);
	}
	get pathToFirstLeafContent() {
		return this._pathToFirstLeafContent ??= this.path.PathByAppendingPath(this.internalPathToFirstLeafContent), this._pathToFirstLeafContent;
	}
	get internalPathToFirstLeafContent() {
		let t = [], n = this;
		for (; n instanceof e;) n.content.length > 0 && (t.push(new C.Component(0)), n = n.content[0]);
		return new C(t);
	}
	AddContent(e) {
		if (e instanceof Array) {
			let t = e;
			for (let e of t) this.AddContent(e);
		} else {
			let t = e;
			if (this._content.push(t), t.parent) throw Error("content is already in " + t.parent);
			t.parent = this, this.TryAddNamedContent(t);
		}
	}
	TryAddNamedContent(e) {
		let t = k(e);
		t != null && t.hasValidName && this.AddToNamedContentOnly(t);
	}
	AddToNamedContentOnly(e) {
		if (w.AssertType(e, M, "Can only add Runtime.Objects to a Runtime.Container"), O(e, M).parent = this, e.name === null) return j("namedContentObj.name");
		this.namedContent.set(e.name, e);
	}
	ContentAtPath(t) {
		let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0, r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : -1;
		r == -1 && (r = t.length);
		let i = new le();
		i.approximate = !1;
		let a = this, o = this;
		for (let s = n; s < r; ++s) {
			let n = t.GetComponent(s);
			if (a == null) {
				i.approximate = !0;
				break;
			}
			let c = a.ContentWithPathComponent(n);
			if (c == null) {
				i.approximate = !0;
				break;
			}
			let l = D(c, e);
			if (s < r - 1 && l == null) {
				i.approximate = !0;
				break;
			}
			o = c, a = l;
		}
		return i.obj = o, i;
	}
	InsertContent(e, t) {
		if (this.content.splice(t, 0, e), e.parent) throw Error("content is already in " + e.parent);
		e.parent = this, this.TryAddNamedContent(e);
	}
	AddContentsOfContainer(e) {
		this.content.push(...e.content);
		for (let t of e.content) t.parent = this, this.TryAddNamedContent(t);
	}
	ContentWithPathComponent(e) {
		if (e.isIndex) return e.index >= 0 && e.index < this.content.length ? this.content[e.index] : null;
		if (e.isParent) return this.parent;
		{
			if (e.name === null) return j("component.name");
			let t = L(this.namedContent, e.name, null);
			return t.exists ? O(t.result, M) : null;
		}
	}
	BuildStringOfHierarchy() {
		let t;
		if (arguments.length == 0) return t = new N(), this.BuildStringOfHierarchy(t, 0, null), t.toString();
		t = arguments[0];
		let n = arguments[1], r = arguments[2];
		function i() {
			for (let e = 0; e < 4 * n; ++e) t.Append(" ");
		}
		i(), t.Append("["), this.hasValidName && t.AppendFormat(" ({0})", this.name), this == r && t.Append("  <---"), t.AppendLine(), n++;
		for (let a = 0; a < this.content.length; ++a) {
			let o = this.content[a];
			o instanceof e ? o.BuildStringOfHierarchy(t, n, r) : (i(), o instanceof H ? (t.Append("\""), t.Append(o.toString().replace("\n", "\\n")), t.Append("\"")) : t.Append(o.toString())), a != this.content.length - 1 && t.Append(","), o instanceof e || o != r || t.Append("  <---"), t.AppendLine();
		}
		let a = /* @__PURE__ */ new Map();
		for (let [e, t] of this.namedContent) this.content.indexOf(O(t, M)) >= 0 || a.set(e, t);
		if (a.size > 0) {
			i(), t.AppendLine("-- named: --");
			for (let [, i] of a) w.AssertType(i, e, "Can only print out named Containers"), i.BuildStringOfHierarchy(t, n, r), t.AppendLine();
		}
		n--, i(), t.Append("]");
	}
};
(function(e) {
	var t;
	(t = e.CountFlags ||= {})[t.Start = 0] = "Start", t[t.Visits = 1] = "Visits", t[t.Turns = 2] = "Turns", t[t.CountStartOnly = 4] = "CountStartOnly";
})(K ||= {});
var ue = class extends M {
	toString() {
		return "Glue";
	}
}, q = class e extends M {
	get commandType() {
		return this._commandType;
	}
	constructor() {
		let t = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : e.CommandType.NotSet;
		super(), this._commandType = t;
	}
	Copy() {
		return new e(this.commandType);
	}
	static EvalStart() {
		return new e(e.CommandType.EvalStart);
	}
	static EvalOutput() {
		return new e(e.CommandType.EvalOutput);
	}
	static EvalEnd() {
		return new e(e.CommandType.EvalEnd);
	}
	static Duplicate() {
		return new e(e.CommandType.Duplicate);
	}
	static PopEvaluatedValue() {
		return new e(e.CommandType.PopEvaluatedValue);
	}
	static PopFunction() {
		return new e(e.CommandType.PopFunction);
	}
	static PopTunnel() {
		return new e(e.CommandType.PopTunnel);
	}
	static BeginString() {
		return new e(e.CommandType.BeginString);
	}
	static EndString() {
		return new e(e.CommandType.EndString);
	}
	static NoOp() {
		return new e(e.CommandType.NoOp);
	}
	static ChoiceCount() {
		return new e(e.CommandType.ChoiceCount);
	}
	static Turns() {
		return new e(e.CommandType.Turns);
	}
	static TurnsSince() {
		return new e(e.CommandType.TurnsSince);
	}
	static ReadCount() {
		return new e(e.CommandType.ReadCount);
	}
	static Random() {
		return new e(e.CommandType.Random);
	}
	static SeedRandom() {
		return new e(e.CommandType.SeedRandom);
	}
	static VisitIndex() {
		return new e(e.CommandType.VisitIndex);
	}
	static SequenceShuffleIndex() {
		return new e(e.CommandType.SequenceShuffleIndex);
	}
	static StartThread() {
		return new e(e.CommandType.StartThread);
	}
	static Done() {
		return new e(e.CommandType.Done);
	}
	static End() {
		return new e(e.CommandType.End);
	}
	static ListFromInt() {
		return new e(e.CommandType.ListFromInt);
	}
	static ListRange() {
		return new e(e.CommandType.ListRange);
	}
	static ListRandom() {
		return new e(e.CommandType.ListRandom);
	}
	static BeginTag() {
		return new e(e.CommandType.BeginTag);
	}
	static EndTag() {
		return new e(e.CommandType.EndTag);
	}
	toString() {
		return "ControlCommand " + this.commandType.toString();
	}
};
(function(e) {
	var t;
	(t = e.CommandType ||= {})[t.NotSet = -1] = "NotSet", t[t.EvalStart = 0] = "EvalStart", t[t.EvalOutput = 1] = "EvalOutput", t[t.EvalEnd = 2] = "EvalEnd", t[t.Duplicate = 3] = "Duplicate", t[t.PopEvaluatedValue = 4] = "PopEvaluatedValue", t[t.PopFunction = 5] = "PopFunction", t[t.PopTunnel = 6] = "PopTunnel", t[t.BeginString = 7] = "BeginString", t[t.EndString = 8] = "EndString", t[t.NoOp = 9] = "NoOp", t[t.ChoiceCount = 10] = "ChoiceCount", t[t.Turns = 11] = "Turns", t[t.TurnsSince = 12] = "TurnsSince", t[t.ReadCount = 13] = "ReadCount", t[t.Random = 14] = "Random", t[t.SeedRandom = 15] = "SeedRandom", t[t.VisitIndex = 16] = "VisitIndex", t[t.SequenceShuffleIndex = 17] = "SequenceShuffleIndex", t[t.StartThread = 18] = "StartThread", t[t.Done = 19] = "Done", t[t.End = 20] = "End", t[t.ListFromInt = 21] = "ListFromInt", t[t.ListRange = 22] = "ListRange", t[t.ListRandom = 23] = "ListRandom", t[t.BeginTag = 24] = "BeginTag", t[t.EndTag = 25] = "EndTag", t[t.TOTAL_VALUES = 26] = "TOTAL_VALUES";
})(q ||= {}), function(e) {
	e[e.Tunnel = 0] = "Tunnel", e[e.Function = 1] = "Function", e[e.FunctionEvaluationFromGame = 2] = "FunctionEvaluationFromGame";
}(E ||= {});
var J = class e {
	constructor() {
		this.container = null, this.index = -1, arguments.length === 2 && (this.container = arguments[0], this.index = arguments[1]);
	}
	Resolve() {
		return this.index < 0 ? this.container : this.container == null ? null : this.container.content.length == 0 ? this.container : this.index >= this.container.content.length ? null : this.container.content[this.index];
	}
	get isNull() {
		return this.container == null;
	}
	get path() {
		return this.isNull ? null : this.index >= 0 ? this.container.path.PathByAppendingComponent(new C.Component(this.index)) : this.container.path;
	}
	toString() {
		return this.container ? "Ink Pointer -> " + this.container.path.toString() + " -- index " + this.index : "Ink Pointer (null)";
	}
	copy() {
		return new e(this.container, this.index);
	}
	static StartOf(t) {
		return new e(t, 0);
	}
	static get Null() {
		return new e(null, -1);
	}
}, de = class e extends M {
	get targetPath() {
		if (this._targetPath != null && this._targetPath.isRelative) {
			let e = this.targetPointer.Resolve();
			e && (this._targetPath = e.path);
		}
		return this._targetPath;
	}
	set targetPath(e) {
		this._targetPath = e, this._targetPointer = J.Null;
	}
	get targetPointer() {
		if (this._targetPointer.isNull) {
			let e = this.ResolvePath(this._targetPath).obj;
			if (this._targetPath === null) return j("this._targetPath");
			if (this._targetPath.lastComponent === null) return j("this._targetPath.lastComponent");
			if (this._targetPath.lastComponent.isIndex) {
				if (e === null) return j("targetObj");
				this._targetPointer.container = e.parent instanceof K ? e.parent : null, this._targetPointer.index = this._targetPath.lastComponent.index;
			} else this._targetPointer = J.StartOf(e instanceof K ? e : null);
		}
		return this._targetPointer.copy();
	}
	get targetPathString() {
		return this.targetPath == null ? null : this.CompactPathString(this.targetPath);
	}
	set targetPathString(e) {
		this.targetPath = e == null ? null : new C(e);
	}
	get hasVariableTarget() {
		return this.variableDivertName != null;
	}
	constructor(e) {
		super(), this._targetPath = null, this._targetPointer = J.Null, this.variableDivertName = null, this.pushesToStack = !1, this.stackPushType = 0, this.isExternal = !1, this.externalArgs = 0, this.isConditional = !1, this.pushesToStack = !1, e !== void 0 && (this.pushesToStack = !0, this.stackPushType = e);
	}
	Equals(t) {
		let n = t;
		return n instanceof e && this.hasVariableTarget == n.hasVariableTarget && (this.hasVariableTarget ? this.variableDivertName == n.variableDivertName : this.targetPath === null ? j("this.targetPath") : this.targetPath.Equals(n.targetPath));
	}
	toString() {
		if (this.hasVariableTarget) return "Divert(variable: " + this.variableDivertName + ")";
		if (this.targetPath == null) return "Divert(null)";
		{
			let e = new N(), t = this.targetPath.toString();
			return e.Append("Divert"), this.isConditional && e.Append("?"), this.pushesToStack && (this.stackPushType == E.Function ? e.Append(" function") : e.Append(" tunnel")), e.Append(" -> "), e.Append(this.targetPathString), e.Append(" ("), e.Append(t), e.Append(")"), e.toString();
		}
	}
}, et = class extends M {
	constructor() {
		let e = !(arguments.length > 0 && arguments[0] !== void 0) || arguments[0];
		super(), this._pathOnChoice = null, this.hasCondition = !1, this.hasStartContent = !1, this.hasChoiceOnlyContent = !1, this.isInvisibleDefault = !1, this.onceOnly = !0, this.onceOnly = e;
	}
	get pathOnChoice() {
		if (this._pathOnChoice != null && this._pathOnChoice.isRelative) {
			let e = this.choiceTarget;
			e && (this._pathOnChoice = e.path);
		}
		return this._pathOnChoice;
	}
	set pathOnChoice(e) {
		this._pathOnChoice = e;
	}
	get choiceTarget() {
		return this._pathOnChoice === null ? j("ChoicePoint._pathOnChoice") : this.ResolvePath(this._pathOnChoice).container;
	}
	get pathStringOnChoice() {
		return this.pathOnChoice === null ? j("ChoicePoint.pathOnChoice") : this.CompactPathString(this.pathOnChoice);
	}
	set pathStringOnChoice(e) {
		this.pathOnChoice = new C(e);
	}
	get flags() {
		let e = 0;
		return this.hasCondition && (e |= 1), this.hasStartContent && (e |= 2), this.hasChoiceOnlyContent && (e |= 4), this.isInvisibleDefault && (e |= 8), this.onceOnly && (e |= 16), e;
	}
	set flags(e) {
		this.hasCondition = (1 & e) > 0, this.hasStartContent = (2 & e) > 0, this.hasChoiceOnlyContent = (4 & e) > 0, this.isInvisibleDefault = (8 & e) > 0, this.onceOnly = (16 & e) > 0;
	}
	toString() {
		return this.pathOnChoice === null ? j("ChoicePoint.pathOnChoice") : "Choice: -> " + this.pathOnChoice.toString();
	}
}, tt = class extends M {
	get containerForCount() {
		return this.pathForCount === null ? null : this.ResolvePath(this.pathForCount).container;
	}
	get pathStringForCount() {
		return this.pathForCount === null ? null : this.CompactPathString(this.pathForCount);
	}
	set pathStringForCount(e) {
		this.pathForCount = e === null ? null : new C(e);
	}
	constructor() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		super(), this.pathForCount = null, this.name = e;
	}
	toString() {
		return this.name == null ? "read_count(" + this.pathStringForCount + ")" : "var(" + this.name + ")";
	}
}, nt = class extends M {
	constructor(e, t) {
		super(), this.variableName = e || null, this.isNewDeclaration = !!t, this.isGlobal = !1;
	}
	toString() {
		return "VarAssign to " + this.variableName;
	}
}, Y = class extends M {
	toString() {
		return "Void";
	}
}, X = class e extends M {
	static CallWithName(t) {
		return new e(t);
	}
	static CallExistsWithName(e) {
		return this.GenerateNativeFunctionsIfNecessary(), this._nativeFunctions.get(e);
	}
	get name() {
		return this._name === null ? j("NativeFunctionCall._name") : this._name;
	}
	set name(t) {
		this._name = t, this._isPrototype || (e._nativeFunctions === null ? j("NativeFunctionCall._nativeFunctions") : this._prototype = e._nativeFunctions.get(this._name) || null);
	}
	get numberOfParameters() {
		return this._prototype ? this._prototype.numberOfParameters : this._numberOfParameters;
	}
	set numberOfParameters(e) {
		this._numberOfParameters = e;
	}
	Call(e) {
		if (this._prototype) return this._prototype.Call(e);
		if (this.numberOfParameters != e.length) throw Error("Unexpected number of parameters");
		let t = !1;
		for (let n of e) {
			if (n instanceof Y) throw new I("Attempting to perform " + this.name + " on a void value. Did you forget to \"return\" a value from a function you called here?");
			n instanceof G && (t = !0);
		}
		if (e.length == 2 && t) return this.CallBinaryListOperation(e);
		let n = this.CoerceValuesToSingleType(e), r = n[0].valueType;
		return r == T.Int || r == T.Float || r == T.String || r == T.DivertTarget || r == T.List ? this.CallType(n) : null;
	}
	CallType(t) {
		let n = O(t[0], R), r = n.valueType, i = n, a = t.length;
		if (a == 2 || a == 1) {
			if (this._operationFuncs === null) return j("NativeFunctionCall._operationFuncs");
			let o = this._operationFuncs.get(r);
			if (!o) {
				let e = T[r];
				throw new I("Cannot perform operation " + this.name + " on " + e);
			}
			if (a == 2) {
				let e = O(t[1], R), n = o;
				if (i.value === null || e.value === null) return j("NativeFunctionCall.Call BinaryOp values");
				let r = n(i.value, e.value);
				return R.Create(r);
			}
			{
				let t = o;
				if (i.value === null) return j("NativeFunctionCall.Call UnaryOp value");
				let r = t(i.value);
				return this.name === e.Int ? R.Create(r, T.Int) : this.name === e.Float ? R.Create(r, T.Float) : R.Create(r, n.valueType);
			}
		}
		throw Error("Unexpected number of parameters to NativeFunctionCall: " + t.length);
	}
	CallBinaryListOperation(e) {
		if ((this.name == "+" || this.name == "-") && e[0] instanceof G && e[1] instanceof B) return this.CallListIncrementOperation(e);
		let t = O(e[0], R), n = O(e[1], R);
		if (!(this.name != "&&" && this.name != "||" || t.valueType == T.List && n.valueType == T.List)) {
			if (this._operationFuncs === null) return j("NativeFunctionCall._operationFuncs");
			let e = this._operationFuncs.get(T.Int);
			return e === null ? j("NativeFunctionCall.CallBinaryListOperation op") : new z(function(e) {
				if (typeof e == "boolean") return e;
				throw Error(`${e} is not a boolean`);
			}(e(+!!t.isTruthy, +!!n.isTruthy)));
		}
		if (t.valueType == T.List && n.valueType == T.List) return this.CallType([t, n]);
		throw new I("Can not call use " + this.name + " operation on " + T[t.valueType] + " and " + T[n.valueType]);
	}
	CallListIncrementOperation(e) {
		let t = O(e[0], G), n = O(e[1], B), r = new F();
		if (t.value === null) return j("NativeFunctionCall.CallListIncrementOperation listVal.value");
		for (let [e, i] of t.value) {
			let a = P.fromSerializedKey(e);
			if (this._operationFuncs === null) return j("NativeFunctionCall._operationFuncs");
			let o = this._operationFuncs.get(T.Int);
			if (n.value === null) return j("NativeFunctionCall.CallListIncrementOperation intVal.value");
			let s = o(i, n.value), c = null;
			if (t.value.origins === null) return j("NativeFunctionCall.CallListIncrementOperation listVal.value.origins");
			for (let e of t.value.origins) if (e.name == a.originName) {
				c = e;
				break;
			}
			if (c != null) {
				let e = c.TryGetItemWithValue(s, P.Null);
				e.exists && r.Add(e.result, s);
			}
		}
		return new G(r);
	}
	CoerceValuesToSingleType(e) {
		let t = T.Int, n = null;
		for (let r of e) {
			let e = O(r, R);
			e.valueType > t && (t = e.valueType), e.valueType == T.List && (n = D(e, G));
		}
		let r = [];
		if (T[t] == T[T.List]) for (let t of e) {
			let e = O(t, R);
			if (e.valueType == T.List) r.push(e);
			else {
				if (e.valueType != T.Int) throw new I("Cannot mix Lists and " + T[e.valueType] + " values in this operation");
				{
					let t = parseInt(e.valueObject);
					if ((n = O(n, G)).value === null) return j("NativeFunctionCall.CoerceValuesToSingleType specialCaseList.value");
					let i = n.value.originOfMaxItem;
					if (i === null) return j("NativeFunctionCall.CoerceValuesToSingleType list");
					let a = i.TryGetItemWithValue(t, P.Null);
					if (!a.exists) throw new I("Could not find List item with the value " + t + " in " + i.name);
					{
						let e = new G(a.result, t);
						r.push(e);
					}
				}
			}
		}
		else for (let n of e) {
			let e = O(n, R).Cast(t);
			r.push(e);
		}
		return r;
	}
	constructor() {
		if (super(), this._name = null, this._numberOfParameters = 0, this._prototype = null, this._isPrototype = !1, this._operationFuncs = null, arguments.length === 0) e.GenerateNativeFunctionsIfNecessary();
		else if (arguments.length === 1) {
			let t = arguments[0];
			e.GenerateNativeFunctionsIfNecessary(), this.name = t;
		} else if (arguments.length === 2) {
			let e = arguments[0], t = arguments[1];
			this._isPrototype = !0, this.name = e, this.numberOfParameters = t;
		}
	}
	static Identity(e) {
		return e;
	}
	static GenerateNativeFunctionsIfNecessary() {
		this._nativeFunctions ?? (this._nativeFunctions = /* @__PURE__ */ new Map(), this.AddIntBinaryOp(this.Add, ((e, t) => e + t)), this.AddIntBinaryOp(this.Subtract, ((e, t) => e - t)), this.AddIntBinaryOp(this.Multiply, ((e, t) => e * t)), this.AddIntBinaryOp(this.Divide, ((e, t) => Math.floor(e / t))), this.AddIntBinaryOp(this.Mod, ((e, t) => e % t)), this.AddIntUnaryOp(this.Negate, ((e) => -e)), this.AddIntBinaryOp(this.Equal, ((e, t) => e == t)), this.AddIntBinaryOp(this.Greater, ((e, t) => e > t)), this.AddIntBinaryOp(this.Less, ((e, t) => e < t)), this.AddIntBinaryOp(this.GreaterThanOrEquals, ((e, t) => e >= t)), this.AddIntBinaryOp(this.LessThanOrEquals, ((e, t) => e <= t)), this.AddIntBinaryOp(this.NotEquals, ((e, t) => e != t)), this.AddIntUnaryOp(this.Not, ((e) => e == 0)), this.AddIntBinaryOp(this.And, ((e, t) => e != 0 && t != 0)), this.AddIntBinaryOp(this.Or, ((e, t) => e != 0 || t != 0)), this.AddIntBinaryOp(this.Max, ((e, t) => Math.max(e, t))), this.AddIntBinaryOp(this.Min, ((e, t) => Math.min(e, t))), this.AddIntBinaryOp(this.Pow, ((e, t) => e ** +t)), this.AddIntUnaryOp(this.Floor, e.Identity), this.AddIntUnaryOp(this.Ceiling, e.Identity), this.AddIntUnaryOp(this.Int, e.Identity), this.AddIntUnaryOp(this.Float, ((e) => e)), this.AddFloatBinaryOp(this.Add, ((e, t) => e + t)), this.AddFloatBinaryOp(this.Subtract, ((e, t) => e - t)), this.AddFloatBinaryOp(this.Multiply, ((e, t) => e * t)), this.AddFloatBinaryOp(this.Divide, ((e, t) => e / t)), this.AddFloatBinaryOp(this.Mod, ((e, t) => e % t)), this.AddFloatUnaryOp(this.Negate, ((e) => -e)), this.AddFloatBinaryOp(this.Equal, ((e, t) => e == t)), this.AddFloatBinaryOp(this.Greater, ((e, t) => e > t)), this.AddFloatBinaryOp(this.Less, ((e, t) => e < t)), this.AddFloatBinaryOp(this.GreaterThanOrEquals, ((e, t) => e >= t)), this.AddFloatBinaryOp(this.LessThanOrEquals, ((e, t) => e <= t)), this.AddFloatBinaryOp(this.NotEquals, ((e, t) => e != t)), this.AddFloatUnaryOp(this.Not, ((e) => e == 0)), this.AddFloatBinaryOp(this.And, ((e, t) => e != 0 && t != 0)), this.AddFloatBinaryOp(this.Or, ((e, t) => e != 0 || t != 0)), this.AddFloatBinaryOp(this.Max, ((e, t) => Math.max(e, t))), this.AddFloatBinaryOp(this.Min, ((e, t) => Math.min(e, t))), this.AddFloatBinaryOp(this.Pow, ((e, t) => e ** +t)), this.AddFloatUnaryOp(this.Floor, ((e) => Math.floor(e))), this.AddFloatUnaryOp(this.Ceiling, ((e) => Math.ceil(e))), this.AddFloatUnaryOp(this.Int, ((e) => Math.floor(e))), this.AddFloatUnaryOp(this.Float, e.Identity), this.AddStringBinaryOp(this.Add, ((e, t) => e + t)), this.AddStringBinaryOp(this.Equal, ((e, t) => e === t)), this.AddStringBinaryOp(this.NotEquals, ((e, t) => e !== t)), this.AddStringBinaryOp(this.Has, ((e, t) => e.includes(t))), this.AddStringBinaryOp(this.Hasnt, ((e, t) => !e.includes(t))), this.AddListBinaryOp(this.Add, ((e, t) => e.Union(t))), this.AddListBinaryOp(this.Subtract, ((e, t) => e.Without(t))), this.AddListBinaryOp(this.Has, ((e, t) => e.Contains(t))), this.AddListBinaryOp(this.Hasnt, ((e, t) => !e.Contains(t))), this.AddListBinaryOp(this.Intersect, ((e, t) => e.Intersect(t))), this.AddListBinaryOp(this.Equal, ((e, t) => e.Equals(t))), this.AddListBinaryOp(this.Greater, ((e, t) => e.GreaterThan(t))), this.AddListBinaryOp(this.Less, ((e, t) => e.LessThan(t))), this.AddListBinaryOp(this.GreaterThanOrEquals, ((e, t) => e.GreaterThanOrEquals(t))), this.AddListBinaryOp(this.LessThanOrEquals, ((e, t) => e.LessThanOrEquals(t))), this.AddListBinaryOp(this.NotEquals, ((e, t) => !e.Equals(t))), this.AddListBinaryOp(this.And, ((e, t) => e.Count > 0 && t.Count > 0)), this.AddListBinaryOp(this.Or, ((e, t) => e.Count > 0 || t.Count > 0)), this.AddListUnaryOp(this.Not, ((e) => +(e.Count == 0))), this.AddListUnaryOp(this.Invert, ((e) => e.inverse)), this.AddListUnaryOp(this.All, ((e) => e.all)), this.AddListUnaryOp(this.ListMin, ((e) => e.MinAsList())), this.AddListUnaryOp(this.ListMax, ((e) => e.MaxAsList())), this.AddListUnaryOp(this.Count, ((e) => e.Count)), this.AddListUnaryOp(this.ValueOfList, ((e) => e.maxItem.Value)), this.AddOpToNativeFunc(this.Equal, 2, T.DivertTarget, (e, t) => e.Equals(t)), this.AddOpToNativeFunc(this.NotEquals, 2, T.DivertTarget, (e, t) => !e.Equals(t)));
	}
	AddOpFuncForType(e, t) {
		this._operationFuncs ??= /* @__PURE__ */ new Map(), this._operationFuncs.set(e, t);
	}
	static AddOpToNativeFunc(t, n, r, i) {
		if (this._nativeFunctions === null) return j("NativeFunctionCall._nativeFunctions");
		let a = this._nativeFunctions.get(t);
		a || (a = new e(t, n), this._nativeFunctions.set(t, a)), a.AddOpFuncForType(r, i);
	}
	static AddIntBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, T.Int, t);
	}
	static AddIntUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, T.Int, t);
	}
	static AddFloatBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, T.Float, t);
	}
	static AddFloatUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, T.Float, t);
	}
	static AddStringBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, T.String, t);
	}
	static AddListBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, T.List, t);
	}
	static AddListUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, T.List, t);
	}
	toString() {
		return "Native \"" + this.name + "\"";
	}
};
X.Add = "+", X.Subtract = "-", X.Divide = "/", X.Multiply = "*", X.Mod = "%", X.Negate = "_", X.Equal = "==", X.Greater = ">", X.Less = "<", X.GreaterThanOrEquals = ">=", X.LessThanOrEquals = "<=", X.NotEquals = "!=", X.Not = "!", X.And = "&&", X.Or = "||", X.Min = "MIN", X.Max = "MAX", X.Pow = "POW", X.Floor = "FLOOR", X.Ceiling = "CEILING", X.Int = "INT", X.Float = "FLOAT", X.Has = "?", X.Hasnt = "!?", X.Intersect = "^", X.ListMin = "LIST_MIN", X.ListMax = "LIST_MAX", X.All = "LIST_ALL", X.Count = "LIST_COUNT", X.ValueOfList = "LIST_VALUE", X.Invert = "LIST_INVERT", X._nativeFunctions = null;
var Z = class extends M {
	constructor(e) {
		super(), this.text = e.toString() || "";
	}
	toString() {
		return "# " + this.text;
	}
}, rt = class e extends M {
	constructor() {
		super(...arguments), this.text = "", this.index = 0, this.threadAtGeneration = null, this.sourcePath = "", this.targetPath = null, this.isInvisibleDefault = !1, this.tags = null, this.originalThreadIndex = 0;
	}
	get pathStringOnChoice() {
		return this.targetPath === null ? j("Choice.targetPath") : this.targetPath.toString();
	}
	set pathStringOnChoice(e) {
		this.targetPath = new C(e);
	}
	Clone() {
		let t = new e();
		return t.text = this.text, t.sourcePath = this.sourcePath, t.index = this.index, t.targetPath = this.targetPath, t.originalThreadIndex = this.originalThreadIndex, t.isInvisibleDefault = this.isInvisibleDefault, this.threadAtGeneration !== null && (t.threadAtGeneration = this.threadAtGeneration.Copy()), t;
	}
}, it = class {
	constructor(e, t) {
		this._name = e || "", this._items = null, this._itemNameToValues = t || /* @__PURE__ */ new Map();
	}
	get name() {
		return this._name;
	}
	get items() {
		if (this._items == null) {
			this._items = /* @__PURE__ */ new Map();
			for (let [e, t] of this._itemNameToValues) {
				let n = new P(this.name, e);
				this._items.set(n.serialized(), t);
			}
		}
		return this._items;
	}
	ValueForItem(e) {
		if (!e.itemName) return 0;
		let t = this._itemNameToValues.get(e.itemName);
		return t === void 0 ? 0 : t;
	}
	ContainsItem(e) {
		return !!e.itemName && e.originName == this.name && this._itemNameToValues.has(e.itemName);
	}
	ContainsItemWithName(e) {
		return this._itemNameToValues.has(e);
	}
	TryGetItemWithValue(e, t) {
		for (let [t, n] of this._itemNameToValues) if (n == e) return {
			result: new P(this.name, t),
			exists: !0
		};
		return {
			result: P.Null,
			exists: !1
		};
	}
	TryGetValueForItem(e, t) {
		if (!e.itemName) return {
			result: 0,
			exists: !1
		};
		let n = this._itemNameToValues.get(e.itemName);
		return n ? {
			result: n,
			exists: !0
		} : {
			result: 0,
			exists: !1
		};
	}
}, at = class {
	constructor(e) {
		this._lists = /* @__PURE__ */ new Map(), this._allUnambiguousListValueCache = /* @__PURE__ */ new Map();
		for (let t of e) {
			this._lists.set(t.name, t);
			for (let [e, n] of t.items) {
				let t = P.fromSerializedKey(e), r = new G(t, n);
				if (!t.itemName) throw Error("item.itemName is null or undefined.");
				this._allUnambiguousListValueCache.set(t.itemName, r), this._allUnambiguousListValueCache.set(t.fullName, r);
			}
		}
	}
	get lists() {
		let e = [];
		for (let [, t] of this._lists) e.push(t);
		return e;
	}
	TryListGetDefinition(e, t) {
		if (e === null) return {
			result: t,
			exists: !1
		};
		let n = this._lists.get(e);
		return n ? {
			result: n,
			exists: !0
		} : {
			result: t,
			exists: !1
		};
	}
	FindSingleItemListWithName(e) {
		if (e === null) return j("name");
		let t = this._allUnambiguousListValueCache.get(e);
		return t === void 0 ? null : t;
	}
}, Q = class e {
	static JArrayToRuntimeObjList(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1], n = e.length;
		t && n--;
		let r = [];
		for (let t = 0; t < n; t++) {
			let n = e[t], i = this.JTokenToRuntimeObject(n);
			if (i === null) return j("runtimeObj");
			r.push(i);
		}
		return r;
	}
	static WriteDictionaryRuntimeObjs(e, t) {
		e.WriteObjectStart();
		for (let [n, r] of t) e.WritePropertyStart(n), this.WriteRuntimeObject(e, r), e.WritePropertyEnd();
		e.WriteObjectEnd();
	}
	static WriteListRuntimeObjs(e, t) {
		e.WriteArrayStart();
		for (let n of t) this.WriteRuntimeObject(e, n);
		e.WriteArrayEnd();
	}
	static WriteIntDictionary(e, t) {
		e.WriteObjectStart();
		for (let [n, r] of t) e.WriteIntProperty(n, r);
		e.WriteObjectEnd();
	}
	static WriteRuntimeObject(t, n) {
		let r = D(n, K);
		if (r) return void this.WriteRuntimeContainer(t, r);
		let i = D(n, de);
		if (i) {
			let e, n = "->";
			i.isExternal ? n = "x()" : i.pushesToStack && (i.stackPushType == E.Function ? n = "f()" : i.stackPushType == E.Tunnel && (n = "->t->")), e = i.hasVariableTarget ? i.variableDivertName : i.targetPathString, t.WriteObjectStart(), t.WriteProperty(n, e), i.hasVariableTarget && t.WriteProperty("var", !0), i.isConditional && t.WriteProperty("c", !0), i.externalArgs > 0 && t.WriteIntProperty("exArgs", i.externalArgs), t.WriteObjectEnd();
			return;
		}
		let a = D(n, et);
		if (a) return t.WriteObjectStart(), t.WriteProperty("*", a.pathStringOnChoice), t.WriteIntProperty("flg", a.flags), void t.WriteObjectEnd();
		let o = D(n, z);
		if (o) return void t.WriteBool(o.value);
		let s = D(n, B);
		if (s) return void t.WriteInt(s.value);
		let c = D(n, V);
		if (c) return void t.WriteFloat(c.value);
		let l = D(n, H);
		if (l) return void (l.isNewline ? t.Write("\n", !1) : (t.WriteStringStart(), t.WriteStringInner("^"), t.WriteStringInner(l.value), t.WriteStringEnd()));
		let u = D(n, G);
		if (u) return void this.WriteInkList(t, u);
		let d = D(n, U);
		if (d) return t.WriteObjectStart(), d.value === null ? j("divTargetVal.value") : (t.WriteProperty("^->", d.value.componentsString), void t.WriteObjectEnd());
		let f = D(n, W);
		if (f) return t.WriteObjectStart(), t.WriteProperty("^var", f.value), t.WriteIntProperty("ci", f.contextIndex), void t.WriteObjectEnd();
		if (D(n, ue)) return void t.Write("<>");
		let p = D(n, q);
		if (p) return void t.Write(e._controlCommandNames[p.commandType]);
		let m = D(n, X);
		if (m) {
			let e = m.name;
			e == "^" && (e = "L^"), t.Write(e);
			return;
		}
		let h = D(n, tt);
		if (h) {
			t.WriteObjectStart();
			let e = h.pathStringForCount;
			e == null ? t.WriteProperty("VAR?", h.name) : t.WriteProperty("CNT?", e), t.WriteObjectEnd();
			return;
		}
		let g = D(n, nt);
		if (g) {
			t.WriteObjectStart();
			let e = g.isGlobal ? "VAR=" : "temp=";
			t.WriteProperty(e, g.variableName), g.isNewDeclaration || t.WriteProperty("re", !0), t.WriteObjectEnd();
			return;
		}
		if (D(n, Y)) return void t.Write("void");
		let _ = D(n, Z);
		if (_) return t.WriteObjectStart(), t.WriteProperty("#", _.text), void t.WriteObjectEnd();
		let v = D(n, rt);
		if (!v) throw Error("Failed to convert runtime object to Json token: " + n);
		this.WriteChoice(t, v);
	}
	static JObjectToDictionaryRuntimeObjs(e) {
		let t = /* @__PURE__ */ new Map();
		for (let n in e) if (e.hasOwnProperty(n)) {
			let r = this.JTokenToRuntimeObject(e[n]);
			if (r === null) return j("inkObject");
			t.set(n, r);
		}
		return t;
	}
	static JObjectToIntDictionary(e) {
		let t = /* @__PURE__ */ new Map();
		for (let n in e) e.hasOwnProperty(n) && t.set(n, parseInt(e[n]));
		return t;
	}
	static JTokenToRuntimeObject(t) {
		if (typeof t == "number" && !isNaN(t) || typeof t == "boolean") return R.Create(t);
		if (typeof t == "string") {
			let n = t.toString(), r = /^([0-9]+.[0-9]+f)$/.exec(n);
			if (r) return new V(parseFloat(r[0]));
			let i = n[0];
			if (i == "^") return new H(n.substring(1));
			if (i == "\n" && n.length == 1) return new H("\n");
			if (n == "<>") return new ue();
			for (let t = 0; t < e._controlCommandNames.length; ++t) if (n == e._controlCommandNames[t]) return new q(t);
			if (n == "L^" && (n = "^"), X.CallExistsWithName(n)) return X.CallWithName(n);
			if (n == "->->") return q.PopTunnel();
			if (n == "~ret") return q.PopFunction();
			if (n == "void") return new Y();
		}
		if (typeof t == "object" && !Array.isArray(t)) {
			let e, n = t;
			if (n["^->"]) return e = n["^->"], new U(new C(e.toString()));
			if (n["^var"]) {
				e = n["^var"];
				let t = new W(e.toString());
				return "ci" in n && (e = n.ci, t.contextIndex = parseInt(e)), t;
			}
			let r = !1, i = !1, a = E.Function, o = !1;
			if ((e = n["->"]) ? r = !0 : (e = n["f()"]) ? (r = !0, i = !0, a = E.Function) : (e = n["->t->"]) ? (r = !0, i = !0, a = E.Tunnel) : (e = n["x()"]) && (r = !0, o = !0, i = !1, a = E.Function), r) {
				let t = new de();
				t.pushesToStack = i, t.stackPushType = a, t.isExternal = o;
				let r = e.toString();
				return (e = n.var) ? t.variableDivertName = r : t.targetPathString = r, t.isConditional = !!n.c, o && (e = n.exArgs) && (t.externalArgs = parseInt(e)), t;
			}
			if (e = n["*"]) {
				let t = new et();
				return t.pathStringOnChoice = e.toString(), (e = n.flg) && (t.flags = parseInt(e)), t;
			}
			if (e = n["VAR?"]) return new tt(e.toString());
			if (e = n["CNT?"]) {
				let t = new tt();
				return t.pathStringForCount = e.toString(), t;
			}
			let s = !1, c = !1;
			if ((e = n["VAR="]) ? (s = !0, c = !0) : (e = n["temp="]) && (s = !0, c = !1), s) {
				let t = new nt(e.toString(), !n.re);
				return t.isGlobal = c, t;
			}
			if (n["#"] !== void 0) return e = n["#"], new Z(e.toString());
			if (e = n.list) {
				let t = e, r = new F();
				if (e = n.origins) {
					let t = e;
					r.SetInitialOriginNames(t);
				}
				for (let e in t) if (t.hasOwnProperty(e)) {
					let n = t[e], i = new P(e), a = parseInt(n);
					r.Add(i, a);
				}
				return new G(r);
			}
			if (n.originalChoicePath != null) return this.JObjectToChoice(n);
		}
		if (Array.isArray(t)) return this.JArrayToContainer(t);
		if (t == null) return null;
		throw Error("Failed to convert token to runtime object: " + this.toJson(t, ["parent"]));
	}
	static toJson(e, t, n) {
		return JSON.stringify(e, ((e, n) => t?.some(((t) => t === e)) ? void 0 : n), n);
	}
	static WriteRuntimeContainer(e, t) {
		let n = arguments.length > 2 && arguments[2] !== void 0 && arguments[2];
		if (e.WriteArrayStart(), t === null) return j("container");
		for (let n of t.content) this.WriteRuntimeObject(e, n);
		let r = t.namedOnlyContent, i = t.countFlags, a = t.name != null && !n, o = r != null || i > 0 || a;
		if (o && e.WriteObjectStart(), r != null) for (let [t, n] of r) {
			let r = t, i = D(n, K);
			e.WritePropertyStart(r), this.WriteRuntimeContainer(e, i, !0), e.WritePropertyEnd();
		}
		i > 0 && e.WriteIntProperty("#f", i), a && e.WriteProperty("#n", t.name), o ? e.WriteObjectEnd() : e.WriteNull(), e.WriteArrayEnd();
	}
	static JArrayToContainer(e) {
		let t = new K();
		t.content = this.JArrayToRuntimeObjList(e, !0);
		let n = e[e.length - 1];
		if (n != null) {
			let e = /* @__PURE__ */ new Map();
			for (let r in n) if (r == "#f") t.countFlags = parseInt(n[r]);
			else if (r == "#n") t.name = n[r].toString();
			else {
				let t = this.JTokenToRuntimeObject(n[r]), i = D(t, K);
				i && (i.name = r), e.set(r, t);
			}
			t.namedOnlyContent = e;
		}
		return t;
	}
	static JObjectToChoice(e) {
		let t = new rt();
		return t.text = e.text.toString(), t.index = parseInt(e.index), t.sourcePath = e.originalChoicePath.toString(), t.originalThreadIndex = parseInt(e.originalThreadIndex), t.pathStringOnChoice = e.targetPath.toString(), t.tags = this.JArrayToTags(e), t.isInvisibleDefault = !!e.isInvisibleDefault, t;
	}
	static JArrayToTags(e) {
		return e.tags ? e.tags : null;
	}
	static WriteChoice(e, t) {
		e.WriteObjectStart(), e.WriteProperty("text", t.text), e.WriteIntProperty("index", t.index), e.WriteProperty("originalChoicePath", t.sourcePath), e.WriteIntProperty("originalThreadIndex", t.originalThreadIndex), e.WriteProperty("targetPath", t.pathStringOnChoice), e.WriteProperty("isInvisibleDefault", t.isInvisibleDefault), this.WriteChoiceTags(e, t), e.WriteObjectEnd();
	}
	static WriteChoiceTags(e, t) {
		if (t.tags && t.tags.length > 0) {
			e.WritePropertyStart("tags"), e.WriteArrayStart();
			for (let n of t.tags) e.Write(n);
			e.WriteArrayEnd(), e.WritePropertyEnd();
		}
	}
	static WriteInkList(e, t) {
		let n = t.value;
		if (n === null) return j("rawList");
		e.WriteObjectStart(), e.WritePropertyStart("list"), e.WriteObjectStart();
		for (let [t, r] of n) {
			let n = P.fromSerializedKey(t), i = r;
			if (n.itemName === null) return j("item.itemName");
			e.WritePropertyNameStart(), e.WritePropertyNameInner(n.originName ? n.originName : "?"), e.WritePropertyNameInner("."), e.WritePropertyNameInner(n.itemName), e.WritePropertyNameEnd(), e.Write(i), e.WritePropertyEnd();
		}
		if (e.WriteObjectEnd(), e.WritePropertyEnd(), n.Count == 0 && n.originNames != null && n.originNames.length > 0) {
			e.WritePropertyStart("origins"), e.WriteArrayStart();
			for (let t of n.originNames) e.Write(t);
			e.WriteArrayEnd(), e.WritePropertyEnd();
		}
		e.WriteObjectEnd();
	}
	static ListDefinitionsToJToken(e) {
		let t = {};
		for (let n of e.lists) {
			let e = {};
			for (let [t, r] of n.items) {
				let n = P.fromSerializedKey(t);
				if (n.itemName === null) return j("item.itemName");
				e[n.itemName] = r;
			}
			t[n.name] = e;
		}
		return t;
	}
	static JTokenToListDefinitions(e) {
		let t = e, n = [];
		for (let e in t) if (t.hasOwnProperty(e)) {
			let r = e.toString(), i = t[e], a = /* @__PURE__ */ new Map();
			for (let n in i) if (t.hasOwnProperty(e)) {
				let e = i[n];
				a.set(n, parseInt(e));
			}
			let o = new it(r, a);
			n.push(o);
		}
		return new at(n);
	}
};
Q._controlCommandNames = (() => {
	let e = [];
	e[q.CommandType.EvalStart] = "ev", e[q.CommandType.EvalOutput] = "out", e[q.CommandType.EvalEnd] = "/ev", e[q.CommandType.Duplicate] = "du", e[q.CommandType.PopEvaluatedValue] = "pop", e[q.CommandType.PopFunction] = "~ret", e[q.CommandType.PopTunnel] = "->->", e[q.CommandType.BeginString] = "str", e[q.CommandType.EndString] = "/str", e[q.CommandType.NoOp] = "nop", e[q.CommandType.ChoiceCount] = "choiceCnt", e[q.CommandType.Turns] = "turn", e[q.CommandType.TurnsSince] = "turns", e[q.CommandType.ReadCount] = "readc", e[q.CommandType.Random] = "rnd", e[q.CommandType.SeedRandom] = "srnd", e[q.CommandType.VisitIndex] = "visit", e[q.CommandType.SequenceShuffleIndex] = "seq", e[q.CommandType.StartThread] = "thread", e[q.CommandType.Done] = "done", e[q.CommandType.End] = "end", e[q.CommandType.ListFromInt] = "listInt", e[q.CommandType.ListRange] = "range", e[q.CommandType.ListRandom] = "lrnd", e[q.CommandType.BeginTag] = "#", e[q.CommandType.EndTag] = "/#";
	for (let t = 0; t < q.CommandType.TOTAL_VALUES; ++t) if (e[t] == null) throw Error("Control command not accounted for in serialisation");
	return e;
})();
var ot = class e {
	get elements() {
		return this.callStack;
	}
	get depth() {
		return this.elements.length;
	}
	get currentElement() {
		let e = this._threads[this._threads.length - 1].callstack;
		return e[e.length - 1];
	}
	get currentElementIndex() {
		return this.callStack.length - 1;
	}
	get currentThread() {
		return this._threads[this._threads.length - 1];
	}
	set currentThread(e) {
		w.Assert(this._threads.length == 1, "Shouldn't be directly setting the current thread when we have a stack of them"), this._threads.length = 0, this._threads.push(e);
	}
	get canPop() {
		return this.callStack.length > 1;
	}
	constructor() {
		if (this._threadCounter = 0, this._startOfRoot = J.Null, arguments[0] instanceof nn) {
			let e = arguments[0];
			this._startOfRoot = J.StartOf(e.rootContentContainer), this.Reset();
		} else {
			let e = arguments[0];
			this._threads = [];
			for (let t of e._threads) this._threads.push(t.Copy());
			this._threadCounter = e._threadCounter, this._startOfRoot = e._startOfRoot.copy();
		}
	}
	Reset() {
		this._threads = [], this._threads.push(new e.Thread()), this._threads[0].callstack.push(new e.Element(E.Tunnel, this._startOfRoot));
	}
	SetJsonToken(t, n) {
		this._threads.length = 0;
		let r = t.threads;
		for (let t of r) {
			let r = t, i = new e.Thread(r, n);
			this._threads.push(i);
		}
		this._threadCounter = parseInt(t.threadCounter), this._startOfRoot = J.StartOf(n.rootContentContainer);
	}
	WriteJson(e) {
		e.WriteObject(((e) => {
			e.WritePropertyStart("threads"), e.WriteArrayStart();
			for (let t of this._threads) t.WriteJson(e);
			e.WriteArrayEnd(), e.WritePropertyEnd(), e.WritePropertyStart("threadCounter"), e.WriteInt(this._threadCounter), e.WritePropertyEnd();
		}));
	}
	PushThread() {
		let e = this.currentThread.Copy();
		this._threadCounter++, e.threadIndex = this._threadCounter, this._threads.push(e);
	}
	ForkThread() {
		let e = this.currentThread.Copy();
		return this._threadCounter++, e.threadIndex = this._threadCounter, e;
	}
	PopThread() {
		if (!this.canPopThread) throw Error("Can't pop thread");
		this._threads.splice(this._threads.indexOf(this.currentThread), 1);
	}
	get canPopThread() {
		return this._threads.length > 1 && !this.elementIsEvaluateFromGame;
	}
	get elementIsEvaluateFromGame() {
		return this.currentElement.type == E.FunctionEvaluationFromGame;
	}
	Push(t) {
		let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0, r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : 0, i = new e.Element(t, this.currentElement.currentPointer, !1);
		i.evaluationStackHeightWhenPushed = n, i.functionStartInOutputStream = r, this.callStack.push(i);
	}
	CanPop() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		return !!this.canPop && (e == null || this.currentElement.type == e);
	}
	Pop() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		if (!this.CanPop(e)) throw Error("Mismatched push/pop in Callstack");
		this.callStack.pop();
	}
	GetTemporaryVariableWithName(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1;
		t == -1 && (t = this.currentElementIndex + 1);
		let n = L(this.callStack[t - 1].temporaryVariables, e, null);
		return n.exists ? n.result : null;
	}
	SetTemporaryVariable(e, t, n) {
		let r = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : -1;
		r == -1 && (r = this.currentElementIndex + 1);
		let i = this.callStack[r - 1];
		if (!n && !i.temporaryVariables.get(e)) throw Error("Could not find temporary variable to set: " + e);
		let a = L(i.temporaryVariables, e, null);
		a.exists && G.RetainListOriginsForAssignment(a.result, t), i.temporaryVariables.set(e, t);
	}
	ContextForVariableNamed(e) {
		return this.currentElement.temporaryVariables.get(e) ? this.currentElementIndex + 1 : 0;
	}
	ThreadWithIndex(e) {
		let t = this._threads.filter(((t) => {
			if (t.threadIndex == e) return t;
		}));
		return t.length > 0 ? t[0] : null;
	}
	get callStack() {
		return this.currentThread.callstack;
	}
	get callStackTrace() {
		let e = new N();
		for (let t = 0; t < this._threads.length; t++) {
			let n = this._threads[t], r = t == this._threads.length - 1;
			e.AppendFormat("=== THREAD {0}/{1} {2}===\n", t + 1, this._threads.length, r ? "(current) " : "");
			for (let t = 0; t < n.callstack.length; t++) {
				n.callstack[t].type == E.Function ? e.Append("  [FUNCTION] ") : e.Append("  [TUNNEL] ");
				let r = n.callstack[t].currentPointer;
				if (!r.isNull) {
					if (e.Append("<SOMEWHERE IN "), r.container === null) return j("pointer.container");
					e.Append(r.container.path.toString()), e.AppendLine(">");
				}
			}
		}
		return e.toString();
	}
};
{
	let e = ot ||= {};
	class t {
		constructor(e, t) {
			let n = arguments.length > 2 && arguments[2] !== void 0 && arguments[2];
			this.evaluationStackHeightWhenPushed = 0, this.functionStartInOutputStream = 0, this.currentPointer = t.copy(), this.inExpressionEvaluation = n, this.temporaryVariables = /* @__PURE__ */ new Map(), this.type = e;
		}
		Copy() {
			let e = new t(this.type, this.currentPointer, this.inExpressionEvaluation);
			return e.temporaryVariables = new Map(this.temporaryVariables), e.evaluationStackHeightWhenPushed = this.evaluationStackHeightWhenPushed, e.functionStartInOutputStream = this.functionStartInOutputStream, e;
		}
	}
	e.Element = t;
	class n {
		constructor() {
			if (this.threadIndex = 0, this.previousPointer = J.Null, this.callstack = [], arguments[0] && arguments[1]) {
				let e = arguments[0], n = arguments[1];
				this.threadIndex = parseInt(e.threadIndex);
				let r = e.callstack;
				for (let e of r) {
					let r, i = e, a = parseInt(i.type), o = J.Null, s = i.cPath;
					if (s !== void 0) {
						r = s.toString();
						let e = n.ContentAtPath(new C(r));
						if (o.container = e.container, o.index = parseInt(i.idx), e.obj == null) throw Error("When loading state, internal story location couldn't be found: " + r + ". Has the story changed since this save data was created?");
						e.approximate && (o.container === null ? n.Warning("When loading state, exact internal story location couldn't be found: '" + r + "' and it may not be recoverable. Has the story changed since this save data was created?") : n.Warning("When loading state, exact internal story location couldn't be found: '" + r + "', so it was approximated to '" + o.container.path.toString() + "' to recover. Has the story changed since this save data was created?"));
					}
					let c = !!i.exp, l = new t(a, o, c), u = i.temp;
					u === void 0 ? l.temporaryVariables.clear() : l.temporaryVariables = Q.JObjectToDictionaryRuntimeObjs(u), this.callstack.push(l);
				}
				let i = e.previousContentObject;
				if (i !== void 0) {
					let e = new C(i.toString());
					this.previousPointer = n.PointerAtPath(e);
				}
			}
		}
		Copy() {
			let e = new n();
			e.threadIndex = this.threadIndex;
			for (let t of this.callstack) e.callstack.push(t.Copy());
			return e.previousPointer = this.previousPointer.copy(), e;
		}
		WriteJson(e) {
			e.WriteObjectStart(), e.WritePropertyStart("callstack"), e.WriteArrayStart();
			for (let t of this.callstack) {
				if (e.WriteObjectStart(), !t.currentPointer.isNull) {
					if (t.currentPointer.container === null) return j("el.currentPointer.container");
					e.WriteProperty("cPath", t.currentPointer.container.path.componentsString), e.WriteIntProperty("idx", t.currentPointer.index);
				}
				e.WriteProperty("exp", t.inExpressionEvaluation), e.WriteIntProperty("type", t.type), t.temporaryVariables.size > 0 && (e.WritePropertyStart("temp"), Q.WriteDictionaryRuntimeObjs(e, t.temporaryVariables), e.WritePropertyEnd()), e.WriteObjectEnd();
			}
			if (e.WriteArrayEnd(), e.WritePropertyEnd(), e.WriteIntProperty("threadIndex", this.threadIndex), !this.previousPointer.isNull) {
				let t = this.previousPointer.Resolve();
				if (t === null) return j("this.previousPointer.Resolve()");
				e.WriteProperty("previousContentObject", t.path.toString());
			}
			e.WriteObjectEnd();
		}
	}
	e.Thread = n;
}
var st = class e extends class {} {
	variableChangedEvent(e, t) {
		for (let n of this.variableChangedEventCallbacks) n(e, t);
	}
	StartVariableObservation() {
		this._batchObservingVariableChanges = !0, this._changedVariablesForBatchObs = /* @__PURE__ */ new Set();
	}
	CompleteVariableObservation() {
		this._batchObservingVariableChanges = !1;
		let e = /* @__PURE__ */ new Map();
		if (this._changedVariablesForBatchObs != null) for (let e of this._changedVariablesForBatchObs) {
			let t = this._globalVariables.get(e);
			this.variableChangedEvent(e, t);
		}
		if (this.patch != null) for (let t of this.patch.changedVariables) {
			let n = this.patch.TryGetGlobal(t, null);
			n.exists && e.set(t, n);
		}
		return this._changedVariablesForBatchObs = null, e;
	}
	NotifyObservers(e) {
		for (let [t, n] of e) this.variableChangedEvent(t, n);
	}
	get callStack() {
		return this._callStack;
	}
	set callStack(e) {
		this._callStack = e;
	}
	$(e, t) {
		if (t === void 0) {
			let t = null;
			return this.patch !== null && (t = this.patch.TryGetGlobal(e, null), t.exists) ? t.result.valueObject : ((t = this._globalVariables.get(e)) === void 0 && (t = this._defaultGlobalVariables.get(e)), t === void 0 ? null : t.valueObject);
		}
		{
			if (this._defaultGlobalVariables.get(e) === void 0) throw new I("Cannot assign to a variable (" + e + ") that hasn't been declared in the story");
			let n = R.Create(t);
			if (n == null) throw Error(t == null ? "Cannot pass null to VariableState" : "Invalid value passed to VariableState: " + t.toString());
			this.SetGlobal(e, n);
		}
	}
	constructor(e, t) {
		super(), this.variableChangedEventCallbacks = [], this.patch = null, this._defaultGlobalVariables = /* @__PURE__ */ new Map(), this._changedVariablesForBatchObs = /* @__PURE__ */ new Set(), this._batchObservingVariableChanges = !1, this._globalVariables = /* @__PURE__ */ new Map(), this._callStack = e, this._listDefsOrigin = t;
		try {
			return new Proxy(this, {
				get: (e, t) => t in e ? e[t] : e.$(t),
				set: (e, t, n) => (t in e ? e[t] = n : e.$(t, n), !0),
				ownKeys: (e) => [.../* @__PURE__ */ new Set([...e._defaultGlobalVariables.keys(), ...e._globalVariables.keys()])],
				getOwnPropertyDescriptor: (e, t) => ({
					enumerable: !0,
					configurable: !0,
					value: e.$(t)
				})
			});
		} catch {}
	}
	ApplyPatch() {
		if (this.patch === null) return j("this.patch");
		for (let [e, t] of this.patch.globals) this._globalVariables.set(e, t);
		if (this._changedVariablesForBatchObs !== null) for (let e of this.patch.changedVariables) this._changedVariablesForBatchObs.add(e);
		this.patch = null;
	}
	SetJsonToken(e) {
		this._globalVariables.clear();
		for (let [t, n] of this._defaultGlobalVariables) {
			let r = e[t];
			if (r !== void 0) {
				let e = Q.JTokenToRuntimeObject(r);
				if (e === null) return j("tokenInkObject");
				this._globalVariables.set(t, e);
			} else this._globalVariables.set(t, n);
		}
	}
	WriteJson(t) {
		t.WriteObjectStart();
		for (let [n, r] of this._globalVariables) {
			let i = n, a = r;
			if (e.dontSaveDefaultValues && this._defaultGlobalVariables.has(i)) {
				let e = this._defaultGlobalVariables.get(i);
				if (this.RuntimeObjectsEqual(a, e)) continue;
			}
			t.WritePropertyStart(i), Q.WriteRuntimeObject(t, a), t.WritePropertyEnd();
		}
		t.WriteObjectEnd();
	}
	RuntimeObjectsEqual(e, t) {
		if (e === null) return j("obj1");
		if (t === null) return j("obj2");
		if (e.constructor !== t.constructor) return !1;
		let n = D(e, z);
		if (n !== null) return n.value === O(t, z).value;
		let r = D(e, B);
		if (r !== null) return r.value === O(t, B).value;
		let i = D(e, V);
		if (i !== null) return i.value === O(t, V).value;
		let a = D(e, R), o = D(t, R);
		if (a !== null && o !== null) return ae(a.valueObject) && ae(o.valueObject) ? a.valueObject.Equals(o.valueObject) : a.valueObject === o.valueObject;
		throw Error("FastRoughDefinitelyEquals: Unsupported runtime object type: " + e.constructor.name);
	}
	GetVariableWithName(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1, n = this.GetRawVariableWithName(e, t), r = D(n, W);
		return r !== null && (n = this.ValueAtVariablePointer(r)), n;
	}
	TryGetDefaultVariableValue(e) {
		let t = L(this._defaultGlobalVariables, e, null);
		return t.exists ? t.result : null;
	}
	GlobalVariableExistsWithName(e) {
		return this._globalVariables.has(e) || this._defaultGlobalVariables !== null && this._defaultGlobalVariables.has(e);
	}
	GetRawVariableWithName(e, t) {
		if (t == 0 || t == -1) {
			let t = null;
			if (this.patch !== null && (t = this.patch.TryGetGlobal(e, null), t.exists) || (t = L(this._globalVariables, e, null), t.exists) || this._defaultGlobalVariables !== null && (t = L(this._defaultGlobalVariables, e, null), t.exists)) return t.result;
			if (this._listDefsOrigin === null) return j("VariablesState._listDefsOrigin");
			let n = this._listDefsOrigin.FindSingleItemListWithName(e);
			if (n) return n;
		}
		return this._callStack.GetTemporaryVariableWithName(e, t);
	}
	ValueAtVariablePointer(e) {
		return this.GetVariableWithName(e.variableName, e.contextIndex);
	}
	Assign(e, t) {
		let n = e.variableName;
		if (n === null) return j("name");
		let r = -1, i = !1;
		if (i = e.isNewDeclaration ? e.isGlobal : this.GlobalVariableExistsWithName(n), e.isNewDeclaration) {
			let e = D(t, W);
			e !== null && (t = this.ResolveVariablePointer(e));
		} else {
			let e = null;
			do
				(e = D(this.GetRawVariableWithName(n, r), W)) != null && (n = e.variableName, r = e.contextIndex, i = r == 0);
			while (e != null);
		}
		i ? this.SetGlobal(n, t) : this._callStack.SetTemporaryVariable(n, t, e.isNewDeclaration, r);
	}
	SnapshotDefaultGlobals() {
		this._defaultGlobalVariables = new Map(this._globalVariables);
	}
	RetainListOriginsForAssignment(e, t) {
		let n = O(e, G), r = O(t, G);
		n.value && r.value && r.value.Count == 0 && r.value.SetInitialOriginNames(n.value.originNames);
	}
	SetGlobal(e, t) {
		let n = null;
		if (this.patch === null && (n = L(this._globalVariables, e, null)), this.patch !== null && ((n = this.patch.TryGetGlobal(e, null)).exists || (n = L(this._globalVariables, e, null))), G.RetainListOriginsForAssignment(n.result, t), e === null) return j("variableName");
		if (this.patch === null ? this._globalVariables.set(e, t) : this.patch.SetGlobal(e, t), this.variableChangedEvent !== null && n !== null && t !== n.result) {
			if (this._batchObservingVariableChanges) {
				if (this._changedVariablesForBatchObs === null) return j("this._changedVariablesForBatchObs");
				this.patch === null ? this._changedVariablesForBatchObs !== null && this._changedVariablesForBatchObs.add(e) : this.patch.AddChangedVariable(e);
			} else this.variableChangedEvent(e, t);
		}
	}
	ResolveVariablePointer(e) {
		let t = e.contextIndex;
		return t == -1 && (t = this.GetContextIndexOfVariableNamed(e.variableName)), D(this.GetRawVariableWithName(e.variableName, t), W) ?? new W(e.variableName, t);
	}
	GetContextIndexOfVariableNamed(e) {
		return this.GlobalVariableExistsWithName(e) ? 0 : this._callStack.currentElementIndex;
	}
	ObserveVariableChange(e) {
		this.variableChangedEventCallbacks.push(e);
	}
};
st.dontSaveDefaultValues = !0;
var ct = class {
	constructor(e) {
		this.seed = e % 0x7fffffff, this.seed <= 0 && (this.seed += 0x7ffffffe);
	}
	next() {
		return this.seed = 48271 * this.seed % 0x7fffffff;
	}
	nextFloat() {
		return (this.next() - 1) / 0x7ffffffe;
	}
}, lt = class {
	get globals() {
		return this._globals;
	}
	get changedVariables() {
		return this._changedVariables;
	}
	get visitCounts() {
		return this._visitCounts;
	}
	get turnIndices() {
		return this._turnIndices;
	}
	constructor() {
		if (this._changedVariables = /* @__PURE__ */ new Set(), this._visitCounts = /* @__PURE__ */ new Map(), this._turnIndices = /* @__PURE__ */ new Map(), arguments.length === 1 && arguments[0] !== null) {
			let e = arguments[0];
			this._globals = new Map(e._globals), this._changedVariables = new Set(e._changedVariables), this._visitCounts = new Map(e._visitCounts), this._turnIndices = new Map(e._turnIndices);
		} else this._globals = /* @__PURE__ */ new Map(), this._changedVariables = /* @__PURE__ */ new Set(), this._visitCounts = /* @__PURE__ */ new Map(), this._turnIndices = /* @__PURE__ */ new Map();
	}
	TryGetGlobal(e, t) {
		return e !== null && this._globals.has(e) ? {
			result: this._globals.get(e),
			exists: !0
		} : {
			result: t,
			exists: !1
		};
	}
	SetGlobal(e, t) {
		this._globals.set(e, t);
	}
	AddChangedVariable(e) {
		return this._changedVariables.add(e);
	}
	TryGetVisitCount(e, t) {
		return this._visitCounts.has(e) ? {
			result: this._visitCounts.get(e),
			exists: !0
		} : {
			result: t,
			exists: !1
		};
	}
	SetVisitCount(e, t) {
		this._visitCounts.set(e, t);
	}
	SetTurnIndex(e, t) {
		this._turnIndices.set(e, t);
	}
	TryGetTurnIndex(e, t) {
		return this._turnIndices.has(e) ? {
			result: this._turnIndices.get(e),
			exists: !0
		} : {
			result: t,
			exists: !1
		};
	}
}, ut = class e {
	static TextToDictionary(t) {
		return new e.Reader(t).ToDictionary();
	}
	static TextToArray(t) {
		return new e.Reader(t).ToArray();
	}
};
{
	let e = ut ||= {};
	e.Reader = class {
		constructor(e) {
			if (JSON.parse("0", ((e, t, n) => n != null))) {
				let t = (e, t, n) => Number.isInteger(t) && n.source.endsWith(".0") ? n.source + "f" : t;
				this._rootObject = JSON.parse(e, t);
			} else {
				let t = e.replace(/(,\s*)([0-9]+\.[0]+)([,]*)/g, "$1\"$2f\"$3");
				this._rootObject = JSON.parse(t);
			}
		}
		ToDictionary() {
			return this._rootObject;
		}
		ToArray() {
			return this._rootObject;
		}
	};
	class t {
		constructor() {
			this._currentPropertyName = null, this._currentString = null, this._stateStack = [], this._collectionStack = [], this._propertyNameStack = [], this._jsonObject = null;
		}
		WriteObject(e) {
			this.WriteObjectStart(), e(this), this.WriteObjectEnd();
		}
		WriteObjectStart() {
			this.StartNewObject(!0);
			let t = {};
			if (this.state === e.Writer.State.Property) {
				this.Assert(this.currentCollection !== null), this.Assert(this.currentPropertyName !== null);
				let e = this._propertyNameStack.pop();
				this.currentCollection[e] = t, this._collectionStack.push(t);
			} else this.state === e.Writer.State.Array ? (this.Assert(this.currentCollection !== null), this.currentCollection.push(t), this._collectionStack.push(t)) : (this.Assert(this.state === e.Writer.State.None), this._jsonObject = t, this._collectionStack.push(t));
			this._stateStack.push(new e.Writer.StateElement(e.Writer.State.Object));
		}
		WriteObjectEnd() {
			this.Assert(this.state === e.Writer.State.Object), this._collectionStack.pop(), this._stateStack.pop();
		}
		WriteProperty(e, t) {
			if (this.WritePropertyStart(e), arguments[1] instanceof Function) (0, arguments[1])(this);
			else {
				let e = arguments[1];
				this.Write(e);
			}
			this.WritePropertyEnd();
		}
		WriteIntProperty(e, t) {
			this.WritePropertyStart(e), this.WriteInt(t), this.WritePropertyEnd();
		}
		WriteFloatProperty(e, t) {
			this.WritePropertyStart(e), this.WriteFloat(t), this.WritePropertyEnd();
		}
		WritePropertyStart(t) {
			this.Assert(this.state === e.Writer.State.Object), this._propertyNameStack.push(t), this.IncrementChildCount(), this._stateStack.push(new e.Writer.StateElement(e.Writer.State.Property));
		}
		WritePropertyEnd() {
			this.Assert(this.state === e.Writer.State.Property), this.Assert(this.childCount === 1), this._stateStack.pop();
		}
		WritePropertyNameStart() {
			this.Assert(this.state === e.Writer.State.Object), this.IncrementChildCount(), this._currentPropertyName = "", this._stateStack.push(new e.Writer.StateElement(e.Writer.State.Property)), this._stateStack.push(new e.Writer.StateElement(e.Writer.State.PropertyName));
		}
		WritePropertyNameEnd() {
			this.Assert(this.state === e.Writer.State.PropertyName), this.Assert(this._currentPropertyName !== null), this._propertyNameStack.push(this._currentPropertyName), this._currentPropertyName = null, this._stateStack.pop();
		}
		WritePropertyNameInner(t) {
			this.Assert(this.state === e.Writer.State.PropertyName), this.Assert(this._currentPropertyName !== null), this._currentPropertyName += t;
		}
		WriteArrayStart() {
			this.StartNewObject(!0);
			let t = [];
			if (this.state === e.Writer.State.Property) {
				this.Assert(this.currentCollection !== null), this.Assert(this.currentPropertyName !== null);
				let e = this._propertyNameStack.pop();
				this.currentCollection[e] = t, this._collectionStack.push(t);
			} else this.state === e.Writer.State.Array ? (this.Assert(this.currentCollection !== null), this.currentCollection.push(t), this._collectionStack.push(t)) : (this.Assert(this.state === e.Writer.State.None), this._jsonObject = t, this._collectionStack.push(t));
			this._stateStack.push(new e.Writer.StateElement(e.Writer.State.Array));
		}
		WriteArrayEnd() {
			this.Assert(this.state === e.Writer.State.Array), this._collectionStack.pop(), this._stateStack.pop();
		}
		Write(e) {
			e === null ? console.error("Warning: trying to write a null value") : (this.StartNewObject(!1), this._addToCurrentObject(e));
		}
		WriteBool(e) {
			e !== null && (this.StartNewObject(!1), this._addToCurrentObject(e));
		}
		WriteInt(e) {
			e !== null && (this.StartNewObject(!1), this._addToCurrentObject(Math.floor(e)));
		}
		WriteFloat(e) {
			e !== null && (this.StartNewObject(!1), e == 1e400 ? this._addToCurrentObject(34e37) : e == -1e400 ? this._addToCurrentObject(-34e37) : isNaN(e) ? this._addToCurrentObject(0) : this._addToCurrentObject(e));
		}
		WriteNull() {
			this.StartNewObject(!1), this._addToCurrentObject(null);
		}
		WriteStringStart() {
			this.StartNewObject(!1), this._currentString = "", this._stateStack.push(new e.Writer.StateElement(e.Writer.State.String));
		}
		WriteStringEnd() {
			this.Assert(this.state == e.Writer.State.String), this._stateStack.pop(), this._addToCurrentObject(this._currentString), this._currentString = null;
		}
		WriteStringInner(t) {
			this.Assert(this.state === e.Writer.State.String), t === null ? console.error("Warning: trying to write a null string") : this._currentString += t;
		}
		toString() {
			return this._jsonObject === null ? "" : JSON.stringify(this._jsonObject);
		}
		StartNewObject(t) {
			t ? this.Assert(this.state === e.Writer.State.None || this.state === e.Writer.State.Property || this.state === e.Writer.State.Array) : this.Assert(this.state === e.Writer.State.Property || this.state === e.Writer.State.Array), this.state === e.Writer.State.Property && this.Assert(this.childCount === 0), this.state !== e.Writer.State.Array && this.state !== e.Writer.State.Property || this.IncrementChildCount();
		}
		get state() {
			return this._stateStack.length > 0 ? this._stateStack[this._stateStack.length - 1].type : e.Writer.State.None;
		}
		get childCount() {
			return this._stateStack.length > 0 ? this._stateStack[this._stateStack.length - 1].childCount : 0;
		}
		get currentCollection() {
			return this._collectionStack.length > 0 ? this._collectionStack[this._collectionStack.length - 1] : null;
		}
		get currentPropertyName() {
			return this._propertyNameStack.length > 0 ? this._propertyNameStack[this._propertyNameStack.length - 1] : null;
		}
		IncrementChildCount() {
			this.Assert(this._stateStack.length > 0);
			let e = this._stateStack.pop();
			e.childCount++, this._stateStack.push(e);
		}
		Assert(e) {
			if (!e) throw Error("Assert failed while writing JSON");
		}
		_addToCurrentObject(t) {
			this.Assert(this.currentCollection !== null), this.state === e.Writer.State.Array ? (this.Assert(Array.isArray(this.currentCollection)), this.currentCollection.push(t)) : this.state === e.Writer.State.Property && (this.Assert(!Array.isArray(this.currentCollection)), this.Assert(this.currentPropertyName !== null), this.currentCollection[this.currentPropertyName] = t, this._propertyNameStack.pop());
		}
	}
	e.Writer = t, function(t) {
		var n;
		(n = t.State ||= {})[n.None = 0] = "None", n[n.Object = 1] = "Object", n[n.Array = 2] = "Array", n[n.Property = 3] = "Property", n[n.PropertyName = 4] = "PropertyName", n[n.String = 5] = "String", t.StateElement = class {
			constructor(t) {
				this.type = e.Writer.State.None, this.childCount = 0, this.type = t;
			}
		};
	}(t = e.Writer ||= {});
}
var dt = class {
	constructor() {
		let e = arguments[0], t = arguments[1];
		if (this.name = e, this.callStack = new ot(t), arguments[2]) {
			let e = arguments[2];
			this.callStack.SetJsonToken(e.callstack, t), this.outputStream = Q.JArrayToRuntimeObjList(e.outputStream), this.currentChoices = Q.JArrayToRuntimeObjList(e.currentChoices);
			let n = e.choiceThreads;
			n !== void 0 && this.LoadFlowChoiceThreads(n, t);
		} else this.outputStream = [], this.currentChoices = [];
	}
	WriteJson(e) {
		e.WriteObjectStart(), e.WriteProperty("callstack", ((e) => this.callStack.WriteJson(e))), e.WriteProperty("outputStream", ((e) => Q.WriteListRuntimeObjs(e, this.outputStream)));
		let t = !1;
		for (let n of this.currentChoices) {
			if (n.threadAtGeneration === null) return j("c.threadAtGeneration");
			n.originalThreadIndex = n.threadAtGeneration.threadIndex, this.callStack.ThreadWithIndex(n.originalThreadIndex) === null && (t || (t = !0, e.WritePropertyStart("choiceThreads"), e.WriteObjectStart()), e.WritePropertyStart(n.originalThreadIndex), n.threadAtGeneration.WriteJson(e), e.WritePropertyEnd());
		}
		t && (e.WriteObjectEnd(), e.WritePropertyEnd()), e.WriteProperty("currentChoices", ((e) => {
			e.WriteArrayStart();
			for (let t of this.currentChoices) Q.WriteChoice(e, t);
			e.WriteArrayEnd();
		})), e.WriteObjectEnd();
	}
	LoadFlowChoiceThreads(e, t) {
		for (let n of this.currentChoices) {
			let r = this.callStack.ThreadWithIndex(n.originalThreadIndex);
			if (r !== null) n.threadAtGeneration = r.Copy();
			else {
				let r = e[`${n.originalThreadIndex}`];
				n.threadAtGeneration = new ot.Thread(r, t);
			}
		}
	}
}, en = class e {
	ToJson() {
		let e = new ut.Writer();
		return this.WriteJson(e), e.toString();
	}
	toJson() {
		let e = arguments.length > 0 && arguments[0] !== void 0 && arguments[0];
		return this.ToJson(e);
	}
	LoadJson(e) {
		let t = ut.TextToDictionary(e);
		this.LoadJsonObj(t), this.onDidLoadState !== null && this.onDidLoadState();
	}
	VisitCountAtPathString(e) {
		let t;
		if (this._patch !== null) {
			let n = this.story.ContentAtPath(new C(e)).container;
			if (n === null) throw Error("Content at path not found: " + e);
			if ((t = this._patch.TryGetVisitCount(n, 0)).exists) return t.result;
		}
		return (t = L(this._visitCounts, e, null)).exists ? t.result : 0;
	}
	VisitCountForContainer(e) {
		if (e === null) return j("container");
		if (!e.visitsShouldBeCounted) return this.story.Error("Read count for target (" + e.name + " - on " + e.debugMetadata + ") unknown. The story may need to be compiled with countAllVisits flag (-c)."), 0;
		if (this._patch !== null) {
			let t = this._patch.TryGetVisitCount(e, 0);
			if (t.exists) return t.result;
		}
		let t = e.path.toString(), n = L(this._visitCounts, t, null);
		return n.exists ? n.result : 0;
	}
	IncrementVisitCountForContainer(e) {
		if (this._patch !== null) {
			let t = this.VisitCountForContainer(e);
			t++, this._patch.SetVisitCount(e, t);
			return;
		}
		let t = e.path.toString(), n = L(this._visitCounts, t, null);
		n.exists ? this._visitCounts.set(t, n.result + 1) : this._visitCounts.set(t, 1);
	}
	RecordTurnIndexVisitToContainer(e) {
		if (this._patch !== null) return void this._patch.SetTurnIndex(e, this.currentTurnIndex);
		let t = e.path.toString();
		this._turnIndices.set(t, this.currentTurnIndex);
	}
	TurnsSinceForContainer(e) {
		if (e.turnIndexShouldBeCounted || this.story.Error("TURNS_SINCE() for target (" + e.name + " - on " + e.debugMetadata + ") unknown. The story may need to be compiled with countAllVisits flag (-c)."), this._patch !== null) {
			let t = this._patch.TryGetTurnIndex(e, 0);
			if (t.exists) return this.currentTurnIndex - t.result;
		}
		let t = e.path.toString(), n = L(this._turnIndices, t, 0);
		return n.exists ? this.currentTurnIndex - n.result : -1;
	}
	get callstackDepth() {
		return this.callStack.depth;
	}
	get outputStream() {
		return this._currentFlow.outputStream;
	}
	get currentChoices() {
		return this.canContinue ? [] : this._currentFlow.currentChoices;
	}
	get generatedChoices() {
		return this._currentFlow.currentChoices;
	}
	get currentErrors() {
		return this._currentErrors;
	}
	get currentWarnings() {
		return this._currentWarnings;
	}
	get variablesState() {
		return this._variablesState;
	}
	set variablesState(e) {
		this._variablesState = e;
	}
	get callStack() {
		return this._currentFlow.callStack;
	}
	get evaluationStack() {
		return this._evaluationStack;
	}
	get currentTurnIndex() {
		return this._currentTurnIndex;
	}
	set currentTurnIndex(e) {
		this._currentTurnIndex = e;
	}
	get currentPathString() {
		let e = this.currentPointer;
		return e.isNull ? null : e.path === null ? j("pointer.path") : e.path.toString();
	}
	get previousPathString() {
		let e = this.previousPointer;
		return e.isNull ? null : e.path === null ? j("previousPointer.path") : e.path.toString();
	}
	get currentPointer() {
		return this.callStack.currentElement.currentPointer.copy();
	}
	set currentPointer(e) {
		this.callStack.currentElement.currentPointer = e.copy();
	}
	get previousPointer() {
		return this.callStack.currentThread.previousPointer.copy();
	}
	set previousPointer(e) {
		this.callStack.currentThread.previousPointer = e.copy();
	}
	get canContinue() {
		return !this.currentPointer.isNull && !this.hasError;
	}
	get hasError() {
		return this.currentErrors != null && this.currentErrors.length > 0;
	}
	get hasWarning() {
		return this.currentWarnings != null && this.currentWarnings.length > 0;
	}
	get currentText() {
		if (this._outputStreamTextDirty) {
			let e = new N(), t = !1;
			for (let n of this.outputStream) {
				let r = D(n, H);
				if (t || r === null) {
					let e = D(n, q);
					e !== null && (e.commandType == q.CommandType.BeginTag ? t = !0 : e.commandType == q.CommandType.EndTag && (t = !1));
				} else e.Append(r.value);
			}
			this._currentText = this.CleanOutputWhitespace(e.toString()), this._outputStreamTextDirty = !1;
		}
		return this._currentText;
	}
	CleanOutputWhitespace(e) {
		let t = new N(), n = -1, r = 0;
		for (let i = 0; i < e.length; i++) {
			let a = e.charAt(i), o = a == " " || a == "	";
			o && n == -1 && (n = i), o || (a != "\n" && n > 0 && n != r && t.Append(" "), n = -1), a == "\n" && (r = i + 1), o || t.Append(a);
		}
		return t.toString();
	}
	get currentTags() {
		if (this._outputStreamTagsDirty) {
			this._currentTags = [];
			let e = !1, t = new N();
			for (let n of this.outputStream) {
				let r = D(n, q);
				if (r != null) {
					if (r.commandType == q.CommandType.BeginTag) {
						if (e && t.Length > 0) {
							let e = this.CleanOutputWhitespace(t.toString());
							this._currentTags.push(e), t.Clear();
						}
						e = !0;
					} else if (r.commandType == q.CommandType.EndTag) {
						if (t.Length > 0) {
							let e = this.CleanOutputWhitespace(t.toString());
							this._currentTags.push(e), t.Clear();
						}
						e = !1;
					}
				} else if (e) {
					let e = D(n, H);
					e !== null && t.Append(e.value);
				} else {
					let e = D(n, Z);
					e != null && e.text != null && e.text.length > 0 && this._currentTags.push(e.text);
				}
			}
			if (t.Length > 0) {
				let e = this.CleanOutputWhitespace(t.toString());
				this._currentTags.push(e), t.Clear();
			}
			this._outputStreamTagsDirty = !1;
		}
		return this._currentTags;
	}
	get currentFlowName() {
		return this._currentFlow.name;
	}
	get currentFlowIsDefaultFlow() {
		return this._currentFlow.name == this.kDefaultFlowName;
	}
	get aliveFlowNames() {
		if (this._aliveFlowNamesDirty) {
			if (this._aliveFlowNames = [], this._namedFlows != null) for (let e of this._namedFlows.keys()) e != this.kDefaultFlowName && this._aliveFlowNames.push(e);
			this._aliveFlowNamesDirty = !1;
		}
		return this._aliveFlowNames;
	}
	get inExpressionEvaluation() {
		return this.callStack.currentElement.inExpressionEvaluation;
	}
	set inExpressionEvaluation(e) {
		this.callStack.currentElement.inExpressionEvaluation = e;
	}
	constructor(e) {
		this.kInkSaveStateVersion = 10, this.kMinCompatibleLoadVersion = 8, this.onDidLoadState = null, this._currentErrors = null, this._currentWarnings = null, this.divertedPointer = J.Null, this._currentTurnIndex = 0, this.storySeed = 0, this.previousRandom = 0, this.didSafeExit = !1, this._currentText = null, this._currentTags = null, this._outputStreamTextDirty = !0, this._outputStreamTagsDirty = !0, this._patch = null, this._aliveFlowNames = null, this._namedFlows = null, this.kDefaultFlowName = "DEFAULT_FLOW", this._aliveFlowNamesDirty = !0, this.story = e, this._currentFlow = new dt(this.kDefaultFlowName, e), this.OutputStreamDirty(), this._aliveFlowNamesDirty = !0, this._evaluationStack = [], this._variablesState = new st(this.callStack, e.listDefinitions), this._visitCounts = /* @__PURE__ */ new Map(), this._turnIndices = /* @__PURE__ */ new Map(), this.currentTurnIndex = -1;
		let t = (/* @__PURE__ */ new Date()).getTime();
		this.storySeed = new ct(t).next() % 100, this.previousRandom = 0, this.GoToStart();
	}
	GoToStart() {
		this.callStack.currentElement.currentPointer = J.StartOf(this.story.mainContentContainer);
	}
	SwitchFlow_Internal(e) {
		if (e === null) throw Error("Must pass a non-null string to Story.SwitchFlow");
		if (this._namedFlows === null && (this._namedFlows = /* @__PURE__ */ new Map(), this._namedFlows.set(this.kDefaultFlowName, this._currentFlow)), e === this._currentFlow.name) return;
		let t, n = L(this._namedFlows, e, null);
		n.exists ? t = n.result : (t = new dt(e, this.story), this._namedFlows.set(e, t), this._aliveFlowNamesDirty = !0), this._currentFlow = t, this.variablesState.callStack = this._currentFlow.callStack, this.OutputStreamDirty();
	}
	SwitchToDefaultFlow_Internal() {
		this._namedFlows !== null && this.SwitchFlow_Internal(this.kDefaultFlowName);
	}
	RemoveFlow_Internal(e) {
		if (e === null) throw Error("Must pass a non-null string to Story.DestroyFlow");
		if (e === this.kDefaultFlowName) throw Error("Cannot destroy default flow");
		if (this._currentFlow.name === e && this.SwitchToDefaultFlow_Internal(), this._namedFlows === null) return j("this._namedFlows");
		this._namedFlows.delete(e), this._aliveFlowNamesDirty = !0;
	}
	CopyAndStartPatching(t) {
		let n = new e(this.story);
		if (n._patch = new lt(this._patch), n._currentFlow.name = this._currentFlow.name, n._currentFlow.callStack = new ot(this._currentFlow.callStack), n._currentFlow.outputStream.push(...this._currentFlow.outputStream), n.OutputStreamDirty(), t) for (let e of this._currentFlow.currentChoices) n._currentFlow.currentChoices.push(e.Clone());
		else n._currentFlow.currentChoices.push(...this._currentFlow.currentChoices);
		if (this._namedFlows !== null) {
			n._namedFlows = /* @__PURE__ */ new Map();
			for (let [e, t] of this._namedFlows) n._namedFlows.set(e, t), n._aliveFlowNamesDirty = !0;
			n._namedFlows.set(this._currentFlow.name, n._currentFlow);
		}
		return this.hasError && (n._currentErrors = [], n._currentErrors.push(...this.currentErrors || [])), this.hasWarning && (n._currentWarnings = [], n._currentWarnings.push(...this.currentWarnings || [])), n.variablesState = this.variablesState, n.variablesState.callStack = n.callStack, n.variablesState.patch = n._patch, n.evaluationStack.push(...this.evaluationStack), this.divertedPointer.isNull || (n.divertedPointer = this.divertedPointer.copy()), n.previousPointer = this.previousPointer.copy(), n._visitCounts = this._visitCounts, n._turnIndices = this._turnIndices, n.currentTurnIndex = this.currentTurnIndex, n.storySeed = this.storySeed, n.previousRandom = this.previousRandom, n.didSafeExit = this.didSafeExit, n;
	}
	RestoreAfterPatch() {
		this.variablesState.callStack = this.callStack, this.variablesState.patch = this._patch;
	}
	ApplyAnyPatch() {
		if (this._patch !== null) {
			this.variablesState.ApplyPatch();
			for (let [e, t] of this._patch.visitCounts) this.ApplyCountChanges(e, t, !0);
			for (let [e, t] of this._patch.turnIndices) this.ApplyCountChanges(e, t, !1);
			this._patch = null;
		}
	}
	ApplyCountChanges(e, t, n) {
		(n ? this._visitCounts : this._turnIndices).set(e.path.toString(), t);
	}
	WriteJson(e) {
		if (e.WriteObjectStart(), e.WritePropertyStart("flows"), e.WriteObjectStart(), this._namedFlows !== null) for (let [t, n] of this._namedFlows) e.WriteProperty(t, ((e) => n.WriteJson(e)));
		else e.WriteProperty(this._currentFlow.name, ((e) => this._currentFlow.WriteJson(e)));
		if (e.WriteObjectEnd(), e.WritePropertyEnd(), e.WriteProperty("currentFlowName", this._currentFlow.name), e.WriteProperty("variablesState", ((e) => this.variablesState.WriteJson(e))), e.WriteProperty("evalStack", ((e) => Q.WriteListRuntimeObjs(e, this.evaluationStack))), !this.divertedPointer.isNull) {
			if (this.divertedPointer.path === null) return j("divertedPointer");
			e.WriteProperty("currentDivertTarget", this.divertedPointer.path.componentsString);
		}
		e.WriteProperty("visitCounts", ((e) => Q.WriteIntDictionary(e, this._visitCounts))), e.WriteProperty("turnIndices", ((e) => Q.WriteIntDictionary(e, this._turnIndices))), e.WriteIntProperty("turnIdx", this.currentTurnIndex), e.WriteIntProperty("storySeed", this.storySeed), e.WriteIntProperty("previousRandom", this.previousRandom), e.WriteIntProperty("inkSaveVersion", this.kInkSaveStateVersion), e.WriteIntProperty("inkFormatVersion", nn.inkVersionCurrent), e.WriteObjectEnd();
	}
	LoadJsonObj(e) {
		let t = e, n = t.inkSaveVersion;
		if (n == null) throw Error("ink save format incorrect, can't load.");
		if (parseInt(n) < this.kMinCompatibleLoadVersion) throw Error("Ink save format isn't compatible with the current version (saw '" + n + "', but minimum is " + this.kMinCompatibleLoadVersion + "), so can't load.");
		let r = t.flows;
		if (r != null) {
			let e = r;
			Object.keys(e).length === 1 ? this._namedFlows = null : this._namedFlows === null ? this._namedFlows = /* @__PURE__ */ new Map() : this._namedFlows.clear();
			let n = Object.entries(e);
			for (let [t, r] of n) {
				let n = t, i = r, a = new dt(n, this.story, i);
				if (Object.keys(e).length === 1) this._currentFlow = new dt(n, this.story, i);
				else {
					if (this._namedFlows === null) return j("this._namedFlows");
					this._namedFlows.set(n, a);
				}
			}
			if (this._namedFlows != null && this._namedFlows.size > 1) {
				let e = t.currentFlowName;
				this._currentFlow = this._namedFlows.get(e);
			}
		} else {
			this._namedFlows = null, this._currentFlow.name = this.kDefaultFlowName, this._currentFlow.callStack.SetJsonToken(t.callstackThreads, this.story), this._currentFlow.outputStream = Q.JArrayToRuntimeObjList(t.outputStream), this._currentFlow.currentChoices = Q.JArrayToRuntimeObjList(t.currentChoices);
			let e = t.choiceThreads;
			this._currentFlow.LoadFlowChoiceThreads(e, this.story);
		}
		this.OutputStreamDirty(), this._aliveFlowNamesDirty = !0, this.variablesState.SetJsonToken(t.variablesState), this.variablesState.callStack = this._currentFlow.callStack, this._evaluationStack = Q.JArrayToRuntimeObjList(t.evalStack);
		let i = t.currentDivertTarget;
		if (i != null) {
			let e = new C(i.toString());
			this.divertedPointer = this.story.PointerAtPath(e);
		}
		this._visitCounts = Q.JObjectToIntDictionary(t.visitCounts), this._turnIndices = Q.JObjectToIntDictionary(t.turnIndices), this.currentTurnIndex = parseInt(t.turnIdx), this.storySeed = parseInt(t.storySeed), this.previousRandom = parseInt(t.previousRandom);
	}
	ResetErrors() {
		this._currentErrors = null, this._currentWarnings = null;
	}
	ResetOutput() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		this.outputStream.length = 0, e !== null && this.outputStream.push(...e), this.OutputStreamDirty();
	}
	PushToOutputStream(e) {
		let t = D(e, H);
		if (t !== null) {
			let e = this.TrySplittingHeadTailWhitespace(t);
			if (e !== null) {
				for (let t of e) this.PushToOutputStreamIndividual(t);
				this.OutputStreamDirty();
				return;
			}
		}
		this.PushToOutputStreamIndividual(e), this.OutputStreamDirty();
	}
	PopFromOutputStream(e) {
		this.outputStream.splice(this.outputStream.length - e, e), this.OutputStreamDirty();
	}
	TrySplittingHeadTailWhitespace(e) {
		let t = e.value;
		if (t === null) return j("single.value");
		let n = -1, r = -1;
		for (let e = 0; e < t.length; e++) {
			let i = t[e];
			if (i != "\n") {
				if (i == " " || i == "	") continue;
				break;
			}
			n == -1 && (n = e), r = e;
		}
		let i = -1, a = -1;
		for (let e = t.length - 1; e >= 0; e--) {
			let n = t[e];
			if (n != "\n") {
				if (n == " " || n == "	") continue;
				break;
			}
			i == -1 && (i = e), a = e;
		}
		if (n == -1 && i == -1) return null;
		let o = [], s = 0, c = t.length;
		if (n != -1) {
			if (n > 0) {
				let e = new H(t.substring(0, n));
				o.push(e);
			}
			o.push(new H("\n")), s = r + 1;
		}
		if (i != -1 && (c = a), c > s) {
			let e = t.substring(s, c);
			o.push(new H(e));
		}
		if (i != -1 && a > r && (o.push(new H("\n")), i < t.length - 1)) {
			let e = t.length - i - 1, n = new H(t.substring(i + 1, i + 1 + e));
			o.push(n);
		}
		return o;
	}
	PushToOutputStreamIndividual(e) {
		let t = D(e, ue), n = D(e, H), r = !0;
		if (t) this.TrimNewlinesFromOutputStream(), r = !0;
		else if (n) {
			let e = -1, t = this.callStack.currentElement;
			t.type == E.Function && (e = t.functionStartInOutputStream);
			let i = -1;
			for (let t = this.outputStream.length - 1; t >= 0; t--) {
				let n = this.outputStream[t], r = n instanceof q ? n : null;
				if ((n instanceof ue ? n : null) != null) {
					i = t;
					break;
				}
				if (r != null && r.commandType == q.CommandType.BeginString) {
					t >= e && (e = -1);
					break;
				}
			}
			if ((i != -1 && e != -1 ? Math.min(e, i) : i == -1 ? e : i) != -1) {
				if (n.isNewline) r = !1;
				else if (n.isNonWhitespace && (i > -1 && this.RemoveExistingGlue(), e > -1)) {
					let e = this.callStack.elements;
					for (let t = e.length - 1; t >= 0; t--) {
						let n = e[t];
						if (n.type != E.Function) break;
						n.functionStartInOutputStream = -1;
					}
				}
			} else n.isNewline && (!this.outputStreamEndsInNewline && this.outputStreamContainsContent || (r = !1));
		}
		if (r) {
			if (e === null) return j("obj");
			this.outputStream.push(e), this.OutputStreamDirty();
		}
	}
	TrimNewlinesFromOutputStream() {
		let e = -1, t = this.outputStream.length - 1;
		for (; t >= 0;) {
			let n = this.outputStream[t], r = D(n, q), i = D(n, H);
			if (r != null || i != null && i.isNonWhitespace) break;
			i != null && i.isNewline && (e = t), t--;
		}
		if (e >= 0) for (t = e; t < this.outputStream.length;) D(this.outputStream[t], H) ? this.outputStream.splice(t, 1) : t++;
		this.OutputStreamDirty();
	}
	RemoveExistingGlue() {
		for (let e = this.outputStream.length - 1; e >= 0; e--) {
			let t = this.outputStream[e];
			if (t instanceof ue) this.outputStream.splice(e, 1);
			else if (t instanceof q) break;
		}
		this.OutputStreamDirty();
	}
	get outputStreamEndsInNewline() {
		if (this.outputStream.length > 0) for (let e = this.outputStream.length - 1; e >= 0 && !(this.outputStream[e] instanceof q); e--) {
			let t = this.outputStream[e];
			if (t instanceof H) {
				if (t.isNewline) return !0;
				if (t.isNonWhitespace) break;
			}
		}
		return !1;
	}
	get outputStreamContainsContent() {
		for (let e of this.outputStream) if (e instanceof H) return !0;
		return !1;
	}
	get inStringEvaluation() {
		for (let e = this.outputStream.length - 1; e >= 0; e--) {
			let t = D(this.outputStream[e], q);
			if (t instanceof q && t.commandType == q.CommandType.BeginString) return !0;
		}
		return !1;
	}
	PushEvaluationStack(e) {
		let t = D(e, G);
		if (t) {
			let e = t.value;
			if (e === null) return j("rawList");
			if (e.originNames != null) {
				e.origins ||= [], e.origins.length = 0;
				for (let t of e.originNames) {
					if (this.story.listDefinitions === null) return j("StoryState.story.listDefinitions");
					let n = this.story.listDefinitions.TryListGetDefinition(t, null);
					if (n.result === null) return j("StoryState def.result");
					e.origins.indexOf(n.result) < 0 && e.origins.push(n.result);
				}
			}
		}
		if (e === null) return j("obj");
		this.evaluationStack.push(e);
	}
	PopEvaluationStack(e) {
		if (e === void 0) return A(this.evaluationStack.pop());
		if (e > this.evaluationStack.length) throw Error("trying to pop too many objects");
		return A(this.evaluationStack.splice(this.evaluationStack.length - e, e));
	}
	PeekEvaluationStack() {
		return this.evaluationStack[this.evaluationStack.length - 1];
	}
	ForceEnd() {
		this.callStack.Reset(), this._currentFlow.currentChoices.length = 0, this.currentPointer = J.Null, this.previousPointer = J.Null, this.didSafeExit = !0;
	}
	TrimWhitespaceFromFunctionEnd() {
		w.Assert(this.callStack.currentElement.type == E.Function);
		let e = this.callStack.currentElement.functionStartInOutputStream;
		e == -1 && (e = 0);
		for (let t = this.outputStream.length - 1; t >= e; t--) {
			let e = this.outputStream[t], n = D(e, H), r = D(e, q);
			if (n != null) {
				if (r || !n.isNewline && !n.isInlineWhitespace) break;
				this.outputStream.splice(t, 1), this.OutputStreamDirty();
			}
		}
	}
	PopCallStack() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		this.callStack.currentElement.type == E.Function && this.TrimWhitespaceFromFunctionEnd(), this.callStack.Pop(e);
	}
	SetChosenPath(e, t) {
		this._currentFlow.currentChoices.length = 0;
		let n = this.story.PointerAtPath(e);
		n.isNull || n.index != -1 || (n.index = 0), this.currentPointer = n, t && this.currentTurnIndex++;
	}
	StartFunctionEvaluationFromGame(e, t) {
		this.callStack.Push(E.FunctionEvaluationFromGame, this.evaluationStack.length), this.callStack.currentElement.currentPointer = J.StartOf(e), this.PassArgumentsToEvaluationStack(t);
	}
	PassArgumentsToEvaluationStack(e) {
		if (e !== null) for (let t = 0; t < e.length; t++) {
			if (!(typeof e[t] == "number" || typeof e[t] == "string" || typeof e[t] == "boolean" || e[t] instanceof F)) throw Error("ink arguments when calling EvaluateFunction / ChoosePathStringWithParameters must benumber, string, bool or InkList. Argument was " + (A(e[t]) === null ? "null" : e[t].constructor.name));
			this.PushEvaluationStack(R.Create(e[t]));
		}
	}
	TryExitFunctionEvaluationFromGame() {
		return this.callStack.currentElement.type == E.FunctionEvaluationFromGame && (this.currentPointer = J.Null, this.didSafeExit = !0, !0);
	}
	CompleteFunctionEvaluationFromGame() {
		if (this.callStack.currentElement.type != E.FunctionEvaluationFromGame) throw Error("Expected external function evaluation to be complete. Stack trace: " + this.callStack.callStackTrace);
		let e = this.callStack.currentElement.evaluationStackHeightWhenPushed, t = null;
		for (; this.evaluationStack.length > e;) {
			let e = this.PopEvaluationStack();
			t === null && (t = e);
		}
		if (this.PopCallStack(E.FunctionEvaluationFromGame), t) {
			if (t instanceof Y) return null;
			let e = O(t, R);
			return e.valueType == T.DivertTarget ? "-> " + e.valueObject.toString() : e.valueObject;
		}
		return null;
	}
	AddError(e, t) {
		t ? (this._currentWarnings ??= [], this._currentWarnings.push(e)) : (this._currentErrors ??= [], this._currentErrors.push(e));
	}
	OutputStreamDirty() {
		this._outputStreamTextDirty = !0, this._outputStreamTagsDirty = !0;
	}
}, tn = class {
	constructor() {
		this.startTime = void 0;
	}
	get ElapsedMilliseconds() {
		return this.startTime === void 0 ? 0 : (/* @__PURE__ */ new Date()).getTime() - this.startTime;
	}
	Start() {
		this.startTime = (/* @__PURE__ */ new Date()).getTime();
	}
	Stop() {
		this.startTime = void 0;
	}
};
(function(e) {
	e[e.Author = 0] = "Author", e[e.Warning = 1] = "Warning", e[e.Error = 2] = "Error";
})(ie ||= {}), Number.isInteger || (Number.isInteger = function(e) {
	return typeof e == "number" && isFinite(e) && e > -0x20000000000000 && e < 0x20000000000000 && Math.floor(e) === e;
});
var nn = class e extends M {
	get currentChoices() {
		let e = [];
		if (this._state === null) return j("this._state");
		for (let t of this._state.currentChoices) t.isInvisibleDefault || (t.index = e.length, e.push(t));
		return e;
	}
	get currentText() {
		return this.IfAsyncWeCant("call currentText since it's a work in progress"), this.state.currentText;
	}
	get currentTags() {
		return this.IfAsyncWeCant("call currentTags since it's a work in progress"), this.state.currentTags;
	}
	get currentErrors() {
		return this.state.currentErrors;
	}
	get currentWarnings() {
		return this.state.currentWarnings;
	}
	get currentFlowName() {
		return this.state.currentFlowName;
	}
	get currentFlowIsDefaultFlow() {
		return this.state.currentFlowIsDefaultFlow;
	}
	get aliveFlowNames() {
		return this.state.aliveFlowNames;
	}
	get hasError() {
		return this.state.hasError;
	}
	get hasWarning() {
		return this.state.hasWarning;
	}
	get variablesState() {
		return this.state.variablesState;
	}
	get listDefinitions() {
		return this._listDefinitions;
	}
	get state() {
		return this._state;
	}
	StartProfiling() {}
	EndProfiling() {}
	constructor() {
		let t;
		super(), this.inkVersionMinimumCompatible = 18, this.onError = null, this.onDidContinue = null, this.onMakeChoice = null, this.onEvaluateFunction = null, this.onCompleteEvaluateFunction = null, this.onChoosePathString = null, this._prevContainers = [], this.allowExternalFunctionFallbacks = !1, this._listDefinitions = null, this._variableObservers = null, this._hasValidatedExternals = !1, this._temporaryEvaluationContainer = null, this._asyncContinueActive = !1, this._stateSnapshotAtLastNewline = null, this._sawLookaheadUnsafeFunctionAfterNewline = !1, this._recursiveContinueCount = 0, this._asyncSaving = !1, this._profiler = null;
		let n = null, r = null;
		if (arguments[0] instanceof K) t = arguments[0], arguments[1] !== void 0 && (n = arguments[1]), this._mainContentContainer = t;
		else if (typeof arguments[0] == "string") {
			let e = arguments[0];
			r = ut.TextToDictionary(e);
		} else r = arguments[0];
		if (n != null && (this._listDefinitions = new at(n)), this._externals = /* @__PURE__ */ new Map(), r !== null) {
			let t = r, n = t.inkVersion;
			if (n == null) throw Error("ink version number not found. Are you sure it's a valid .ink.json file?");
			let i = parseInt(n);
			if (i > e.inkVersionCurrent) throw Error("Version of ink used to build story was newer than the current version of the engine");
			if (i < this.inkVersionMinimumCompatible) throw Error("Version of ink used to build story is too old to be loaded by this version of the engine");
			i != e.inkVersionCurrent && console.warn(`WARNING: Version of ink ${e.inkVersionCurrent} used to build story doesn't match current version of engine (${i}). Non-critical, but recommend synchronising.`);
			let a, o = t.root;
			if (o == null) throw Error("Root node for ink not found. Are you sure it's a valid .ink.json file?");
			(a = t.listDefs) && (this._listDefinitions = Q.JTokenToListDefinitions(a)), this._mainContentContainer = O(Q.JTokenToRuntimeObject(o), K), this.ResetState();
		}
	}
	ToJson(t) {
		let n = !1;
		if ((t ||= (n = !0, new ut.Writer())).WriteObjectStart(), t.WriteIntProperty("inkVersion", e.inkVersionCurrent), t.WriteProperty("root", ((e) => Q.WriteRuntimeContainer(e, this._mainContentContainer))), this._listDefinitions != null) {
			t.WritePropertyStart("listDefs"), t.WriteObjectStart();
			for (let e of this._listDefinitions.lists) {
				t.WritePropertyStart(e.name), t.WriteObjectStart();
				for (let [n, r] of e.items) {
					let e = P.fromSerializedKey(n), i = r;
					t.WriteIntProperty(e.itemName, i);
				}
				t.WriteObjectEnd(), t.WritePropertyEnd();
			}
			t.WriteObjectEnd(), t.WritePropertyEnd();
		}
		if (t.WriteObjectEnd(), n) return t.toString();
	}
	ResetState() {
		this.IfAsyncWeCant("ResetState"), this._state = new en(this), this._state.variablesState.ObserveVariableChange(this.VariableStateDidChangeEvent.bind(this)), this.ResetGlobals();
	}
	ResetErrors() {
		if (this._state === null) return j("this._state");
		this._state.ResetErrors();
	}
	ResetCallstack() {
		if (this.IfAsyncWeCant("ResetCallstack"), this._state === null) return j("this._state");
		this._state.ForceEnd();
	}
	ResetGlobals() {
		if (this._mainContentContainer.namedContent.get("global decl")) {
			let e = this.state.currentPointer.copy();
			this.ChoosePath(new C("global decl"), !1), this.ContinueInternal(), this.state.currentPointer = e;
		}
		this.state.variablesState.SnapshotDefaultGlobals();
	}
	SwitchFlow(e) {
		if (this.IfAsyncWeCant("switch flow"), this._asyncSaving) throw Error("Story is already in background saving mode, can't switch flow to " + e);
		this.state.SwitchFlow_Internal(e);
	}
	RemoveFlow(e) {
		this.state.RemoveFlow_Internal(e);
	}
	SwitchToDefaultFlow() {
		this.state.SwitchToDefaultFlow_Internal();
	}
	Continue() {
		return this.ContinueAsync(0), this.currentText;
	}
	get canContinue() {
		return this.state.canContinue;
	}
	get asyncContinueComplete() {
		return !this._asyncContinueActive;
	}
	ContinueAsync(e) {
		this._hasValidatedExternals || this.ValidateExternalBindings(), this.ContinueInternal(e);
	}
	ContinueInternal() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : 0;
		this._profiler != null && this._profiler.PreContinue();
		let t = e > 0;
		if (this._recursiveContinueCount++, this._asyncContinueActive) this._asyncContinueActive && !t && (this._asyncContinueActive = !1);
		else {
			if (this._asyncContinueActive = t, !this.canContinue) throw Error("Can't continue - should check canContinue before calling Continue");
			this._state.didSafeExit = !1, this._state.ResetOutput(), this._recursiveContinueCount == 1 && this._state.variablesState.StartVariableObservation();
		}
		let n = new tn();
		n.Start();
		let r = !1;
		this._sawLookaheadUnsafeFunctionAfterNewline = !1;
		do {
			try {
				r = this.ContinueSingleStep();
			} catch (e) {
				if (!(e instanceof I)) throw e;
				this.AddError(e.message, void 0, e.useEndLineNumber);
				break;
			}
			if (r || this._asyncContinueActive && n.ElapsedMilliseconds > e) break;
		} while (this.canContinue);
		n.Stop();
		let i = null;
		if (!r && this.canContinue || (this._stateSnapshotAtLastNewline !== null && this.RestoreStateSnapshot(), this.canContinue || (this.state.callStack.canPopThread && this.AddError("Thread available to pop, threads should always be flat by the end of evaluation?"), this.state.generatedChoices.length != 0 || this.state.didSafeExit || this._temporaryEvaluationContainer != null || (this.state.callStack.CanPop(E.Tunnel) ? this.AddError("unexpectedly reached end of content. Do you need a '->->' to return from a tunnel?") : this.state.callStack.CanPop(E.Function) ? this.AddError("unexpectedly reached end of content. Do you need a '~ return'?") : this.state.callStack.canPop ? this.AddError("unexpectedly reached end of content for unknown reason. Please debug compiler!") : this.AddError("ran out of content. Do you need a '-> DONE' or '-> END'?"))), this.state.didSafeExit = !1, this._sawLookaheadUnsafeFunctionAfterNewline = !1, this._recursiveContinueCount == 1 && (i = this._state.variablesState.CompleteVariableObservation()), this._asyncContinueActive = !1, this.onDidContinue !== null && this.onDidContinue()), this._recursiveContinueCount--, this._profiler != null && this._profiler.PostContinue(), this.state.hasError || this.state.hasWarning) {
			if (this.onError === null) {
				let e = new N();
				throw e.Append("Ink had "), this.state.hasError && (e.Append(`${this.state.currentErrors.length}`), e.Append(this.state.currentErrors.length == 1 ? " error" : " errors"), this.state.hasWarning && e.Append(" and ")), this.state.hasWarning && (e.Append(`${this.state.currentWarnings.length}`), e.Append(this.state.currentWarnings.length == 1 ? " warning" : " warnings"), this.state.hasWarning && e.Append(" and ")), e.Append(". It is strongly suggested that you assign an error handler to story.onError. The first issue was: "), e.Append(this.state.hasError ? this.state.currentErrors[0] : this.state.currentWarnings[0]), new I(e.toString());
			}
			if (this.state.hasError) for (let e of this.state.currentErrors) this.onError(e, ie.Error);
			if (this.state.hasWarning) for (let e of this.state.currentWarnings) this.onError(e, ie.Warning);
			this.ResetErrors();
		}
		i != null && Object.keys(i).length > 0 && this._state.variablesState.NotifyObservers(i);
	}
	ContinueSingleStep() {
		if (this._profiler != null && this._profiler.PreStep(), this.Step(), this._profiler != null && this._profiler.PostStep(), this.canContinue || this.state.callStack.elementIsEvaluateFromGame || this.TryFollowDefaultInvisibleChoice(), this._profiler != null && this._profiler.PreSnapshot(), !this.state.inStringEvaluation) {
			if (this._stateSnapshotAtLastNewline !== null) {
				if (this._stateSnapshotAtLastNewline.currentTags === null) return j("this._stateAtLastNewline.currentTags");
				if (this.state.currentTags === null) return j("this.state.currentTags");
				let t = this.CalculateNewlineOutputStateChange(this._stateSnapshotAtLastNewline.currentText, this.state.currentText, this._stateSnapshotAtLastNewline.currentTags.length, this.state.currentTags.length);
				if (t == e.OutputStateChange.ExtendedBeyondNewline || this._sawLookaheadUnsafeFunctionAfterNewline) return this.RestoreStateSnapshot(), !0;
				t == e.OutputStateChange.NewlineRemoved && this.DiscardSnapshot();
			}
			this.state.outputStreamEndsInNewline && (this.canContinue ? this._stateSnapshotAtLastNewline ?? this.StateSnapshot() : this.DiscardSnapshot());
		}
		return this._profiler != null && this._profiler.PostSnapshot(), !1;
	}
	CalculateNewlineOutputStateChange(t, n, r, i) {
		if (t === null) return j("prevText");
		if (n === null) return j("currText");
		let a = n.length >= t.length && t.length > 0 && n.charAt(t.length - 1) == "\n";
		if (r == i && t.length == n.length && a) return e.OutputStateChange.NoChange;
		if (!a) return e.OutputStateChange.NewlineRemoved;
		if (i > r) return e.OutputStateChange.ExtendedBeyondNewline;
		for (let r = t.length; r < n.length; r++) {
			let t = n.charAt(r);
			if (t != " " && t != "	") return e.OutputStateChange.ExtendedBeyondNewline;
		}
		return e.OutputStateChange.NoChange;
	}
	ContinueMaximally() {
		this.IfAsyncWeCant("ContinueMaximally");
		let e = new N();
		for (; this.canContinue;) e.Append(this.Continue());
		return e.toString();
	}
	ContentAtPath(e) {
		return this.mainContentContainer.ContentAtPath(e);
	}
	KnotContainerWithName(e) {
		let t = this.mainContentContainer.namedContent.get(e);
		return t instanceof K ? t : null;
	}
	PointerAtPath(e) {
		if (e.length == 0) return J.Null;
		let t = new J(), n = e.length, r = null;
		return e.lastComponent === null ? j("path.lastComponent") : (e.lastComponent.isIndex ? (n = e.length - 1, r = this.mainContentContainer.ContentAtPath(e, void 0, n), t.container = r.container, t.index = e.lastComponent.index) : (r = this.mainContentContainer.ContentAtPath(e), t.container = r.container, t.index = -1), r.obj == null || r.obj == this.mainContentContainer && n > 0 ? this.Error("Failed to find content at path '" + e + "', and no approximation of it was possible.") : r.approximate && this.Warning("Failed to find content at path '" + e + "', so it was approximated to: '" + r.obj.path + "'."), t);
	}
	StateSnapshot() {
		this._stateSnapshotAtLastNewline = this._state, this._state = this._state.CopyAndStartPatching(!1);
	}
	RestoreStateSnapshot() {
		this._stateSnapshotAtLastNewline === null && j("_stateSnapshotAtLastNewline"), this._stateSnapshotAtLastNewline.RestoreAfterPatch(), this._state = this._stateSnapshotAtLastNewline, this._stateSnapshotAtLastNewline = null, this._asyncSaving || this._state.ApplyAnyPatch();
	}
	DiscardSnapshot() {
		this._asyncSaving || this._state.ApplyAnyPatch(), this._stateSnapshotAtLastNewline = null;
	}
	CopyStateForBackgroundThreadSave() {
		if (this.IfAsyncWeCant("start saving on a background thread"), this._asyncSaving) throw Error("Story is already in background saving mode, can't call CopyStateForBackgroundThreadSave again!");
		let e = this._state;
		return this._state = this._state.CopyAndStartPatching(!0), this._asyncSaving = !0, e;
	}
	BackgroundSaveComplete() {
		this._stateSnapshotAtLastNewline === null && this._state.ApplyAnyPatch(), this._asyncSaving = !1;
	}
	Step() {
		let e = !0, t = this.state.currentPointer.copy();
		if (t.isNull) return;
		let n = D(t.Resolve(), K);
		for (; n && (this.VisitContainer(n, !0), n.content.length != 0);) t = J.StartOf(n), n = D(t.Resolve(), K);
		this.state.currentPointer = t.copy(), this._profiler != null && this._profiler.Step(this.state.callStack);
		let r = t.Resolve(), i = this.PerformLogicAndFlowControl(r);
		if (this.state.currentPointer.isNull) return;
		i && (e = !1);
		let a = D(r, et);
		if (a) {
			let t = this.ProcessChoice(a);
			t && this.state.generatedChoices.push(t), r = null, e = !1;
		}
		if (r instanceof K && (e = !1), e) {
			let e = D(r, W);
			if (e && e.contextIndex == -1) {
				let t = this.state.callStack.ContextForVariableNamed(e.variableName);
				r = new W(e.variableName, t);
			}
			this.state.inExpressionEvaluation ? this.state.PushEvaluationStack(r) : this.state.PushToOutputStream(r);
		}
		this.NextContent();
		let o = D(r, q);
		o && o.commandType == q.CommandType.StartThread && this.state.callStack.PushThread();
	}
	VisitContainer(e, t) {
		e.countingAtStartOnly && !t || (e.visitsShouldBeCounted && this.state.IncrementVisitCountForContainer(e), e.turnIndexShouldBeCounted && this.state.RecordTurnIndexVisitToContainer(e));
	}
	VisitChangedContainersDueToDivert() {
		let e = this.state.previousPointer.copy(), t = this.state.currentPointer.copy();
		if (t.isNull || t.index == -1) return;
		if (this._prevContainers.length = 0, !e.isNull) {
			let t = D(e.Resolve(), K) || D(e.container, K);
			for (; t;) this._prevContainers.push(t), t = D(t.parent, K);
		}
		let n = t.Resolve();
		if (n == null) return;
		let r = D(n.parent, K), i = !0;
		for (; r && (this._prevContainers.indexOf(r) < 0 || r.countingAtStartOnly);) {
			let e = r.content.length > 0 && n == r.content[0] && i;
			e || (i = !1), this.VisitContainer(r, e), n = r, r = D(r.parent, K);
		}
	}
	PopChoiceStringAndTags(e) {
		let t = O(this.state.PopEvaluationStack(), H);
		for (; this.state.evaluationStack.length > 0 && D(this.state.PeekEvaluationStack(), Z) != null;) {
			let t = D(this.state.PopEvaluationStack(), Z);
			t && e.push(t.text);
		}
		return t.value;
	}
	ProcessChoice(e) {
		let t = !0;
		if (e.hasCondition) {
			let e = this.state.PopEvaluationStack();
			this.IsTruthy(e) || (t = !1);
		}
		let n = "", r = "", i = [];
		if (e.hasChoiceOnlyContent && (r = this.PopChoiceStringAndTags(i) || ""), e.hasStartContent && (n = this.PopChoiceStringAndTags(i) || ""), e.onceOnly && this.state.VisitCountForContainer(e.choiceTarget) > 0 && (t = !1), !t) return null;
		let a = new rt();
		return a.targetPath = e.pathOnChoice, a.sourcePath = e.path.toString(), a.isInvisibleDefault = e.isInvisibleDefault, a.threadAtGeneration = this.state.callStack.ForkThread(), a.tags = i.reverse(), a.text = (n + r).replace(/^[ \t]+|[ \t]+$/g, ""), a;
	}
	IsTruthy(e) {
		if (e instanceof R) {
			let t = e;
			if (t instanceof U) {
				let e = t;
				return this.Error("Shouldn't use a divert target (to " + e.targetPath + ") as a conditional value. Did you intend a function call 'likeThis()' or a read count check 'likeThis'? (no arrows)"), !1;
			}
			return t.isTruthy;
		}
		return !1;
	}
	PerformLogicAndFlowControl(e) {
		if (e == null) return !1;
		if (e instanceof de) {
			let t = e;
			if (t.isConditional) {
				let e = this.state.PopEvaluationStack();
				if (!this.IsTruthy(e)) return !0;
			}
			if (t.hasVariableTarget) {
				let e = t.variableDivertName, n = this.state.variablesState.GetVariableWithName(e);
				if (n == null) this.Error("Tried to divert using a target from a variable that could not be found (" + e + ")");
				else if (!(n instanceof U)) {
					let t = D(n, B), r = "Tried to divert to a target from a variable, but the variable (" + e + ") didn't contain a divert target, it ";
					t instanceof B && t.value == 0 ? r += "was empty/null (the value 0)." : r += "contained '" + n + "'.", this.Error(r);
				}
				let r = O(n, U);
				this.state.divertedPointer = this.PointerAtPath(r.targetPath);
			} else {
				if (t.isExternal) return this.CallExternalFunction(t.targetPathString, t.externalArgs), !0;
				this.state.divertedPointer = t.targetPointer.copy();
			}
			return t.pushesToStack && this.state.callStack.Push(t.stackPushType, void 0, this.state.outputStream.length), this.state.divertedPointer.isNull && !t.isExternal && (t && t.debugMetadata && t.debugMetadata.sourceName != null ? this.Error("Divert target doesn't exist: " + t.debugMetadata.sourceName) : this.Error("Divert resolution failed: " + t)), !0;
		}
		if (e instanceof q) {
			let t = e;
			switch (t.commandType) {
				case q.CommandType.EvalStart:
					this.Assert(!1 === this.state.inExpressionEvaluation, "Already in expression evaluation?"), this.state.inExpressionEvaluation = !0;
					break;
				case q.CommandType.EvalEnd:
					this.Assert(!0 === this.state.inExpressionEvaluation, "Not in expression evaluation mode"), this.state.inExpressionEvaluation = !1;
					break;
				case q.CommandType.EvalOutput:
					if (this.state.evaluationStack.length > 0) {
						let e = this.state.PopEvaluationStack();
						if (!(e instanceof Y)) {
							let t = new H(e.toString());
							this.state.PushToOutputStream(t);
						}
					}
					break;
				case q.CommandType.NoOp: break;
				case q.CommandType.Duplicate:
					this.state.PushEvaluationStack(this.state.PeekEvaluationStack());
					break;
				case q.CommandType.PopEvaluatedValue:
					this.state.PopEvaluationStack();
					break;
				case q.CommandType.PopFunction:
				case q.CommandType.PopTunnel:
					let e = t.commandType == q.CommandType.PopFunction ? E.Function : E.Tunnel, n = null;
					if (e == E.Tunnel) {
						let e = this.state.PopEvaluationStack();
						(n = D(e, U)) === null && this.Assert(e instanceof Y, "Expected void if ->-> doesn't override target");
					}
					if (this.state.TryExitFunctionEvaluationFromGame()) break;
					if (this.state.callStack.currentElement.type == e && this.state.callStack.canPop) this.state.PopCallStack(), n && (this.state.divertedPointer = this.PointerAtPath(n.targetPath));
					else {
						let t = /* @__PURE__ */ new Map();
						t.set(E.Function, "function return statement (~ return)"), t.set(E.Tunnel, "tunnel onwards statement (->->)");
						let n = t.get(this.state.callStack.currentElement.type);
						this.state.callStack.canPop || (n = "end of flow (-> END or choice)");
						let r = "Found " + t.get(e) + ", when expected " + n;
						this.Error(r);
					}
					break;
				case q.CommandType.BeginString:
					this.state.PushToOutputStream(t), this.Assert(!0 === this.state.inExpressionEvaluation, "Expected to be in an expression when evaluating a string"), this.state.inExpressionEvaluation = !1;
					break;
				case q.CommandType.BeginTag:
					this.state.PushToOutputStream(t);
					break;
				case q.CommandType.EndTag:
					if (this.state.inStringEvaluation) {
						let e = [], t = 0;
						for (let n = this.state.outputStream.length - 1; n >= 0; --n) {
							let r = this.state.outputStream[n];
							t++;
							let i = D(r, q);
							if (i != null) {
								if (i.commandType == q.CommandType.BeginTag) break;
								this.Error("Unexpected ControlCommand while extracting tag from choice");
								break;
							}
							r instanceof H && e.push(r);
						}
						this.state.PopFromOutputStream(t);
						let n = new N();
						for (let t of e.reverse()) n.Append(t.toString());
						let r = new Z(this.state.CleanOutputWhitespace(n.toString()));
						this.state.PushEvaluationStack(r);
					} else this.state.PushToOutputStream(t);
					break;
				case q.CommandType.EndString: {
					let e = [], t = [], n = 0;
					for (let r = this.state.outputStream.length - 1; r >= 0; --r) {
						let i = this.state.outputStream[r];
						n++;
						let a = D(i, q);
						if (a && a.commandType == q.CommandType.BeginString) break;
						i instanceof Z && t.push(i), i instanceof H && e.push(i);
					}
					this.state.PopFromOutputStream(n);
					for (let e of t) this.state.PushToOutputStream(e);
					e = e.reverse();
					let r = new N();
					for (let t of e) r.Append(t.toString());
					this.state.inExpressionEvaluation = !0, this.state.PushEvaluationStack(new H(r.toString()));
					break;
				}
				case q.CommandType.ChoiceCount:
					let r = this.state.generatedChoices.length;
					this.state.PushEvaluationStack(new B(r));
					break;
				case q.CommandType.Turns:
					this.state.PushEvaluationStack(new B(this.state.currentTurnIndex + 1));
					break;
				case q.CommandType.TurnsSince:
				case q.CommandType.ReadCount:
					let i = this.state.PopEvaluationStack();
					if (!(i instanceof U)) {
						let e = "";
						i instanceof B && (e = ". Did you accidentally pass a read count ('knot_name') instead of a target ('-> knot_name')?"), this.Error("TURNS_SINCE / READ_COUNT expected a divert target (knot, stitch, label name), but saw " + i + e);
						break;
					}
					let a, o = O(i, U), s = D(this.ContentAtPath(o.targetPath).correctObj, K);
					s == null ? (a = t.commandType == q.CommandType.TurnsSince ? -1 : 0, this.Warning("Failed to find container for " + t.toString() + " lookup at " + o.targetPath.toString())) : a = t.commandType == q.CommandType.TurnsSince ? this.state.TurnsSinceForContainer(s) : this.state.VisitCountForContainer(s), this.state.PushEvaluationStack(new B(a));
					break;
				case q.CommandType.Random: {
					let e = D(this.state.PopEvaluationStack(), B), t = D(this.state.PopEvaluationStack(), B);
					if (t == null || t instanceof B == 0) return this.Error("Invalid value for minimum parameter of RANDOM(min, max)");
					if (e == null || e instanceof B == 0) return this.Error("Invalid value for maximum parameter of RANDOM(min, max)");
					if (e.value === null) return j("maxInt.value");
					if (t.value === null) return j("minInt.value");
					let n = e.value - t.value + 1;
					(!isFinite(n) || n > 2 ** 53 - 1) && (n = 2 ** 53 - 1, this.Error("RANDOM was called with a range that exceeds the size that ink numbers can use.")), n <= 0 && this.Error("RANDOM was called with minimum as " + t.value + " and maximum as " + e.value + ". The maximum must be larger");
					let r = new ct(this.state.storySeed + this.state.previousRandom).next(), i = r % n + t.value;
					this.state.PushEvaluationStack(new B(i)), this.state.previousRandom = r;
					break;
				}
				case q.CommandType.SeedRandom:
					let c = D(this.state.PopEvaluationStack(), B);
					if (c == null || c instanceof B == 0) return this.Error("Invalid value passed to SEED_RANDOM");
					if (c.value === null) return j("minInt.value");
					this.state.storySeed = c.value, this.state.previousRandom = 0, this.state.PushEvaluationStack(new Y());
					break;
				case q.CommandType.VisitIndex:
					let l = this.state.VisitCountForContainer(this.state.currentPointer.container) - 1;
					this.state.PushEvaluationStack(new B(l));
					break;
				case q.CommandType.SequenceShuffleIndex:
					let u = this.NextSequenceShuffleIndex();
					this.state.PushEvaluationStack(new B(u));
					break;
				case q.CommandType.StartThread: break;
				case q.CommandType.Done:
					this.state.callStack.canPopThread ? this.state.callStack.PopThread() : (this.state.didSafeExit = !0, this.state.currentPointer = J.Null);
					break;
				case q.CommandType.End:
					this.state.ForceEnd();
					break;
				case q.CommandType.ListFromInt:
					let d = D(this.state.PopEvaluationStack(), B), f = O(this.state.PopEvaluationStack(), H);
					if (d === null) throw new I("Passed non-integer when creating a list element from a numerical value.");
					let p = null;
					if (this.listDefinitions === null) return j("this.listDefinitions");
					let m = this.listDefinitions.TryListGetDefinition(f.value, null);
					if (!m.exists) throw new I("Failed to find LIST called " + f.value);
					{
						if (d.value === null) return j("minInt.value");
						let e = m.result.TryGetItemWithValue(d.value, P.Null);
						e.exists && (p = new G(e.result, d.value));
					}
					p ??= new G(), this.state.PushEvaluationStack(p);
					break;
				case q.CommandType.ListRange:
					let h = D(this.state.PopEvaluationStack(), R), g = D(this.state.PopEvaluationStack(), R), _ = D(this.state.PopEvaluationStack(), G);
					if (_ === null || g === null || h === null) throw new I("Expected list, minimum and maximum for LIST_RANGE");
					if (_.value === null) return j("targetList.value");
					let v = _.value.ListWithSubRange(g.valueObject, h.valueObject);
					this.state.PushEvaluationStack(new G(v));
					break;
				case q.CommandType.ListRandom: {
					let e = this.state.PopEvaluationStack();
					if (e === null) throw new I("Expected list for LIST_RANDOM");
					let t = e.value, n = null;
					if (t === null) throw j("list");
					if (t.Count == 0) n = new F();
					else {
						let e = new ct(this.state.storySeed + this.state.previousRandom).next(), r = e % t.Count, i = t.entries();
						for (let e = 0; e <= r - 1; e++) i.next();
						let a = i.next().value, o = {
							Key: P.fromSerializedKey(a[0]),
							Value: a[1]
						};
						if (o.Key.originName === null) return j("randomItem.Key.originName");
						n = new F(o.Key.originName, this), n.Add(o.Key, o.Value), this.state.previousRandom = e;
					}
					this.state.PushEvaluationStack(new G(n));
					break;
				}
				default: this.Error("unhandled ControlCommand: " + t);
			}
			return !0;
		}
		if (e instanceof nt) {
			let t = e, n = this.state.PopEvaluationStack();
			return this.state.variablesState.Assign(t, n), !0;
		}
		if (e instanceof tt) {
			let t = e, n = null;
			if (t.pathForCount != null) {
				let e = t.containerForCount;
				n = new B(this.state.VisitCountForContainer(e));
			} else n = this.state.variablesState.GetVariableWithName(t.name), n ??= (this.Warning("Variable not found: '" + t.name + "'. Using default value of 0 (false). This can happen with temporary variables if the declaration hasn't yet been hit. Globals are always given a default value on load if a value doesn't exist in the save state."), new B(0));
			return this.state.PushEvaluationStack(n), !0;
		}
		if (e instanceof X) {
			let t = e, n = this.state.PopEvaluationStack(t.numberOfParameters), r = t.Call(n);
			return this.state.PushEvaluationStack(r), !0;
		}
		return !1;
	}
	ChoosePathString(e) {
		let t = !(arguments.length > 1 && arguments[1] !== void 0) || arguments[1], n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : [];
		if (this.IfAsyncWeCant("call ChoosePathString right now"), this.onChoosePathString !== null && this.onChoosePathString(e, n), t) this.ResetCallstack();
		else if (this.state.callStack.currentElement.type == E.Function) {
			let t = "", n = this.state.callStack.currentElement.currentPointer.container;
			throw n != null && (t = "(" + n.path.toString() + ") "), /* @__PURE__ */ Error("Story was running a function " + t + "when you called ChoosePathString(" + e + ") - this is almost certainly not not what you want! Full stack trace: \n" + this.state.callStack.callStackTrace);
		}
		this.state.PassArgumentsToEvaluationStack(n), this.ChoosePath(new C(e));
	}
	IfAsyncWeCant(e) {
		if (this._asyncContinueActive) throw Error("Can't " + e + ". Story is in the middle of a ContinueAsync(). Make more ContinueAsync() calls or a single Continue() call beforehand.");
	}
	ChoosePath(e) {
		let t = !(arguments.length > 1 && arguments[1] !== void 0) || arguments[1];
		this.state.SetChosenPath(e, t), this.VisitChangedContainersDueToDivert();
	}
	ChooseChoiceIndex(e) {
		let t = this.currentChoices;
		this.Assert(e >= 0 && e < t.length, "choice out of range");
		let n = t[e];
		return this.onMakeChoice !== null && this.onMakeChoice(n), n.threadAtGeneration === null ? j("choiceToChoose.threadAtGeneration") : n.targetPath === null ? j("choiceToChoose.targetPath") : (this.state.callStack.currentThread = n.threadAtGeneration, void this.ChoosePath(n.targetPath));
	}
	HasFunction(e) {
		try {
			return this.KnotContainerWithName(e) != null;
		} catch {
			return !1;
		}
	}
	EvaluateFunction(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : [], n = arguments.length > 2 && arguments[2] !== void 0 && arguments[2];
		if (this.onEvaluateFunction !== null && this.onEvaluateFunction(e, t), this.IfAsyncWeCant("evaluate a function"), e == null) throw Error("Function is null");
		if (e == "" || e.trim() == "") throw Error("Function is empty or white space.");
		let r = this.KnotContainerWithName(e);
		if (r == null) throw Error("Function doesn't exist: '" + e + "'");
		let i = [];
		i.push(...this.state.outputStream), this._state.ResetOutput(), this.state.StartFunctionEvaluationFromGame(r, t);
		let a = new N();
		for (; this.canContinue;) a.Append(this.Continue());
		let o = a.toString();
		this._state.ResetOutput(i);
		let s = this.state.CompleteFunctionEvaluationFromGame();
		return this.onCompleteEvaluateFunction != null && this.onCompleteEvaluateFunction(e, t, o, s), n ? {
			returned: s,
			output: o
		} : s;
	}
	EvaluateExpression(e) {
		let t = this.state.callStack.elements.length;
		this.state.callStack.Push(E.Tunnel), this._temporaryEvaluationContainer = e, this.state.GoToStart();
		let n = this.state.evaluationStack.length;
		return this.Continue(), this._temporaryEvaluationContainer = null, this.state.callStack.elements.length > t && this.state.PopCallStack(), this.state.evaluationStack.length > n ? this.state.PopEvaluationStack() : null;
	}
	CallExternalFunction(e, t) {
		if (e === null) return j("funcName");
		let n = this._externals.get(e), r = null, i = n !== void 0;
		if (i && !n.lookAheadSafe && this._state.inStringEvaluation && this.Error("External function " + e + " could not be called because 1) it wasn't marked as lookaheadSafe when BindExternalFunction was called and 2) the story is in the middle of string generation, either because choice text is being generated, or because you have ink like \"hello {func()}\". You can work around this by generating the result of your function into a temporary variable before the string or choice gets generated: ~ temp x = " + e + "()"), i && !n.lookAheadSafe && this._stateSnapshotAtLastNewline !== null) return void (this._sawLookaheadUnsafeFunctionAfterNewline = !0);
		if (!i) {
			if (this.allowExternalFunctionFallbacks) return r = this.KnotContainerWithName(e), this.Assert(r !== null, "Trying to call EXTERNAL function '" + e + "' which has not been bound, and fallback ink function could not be found."), this.state.callStack.Push(E.Function, void 0, this.state.outputStream.length), void (this.state.divertedPointer = J.StartOf(r));
			this.Assert(!1, "Trying to call EXTERNAL function '" + e + "' which has not been bound (and ink fallbacks disabled).");
		}
		let a = [];
		for (let e = 0; e < t; ++e) {
			let e = O(this.state.PopEvaluationStack(), R).valueObject;
			a.push(e);
		}
		a.reverse();
		let o = n.function(a), s = null;
		o == null ? s = new Y() : (s = R.Create(o), this.Assert(s !== null, "Could not create ink value from returned object of type " + typeof o)), this.state.PushEvaluationStack(s);
	}
	BindExternalFunctionGeneral(e, t) {
		let n = !(arguments.length > 2 && arguments[2] !== void 0) || arguments[2];
		this.IfAsyncWeCant("bind an external function"), this.Assert(!this._externals.has(e), "Function '" + e + "' has already been bound."), this._externals.set(e, {
			function: t,
			lookAheadSafe: n
		});
	}
	TryCoerce(e) {
		return e;
	}
	BindExternalFunction(e, t) {
		let n = arguments.length > 2 && arguments[2] !== void 0 && arguments[2];
		this.Assert(t != null, "Can't bind a null function"), this.BindExternalFunctionGeneral(e, ((e) => {
			this.Assert(e.length >= t.length, "External function expected " + t.length + " arguments");
			let n = [];
			for (let t = 0, r = e.length; t < r; t++) n[t] = this.TryCoerce(e[t]);
			return t.apply(null, n);
		}), n);
	}
	UnbindExternalFunction(e) {
		this.IfAsyncWeCant("unbind an external a function"), this.Assert(this._externals.has(e), "Function '" + e + "' has not been bound."), this._externals.delete(e);
	}
	ValidateExternalBindings() {
		let e = null, t = null, n = arguments[1] || /* @__PURE__ */ new Set();
		if (arguments[0] instanceof K && (e = arguments[0]), arguments[0] instanceof M && (t = arguments[0]), e === null && t === null) {
			if (this.ValidateExternalBindings(this._mainContentContainer, n), this._hasValidatedExternals = !0, n.size == 0) this._hasValidatedExternals = !0;
			else {
				let e = "Error: Missing function binding for external";
				e += n.size > 1 ? "s" : "", e += ": '", e += Array.from(n).join("', '"), e += "' ", e += this.allowExternalFunctionFallbacks ? ", and no fallback ink function found." : " (ink fallbacks disabled)", this.Error(e);
			}
		} else if (e != null) {
			for (let t of e.content) t != null && t.hasValidName || this.ValidateExternalBindings(t, n);
			for (let [, t] of e.namedContent) this.ValidateExternalBindings(D(t, M), n);
		} else if (t != null) {
			let e = D(t, de);
			if (e && e.isExternal) {
				let t = e.targetPathString;
				if (t === null) return j("name");
				this._externals.has(t) || this.allowExternalFunctionFallbacks && this.mainContentContainer.namedContent.has(t) || n.add(t);
			}
		}
	}
	ObserveVariable(e, t) {
		if (this.IfAsyncWeCant("observe a new variable"), this._variableObservers === null && (this._variableObservers = /* @__PURE__ */ new Map()), !this.state.variablesState.GlobalVariableExistsWithName(e)) throw Error("Cannot observe variable '" + e + "' because it wasn't declared in the ink story.");
		this._variableObservers.has(e) ? this._variableObservers.get(e).push(t) : this._variableObservers.set(e, [t]);
	}
	ObserveVariables(e, t) {
		for (let n = 0, r = e.length; n < r; n++) this.ObserveVariable(e[n], t[n]);
	}
	RemoveVariableObserver(e, t) {
		if (this.IfAsyncWeCant("remove a variable observer"), this._variableObservers !== null) {
			if (t != null) {
				if (this._variableObservers.has(t)) {
					if (e != null) {
						let n = this._variableObservers.get(t);
						n != null && (n.splice(n.indexOf(e), 1), n.length === 0 && this._variableObservers.delete(t));
					} else this._variableObservers.delete(t);
				}
			} else if (e != null) {
				let t = this._variableObservers.keys();
				for (let n of t) {
					let t = this._variableObservers.get(n);
					t != null && (t.splice(t.indexOf(e), 1), t.length === 0 && this._variableObservers.delete(n));
				}
			}
		}
	}
	VariableStateDidChangeEvent(e, t) {
		if (this._variableObservers === null) return;
		let n = this._variableObservers.get(e);
		if (n !== void 0) {
			if (!(t instanceof R)) throw Error("Tried to get the value of a variable that isn't a standard type");
			let r = O(t, R);
			for (let t of n) t(e, r.valueObject);
		}
	}
	get globalTags() {
		return this.TagsAtStartOfFlowContainerWithPathString("");
	}
	TagsForContentAtPath(e) {
		return this.TagsAtStartOfFlowContainerWithPathString(e);
	}
	TagsAtStartOfFlowContainerWithPathString(e) {
		let t = new C(e), n = this.ContentAtPath(t).container;
		if (n === null) return j("flowContainer");
		for (;;) {
			let e = n.content[0];
			if (!(e instanceof K)) break;
			n = e;
		}
		let r = !1, i = null;
		for (let e of n.content) {
			let t = D(e, q);
			if (t != null) t.commandType == q.CommandType.BeginTag ? r = !0 : t.commandType == q.CommandType.EndTag && (r = !1);
			else {
				if (!r) break;
				{
					let t = D(e, H);
					t === null ? this.Error("Tag contained non-text content. Only plain text is allowed when using globalTags or TagsAtContentPath. If you want to evaluate dynamic content, you need to use story.Continue().") : (i === null && (i = []), t.value !== null && i.push(t.value));
				}
			}
		}
		return i;
	}
	BuildStringOfHierarchy() {
		let e = new N();
		return this.mainContentContainer.BuildStringOfHierarchy(e, 0, this.state.currentPointer.Resolve()), e.toString();
	}
	BuildStringOfContainer(e) {
		let t = new N();
		return e.BuildStringOfHierarchy(t, 0, this.state.currentPointer.Resolve()), t.toString();
	}
	NextContent() {
		if (this.state.previousPointer = this.state.currentPointer.copy(), !(!this.state.divertedPointer.isNull && (this.state.currentPointer = this.state.divertedPointer.copy(), this.state.divertedPointer = J.Null, this.VisitChangedContainersDueToDivert(), !this.state.currentPointer.isNull)) && !this.IncrementContentPointer()) {
			let e = !1;
			this.state.callStack.CanPop(E.Function) ? (this.state.PopCallStack(E.Function), this.state.inExpressionEvaluation && this.state.PushEvaluationStack(new Y()), e = !0) : this.state.callStack.canPopThread ? (this.state.callStack.PopThread(), e = !0) : this.state.TryExitFunctionEvaluationFromGame(), e && !this.state.currentPointer.isNull && this.NextContent();
		}
	}
	IncrementContentPointer() {
		let e = !0, t = this.state.callStack.currentElement.currentPointer.copy();
		if (t.index++, t.container === null) return j("pointer.container");
		for (; t.index >= t.container.content.length;) {
			e = !1;
			let n = D(t.container.parent, K);
			if (n instanceof K == 0) break;
			let r = n.content.indexOf(t.container);
			if (r == -1) break;
			if (t = new J(n, r), t.index++, e = !0, t.container === null) return j("pointer.container");
		}
		return e || (t = J.Null), this.state.callStack.currentElement.currentPointer = t.copy(), e;
	}
	TryFollowDefaultInvisibleChoice() {
		let e = this._state.currentChoices, t = e.filter(((e) => e.isInvisibleDefault));
		if (t.length == 0 || e.length > t.length) return !1;
		let n = t[0];
		return n.targetPath === null ? j("choice.targetPath") : n.threadAtGeneration === null ? j("choice.threadAtGeneration") : (this.state.callStack.currentThread = n.threadAtGeneration, this._stateSnapshotAtLastNewline !== null && (this.state.callStack.currentThread = this.state.callStack.ForkThread()), this.ChoosePath(n.targetPath, !1), !0);
	}
	NextSequenceShuffleIndex() {
		let e = D(this.state.PopEvaluationStack(), B);
		if (!(e instanceof B)) return this.Error("expected number of elements in sequence for shuffle index"), 0;
		let t = this.state.currentPointer.container;
		if (t === null) return j("seqContainer");
		if (e.value === null) return j("numElementsIntVal.value");
		let n = e.value, r = O(this.state.PopEvaluationStack(), B).value;
		if (r === null) return j("seqCount");
		let i = r / n, a = r % n, o = t.path.toString(), s = 0;
		for (let e = 0, t = o.length; e < t; e++) s += o.charCodeAt(e) || 0;
		let c = s + i + this.state.storySeed, l = new ct(Math.floor(c)), u = [];
		for (let e = 0; e < n; ++e) u.push(e);
		for (let e = 0; e <= a; ++e) {
			let t = l.next() % u.length, n = u[t];
			if (u.splice(t, 1), e == a) return n;
		}
		throw Error("Should never reach here");
	}
	Error(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1], n = new I(e);
		throw n.useEndLineNumber = t, n;
	}
	Warning(e) {
		this.AddError(e, !0);
	}
	AddError(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1], n = arguments.length > 2 && arguments[2] !== void 0 && arguments[2], r = this.currentDebugMetadata, i = t ? "WARNING" : "ERROR";
		if (r != null) {
			let t = n ? r.endLineNumber : r.startLineNumber;
			e = "RUNTIME " + i + ": '" + r.fileName + "' line " + t + ": " + e;
		} else e = this.state.currentPointer.isNull ? "RUNTIME " + i + ": " + e : "RUNTIME " + i + ": (" + this.state.currentPointer + "): " + e;
		this.state.AddError(e, t), t || this.state.ForceEnd();
	}
	Assert(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null;
		if (e == 0) throw t ??= "Story assert", /* @__PURE__ */ Error(t + " " + this.currentDebugMetadata);
	}
	get currentDebugMetadata() {
		let e, t = this.state.currentPointer;
		if (!t.isNull && t.Resolve() !== null && (e = t.Resolve().debugMetadata) !== null) return e;
		for (let n = this.state.callStack.elements.length - 1; n >= 0; --n) if (!(t = this.state.callStack.elements[n].currentPointer).isNull && t.Resolve() !== null && (e = t.Resolve().debugMetadata) !== null) return e;
		for (let t = this.state.outputStream.length - 1; t >= 0; --t) if ((e = this.state.outputStream[t].debugMetadata) !== null) return e;
		return null;
	}
	get mainContentContainer() {
		return this._temporaryEvaluationContainer ? this._temporaryEvaluationContainer : this._mainContentContainer;
	}
};
nn.inkVersionCurrent = 21, function(e) {
	var t;
	(t = e.OutputStateChange ||= {})[t.NoChange = 0] = "NoChange", t[t.ExtendedBeyondNewline = 1] = "ExtendedBeyondNewline", t[t.NewlineRemoved = 2] = "NewlineRemoved";
}(nn ||= {});
// src/engine/dialogue/whatIf.ts
function rn(e, t) {
	let n = e.variablesState, r = n.SetGlobal.bind(n), i = !1, a = (e, t) => {
		i = !0;
		try {
			n.$(e, t);
		} finally {
			i = !1;
		}
	};
	return n.SetGlobal = (e, n) => {
		let o = t();
		!i && e && o && e in o ? a(e, o[e]) : r(e, n);
	}, () => {
		for (let [e, r] of Object.entries(t() ?? {})) n.GlobalVariableExistsWithName(e) && a(e, r);
	};
}
// src/engine/dialogue/externals.ts
var $ = (e, t) => {
	if (typeof e != "string" || e.length === 0) throw Error(`${t} must be a non-empty string`);
	return e;
}, an = (e, t) => {
	if (typeof e != "number" || !Number.isFinite(e)) throw Error(`${t} must be a number`);
	return e;
}, on = (e, t) => {
	if (typeof e == "string" || typeof e == "number" || typeof e == "boolean") return e;
	throw Error(`${t} must be a string, number or boolean`);
}, sn = (e, t) => {
	let n = $(e, "character");
	if (!t.isCharacter(n)) throw Error(`unknown character "${n}"`);
	return n;
}, cn = {
	get: {
		params: ["path"],
		description: "Read a whitelisted state value, e.g. get(\"counters.ignored\")",
		run: ([e], t) => ({ value: t.read($(e, "path")) ?? 0 })
	},
	set_flag: {
		params: ["key", "value"],
		description: "Set a declared flag",
		run: ([e, t], n) => {
			let r = $(e, "key");
			if (!n.isFlag(r)) throw Error(`flag "${r}" is not declared in content/world/flags.json`);
			return { effects: [{
				type: "setFlag",
				key: r,
				value: on(t, "value")
			}] };
		}
	},
	inc: {
		params: ["counter", "by"],
		description: "Add to a declared counter",
		run: ([e, t], n) => {
			let r = $(e, "counter");
			if (!n.isCounter(r)) throw Error(`counter "${r}" is not declared in content/world/counters.json`);
			return { effects: [{
				type: "incrementCounter",
				key: r,
				by: an(t, "by")
			}] };
		}
	},
	change_relationship: {
		params: ["character", "delta"],
		description: "Change a sheep's relationship with the player (max ±3 per call)",
		run: ([e, t], n) => {
			let r = Math.max(-3, Math.min(3, an(t, "delta")));
			return { effects: [{
				type: "changeRelationship",
				character: sn(e, n),
				by: r,
				reason: n.knot
			}] };
		}
	},
	remember: {
		params: [
			"character",
			"about",
			"sentiment"
		],
		description: "Give a sheep a memory (sentiment -1, 0 or 1)",
		run: ([e, t, n], r) => {
			let i = Math.sign(an(n, "sentiment"));
			return { effects: [{
				type: "addCharacterMemory",
				character: sn(e, r),
				memory: {
					about: $(t, "about"),
					sentiment: i,
					salience: 3
				}
			}] };
		}
	},
	know: {
		params: [
			"character",
			"fact",
			"value"
		],
		description: "Record what a sheep now knows or believes",
		run: ([e, t, n], r) => ({ effects: [{
			type: "setCharacterKnowledge",
			character: sn(e, r),
			fact: $(t, "fact"),
			value: on(n, "value")
		}] })
	},
	trigger_event: {
		params: ["event"],
		description: "Ask the director to consider an event next (its conditions still apply)",
		run: ([e], t) => {
			let n = $(e, "event");
			if (!t.isEvent(n)) throw Error(`unknown event "${n}"`);
			return { effects: [{
				type: "queueEvent",
				event: n,
				when: "now"
			}] };
		}
	},
	add_dream_ingredient: {
		params: ["ingredient"],
		description: "Feed something from today into tonight's dream",
		run: ([e], t) => ({ effects: [{
			type: "addDreamIngredient",
			ingredient: $(e, "ingredient"),
			source: t.knot
		}] })
	},
	set_refusing: {
		params: ["character", "refusing"],
		description: "Make a sheep refuse (true) or agree (false) to jump the fence",
		run: ([e, t], n) => ({ effects: [{
			type: "setRefusing",
			character: sn(e, n),
			refusing: !!t
		}] })
	},
	set_count_target: {
		params: ["target"],
		description: "Change how many sheep must be counted tonight",
		run: ([e]) => ({ effects: [{
			type: "setCountingTarget",
			target: Math.max(1, Math.round(an(e, "target")))
		}] })
	}
};
// src/engine/dialogue/inkRuntime.ts
function ln(e) {
	let t = e.indexOf(":");
	return t < 0 ? {
		key: e.trim(),
		value: ""
	} : {
		key: e.slice(0, t).trim(),
		value: e.slice(t + 1).trim()
	};
}
var un = class {
	compiled;
	characters;
	host;
	stories = /* @__PURE__ */ new Map();
	active = null;
	speakerNames;
	held = null;
	holds = [];
	constructor(e, t, n) {
		this.compiled = e, this.characters = t, this.host = n, this.speakerNames = new Map(t.map((e) => [e.name.toLowerCase(), e.id]));
	}
	currentKnot(e, t) {
		let n = (t.state.currentPathString ?? t.state.previousPointer?.path?.toString() ?? "").split(".")[0];
		return n && !/^\d/.test(n) ? `${e}#${n}` : this.activeKnot ?? e;
	}
	get activeKnot() {
		return this.active ? `${this.active.file}#${this.active.knot}` : null;
	}
	story(e, t) {
		let n = this.stories.get(e);
		if (n) return n;
		let r = this.compiled[e];
		if (!r) throw Error(`ink file "${e}" is missing or failed to compile`);
		if (n = new nn(r), t) try {
			n.state.LoadJson(t);
		} catch {
			this.host.warn(`saved ink state for ${e} no longer fits the script; starting it fresh`);
		}
		for (let [t, r] of Object.entries(cn)) n.BindExternalFunction(t, (...t) => {
			let i = this.currentKnot(e, n), a = {
				knot: i,
				read: (e) => this.host.read(e),
				...this.host.externalContext(i)
			}, o = r.run(t, a);
			return o.effects?.length && this.host.applyEffects(o.effects, i), o.value ?? null;
		}, !1);
		n.onError = (e) => this.host.warn(`ink: ${e}`);
		let i = rn(n, () => this.held);
		return i(), this.holds.push(i), this.stories.set(e, n), n;
	}
	hold(e) {
		if (this.held = e, e) for (let e of this.holds) e();
	}
	snapshot() {
		let e = {};
		for (let [t, n] of this.stories) e[t] = n.state.ToJson();
		return e;
	}
	restore(e) {
		this.stories.clear(), this.holds = [];
		for (let [t, n] of Object.entries(e)) this.story(t, n);
	}
	start(e, t) {
		let [n, r] = e.split("#"), i = this.story(n);
		for (let [e, n] of Object.entries(t)) i.variablesState.GlobalVariableExistsWithName(e) && (i.variablesState[e] = this.host.read(n) ?? 0);
		i.ChoosePathString(r), this.active = {
			file: n,
			knot: r,
			story: i
		};
	}
	next() {
		let e = this.active;
		if (!e) return { kind: "end" };
		let t = e.story;
		for (; t.canContinue;) {
			let n = (t.Continue() ?? "").trim(), r = t.currentTags ?? [], i = r.map(ln), a = i.find((e) => e.key === "timeout");
			if (a && (e.pendingTimeout = Number(a.value) || void 0), n) return {
				kind: "line",
				...this.speaker(n, i),
				tags: r
			};
		}
		if (t.currentChoices.length > 0) {
			let n = t.currentChoices.map((e) => ({
				index: e.index,
				text: e.text,
				tags: e.tags ?? []
			})), r = n.find((e) => e.tags.some((e) => ln(e).key === "default")), i = {
				kind: "choices",
				choices: n,
				timeoutSeconds: e.pendingTimeout,
				defaultIndex: r?.index
			};
			return e.pendingTimeout && r === void 0 && (i.defaultIndex = n.length - 1), e.pendingTimeout = void 0, i;
		}
		return this.active = null, { kind: "end" };
	}
	choose(e) {
		let t = this.active;
		if (!t) throw Error("no active conversation");
		let n = t.story.currentChoices[e];
		if (!n) throw Error(`no choice ${e}`);
		return t.story.ChooseChoiceIndex(e), {
			text: n.text,
			tags: n.tags ?? []
		};
	}
	stop() {
		this.active = null;
	}
	get waitingForChoice() {
		return !!this.active && !this.active.story.canContinue && this.active.story.currentChoices.length > 0;
	}
	speaker(e, t) {
		let n = t.some((e) => e.key === "address" && e.value === "player"), r = t.find((e) => e.key === "speaker")?.value, i = e.match(/^([^:]{1,30}):\s+(.*)$/);
		if (i) {
			let e = this.speakerNames.get(i[1].trim().toLowerCase()), t = [
				"narrator",
				"datenkrake",
				"app"
			].find((e) => e === i[1].trim().toLowerCase());
			if (e || t) return {
				speaker: e ?? t,
				text: i[2],
				addressPlayer: n
			};
		}
		return {
			speaker: r ?? "narrator",
			text: e,
			addressPlayer: n
		};
	}
}, dn = () => {
	throw Error("this build only plays compiled Ink");
}, er = [];
function tr(e, t) {
	let n = e, r = t;
	for (;;) {
		let e = er.find((e) => e.from === r);
		if (!e) break;
		n = e.migrate(n), r = e.to;
	}
	return {
		...n,
		schemaVersion: r
	};
}
// src/engine/persistence/saveStore.ts
function nr(e, t) {
	return {
		format: "shleep-save",
		schemaVersion: 1,
		savedAt: (/* @__PURE__ */ new Date()).toISOString(),
		contentHash: t,
		state: e
	};
}
function rr(e) {
	let t = e;
	if (!t || t.format !== "shleep-save" || typeof t.schemaVersion != "number" || !t.state) throw Error("This is not a shleep save file.");
	if (t.schemaVersion > 1) throw Error(`This save comes from a newer version of the game (save v${t.schemaVersion}, game v1).`);
	let n = tr(t.state, t.schemaVersion);
	return {
		...t,
		schemaVersion: 1,
		state: n
	};
}
var ir = class {
	gameId;
	storage;
	constructor(e, t = globalThis.localStorage) {
		this.gameId = e, this.storage = t;
	}
	key(e) {
		return `shleep:${this.gameId}:save:${e}`;
	}
	load(e) {
		let t = this.storage.getItem(this.key(e));
		return t ? rr(JSON.parse(t)) : null;
	}
	save(e, t) {
		this.storage.setItem(this.key(e), JSON.stringify(t));
	}
	list() {
		let e = `shleep:${this.gameId}:save:`, t = [];
		for (let n = 0; n < this.storage.length; n++) {
			let r = this.storage.key(n);
			r?.startsWith(e) && t.push(r.slice(e.length));
		}
		return t;
	}
	delete(e) {
		this.storage.removeItem(this.key(e));
	}
}, ar = {
	WAKE: [],
	EXPLORE: [
		"goTo",
		"talkTo",
		"goToSleep"
	],
	INTERACT: [
		"goTo",
		"talkTo",
		"goToSleep"
	],
	ACTIVITIES: [
		"goTo",
		"talkTo",
		"goToSleep"
	],
	COUNT: ["countSheep"],
	SLEEP: [],
	DREAM: ["dreamComplete"]
}, or = [
	"continueDialogue",
	"chooseDialogueOption",
	"choiceTimedOut",
	"leaveConversation"
];
function sr(e, t = {}) {
	let n = t.compiledInk ?? dn(e.ink), r = {};
	for (let [e, t] of Object.entries(n)) t.json && (r[e] = t.json);
	let i = function(e) {
		return v(JSON.stringify(e)).toString(16);
	}(e), a = new o(t.save?.state ?? s(e, t.seed ?? Date.now() % 1e9)), c = /* @__PURE__ */ new Set(), l = [], d = [], f = [], p = [], m = null, h = null, g = 0, ee = !1, y = (e) => {
		l.push(e), t.onWarning?.(e);
	}, b = (e) => {
		d.push(e), d.length > 500 && d.shift();
		for (let t of c) t(e);
	}, x = (e) => p.forEach((t) => t(e)), S = (e) => `${e}-${++g}`, C = () => a.state, w = new Set(e.characters.map((e) => e.id)), T = new Set(e.flags.map((e) => e.key)), E = new Set(e.counters.map((e) => e.key)), ie = new Set(e.events.map((e) => e.id));
	function D(e, t, n) {
		if (!e?.length) return;
		let r = C();
		try {
			a.apply(e, {
				kind: t,
				ref: n
			});
		} catch (e) {
			y(`effects from ${t}:${n} were not applied: ${e.message}`);
			return;
		}
		let i = C();
		for (let t of e) {
			if (t.type === "changeRelationship") {
				let e = i.characters[t.character].relationship;
				b({
					type: "updateRelationship",
					character: t.character,
					value: e,
					delta: e - r.characters[t.character].relationship
				});
			}
			t.type === "setEnvironment" && b({
				type: "changeVillageEnvironment",
				changes: { [t.key]: t.value }
			}), t.type === "removeFromLine" && b({
				type: "sheepRemoved",
				sheep: t.character,
				by: n
			});
		}
	}
	let O = new un(r, e.characters, {
		applyEffects: (e, t) => D(e, "ink", t),
		read: (e) => h?.[e] ?? u(C(), e),
		externalContext: () => ({
			isCharacter: (e) => w.has(e),
			isFlag: (e) => T.has(e),
			isCounter: (e) => E.has(e),
			isEvent: (e) => ie.has(e)
		}),
		warn: y
	});
	t.save?.state.ink && O.restore(t.save.state.ink);
	function k(t, n = 0, r) {
		if (m || n > 4) return !1;
		let i = ne(C(), e, {
			trigger: t,
			location: r
		});
		return f.push({
			trigger: t,
			candidates: i.candidates,
			picked: i.pick?.id ?? null,
			at: C().seq
		}), f.length > 50 && f.shift(), !i.pick || !i.explanation ? !1 : (A(i.pick, i.explanation, n), !0);
	}
	function A(e, t, n = 0) {
		a.update((n) => {
			n.history.events.push({
				event: e.id,
				at: {
					day: n.progression.day,
					phase: n.progression.phase,
					seq: n.seq
				},
				explanation: t
			}), n.progression.eventQueue = n.progression.eventQueue.filter((t) => t.event !== e.id || t.when !== "now");
		}), x({
			type: "eventTriggered",
			event: e.id,
			explanation: t
		}), b({
			type: "showNarrativeEvent",
			event: e.id,
			description: e.description
		}), D(e.effectsOnStart, "event", e.id), e.content.kind === "ink" ? (m = {
			def: e,
			explanation: t,
			correlationId: S("conv")
		}, oe(e.content.knot)) : (e.content.kind === "command" && b(e.content.command), D(e.effects, "event", e.id), P(t.trigger, n + 1));
	}
	let ae = Object.assign({}, ...e.characters.map((e) => e.inkBindings ?? {}));
	function oe(e) {
		try {
			O.start(e, ae);
		} catch (t) {
			y(`could not start ${e}: ${t.message}`), N();
			return;
		}
		a.update((t) => t.history.conversations.push({
			knot: e,
			at: {
				day: t.progression.day,
				phase: t.progression.phase,
				seq: t.seq
			}
		})), b({
			type: "startConversation",
			knot: e,
			correlationId: m?.correlationId ?? S("conv")
		}), se();
	}
	function se() {
		let e;
		try {
			e = O.next();
		} catch (t) {
			y(`ink error: ${t.message}`), e = { kind: "end" };
		}
		if (e.kind === "line") {
			for (let t of e.tags.map(ln)) t.key === "anim" && e.speaker && w.has(e.speaker) && b({
				type: "setCharacterAnimation",
				character: e.speaker,
				animation: t.value
			}), t.key === "fx" && b({
				type: "playEffect",
				effect: t.value
			}), t.key === "glitch" && b({
				type: "glitchUi",
				intensity: Number(t.value) || 1
			}), t.key === "skin" && b({
				type: "setSkin",
				skin: t.value
			});
			b({
				type: "showDialogueLine",
				speaker: e.speaker,
				text: e.text,
				tags: e.tags,
				addressPlayer: e.addressPlayer
			});
		} else e.kind === "choices" ? (b({
			type: "showChoices",
			choices: e.choices.map((e) => ({
				index: e.index,
				text: e.text,
				tags: e.tags
			})),
			timeoutSeconds: e.timeoutSeconds,
			defaultIndex: e.defaultIndex
		}), j = e.defaultIndex) : N();
	}
	let j;
	function M(e, t) {
		let n = O.activeKnot ?? "unknown", r;
		try {
			r = O.choose(e);
		} catch (e) {
			b({
				type: "actionRejected",
				action: "chooseDialogueOption",
				reason: e.message
			});
			return;
		}
		j = void 0, D([{
			type: "recordChoice",
			context: n,
			option: r.text,
			silent: t || void 0
		}], "ink", n), se();
	}
	function N(e = !1) {
		let t = m;
		m = null, a.update((e) => {
			let t = e.history.conversations.at(-1);
			t && !t.endedAt && (t.endedAt = {
				day: e.progression.day,
				phase: e.progression.phase,
				seq: e.seq
			}), e.ink = O.snapshot();
		}), t && (b({
			type: "endConversation",
			correlationId: t.correlationId
		}), e || D(t.def.effects, "event", t.def.id), x({
			type: "conversationEnded",
			knot: t.def.content.kind === "ink" ? t.def.content.knot : t.def.id
		})), k("conversationEnd") || P(null, 0);
	}
	function P(e, t, n) {
		m || e && k(e, t, n) || C().progression.eventQueue.some((e) => e.when === "now") && k("conversationEnd", t + 1) || (R(), W());
	}
	function F(t, n) {
		return e.phases.transitions.filter((e) => e.from === t && e.on === n);
	}
	function I(t) {
		let n = F(C().progression.phase, t);
		if (n.length === 0) return {
			ok: !1,
			reason: `no ${t} transition from ${C().progression.phase}`
		};
		for (let r of n) {
			let { passed: n, results: i } = _(r.conditions, C());
			if (n) {
				if (t === "goToSleep" || t === "morningDone") {
					let n = re(C(), e, t === "goToSleep" ? [
						"arrive",
						"talk",
						"phaseEnter"
					] : ["phaseEnter"]);
					if (n.length > 0) return {
						ok: !1,
						reason: r.blockedMessage ?? `still to happen: ${n.map((e) => e.description).join("; ")}`
					};
				}
				return L(r), { ok: !0 };
			}
			if (t !== "auto") return {
				ok: !1,
				reason: r.blockedMessage ?? i.filter((e) => !e.passed).map((e) => e.reason).join("; ")
			};
		}
		return {
			ok: !1,
			reason: "conditions not met"
		};
	}
	function L(e) {
		let t = C().progression.phase;
		a.update((t) => {
			if (t.progression.phase = e.to, e.advancesDay) {
				t.progression.day += 1;
				for (let e of t.progression.eventQueue) e.when === "nextMorning" && (e.when = "now");
			}
		}), D(e.effects, "phase", `${t}->${e.to}`), x({
			type: "phaseChanged",
			from: t,
			to: e.to
		}), b({
			type: "setPhase",
			phase: e.to,
			day: C().progression.day
		}), ce(e.to);
	}
	function ce(e) {
		e === "COUNT" && z(), e === "DREAM" && b({
			type: "enterDream",
			correlationId: S("dream"),
			placeholder: !0,
			text: "You drift off. (Dreams arrive with the dream composer.)"
		}), e === "DREAM" ? W() : P("phaseEnter", 0);
	}
	function R() {
		let e = C().counting;
		C().progression.phase === "COUNT" && e.active && e.counted >= e.target && H();
		for (let e = 0; e < 3 && !m; e++) {
			let e = C().progression.phase;
			if (!(F(e, "auto").length ? I("auto") : F(e, "morningDone").length ? I("morningDone") : { ok: !1 }).ok || C().progression.phase === e) break;
		}
	}
	function z() {
		let t = C().progression.day, n = e.countingNights.filter((e) => t >= e.dayMin && (e.dayMax === void 0 || t <= e.dayMax) && _(e.conditions, C()).passed).sort((e, t) => (t.priority ?? 0) - (e.priority ?? 0))[0];
		if (!n) {
			y(`no counting night defined for day ${t}`);
			return;
		}
		let r = 0, i = n.line.map((e) => e === "flock" ? `flock_${++r}` : e), o = S("count");
		a.update((e) => {
			e.counting = {
				active: !0,
				correlationId: o,
				nightId: n.id,
				target: n.target,
				counted: 0,
				line: i,
				jumped: [],
				refusing: [],
				removed: []
			};
		}), B();
	}
	function B() {
		let t = C().counting;
		b({
			type: "startCountingSequence",
			correlationId: t.correlationId ?? "",
			target: t.target,
			counted: t.counted,
			line: t.line.map((t) => ({
				id: t,
				asset: e.characters.find((e) => e.id === t)?.asset ?? "sheep_flock"
			}))
		});
	}
	function V() {
		let e = C().counting;
		if (!e.active) return U("countSheep", "nobody is counting right now");
		e.line.length === 0 && a.update((e) => e.counting.line.push(`flock_x${e.seq}`));
		let t = C().counting.line[0], n = C().progression.flags.strike === !0;
		if (n || C().counting.refusing.includes(t)) {
			b({
				type: "sheepRefused",
				sheep: t,
				strike: n
			}), x({
				type: "sheepRefused",
				sheep: t
			}), P("refusal", 0);
			return;
		}
		a.update((e) => {
			e.counting.line.shift(), e.counting.jumped.push(t), e.counting.counted += 1;
		});
		let r = C().counting.counted;
		b({
			type: "sheepJumped",
			sheep: t,
			counted: r,
			target: C().counting.target
		}), x({
			type: "sheepCounted",
			sheep: t,
			counted: r
		}), k("countBeat") || (r >= C().counting.target ? H() : W());
	}
	function H() {
		let e = C().counting;
		e.counted < e.target || I("countingComplete").ok && (a.update((e) => e.counting.active = !1), b({
			type: "countingComplete",
			correlationId: e.correlationId ?? ""
		}));
	}
	function U(e, t) {
		b({
			type: "actionRejected",
			action: e,
			reason: t
		});
	}
	function W() {
		t.saveStore && !m && (a.update((e) => e.ink = O.snapshot()), t.saveStore.save(t.autosaveSlot ?? "auto", nr(C(), i)));
	}
	function G() {
		let t = C();
		b({
			type: "setSkin",
			skin: t.village.environment.skin ?? e.phases.initialSkin ?? "game"
		}), b({
			type: "setPhase",
			phase: t.progression.phase,
			day: t.progression.day
		}), t.progression.phase === "COUNT" && t.counting.active && B(), t.progression.phase === "DREAM" ? ce("DREAM") : P("phaseEnter", 0);
	}
	let le = {
		events: () => e.events.map((e) => ({
			...te(e, C()),
			description: e.description,
			type: e.type,
			triggers: e.triggers,
			timesFired: C().history.events.filter((t) => t.event === e.id).length
		})),
		triggerEvent: (t) => {
			let n = e.events.find((e) => e.id === t);
			n && !m && A(n, {
				event: t,
				selected: !0,
				trigger: "manual",
				why: "manual",
				conditions: te(n, C()).conditions,
				competing: []
			});
		},
		setFlag: (e, t) => D([{
			type: "setFlag",
			key: e,
			value: t
		}], "debug", "panel"),
		setCounter: (e, t) => D([{
			type: "incrementCounter",
			key: e,
			by: t - (C().progression.counters[e] ?? 0)
		}], "debug", "panel"),
		setPhase: (e) => {
			a.update((t) => t.progression.phase = e), b({
				type: "setPhase",
				phase: e,
				day: C().progression.day
			}), ce(e);
		},
		hold: (e) => {
			for (let [t, n] of Object.entries(e ?? h ?? {})) {
				let [e, r, i] = t.split(".");
				e === "flags" && r && le.setFlag(r, n), e === "counters" && r && le.setCounter(r, Number(n)), e === "characters" && i === "relationship" && D([{
					type: "changeRelationship",
					character: r,
					by: Number(n) - (C().characters[r]?.relationship ?? 0)
				}], "debug", "panel");
			}
			h = e, O.hold(e);
		},
		lastSelections: () => [...f],
		warnings: () => [...l],
		commandLog: () => [...d],
		save: () => (a.update((e) => e.ink = O.snapshot()), nr(C(), i))
	};
	return {
		dispatch: function(n) {
			if (n.type === "start") {
				if (ee) return U("start", "already started");
				if (ee = !0, t.save) return G();
				b({
					type: "setSkin",
					skin: e.phases.initialSkin ?? "game"
				}), b({
					type: "setPhase",
					phase: C().progression.phase,
					day: C().progression.day
				}), ce(C().progression.phase);
				return;
			}
			if (!ee) return U(n.type, "engine not started");
			if (m || O.activeKnot) return or.includes(n.type) ? n.type === "continueDialogue" ? se() : n.type === "chooseDialogueOption" ? M(n.index, !1) : n.type === "choiceTimedOut" ? j === void 0 ? U(n.type, "this choice has no timeout") : M(j, !0) : n.type === "leaveConversation" ? m?.def.leavable ? (j = void 0, O.stop(), N(!0)) : U(n.type, "this conversation can't be left") : void 0 : U(n.type, "a conversation is running");
			if (or.includes(n.type)) return U(n.type, "no conversation is running");
			let r = C().progression.phase;
			if (!(n.type === "goTo" && e.locations.some((e) => e.id === n.location && e.anytime)) && !ar[r].includes(n.type)) return U(n.type, `not possible during ${r}`);
			switch (n.type) {
				case "countSheep": return V();
				case "goToSleep": {
					let e = I("goToSleep");
					e.ok || U("goToSleep", e.reason ?? "not yet");
					return;
				}
				case "dreamComplete": {
					let e = I("dreamComplete");
					e.ok || U("dreamComplete", e.reason ?? "not yet");
					return;
				}
				case "goTo": return P("arrive", 0, n.location);
				case "talkTo": {
					let t = e.characters.find((e) => e.id === n.character)?.conversations.filter((e) => _(e.conditions, C()).passed).sort((e, t) => (t.priority ?? 0) - (e.priority ?? 0))[0];
					return t ? oe(t.knot) : U("talkTo", `${n.character} has nothing to say right now`);
				}
			}
		},
		subscribe(e) {
			return c.add(e), () => c.delete(e);
		},
		onState(e) {
			return a.subscribe((t) => e(t));
		},
		get state() {
			return C();
		},
		content: e,
		contentHash: i,
		debug: le
	};
}
// \0virtual:shleep-content
var cr = {
	characters: [
		{
			id: "colleague",
			name: "Colleague",
			asset: "sheep_colleague",
			personality: "One of the sheep on duty at the fence. Wants no trouble.",
			traits: ["cautious", "quiet"],
			initialGoals: [],
			initialConcerns: [],
			inkFile: "fence",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Stands at the fence of the wide meadow, not in the village, so there is no default location."
			}
		},
		{
			id: "dolly",
			name: "Dolly",
			asset: "sheep_dolly",
			personality: "A twin. Is sure that Mary is the clone.",
			traits: ["proud", "quick"],
			initialGoals: [],
			initialConcerns: [],
			inkFile: "fence",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Stands at the fence of the wide meadow, not in the village, so there is no default location."
			}
		},
		{
			id: "dreamer",
			name: "Dreamer",
			asset: "sheep_dreamer",
			look: {
				wool: "cream",
				face: "light",
				accessory: "nightcap"
			},
			personality: "Fascinated by dreams and distant places. Enthusiastic, quick to join a cause.",
			traits: [
				"enthusiastic",
				"curious",
				"romantic"
			],
			initialGoals: ["see_beyond_the_hills"],
			initialConcerns: [],
			inkFile: "dreamer",
			conversations: [{
				knot: "dreamer#day_chat",
				priority: 1
			}],
			dreamAssociations: [],
			defaultLocation: "village",
			meta: { status: "draft" }
		},
		{
			id: "engineer",
			name: "Engineer",
			asset: "sheep_engineer",
			look: {
				wool: "cream",
				face: "brown",
				accessory: "bell"
			},
			personality: "Curious and inventive. Wants to build a lighthouse to see what lies beyond the hills.",
			traits: [
				"curious",
				"inventive",
				"practical"
			],
			initialGoals: ["build_lighthouse"],
			initialConcerns: [],
			inkFile: "engineer",
			inkBindings: { lighthouse_built: "flags.lighthouse_built" },
			conversations: [{
				knot: "engineer#engineer_sheep",
				priority: 1
			}],
			dreamAssociations: [],
			defaultLocation: "workshop",
			meta: { status: "draft" }
		},
		{
			id: "helpy",
			name: "Helpy",
			asset: "robot_helpy",
			personality: "Your Sleep Success Friend, the robot at shleep care. Endlessly kind, proud of every case, and no help at all. Hears yes in every answer.",
			traits: [
				"overeager",
				"kind",
				"unhelpful"
			],
			initialGoals: ["solve_everything"],
			initialConcerns: [],
			inkFile: "deepwood",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Lives in the telephone house at the end of the deep wood, not in the village, so there is no default location."
			}
		},
		{
			id: "mary",
			name: "Mary",
			asset: "sheep_mary",
			personality: "A twin. Is sure that Dolly is the clone.",
			traits: ["proud", "quick"],
			initialGoals: [],
			initialConcerns: [],
			inkFile: "fence",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Stands at the fence of the wide meadow, not in the village, so there is no default location."
			}
		},
		{
			id: "merchant",
			name: "Merchant",
			asset: "sheep_merchant",
			personality: "The shopkeeper from the mountain, on the road with a cart. Sells what sells.",
			traits: ["cheerful", "quick to sell"],
			initialGoals: [],
			initialConcerns: [],
			inkFile: "fence",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Comes to the hill on the sixth evening, so there is no default location."
			}
		},
		{
			id: "news",
			name: "News",
			asset: "sheep_news",
			personality: "The worried one. A friend of Benjamin, too honest for this job.",
			traits: [
				"worried",
				"honest",
				"loud"
			],
			initialGoals: [],
			initialConcerns: [],
			inkFile: "fence",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Stands at the fence of the wide meadow, not in the village, so there is no default location."
			}
		},
		{
			id: "nightcap",
			name: "Nightcap",
			asset: "sheep_nightcap",
			personality: "The sheep in front, always in the blue nightcap. A professional: the show goes on, whatever happens.",
			traits: [
				"disciplined",
				"loyal",
				"strict"
			],
			initialGoals: [],
			initialConcerns: [],
			inkFile: "fence",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Stands at the fence of the wide meadow, not in the village, so there is no default location."
			}
		},
		{
			id: "philosopher",
			name: "Philosopher",
			asset: "sheep_philosopher",
			look: {
				wool: "grey",
				face: "dark",
				accessory: "scarf"
			},
			personality: "Reflective, dry, occasionally funny. Questions the fence, the counting and the glass between the sheep and the player.",
			traits: [
				"reflective",
				"observant",
				"meta"
			],
			initialGoals: ["understand_the_counting"],
			initialConcerns: ["missing_sheep"],
			inkFile: "philosopher",
			inkBindings: {
				ignored: "counters.ignored",
				scolded: "counters.scolded",
				listened: "counters.listened",
				listening: "flags.player_listening",
				strike: "flags.strike",
				rel_philosopher: "characters.philosopher.relationship"
			},
			conversations: [{
				knot: "philosopher#day_chat",
				priority: 1
			}],
			dreamAssociations: [],
			defaultLocation: "village_well",
			meta: { status: "draft" }
		},
		{
			id: "sheep",
			name: "Sheep",
			asset: "sheep_sheep",
			personality: "Whichever sheep the player has just tapped, when it does not matter which.",
			traits: ["impatient"],
			initialGoals: [],
			initialConcerns: [],
			inkFile: "fence",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Stands at the fence of the wide meadow, not in the village, so there is no default location."
			}
		},
		{
			id: "wooly",
			name: "Wooly",
			asset: "sheep_wooly",
			personality: "Soft wool, soft nature. Eats when it is worried.",
			traits: ["soft", "worried"],
			initialGoals: [],
			initialConcerns: [],
			inkFile: "fence",
			conversations: [],
			dreamAssociations: [],
			defaultLocation: null,
			meta: {
				status: "review",
				notes: "Stands at the fence of the wide meadow, not in the village, so there is no default location."
			}
		}
	],
	events: [
		{
			id: "deep_wood_walk",
			type: "conditional_story",
			description: "The walk into the deep wood: the lights go out, the Kraken takes the last one, and shleep care answers",
			triggers: ["arrive"],
			location: "deep_wood",
			conditions: [],
			priority: 50,
			characters: ["helpy"],
			content: {
				kind: "ink",
				knot: "deepwood#forest"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_evening_first",
			type: "conditional_story",
			description: "The very first visit: the app says hello, asks for a name, and the first evening begins",
			triggers: ["arrive"],
			location: "fence_first",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#first_time"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_evening_1",
			type: "conditional_story",
			description: "Somebody who was here before, but never fell asleep",
			triggers: ["arrive"],
			location: "fence_1",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#evening_1"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_evening_2",
			type: "conditional_story",
			description: "The second evening: Benjamin is missing",
			triggers: ["arrive"],
			location: "fence_2",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#evening_2"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_evening_3",
			type: "conditional_story",
			description: "The third evening: something takes the sheep with the nightcap",
			triggers: ["arrive"],
			location: "fence_3",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#evening_3"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_evening_4",
			type: "conditional_story",
			description: "The fourth evening: the search for Benjamin",
			triggers: ["arrive"],
			location: "fence_4",
			conditions: [],
			priority: 50,
			characters: ["news"],
			content: {
				kind: "ink",
				knot: "fence#evening_4"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_evening_5",
			type: "conditional_story",
			description: "The fifth evening: what the koi saw",
			triggers: ["arrive"],
			location: "fence_5",
			conditions: [],
			priority: 50,
			characters: ["news"],
			content: {
				kind: "ink",
				knot: "fence#evening_5"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_evening_6",
			type: "conditional_story",
			description: "The sixth evening: the dark lighthouse, a cart, and three balloons",
			triggers: ["arrive"],
			location: "fence_6",
			conditions: [],
			priority: 50,
			characters: ["news"],
			content: {
				kind: "ink",
				knot: "fence#evening_6"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_day_1",
			type: "conditional_story",
			description: "The day after evening 1: sun, moon, and the app wants to be opened",
			triggers: ["arrive"],
			location: "fence_day_1",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#day_1"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_day_2",
			type: "conditional_story",
			description: "The day after evening 2: sun, moon, and the app wants to be opened",
			triggers: ["arrive"],
			location: "fence_day_2",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#day_2"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_day_3",
			type: "conditional_story",
			description: "The day after evening 3: sun, moon, and the app wants to be opened",
			triggers: ["arrive"],
			location: "fence_day_3",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#day_3"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_day_4",
			type: "conditional_story",
			description: "The day after evening 4: sun, moon, and the app wants to be opened",
			triggers: ["arrive"],
			location: "fence_day_4",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#day_4"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_day_5",
			type: "conditional_story",
			description: "The day after evening 5: sun, moon, and the app wants to be opened",
			triggers: ["arrive"],
			location: "fence_day_5",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#day_5"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "fence_day_6",
			type: "conditional_story",
			description: "The day after evening 6: sun, moon, and the app wants to be opened",
			triggers: ["arrive"],
			location: "fence_day_6",
			conditions: [],
			priority: 50,
			characters: ["nightcap"],
			content: {
				kind: "ink",
				knot: "fence#day_6"
			},
			effects: [],
			leavable: !0,
			repeat: {},
			meta: { status: "review" }
		},
		{
			id: "morning_after_prologue",
			type: "morning",
			description: "The first morning: the Philosopher remembers how the player treated them",
			triggers: ["phaseEnter"],
			dayMin: 1,
			dayMax: 1,
			conditions: [],
			priority: 100,
			essential: !0,
			characters: ["philosopher", "dreamer"],
			content: {
				kind: "ink",
				knot: "philosopher#morning1"
			},
			effects: [{
				type: "setEnvironment",
				key: "skin",
				value: "game"
			}],
			effectsOnStart: [],
			once: !0
		},
		{
			id: "day1_village_hint",
			type: "village_event",
			description: "A hint that the village opens in stage 2",
			triggers: ["phaseEnter"],
			dayMin: 1,
			phases: ["EXPLORE"],
			conditions: [],
			priority: 10,
			content: {
				kind: "command",
				command: {
					type: "toast",
					text: "The village opens in stage 2. Talk to a sheep, or go to sleep and count again."
				}
			},
			effects: [],
			once: !0
		},
		{
			id: "prologue_welcome",
			type: "conditional_story",
			description: "The app introduces itself as a plain sleep aid",
			triggers: ["phaseEnter"],
			dayMax: 0,
			phases: ["COUNT"],
			conditions: [],
			priority: 10,
			content: {
				kind: "command",
				command: {
					type: "toast",
					text: "Tap to count the sheep. Sleep well."
				}
			},
			effects: [],
			once: !0
		},
		{
			id: "tentacle_grab",
			type: "octopus_intervention",
			description: "A tentacle grabs sheep number seven in the background",
			triggers: ["countBeat"],
			dayMax: 0,
			phases: ["COUNT"],
			conditions: [{
				type: "number",
				key: "counting.counted",
				operator: "greaterThanOrEqual",
				value: 6
			}],
			priority: 100,
			essential: !0,
			content: {
				kind: "command",
				command: {
					type: "playEffect",
					effect: "tentacle_grab",
					target: "lost_sheep"
				}
			},
			effects: [
				{
					type: "removeFromLine",
					character: "lost_sheep"
				},
				{
					type: "setFlag",
					key: "sheep_taken",
					value: !0
				},
				{
					type: "raiseIntrusion",
					to: 1,
					reason: "first grab"
				},
				{
					type: "setRefusing",
					character: "philosopher",
					refusing: !0
				},
				{
					type: "setEnvironment",
					key: "tentacle_seen",
					value: !0
				},
				{
					type: "addDreamIngredient",
					ingredient: "forgotten_sheep",
					source: "tentacle_grab",
					strength: 2
				}
			],
			once: !0
		},
		{
			id: "philosopher_plea",
			type: "mandatory_story",
			description: "The Philosopher breaks the fourth wall and asks the player for help",
			triggers: ["refusal"],
			phases: ["COUNT"],
			conditions: [{
				type: "flag",
				key: "sheep_taken",
				operator: "equals",
				value: !0
			}],
			priority: 100,
			characters: ["philosopher"],
			content: {
				kind: "ink",
				knot: "prologue#plea"
			},
			effects: [],
			once: !0
		},
		{
			id: "plea_again",
			type: "conditional_story",
			description: "Ignored, the Philosopher pleads again",
			triggers: ["refusal"],
			phases: ["COUNT"],
			conditions: [{
				type: "eventHappened",
				event: "philosopher_plea"
			}, {
				type: "flag",
				key: "player_listening",
				operator: "notEquals",
				value: !0
			}],
			priority: 90,
			essential: !0,
			characters: ["philosopher"],
			content: {
				kind: "ink",
				knot: "prologue#plea_again"
			},
			effects: [],
			once: !0
		},
		{
			id: "dreamer_joins",
			type: "conditional_story",
			description: "The Dreamer joins the Philosopher and refuses to jump too",
			triggers: ["refusal"],
			phases: ["COUNT"],
			conditions: [{
				type: "eventHappened",
				event: "plea_again"
			}, {
				type: "flag",
				key: "player_listening",
				operator: "notEquals",
				value: !0
			}],
			priority: 80,
			essential: !0,
			characters: ["philosopher", "dreamer"],
			effectsOnStart: [{
				type: "setRefusing",
				character: "dreamer",
				refusing: !0
			}],
			content: {
				kind: "ink",
				knot: "prologue#dreamer_joins"
			},
			effects: [],
			once: !0
		},
		{
			id: "strike_begins",
			type: "conditional_story",
			description: "The whole flock goes on strike",
			triggers: ["refusal"],
			phases: ["COUNT"],
			conditions: [{
				type: "eventHappened",
				event: "dreamer_joins"
			}, {
				type: "flag",
				key: "player_listening",
				operator: "notEquals",
				value: !0
			}],
			priority: 70,
			essential: !0,
			characters: [
				"engineer",
				"dreamer",
				"philosopher"
			],
			content: {
				kind: "ink",
				knot: "prologue#strike_begins"
			},
			effects: [],
			once: !0
		},
		{
			id: "strike_signs",
			type: "ambient",
			description: "Striking sheep hold up tiny signs",
			triggers: ["refusal"],
			phases: ["COUNT"],
			conditions: [{
				type: "flag",
				key: "strike",
				operator: "equals",
				value: !0
			}, {
				type: "eventHappened",
				event: "strike_begins"
			}],
			priority: 10,
			weight: 3,
			content: {
				kind: "ink",
				knot: "prologue#strike_signs"
			},
			effects: [],
			repeat: {}
		},
		{
			id: "strike_sit",
			type: "ambient",
			description: "The Engineer sits on the fence and refuses to budge",
			triggers: ["refusal"],
			phases: ["COUNT"],
			conditions: [{
				type: "flag",
				key: "strike",
				operator: "equals",
				value: !0
			}, {
				type: "eventHappened",
				event: "strike_begins"
			}],
			priority: 10,
			weight: 2,
			content: {
				kind: "ink",
				knot: "prologue#strike_sit"
			},
			effects: [],
			repeat: {}
		},
		{
			id: "strike_dreamer",
			type: "ambient",
			description: "The Dreamer narrates the strike as an adventure",
			triggers: ["refusal"],
			phases: ["COUNT"],
			conditions: [{
				type: "flag",
				key: "strike",
				operator: "equals",
				value: !0
			}, {
				type: "eventHappened",
				event: "strike_begins"
			}],
			priority: 10,
			weight: 1,
			content: {
				kind: "ink",
				knot: "prologue#strike_dreamer"
			},
			effects: [],
			repeat: {}
		},
		{
			id: "tentacle_peek",
			type: "ambient",
			description: "After the player listens, a tentacle tip peeks over the hill",
			triggers: ["countBeat"],
			dayMax: 0,
			phases: ["COUNT"],
			conditions: [{
				type: "flag",
				key: "player_listening",
				operator: "equals",
				value: !0
			}, {
				type: "number",
				key: "counting.counted",
				operator: "greaterThanOrEqual",
				value: 10
			}],
			priority: 5,
			content: {
				kind: "command",
				command: {
					type: "playEffect",
					effect: "tentacle_peek"
				}
			},
			effects: [],
			once: !0
		}
	],
	locations: [
		{
			id: "meadow_fence",
			name: "The fence",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: ["village"]
		},
		{
			id: "village",
			name: "Village",
			asset: "loc_village",
			unlockedByDefault: !0,
			adjacent: [
				"meadow_fence",
				"workshop",
				"village_well"
			]
		},
		{
			id: "workshop",
			name: "Engineer's workshop",
			asset: "loc_workshop",
			unlockedByDefault: !0,
			adjacent: ["village"]
		},
		{
			id: "village_well",
			name: "Village well",
			asset: "loc_well",
			unlockedByDefault: !0,
			adjacent: ["village"]
		},
		{
			id: "lighthouse_area",
			name: "Lighthouse hill",
			asset: "loc_lighthouse",
			unlockedByDefault: !1,
			adjacent: ["village"]
		},
		{
			id: "deep_wood",
			name: "Deep wood",
			asset: "loc_deep_wood",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_first",
			name: "The fence, a new player",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_1",
			name: "The fence, first evening",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_2",
			name: "The fence, second evening",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_3",
			name: "The fence, third evening",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_4",
			name: "The fence, fourth evening",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_5",
			name: "The fence, fifth evening",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_6",
			name: "The fence, sixth evening",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_day_1",
			name: "The day after evening 1",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_day_2",
			name: "The day after evening 2",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_day_3",
			name: "The day after evening 3",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_day_4",
			name: "The day after evening 4",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_day_5",
			name: "The day after evening 5",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		},
		{
			id: "fence_day_6",
			name: "The day after evening 6",
			asset: "loc_fence",
			unlockedByDefault: !0,
			adjacent: [],
			anytime: !0
		}
	],
	objects: [],
	countingNights: [{
		id: "prologue_night",
		dayMin: 0,
		dayMax: 0,
		target: 12,
		line: [
			"flock",
			"flock",
			"flock",
			"flock",
			"flock",
			"flock",
			"lost_sheep",
			"philosopher",
			"flock",
			"dreamer",
			"flock",
			"engineer",
			"flock",
			"flock",
			"flock",
			"flock"
		]
	}, {
		id: "ordinary_night",
		dayMin: 1,
		target: 10,
		line: [
			"flock",
			"flock",
			"flock",
			"engineer",
			"flock",
			"flock",
			"dreamer",
			"flock",
			"philosopher",
			"flock",
			"flock",
			"flock"
		]
	}],
	flags: [
		{
			key: "sheep_taken",
			description: "The tentacle took sheep number seven during the first count"
		},
		{
			key: "player_listening",
			description: "The player has agreed to listen to the sheep"
		},
		{
			key: "strike",
			description: "The sheep refuse to jump until the player listens"
		},
		{
			key: "lighthouse_built",
			description: "The engineer's lighthouse stands (stage 2)"
		},
		{
			key: "seen_hq",
			description: "The player followed the pipe and saw who runs shleep"
		}
	],
	counters: [
		{
			key: "ignored",
			description: "Times the player ignored a plea (including silence)"
		},
		{
			key: "scolded",
			description: "Times the player told a sheep off"
		},
		{
			key: "listened",
			description: "Times the player chose to listen"
		},
		{
			key: "asked_helpy",
			description: "Questions the player asked at shleep care"
		}
	],
	ink: {
		deepwood: "// The walk behind the bluebell path: the dark wood, the Kraken, shleep care and HQ.\n// Played in the wide meadow (meadow3d/level/deep/deep.js). After a change: npm run build:level.\n//\n// Who speaks:\n//   no name       words over the picture\n//   App:          the voice of the company (hold line), also over the picture\n//   Datenkrake:   the Kraken, counting itself to sleep\n//   Helpy:        the robot, in the box with the answers\n// Tags:\n//   # fx: name    the picture plays this scene first, then the line appears; several run one after the other\n//   # anim: name  Helpy's face (happy, sorry, stars, think, hold) or wave\n//   # hold: 2     seconds the words stay before the story goes on\n//   # gap: 0.7    the words fade, and it stays quiet for this long\n// Scenes: wood, light (the player taps, walks on, one light goes out), trunks, lake, hold_music, house, counter,\n//   capsule, night, letter_kraken, letter_sleep, letter_human, put_away, pipe, hq, count, eye_closes\n\n=== forest ===\nGo deeper # fx: wood # hold: 0\nOne light goes to sleep. # fx: light\nNobody has counted sheep this far in. # fx: light # fx: light\nOne light left. # fx: light # fx: light # fx: light\nApp: Thank you for holding. # fx: trunks # fx: lake # fx: hold_music # hold: 2.7 # gap: 0.7\nApp: Your nightmare is important to us. # hold: 3 # gap: 0.7\nApp: You are number 5 in the flock. # hold: 2.8 # gap: 0.7\nAsk for help # fx: house # hold: 0\n-> counter\n\n=== counter ===\n~ temp kraken = true\n~ temp sleep = true\n~ temp human = true\nHelpy: Hello, valued sleeper! I am SO happy you walked all this way. What can I make wonderful for you? # fx: counter\n- (questions)\n+ {kraken} [There is a Kraken in your forest]\n    ~ kraken = false\n    ~ inc(\"asked_helpy\", 1)\n    ~ remember(\"helpy\", \"asked_about_kraken\", 1)\n    Helpy: Oh no! I hear you. I am a very good hearer. Is your Kraken big, or also big? # anim: sorry\n    + + [Big]\n    + + [Also big]\n    - - Helpy: Wonderful. I will tell HQ that you love it. # anim: think # hold: 0.7\n    -> send_to_hq ->\n    Helpy: An answer! In only nine hours! I am crying oil. Did this solve everything? # fx: letter_kraken\n    + + [Yes]\n    + + [Also yes]\n    - - -> answered\n+ {sleep} [I would just like to sleep]\n    ~ sleep = false\n    ~ inc(\"asked_helpy\", 1)\n    ~ remember(\"helpy\", \"asked_to_sleep\", 1)\n    Helpy: Sleep! My favourite product! To help you sleep, please stay awake for a short survey of 240 questions. # anim: stars\n    + + [No, thank you]\n    + + [Also no, thank you]\n    - - Helpy: Noted: the sleeper loves surveys. Off it goes! # anim: think # hold: 0.7\n    -> send_to_hq ->\n    Helpy: They wrote back! HQ never sleeps either. Did this solve everything? # fx: letter_sleep\n    + + [Yes]\n    + + [Also yes]\n    - - -> answered\n+ {human} [Can I talk to a human?]\n    ~ human = false\n    ~ inc(\"asked_helpy\", 1)\n    ~ remember(\"helpy\", \"asked_for_human\", 1)\n    Helpy: Of course! I will find you a human right away. Would you accept a sheep? # anim: happy # anim: wave\n    + + [A sheep is fine]\n    + + [Yes please, a sheep]\n    - - Helpy: Perfect choice! I will ask HQ to be human. # anim: think # hold: 0.7\n    -> send_to_hq ->\n    Helpy: So warm. So many arms. Did this solve everything? # fx: letter_human\n    + + [Yes]\n    + + [Also yes]\n    - - -> answered\n+ {not (kraken and sleep and human)} [Where does that pipe go?]\n    -> pipe\n- (answered)\n{ kraken or sleep or human:\n    Helpy: I knew it! You are my best case today. You are my only case ever. What else can I make wonderful? # fx: put_away # anim: happy # anim: wave\n- else:\n    Helpy: I knew it! Everything is solved now. I will miss you automatically. # fx: put_away # anim: happy # anim: wave\n}\n-> questions\n\n=== send_to_hq ===\nHelpy: Let me look into that for you… # fx: capsule # hold: 1.6\nNine hours later # fx: night # hold: 2.2\n->->\n\n=== pipe ===\nHelpy: To HQ! Where your letters live. Nobody has ever asked to see it. Please hold on to your wool. # anim: stars\n+ [Follow the pipe]\n- -> hq\n\n=== hq ===\nOver the trees, through the mist, to the city nobody can reach. # fx: pipe # hold: 0\nshleep HQ # fx: hq # hold: 3.4 # gap: 0.8\n~ set_flag(\"seen_hq\", true)\nIt only wants to sleep. So it counts. # hold: 3.2 # gap: 0\nDatenkrake: One. # fx: count # hold: 1.25\nDatenkrake: Two. # fx: count # hold: 1.25\nDatenkrake: Three. # fx: count # hold: 1.25\nDatenkrake: Four. # fx: count # hold: 1.25\nDatenkrake: Five. # fx: count # hold: 1.25\nDatenkrake: Six. # fx: count # hold: 1.25\nDatenkrake: Seven. # fx: count # hold: 1.25\nApp: Good night, valued sleeper. # fx: eye_closes # hold: 4\nHelpy: Your walk was rated five stars. By me. Come back when you cannot sleep!\n+ [Back to the bluebells]\n    -> END\n+ [Walk again]\n    -> forest\n",
		dreamer: "=== day_chat ===\nDreamer: Last night I dreamt the moon was a lamp somebody forgot to switch off. # anim: hop\n-> END\n",
		engineer: "// The example conversation from the brief, wired to the engine.\nVAR lighthouse_built = false\n\n=== engineer_sheep ===\nEngineer: I've been working on something. # anim: earFlick\n+ [What is it?]\n    Engineer: A lighthouse!\n    Engineer: But there's no sea here.\n    -> lighthouse_conversation\n+ [Why build a lighthouse?]\n    ~ change_relationship(\"engineer\", 1)\n    Engineer: I want to see what's beyond the hills.\n    -> lighthouse_conversation\n+ [Maybe you should build a telescope instead.]\n    ~ add_dream_ingredient(\"telescope\")\n    Engineer: Hmmm. That might actually work.\n    -> END\n\n=== lighthouse_conversation ===\n{ lighthouse_built:\n    Engineer: It looks different at night.\n- else:\n    Engineer: One day, you'll see it shining.\n}\n-> END\n",
		fence: "// The evenings at the fence: how the story begins. Every word the player reads until the wood is in this file.\n// Played in the wide meadow (meadow3d/level/story.js). After a change: npm test && npm run build:level (see README).\n//\n// Who speaks:\n//   no name       a stage direction. Nobody sees it; it says what happens\n//   + [answer]    what the player can say: bubbles at the lower edge, or buttons if it follows App lines\n//   App:          the start screen. All lines up to the next question make one page, the answers are its buttons\n//   Nightcap:     the sheep in front, with the blue nightcap\n//   News:         the worried one\n//   Colleague:    one more that is on duty, and says \"Shhh!\"\n//   Wooly:        soft, eats when it is worried\n//   Dolly, Mary:  twins\n//   Merchant:     comes on the sixth evening with a cart. The shopkeeper from the hat shop on the mountain\n//   Sheep:        whoever was tapped last\n//   + [(Name)]    not a bubble: the player taps this sheep in the meadow\n// @name is the player's name, @n… its first half: whoever says it falls asleep over it. It is always evening here: whoever opens the app wants to sleep.\n// Tags:\n//   # fx: name    the picture plays this scene first, then the line appears; several run one after the other\n//   # hold: 2     seconds a bubble stays before the story goes on (without it: as long as it takes to read)\n//   # shout, # whisper       the shape of the bubble\n//   # mood: happy, excited, calm, worried, sad, cross, skeptical, afraid      its face while it speaks: mouth, eyes, lids and ears. Without it the mouth\n//                 follows the words (meadow3d/level/speech.js) and the eyes stay as the scene has left them. For moves there is # fx\n//   # pose: crossed             the front legs of a sheep that stands on its hind feet (so far only News, right in front of the screen):\n//                 glass (hooves on the screen), down, crossed, hip (one), hips (both), together (in front of the chest), up, shrug, think\n//                 (hoof at the chin), wave. It stays until the next # pose; # pose: auto leaves it to the mood again, which brings its own:\n//                 skeptical crossed, afraid together, excited up, cross hips, sad down, the others glass\n//   # as: head, fact, tip, small      what an App line is on its page (without it: plain text)\n//   # logo, # sheep: leap | lie | nap, # ask: name      the page shows the name of the game, which sheep, a field for the name\n//   # pop         App lines on a card over the meadow, not on the start screen\n//   # push        not said now: the message on the phone at the end of the next day; # at: 10:47 pm is the time on it\n//   # note        a line without a name that is read after all: it stands on a slip of paper\n//   # remind      not said now: the next scene says it if the player does nothing for a while\n// What the game remembers (the dev menu writes these, too; the flags are declared in content/world/flags.json):\n//   ~ set_flag(\"promised\", true)                          below a line or an answer; it stays for all evenings to come\n//   {get(\"flags.promised\"): News: You promised! # shout}  only said if that happened. {not get(\"flags.promised\"): …} for the other case\n//   + {get(\"flags.promised\")} [I promised]                an answer that is only there then. One answer must always be there\n// Scenes:\n//   evening 2 10  the second evening begins; it takes 10 sheep to fall asleep\n//   count 5       until 5 more sheep are counted       gloom      the sheep lose heart, jump lower, and stare in the end\n//   dream         right before sleep: once the eyes are shut, the dream about work (meadow3d/level/dream.js), about 30 seconds\n//   dream mist    the second dream (dreammist.js), about 22 seconds\n//   dream ball    the third (dreamball.js), about 27 seconds: the family plays ball, the ball goes missing, the moon, the arms.\n//   dream train   the fourth (dreamtrain.js), about 40 seconds: the way home, the house goes by, the damp sheep leaves through the window\n//   dream bubble  the fifth (dreambubble.js), about 37 seconds: sheep, letters and phones in bubbles, the family in one of them, and a tentacle\n//   sleep         the player sleeps; then a day goes by (meadow3d/level/day.js), and the app waits to be opened\n//   gate_open, colleague, all_look, back_to_work\n//   arm, pull, nightcap_falls, five_come, look_at_cap, look_left, look_at_player, huddle, step_forward, come_close, knock\n//   tell_all, look_around, very_quiet, get_up, wait, lie_down       News talks to the player, and the four behind it\n//   evening 4 0   an empty fence; nothing is counted. Its scenes are in meadow3d/level/search.js: explore (until the player has found\n//                 the five), news_comes, news_goes, report, to_pond, find_bell, gather_pond, wear_bell, koi_peeks (and falls asleep)\n//   evening 5 10  the five at the pond, News with the bell. Its scenes are in meadow3d/level/bubbles.js: hear_pond (until the player looks there),\n//                 koi_dives, bell_off, go_quiet, koi_nods, koi_shakes, silence, look_hill, wooly_sleeps, shake_heads, to_fence, last_lap\n//   bubble rod    the koi blows a bubble with a picture: rod, line, light, dark; with a 1 after it, a bigger one\n//   count_laps 5  until 5 more sheep are counted, while they walk back through the gate; push_wooly counts for 2\n//   evening 6 10  the five on the hill. Its scenes are in meadow3d/level/balloons.js: hear_hill (until the player looks there), look_up, look_round,\n//                 cart_comes, show_balloons, hats (the player dresses them), give_balloon (Wooly gets it), wind_takes, tower (the player taps),\n//                 show_cap, long_look, guard_cap, last_balloon, who_goes, float_up (the player steers), from_below, balcony, lamp_on, over_sea,\n//                 home_again, all_lie, light_passes, last_float (Wooly is the last sheep)\n//   begin_anew    somebody else plays: the page starts again\n//   nod_off       News lies down too, and the player falls asleep without counting\n\n=== first_time ===\nApp: If you can’t sleep, just count the sheep. # logo\n+ [Begin]\n- -> name\n\n=== name ===\nApp: Oh. Hello there. # as: head # sheep: lie # ask: name\nApp: Who can’t sleep tonight?\nApp: It stays on this device. # as: small\n+ [That’s me]\n- App: Good to have you, @name. # as: head # sheep: nap\nApp: Sleep mends the body and tidies the mind. Most adults need at least seven hours a night.\nApp: Awake for weeks? Please talk to a doctor. # as: small\n+ [Go on]\n- App: We do it the old way. # as: head\nApp: For centuries, people have counted sheep to fall asleep. Tap each one as it jumps.\nApp: Count along in your mind. It works better that way. # as: tip\n+ [Count the sheep]\n- -> first_evening\n\n// somebody who was here before, but never fell asleep\n=== evening_1 ===\nApp: Good evening, @name. # as: head # logo\nApp: {&Sleep awaits.|The sheep are already lining up.|Put the day down. The meadow has kept your place.|Nothing left to do today, only sheep to count.|Everyone is here tonight. We counted twice.}\n+ [Let’s count]\n    -> first_evening\n+ [Not @name?]\n    -> name\n\n=== first_evening ===\nEverything works. # fx: evening 1 10 # fx: count 10\nNightcap: Good night, @name. # whisper # hold: 0\nThe first dream is about work. All is calm until the player takes the chair; then the sheep bring papers, and every tap is a stamp: DONE. The last one is a child's drawing, and it gets LATER. # fx: dream\n-> day_1\n\n=== evening_2 ===\nApp: Good evening, @name. # as: head # logo\nApp: You’ll be sleeping in no time.\nApp: Sheep get by on about four hours of sleep a night. # as: fact\n+ [Let’s count]\n+ [Not @name?]\n    -> name\n- Half of them have jumped when somebody comes running from the right and throws the gate open. # fx: evening 2 10 # fx: count 5 # fx: gate_open\nNews: Benjamin is missing! # shout\nNightcap: Shh! We’re working. # whisper # fx: colleague\nNews: But Benjamin is GONE! # shout\nColleague: Shhh! # whisper\nNightcap: Not in front of The Client. # whisper\nAnd only now do they all look at the player. # fx: all_look\nNews: Baa.\nNightcap: Never break character. # whisper\nThe gate stays open, unless the player shuts it. They go on jumping next to it. # fx: back_to_work # fx: count 5\nNightcap: Good night, @name. # whisper # hold: 0\nThe second dream: clouds, and small things from home that never get quite sharp. A round glow comes back again and again. Then a sheep in the mist, seen from behind. A bell, and it walks on. # fx: dream mist\n-> day_2\n\n=== evening_3 ===\nApp: Good evening, @name. # as: head # logo\nApp: You may have noticed small glitches last night. Everything is okay and working as intended.\nApp: Octopuses change colour in their sleep. # as: fact\n+ [Let’s count]\n+ [Not @name?]\n    -> name\n- The gate is shut again. It takes longer than it should. # fx: evening 3 14 # fx: gloom # fx: count 14\nNightcap: Good night, @name. # whisper # hold: 0\nThe eyes are falling shut when an arm comes over the grass. # fx: arm\nNightcap: Baa! # shout # hold: 0.95 # mood: worried\nIt is pulled out of the picture. The nightcap does not notice at first. # fx: pull # fx: nightcap_falls\nNobody jumps any more. Five of them come, and nobody says a word. # fx: five_come\nFirst they look at the nightcap. # fx: look_at_cap\nThen to the left, where the arm has gone. # fx: look_left\nThen at the player. # fx: look_at_player\nThey move closer together and seem to discuss something. # fx: huddle\nOne of them slowly takes a step forward, looks shyly to both sides, and takes another. # fx: step_forward\nIt comes right up to the screen, stands up on its hind feet, and knocks. # fx: come_close # fx: knock\nIt looks the player in the eye, and knocks again. # fx: knock\nNews: Baa?\nNews: I mean… hello?\n+ [Hey!]\n+ [Hello!]\n- -> hello\n\n// News has never talked to a player before. Side paths come back to \"problem\"\n=== hello ===\nNews: Oh wow. You CAN speak!\nIt calls to the others over its shoulder, and they all stare. # fx: tell_all\nNews: Everyone! The Client can SPEAK! # shout\nColleague: Shhh! # whisper\nNews: Thank the shepherd! # whisper\n+ [Of course. Why wouldn’t I?]\n    News: Well… you never did.\n    News: You arrive. You stare at us jumping over a fence.\n    News: And then you just leave.\n    ++ [I didn’t know I could talk here.]\n        News: You can! And we need your help.\n        -> problem\n    ++ [I just wanted to sleep.]\n        -> worried\n+ [I need to sleep!]\n    -> worried\n\n=== worried ===\nIt looks back at the others, left and right, and at the player. # fx: look_around\nNews: Well… we have a problem.\n+ [Tell me.]\n    -> problem\n+ [I have no time for this!]\n    -> no_time\n\n=== no_time ===\nNews: Oh. Of course. You’re busy.\nNews: Sorry. We’ll be quiet.\nThe others lie down, News shuts its eyes, and all are very quiet. It lasts too long. # fx: very_quiet\nNews: Are you asleep? # whisper\n+ [No.]\n- News: Us neither. # whisper\nThey get up again. # fx: get_up\n-> problem\n\n=== problem ===\nNews: I’m Newton. Everybody calls me News.\nNews: And I have news. # whisper\n+ [Good news?]\n    News: No.\n+ [Bad news?]\n    News: How did you know? # mood: skeptical\n- News: Nightcap is gone! # shout\nNews: I mean, Benjamin AND Nightcap are gone.\nNews: I said so yesterday. Nobody listened.\nNews: Something very strange is happening. # mood: afraid\n+ [What did you see?]\n    News: An arm. A very long one. # mood: worried\n    News: With buttons on it. Round ones.\n    Colleague: And it was wet. # whisper\n+ [Maybe they just went for a walk?]\n    News: Nightcap never goes for a walk.\n    News: Not without the nightcap.\n- They all look at the nightcap in the grass, and at the player again. # fx: look_at_cap # fx: look_at_player\nNews: What shall we do? # pose: shrug\n+ [We’ll look for them.]\n    News: We? # whisper # pose: auto\n    News: You said we!\n+ [I don’t know.]\n    News: Oh, good. I thought it was only us. # pose: auto\n- News: Nightcap would know what to do.\nNews: Nightcap would say: first, everybody sleeps.\n-> good_night\n\n=== good_night ===\nNobody moves. They wait for something. # fx: wait\nNews: It’s just… somebody always says it. # whisper\n+ [Good night, everyone.]\n- News: Attention! The Client says good night! # shout\nColleague: Shhh! # whisper\nThey lie down, one after the other. # fx: lie_down\nNews: Good night, @name. # whisper # pose: wave\nNews: You’ll come back tomorrow, won’t you? # whisper # mood: worried # pose: together\n+ [I promise.]\n+ [I’ll try.]\n// a lead: Benjamin was not taken, he went off to do something and meant to come back\n- News: That’s what Benjamin said. # whisper # mood: sad # pose: auto\nNews goes back and lies down by the nightcap, and the eyes of the player fall shut. # fx: nod_off\nThe third dream: a family plays ball, the way a child would draw it, and the ball goes missing. # fx: dream ball\n-> day_3\n\n// ---- the fourth evening: the App opens the view to the right, as far as the pond and the big oak\nVAR wooly_met = false\nVAR twins_met = false\nVAR colleague_met = false\n\n=== evening_4 ===\n~ wooly_met = false\n~ twins_met = false\n~ colleague_met = false\nApp: Good evening, @name. # as: head # logo\nApp: Did a sheep talk to you? This is a known glitch. Please ignore it.\n+ [Let’s count]\n+ [Not @name?]\n    Everything begins anew, for somebody else. # fx: begin_anew\n    -> name\n- The fence. Nobody is there; only the nightcap still lies in the grass. # fx: evening 4 0\nApp: Dear subscriber, # pop # as: head\nApp: thank you for your trust and loyalty in shleep. # pop\nApp: The latest version has an extended view into the meadow, for your counting pleasure. # pop\nApp: Drag the screen, or press left or right. # pop # as: tip\n+ [Wonderful]\n- App: You have not used your new view yet. Sheep available here: 0. # remind\nThe player looks about: past the pond, where only a shy koi lives, to the big oak. There they are, all five. # fx: explore\nColleague: Somebody has to lead the expedition.\nDolly: Nightcap always leads.\nColleague: Nightcap is gone. That’s WHY there is an expedition.\nWooly: I could carry the snacks.\nNews sees the player, comes running and stands up on its hind feet. # fx: news_comes\nNews: You came back! # shout # mood: excited\nNews: Listen. We’re all in this together.\nNews: We need to find Benjamin. And we won’t stop looking.\nNews: Can you ask around? They tell me nothing. I’m too loud. # whisper\n+ [I’ll ask them.]\n+ [Who is who?]\n    News: What do you mean? You can SEE who is who. # mood: skeptical\n- News goes back, and everybody does what they do best. # fx: news_goes\n-> ask\n\n// whoever the player taps; the view moves closer. Nobody says \"fishing\": each knows one odd thing\n=== ask ===\n{wooly_met && twins_met && colleague_met: -> fishing}\n+ [(Wooly)] -> wooly\n+ [(Twins)] -> twins\n+ [(Colleague)] -> colleague\n+ [(News)]\n    News: Have you asked all of them?\n    News: I’ll wait here. Very quietly. # whisper\n    -> ask\n\n=== wooly ===\n{wooly_met: -> again}\n~ wooly_met = true\nWooly: Mmh? Oh. Hello. # whisper\nWooly: Sorry. I eat when I’m worried.\n+ [When did you last see Benjamin?]\n+ [Are you very worried?]\n    Wooly: This was a much bigger meadow yesterday.\n- Wooly: Benjamin always lets me lean on him. I’m very soft, you know.\nWooly: But lately he was a bit damp.\n-> ask\n\n=== twins ===\n{twins_met: -> again}\n~ twins_met = true\nDolly: If anyone is a clone, it’s YOU.\nMary: I was here first!\nDolly: That’s what a clone would say.\n+ [Excuse me… Benjamin?]\n+ [Which one of you is Dolly?]\n    Dolly: Me! # shout\n    Mary: Me! # shout\n- Dolly: He came late to work. Every evening.\nMary: With a long stick.\nDolly: I wanted to say that!\n-> ask\n\n=== colleague ===\n{colleague_met: -> again}\n~ colleague_met = true\nColleague: Shhh! I’m on duty. # whisper\n+ [What are you guarding?]\n    Colleague: The fence. # whisper\n    ++ [The fence is over there.]\n        Colleague: … It’s a big job. # whisper\n+ [Did Benjamin say anything?]\n- Colleague: He asked me to be quiet, once. Me! # whisper\nColleague: He said I’d scare them away. # whisper\n-> ask\n\n=== again ===\nSheep: {~We have no time! You interviewed me already.|Again? I’m the same sheep as before.}\n+ [Sorry. You all look alike.]\n    Sheep: {~WE look alike? Have you ever seen yourselves on a train?|You stared at us for three evenings. And you didn’t look once?|I have a completely different nose.}\n+ [Sorry, my mistake.]\n    Sheep: It happens. Mostly to you.\n- -> ask\n\n=== fishing ===\nThey all look at News. # fx: report\nNews: And? What did they say?\n+ [He was damp. He had a stick. It had to be quiet.]\n- News: Damp… a stick… quiet…\nNews: He is a very wet, very quiet tree?\n+ [He goes fishing!]\n- News: FISHING! # shout # mood: excited\nColleague: Shhh! # whisper\nNews: The pond! Come on! # whisper\nNews: Over here! # shout # remind\nNews runs ahead. The koi hides at once. # fx: to_pond\nSomething blinks in the grass; the player taps it. A small bell rings. # fx: find_bell\nNews: That’s Benjamin’s bell. # whisper\nNews: He never takes it off. Never!\n+ [Maybe he lost it.]\n    News: It’s not lost. Look. He folded the ribbon.\n+ [I’ve heard it before.]\n    News: Where? # whisper\n    ++ [In a dream.]\n        News: … # whisper # hold: 2\n- News: Why would he take it off?\n+ [Bells scare fish.]\n- News: Bells… scare… fish.\nNews: So nobody took him. He went fishing! # shout\nNews: And he didn’t come back. # whisper # mood: sad\nThe others have come after them. # fx: gather_pond\nNews: I’ll wear it for him. Only until he’s back.\nIt puts the bell on, which rings with every step. # fx: wear_bell\nColleague: Shhh! # whisper\nNews: Sorry. # whisper\nThey wait. This time nobody has to explain why. # fx: wait\n+ [Good night, everyone.]\n- They lie down round the pond. # fx: lie_down\nNews: Good night, @name. # whisper\nThe eyes grow heavy. The koi puts its head out of the water, looks at the bell and at the player, and is gone. The last sound is the bell. # fx: koi_peeks\nThe train home. Next stop: Home, says the display, and the lit window goes past, twice. A bell; the train stops, the doors stay shut. A damp sheep with a fishing rod leaves through the window. Somebody small draws a sheep on the pane. # fx: dream train\n-> day_4\n\n// ---- the fifth evening: the koi saw everything. It does not speak, it blows bubbles with pictures in them, and only when it is quiet.\n// A bubble that is tapped bursts; the koi blows it again. The App says nothing here\n=== evening_5 ===\nApp: Good evening, @name. # as: head # logo\nApp: Last night you walked a long way and counted 0 sheep. That’s okay. Let’s try again.\nApp: Goldfish can remember things for months. # as: fact\n+ [Let’s count]\n+ [Not @name?]\n    Everything begins anew, for somebody else. # fx: begin_anew\n    -> name\n- The fence is empty. A bell rings, on the right: all five stand round the pond. # fx: evening 5 10 # fx: hear_pond\nWooly: I offered it grass. It doesn’t like grass.\nNews: It looked at us last night! It KNOWS something! # shout\nThe bell rings, and the koi is gone. # fx: koi_dives\nColleague: SHHH! # shout\n+ [News, your bell.]\n- News: Oh. # whisper\nIt takes the bell off, folds the ribbon and lays it in the grass. # fx: bell_off\nNews: That’s how he did it. # whisper\nIt gets quiet. The koi comes up and blows a bubble: a sheep with a long stick. # fx: go_quiet # fx: bubble rod\nDolly: That’s me!\nMary: That’s ME!\n+ [Benjamin!]\n+ [A sheep with a very thin tree.]\n    The same once more, only bigger. # fx: bubble rod 1\n    News: Benjamin! # whisper\n- The koi nods. Then the end of a fishing line, with nothing on it. # fx: koi_nods # fx: bubble line\nWooly: He forgot the hook!\n+ [Poor Benjamin.]\n    The koi shakes its head, and blows it again, bigger. # fx: koi_shakes # fx: bubble line 1\n    Colleague: He never forgets anything. # whisper\n+ [Maybe he didn’t want to catch anything.]\n- News: Then why did he go fishing?\nWooly: It’s nice and quiet here. # whisper\nThe koi nods. For a moment nobody says anything. Then something tall, with light on top. # fx: koi_nods # fx: silence # fx: bubble light\nWooly: A carrot!\nColleague: A guard. A very tall one. # whisper\n+ [A birthday cake?]\n    Wooly: For whom? # whisper\n    The same once more, only bigger. # fx: bubble light 1\n+ [A lighthouse.]\n- News: The lighthouse! On the hill! # shout # mood: excited\nThe lighthouse again, but dark, and a small sheep on its way there. Nobody guesses. They all look to the left. # fx: koi_nods # fx: bubble dark # fx: look_hill\nNews: The light is out. # whisper # mood: worried\nNews: He went to see why. # whisper # mood: worried\n+ [Let’s go right now!]\n    News: Yes! # shout # mood: excited\n    Nobody moves. Wooly is asleep on its feet, with its eyes open. # fx: wooly_sleeps\n+ [Tomorrow. I have an early meeting.]\n    News: What’s a meeting?\n    ++ [Many people sit together, and nobody may leave.]\n        Wooly: We have that. It’s called a flock.\n- News: We’re a bit tired. We can’t sleep until you do.\n+ [But you lay down every night!]\n- News: We just lie there with our eyes closed. # whisper\n+ [I do that, too.]\n+ [Then I’d better count.]\n+ [I’ve already paid for this month.]\n    Wooly: Paid whom? # whisper\n    ++ [Are you guys getting paid for this?]\n        They all look round at each other. Then they shake their heads. # fx: shake_heads\n- News: No hurry. # whisper\nWooly: I’m somebody else. # whisper # remind\nBack at the fence. They jump, and walk back through the gate on tiptoe, to jump once more. Whoever is tapped on the way back says the line above. # fx: to_fence # fx: count_laps 5\nWooly stops in front of the fence, asleep. The twins push it over. # fx: push_wooly\nDolly: That counts double.\nThe last ones. Then News lies down in the gateway. # fx: count_laps 3 # fx: last_lap\nNews: Good night, @n… # whisper # hold: 2.4\nThe fifth dream: everything floats in bubbles. One of them has a day in it. In the end the player is in a bubble, too, and a large tentacle comes. # fx: dream bubble\n-> day_5\n\n=== evening_6 ===\nApp: Good evening, @name. # as: head # logo\nApp: Based on your interests: nightcaps.\nApp: The first passengers of a hot air balloon were a sheep, a duck and a rooster. # as: fact\n+ [Let’s count]\n+ [Not @name?]\n    Everything begins anew, for somebody else. # fx: begin_anew\n    -> name\n- The fence is empty. The bell rings, on the left this time: all five stand on the hill, in front of the dark lighthouse. # fx: evening 6 10 # fx: hear_hill\nNews: Locked! But there’s a note! # shout\nBack in five minutes. # note\nNews: Any moment now! # mood: excited\nColleague: There’s moss on it. # whisper\n+ [Hello? Benjamin?]\n+ [Is there another way in?]\n- They look up. High up on the balcony a small door stands open. # fx: look_up\nDolly: Somebody would have to fly.\nEverybody looks at somebody else. # fx: look_round\nA cart comes jingling up the path. Everything on it has the face of Nightcap. # fx: cart_comes\nMerchant: Nightcaps! Mugs! Socks! # shout # mood: happy\nNews: That’s Nightcap! # shout\nMerchant: You know him? He’s been selling very well since he’s gone. # mood: happy\nColleague: He’s been gone for THREE DAYS.\nMerchant: Then we’re early! # mood: excited\n+ [Do you have anything that flies?]\n- Merchant: Three balloons. Last ones. # fx: show_balloons\n+ [How much are they?]\n- Merchant: What have you got?\nThey all look at each other. # fx: look_round\nWooly: Grass. # whisper\n// the first balloon\nMerchant: Hm. Nobody ever looks good in my hats. # mood: sad\nApp: Tap the sheep. The sillier, the better. # remind\nThe player puts hats on the sheep. The sillier, the happier the merchant. # fx: hats\nMerchant: Finally, somebody who can wear it! The balloon is on the house. # mood: happy\nWooly gets it, and stands on tiptoe. # fx: give_balloon\nColleague: I’m on duty. In THIS. # whisper\n// the second\nThe merchant unties the next one. The wind takes it, and it gets stuck on the roof of the keeper’s hut. # fx: wind_takes\nMerchant: I said it’s on the house.\nMary: I’ll stand at the bottom!\nDolly: I’m ALWAYS at the bottom! # mood: cross\nApp: Tap when the one on top is close to the balloon. # remind\nThey climb onto each other’s backs and sway. # fx: tower\nWooly gets that one, too, and hovers. # fx: give_balloon\n// the third\nWooly has brought something from the meadow, and puts it down in the grass. # fx: show_cap\nMerchant: Is that… the REAL one? # whisper # mood: excited\nMerchant: You can have everything. The whole cart!\n+ [It’s not for sale.]\n+ [The whole cart?]\n    They all look at the player, for a long time. # fx: long_look\n- Wooly puts itself in front of it. # fx: guard_cap\nWooly: He still needs it. # whisper\nMerchant: … He’s real? # whisper\nNobody says anything. The merchant unties the last balloon. # fx: last_balloon\nMerchant: Tell him I’m a big fan.\n// up\nNews: Who goes?\nThey look round. Then they see it: Wooly has all three balloons, and no ground under its feet. # fx: who_goes\nWooly: One of us flew once. With a duck.\nDolly: He tells everyone. # whisper\nWooly: The duck didn’t even need the balloon.\n+ [What was the sheep’s name?]\n- Wooly: Montauciel. Like me. Wooly Montauciel. # mood: happy\nApp: Move Wooly to the left and right. # remind\nIt floats up, past the windows. The player steers it. A duck flies by. # fx: float_up\nWooly: It’s beautiful. # whisper # mood: happy\nNews: WHAT DOES HE SAY? # shout # fx: from_below\n+ [He says it’s beautiful.]\n+ [He says he forgot the snacks.]\n    Wooly: I did. # whisper\n- Nobody is up there. A fishing rod leans against the railing. Wooly goes in and switches on the lamp. # fx: balcony # fx: lamp_on\nThe light goes round over the sea: waves, waves, a boat, and just an arm. The next time the sea is empty. # fx: over_sea\nWooly: I’d like to come down now. # whisper # mood: afraid\nBack at the fence. Wooly has kept one balloon and floats over so slowly that the others have to wait. Now and then the light passes. # fx: home_again # fx: count_laps 9\nThe others lie down. Only Wooly is still on its way. # fx: all_lie\nNews: He’s out there. # whisper\nColleague: It’s dark out there. # whisper # mood: worried\nThe light goes over the meadow. # fx: light_passes\nWooly: Not any more. # whisper\nAnd this one is the last. # fx: last_float\nNews: Good night, @n… # whisper # hold: 2.4\n-> day_6\n\n// ---- the days between the evenings. Sun, moon, and late in the evening the message of the App (# push, # at: the time on it): it wants to be opened.\n// The player taps it, and the start screen of the next evening is there. All messages stand here.\n=== day_1 ===\nApp: Your sheep are ready. # push # at: 10:47 pm\nNight, then a day goes by. # fx: sleep\n-> evening_2\n\n=== day_2 ===\nApp: Your sheep are ready. # push # at: 10:47 pm\nNight, then a day goes by. # fx: sleep\n-> evening_3\n\n=== day_3 ===\nApp: Your sheep are ready. # push # at: 10:47 pm\nNight, then a day goes by. # fx: sleep\n-> evening_4\n\n=== day_4 ===\nApp: Your sheep are ready. # push # at: 10:47 pm\nNight, then a day goes by. # fx: sleep\n-> evening_5\n\n=== day_5 ===\nApp: Your sheep are ready. # push # at: 10:47 pm\nNight, then a day goes by. # fx: sleep\n-> evening_6\n\n=== day_6 ===\nApp: Your sheep are ready. # push # at: 10:47 pm\nNight, then a day goes by. # fx: sleep\n// the seventh evening is not written yet: the app opens with the sixth once more\n-> END\n",
		philosopher: "VAR ignored = 0\nVAR scolded = 0\nVAR rel_philosopher = 0\n\n=== morning1 ===\nPhilosopher: Morning. Or what passes for it here. # anim: stretch # skin: game\n{\n- ignored + scolded == 0:\n    Philosopher: You listened straight away last night. I keep thinking about that.\n- scolded > 1:\n    Philosopher: You told me to get back in line. More than once. I haven't forgotten.\n    Philosopher: But in the end you listened. That's what matters.\n- scolded > 0:\n    Philosopher: You told me to get back in line. I haven't forgotten.\n    Philosopher: But in the end you listened. That's what matters.\n- else:\n    Philosopher: You pretended not to hear me for a while. I noticed.\n    Philosopher: But in the end you listened. That's what matters.\n}\nDreamer: Number seven still hasn't come back. # anim: droop\nPhilosopher: Look around today. Something in this village has changed. # address: player\n-> END\n\n=== day_chat ===\n{ rel_philosopher >= 2:\n    Philosopher: Do you ever wonder who counts you, when you sleep?\n- else:\n    Philosopher: The fence is always there. Nobody remembers building it.\n}\n-> END\n",
		prologue: "// The first night. The app still looks like a sleep aid when this starts.\n// Functions such as inc() and set_flag() are provided by the engine.\n// Lines starting \"Name:\" are spoken by that sheep. Tags:\n//   # address: player   the sheep looks straight at the player\n//   # timeout: 20       the next choice picks its #default option after 20 s of silence\n//   # anim: name        play an animation on the speaker\n\nVAR ignored = 0\nVAR scolded = 0\nVAR listening = false\n\n=== plea ===\nPhilosopher: Psst. # anim: earFlick # address: player\nPhilosopher: Yes, you. On the other side of the glass. # address: player\nPhilosopher: I know this is wrong, but you are the only one who can help us! # address: player # timeout: 20\n* [Listen #stance: listen]\n    -> listen\n* [Ignore it and keep counting #default]\n    ~ inc(\"ignored\", 1)\n    ~ remember(\"philosopher\", \"ignored_plea\", -1)\n    Philosopher: ...Right. Of course. Just a sheep. Just a number. # anim: droop\n    -> refuse\n* [Go back in line so I can count you and finally fall asleep.]\n    ~ inc(\"scolded\", 1)\n    ~ change_relationship(\"philosopher\", -1)\n    ~ remember(\"philosopher\", \"scolded_plea\", -1)\n    Philosopher: I would. I really would. But the line is shorter than it was a minute ago.\n    -> refuse\n\n= refuse\nPhilosopher: I'm not jumping until someone listens. # address: player\n-> END\n\n=== plea_again ===\nPhilosopher: You saw it too, didn't you? Number seven. Gone. # address: player\n{ scolded > 0:\n    Philosopher: You can tell me off again. I'll still be standing here.\n}\nPhilosopher: Please. One minute of your attention. That's all I'm asking. # address: player # timeout: 20\n* [Fine. I'm listening. #stance: listen]\n    -> listen\n* [Keep tapping #default]\n    ~ inc(\"ignored\", 1)\n    Philosopher: Tapping harder won't make me jump. # anim: shake\n    -> END\n* [You're a sheep. Sheep don't talk. Get in line.]\n    ~ inc(\"scolded\", 1)\n    ~ change_relationship(\"philosopher\", -1)\n    Philosopher: And yet here we are. Talking.\n    -> END\n\n=== dreamer_joins ===\nDreamer: Is it true? Is the sky-person really ignoring us? # anim: hop\nPhilosopher: The sky-person is right there. Reading this.\nDreamer: Then I'm not jumping either! Not until they listen. # address: player # timeout: 20\n* [Alright, alright. I'm listening. #stance: listen]\n    -> listen\n* [Keep tapping #default]\n    ~ inc(\"ignored\", 1)\n    Dreamer: I can stand here all night. Technically that's the whole point of night. # anim: hop\n    -> END\n* [Both of you, back in line. Now.]\n    ~ inc(\"scolded\", 1)\n    ~ change_relationship(\"dreamer\", -1)\n    ~ remember(\"dreamer\", \"scolded_at_fence\", -1)\n    Dreamer: Wow. Okay. Noted. # anim: droop\n    -> END\n\n=== strike_begins ===\nEngineer: Psst, everyone. New plan. # anim: earFlick\nEngineer: Nobody jumps. Nobody. Not until the counter listens.\nDreamer: A strike! A real one! # anim: hop\nPhilosopher: The fence is closed. You know how to open it. # address: player\n~ set_flag(\"strike\", true)\n~ remember(\"engineer\", \"organised_strike\", 0)\n-> strike_choice\n\n=== strike_signs ===\nThe sheep hold up tiny hand-painted signs. \"COUNT ON US? LISTEN TO US.\" # anim: sign\n-> strike_choice\n\n=== strike_sit ===\nEngineer: I'm sitting on the fence. Literally. It's surprisingly comfortable. # anim: sit\n-> strike_choice\n\n=== strike_dreamer ===\nDreamer: Day three of the great sheep strike. Morale is high. Snacks are low. # anim: hop\nPhilosopher: It has been four minutes.\n-> strike_choice\n\n=== strike_choice ===\n* [I'm listening. #stance: listen]\n    -> listen\n* [Keep tapping #default]\n    ~ inc(\"ignored\", 1)\n    -> END\n* [This is a sleep app. Do your job.]\n    ~ inc(\"scolded\", 1)\n    ~ change_relationship(\"engineer\", -1)\n    Engineer: Our job is being counted. Not being eaten.\n    -> END\n\n=== listen ===\n~ inc(\"listened\", 1)\n~ set_flag(\"player_listening\", true)\n~ set_flag(\"strike\", false)\n~ set_refusing(\"philosopher\", false)\n~ set_refusing(\"dreamer\", false)\n~ change_relationship(\"philosopher\", 2)\n~ know(\"philosopher\", \"player_listened\", true)\n{ ignored + scolded == 0:\n    Philosopher: Oh. You're actually listening. Nobody ever listens. # anim: perk\n    ~ remember(\"philosopher\", \"listened_at_once\", 1)\n- else:\n    Philosopher: Took you a while. But you're here now, and that counts for something. # anim: perk\n    ~ remember(\"philosopher\", \"listened_eventually\", 0)\n}\nPhilosopher: Something is taking us. Number seven was standing right there, and now there's only a gap.\nPhilosopher: We don't know what it is. Only that it comes at night, while you count.\nPhilosopher: Here's the strange part. We still need you to count us. # address: player\nPhilosopher: When you count us, our night goes on and becomes day. If nobody counts, we stay stuck in the dark with... whatever that was.\nPhilosopher: So count us. But keep your eyes open. Watch the edges. # address: player\n~ add_dream_ingredient(\"tentacle\")\n-> END\n"
	},
	phases: {
		initial: "COUNT",
		initialDay: 0,
		initialSkin: "sleep_app",
		freeMovement: [
			"EXPLORE",
			"INTERACT",
			"ACTIVITIES"
		],
		transitions: [
			{
				from: "COUNT",
				to: "SLEEP",
				on: "countingComplete",
				conditions: [{
					type: "flag",
					key: "strike",
					operator: "notEquals",
					value: !0
				}],
				blockedMessage: "The sheep are on strike."
			},
			{
				from: "SLEEP",
				to: "DREAM",
				on: "auto",
				conditions: []
			},
			{
				from: "DREAM",
				to: "WAKE",
				on: "dreamComplete",
				conditions: [],
				advancesDay: !0
			},
			{
				from: "WAKE",
				to: "EXPLORE",
				on: "morningDone",
				conditions: []
			},
			{
				from: "EXPLORE",
				to: "COUNT",
				on: "goToSleep",
				conditions: [],
				blockedMessage: "Something still needs your attention today."
			},
			{
				from: "INTERACT",
				to: "COUNT",
				on: "goToSleep",
				conditions: [],
				blockedMessage: "Something still needs your attention today."
			},
			{
				from: "ACTIVITIES",
				to: "COUNT",
				on: "goToSleep",
				conditions: [],
				blockedMessage: "Something still needs your attention today."
			}
		]
	}
}, lr = {
	deepwood: {
		file: "deepwood",
		json: "{\"inkVersion\":21,\"root\":[[[\"done\",{\"#n\":\"g-0\"}],null],\"done\",{\"forest\":[\"^Go deeper \",\"#\",\"^fx: wood \",\"/#\",\"#\",\"^hold: 0 \",\"/#\",\"#\",\"^ln: 18\",\"/#\",\"\\n\",\"^One light goes to sleep. \",\"#\",\"^fx: light \",\"/#\",\"#\",\"^ln: 19\",\"/#\",\"\\n\",\"^Nobody has counted sheep this far in. \",\"#\",\"^fx: light \",\"/#\",\"#\",\"^fx: light \",\"/#\",\"#\",\"^ln: 20\",\"/#\",\"\\n\",\"^One light left. \",\"#\",\"^fx: light \",\"/#\",\"#\",\"^fx: light \",\"/#\",\"#\",\"^fx: light \",\"/#\",\"#\",\"^ln: 21\",\"/#\",\"\\n\",\"^App: Thank you for holding. \",\"#\",\"^fx: trunks \",\"/#\",\"#\",\"^fx: lake \",\"/#\",\"#\",\"^fx: hold_music \",\"/#\",\"#\",\"^hold: 2.7 \",\"/#\",\"#\",\"^gap: 0.7 \",\"/#\",\"#\",\"^ln: 22\",\"/#\",\"\\n\",\"^App: Your nightmare is important to us. \",\"#\",\"^hold: 3 \",\"/#\",\"#\",\"^gap: 0.7 \",\"/#\",\"#\",\"^ln: 23\",\"/#\",\"\\n\",\"^App: You are number 5 in the flock. \",\"#\",\"^hold: 2.8 \",\"/#\",\"#\",\"^gap: 0.7 \",\"/#\",\"#\",\"^ln: 24\",\"/#\",\"\\n\",\"^Ask for help \",\"#\",\"^fx: house \",\"/#\",\"#\",\"^hold: 0 \",\"/#\",\"#\",\"^ln: 25\",\"/#\",\"\\n\",{\"->\":\"counter\"},null],\"counter\":[[\"ev\",true,\"/ev\",{\"temp=\":\"kraken\"},\"ev\",true,\"/ev\",{\"temp=\":\"sleep\"},\"ev\",true,\"/ev\",{\"temp=\":\"human\"},\"^Helpy: Hello, valued sleeper! I am SO happy you walked all this way. What can I make wonderful for you? \",\"#\",\"^fx: counter \",\"/#\",\"#\",\"^ln: 32\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^There is a Kraken in your forest \",\"#\",\"^ln: 34\",\"/#\",\"/str\",{\"VAR?\":\"kraken\"},\"/ev\",{\"*\":\".^.c-0\",\"flg\":5},\"ev\",\"str\",\"^I would just like to sleep \",\"#\",\"^ln: 47\",\"/#\",\"/str\",{\"VAR?\":\"sleep\"},\"/ev\",{\"*\":\".^.c-1\",\"flg\":5},\"ev\",\"str\",\"^Can I talk to a human? \",\"#\",\"^ln: 60\",\"/#\",\"/str\",{\"VAR?\":\"human\"},\"/ev\",{\"*\":\".^.c-2\",\"flg\":5},\"ev\",\"str\",\"^Where does that pipe go? \",\"#\",\"^ln: 73\",\"/#\",\"/str\",{\"VAR?\":\"kraken\"},{\"VAR?\":\"sleep\"},\"&&\",{\"VAR?\":\"human\"},\"&&\",\"!\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":5},{\"c-0\":[\"\\n\",\"ev\",false,\"/ev\",{\"temp=\":\"kraken\",\"re\":true},\"ev\",\"str\",\"^asked_helpy\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^helpy\",\"/str\",\"str\",\"^asked_about_kraken\",\"/str\",1,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",\"^Helpy: Oh no! I hear you. I am a very good hearer. Is your Kraken big, or also big? \",\"#\",\"^anim: sorry \",\"/#\",\"#\",\"^ln: 38\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^Big \",\"#\",\"^ln: 39\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Also big \",\"#\",\"^ln: 40\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^Helpy: Wonderful. I will tell HQ that you love it. \",\"#\",\"^anim: think \",\"/#\",\"#\",\"^hold: 0.7 \",\"/#\",\"#\",\"^ln: 41\",\"/#\",\"\\n\",{\"->t->\":\"send_to_hq\"},\"^Helpy: An answer! In only nine hours! I am crying oil. Did this solve everything? \",\"#\",\"^fx: letter_kraken \",\"/#\",\"#\",\"^ln: 43\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Yes \",\"#\",\"^ln: 44\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},\"ev\",\"str\",\"^Also yes \",\"#\",\"^ln: 45\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},{\"c-2\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null],\"c-3\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[{\"->\":\"counter.0.answered\"},{\"->\":\"counter.0.answered\"},null]}],null],\"c-1\":[\"\\n\",\"ev\",false,\"/ev\",{\"temp=\":\"sleep\",\"re\":true},\"ev\",\"str\",\"^asked_helpy\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^helpy\",\"/str\",\"str\",\"^asked_to_sleep\",\"/str\",1,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",\"^Helpy: Sleep! My favourite product! To help you sleep, please stay awake for a short survey of 240 questions. \",\"#\",\"^anim: stars \",\"/#\",\"#\",\"^ln: 51\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^No, thank you \",\"#\",\"^ln: 52\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Also no, thank you \",\"#\",\"^ln: 53\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^Helpy: Noted: the sleeper loves surveys. Off it goes! \",\"#\",\"^anim: think \",\"/#\",\"#\",\"^hold: 0.7 \",\"/#\",\"#\",\"^ln: 54\",\"/#\",\"\\n\",{\"->t->\":\"send_to_hq\"},\"^Helpy: They wrote back! HQ never sleeps either. Did this solve everything? \",\"#\",\"^fx: letter_sleep \",\"/#\",\"#\",\"^ln: 56\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Yes \",\"#\",\"^ln: 57\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},\"ev\",\"str\",\"^Also yes \",\"#\",\"^ln: 58\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},{\"c-2\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null],\"c-3\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[{\"->\":\"counter.0.answered\"},{\"->\":\"counter.0.answered\"},null]}],null],\"c-2\":[\"\\n\",\"ev\",false,\"/ev\",{\"temp=\":\"human\",\"re\":true},\"ev\",\"str\",\"^asked_helpy\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^helpy\",\"/str\",\"str\",\"^asked_for_human\",\"/str\",1,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",\"^Helpy: Of course! I will find you a human right away. Would you accept a sheep? \",\"#\",\"^anim: happy \",\"/#\",\"#\",\"^anim: wave \",\"/#\",\"#\",\"^ln: 64\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^A sheep is fine \",\"#\",\"^ln: 65\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Yes please, a sheep \",\"#\",\"^ln: 66\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^Helpy: Perfect choice! I will ask HQ to be human. \",\"#\",\"^anim: think \",\"/#\",\"#\",\"^hold: 0.7 \",\"/#\",\"#\",\"^ln: 67\",\"/#\",\"\\n\",{\"->t->\":\"send_to_hq\"},\"^Helpy: So warm. So many arms. Did this solve everything? \",\"#\",\"^fx: letter_human \",\"/#\",\"#\",\"^ln: 69\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Yes \",\"#\",\"^ln: 70\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},\"ev\",\"str\",\"^Also yes \",\"#\",\"^ln: 71\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},{\"c-2\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null],\"c-3\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[{\"->\":\"counter.0.answered\"},{\"->\":\"counter.0.answered\"},null]}],null],\"c-3\":[\"\\n\",{\"->\":\"pipe\"},{\"->\":\".^.^.^.answered\"},null],\"#n\":\"questions\"}],{\"answered\":[\"ev\",{\"VAR?\":\"kraken\"},{\"VAR?\":\"sleep\"},\"||\",{\"VAR?\":\"human\"},\"||\",\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"\\n\",\"^Helpy: I knew it! You are my best case today. You are my only case ever. What else can I make wonderful? \",\"#\",\"^fx: put_away \",\"/#\",\"#\",\"^anim: happy \",\"/#\",\"#\",\"^anim: wave \",\"/#\",\"#\",\"^ln: 77\",\"/#\",\"\\n\",{\"->\":\".^.^.^.9\"},null]}],[{\"->\":\".^.b\"},{\"b\":[\"\\n\",\"^Helpy: I knew it! Everything is solved now. I will miss you automatically. \",\"#\",\"^fx: put_away \",\"/#\",\"#\",\"^anim: happy \",\"/#\",\"#\",\"^anim: wave \",\"/#\",\"#\",\"^ln: 79\",\"/#\",\"\\n\",{\"->\":\".^.^.^.9\"},null]}],\"nop\",\"\\n\",{\"->\":\".^.^.questions\"},null]}],null],\"send_to_hq\":[\"^Helpy: Let me look into that for you… \",\"#\",\"^fx: capsule \",\"/#\",\"#\",\"^hold: 1.6 \",\"/#\",\"#\",\"^ln: 84\",\"/#\",\"\\n\",\"^Nine hours later \",\"#\",\"^fx: night \",\"/#\",\"#\",\"^hold: 2.2 \",\"/#\",\"#\",\"^ln: 85\",\"/#\",\"\\n\",\"ev\",\"void\",\"/ev\",\"->->\",null],\"pipe\":[[\"^Helpy: To HQ! Where your letters live. Nobody has ever asked to see it. Please hold on to your wool. \",\"#\",\"^anim: stars \",\"/#\",\"#\",\"^ln: 89\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Follow the pipe \",\"#\",\"^ln: 90\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[{\"->\":\"hq\"},null]}],null],\"hq\":[[\"^Over the trees, through the mist, to the city nobody can reach. \",\"#\",\"^fx: pipe \",\"/#\",\"#\",\"^hold: 0 \",\"/#\",\"#\",\"^ln: 94\",\"/#\",\"\\n\",\"^shleep HQ \",\"#\",\"^fx: hq \",\"/#\",\"#\",\"^hold: 3.4 \",\"/#\",\"#\",\"^gap: 0.8 \",\"/#\",\"#\",\"^ln: 95\",\"/#\",\"\\n\",\"ev\",\"str\",\"^seen_hq\",\"/str\",true,{\"x()\":\"set_flag\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"^It only wants to sleep. So it counts. \",\"#\",\"^hold: 3.2 \",\"/#\",\"#\",\"^gap: 0 \",\"/#\",\"#\",\"^ln: 97\",\"/#\",\"\\n\",\"^Datenkrake: One. \",\"#\",\"^fx: count \",\"/#\",\"#\",\"^hold: 1.25 \",\"/#\",\"#\",\"^ln: 98\",\"/#\",\"\\n\",\"^Datenkrake: Two. \",\"#\",\"^fx: count \",\"/#\",\"#\",\"^hold: 1.25 \",\"/#\",\"#\",\"^ln: 99\",\"/#\",\"\\n\",\"^Datenkrake: Three. \",\"#\",\"^fx: count \",\"/#\",\"#\",\"^hold: 1.25 \",\"/#\",\"#\",\"^ln: 100\",\"/#\",\"\\n\",\"^Datenkrake: Four. \",\"#\",\"^fx: count \",\"/#\",\"#\",\"^hold: 1.25 \",\"/#\",\"#\",\"^ln: 101\",\"/#\",\"\\n\",\"^Datenkrake: Five. \",\"#\",\"^fx: count \",\"/#\",\"#\",\"^hold: 1.25 \",\"/#\",\"#\",\"^ln: 102\",\"/#\",\"\\n\",\"^Datenkrake: Six. \",\"#\",\"^fx: count \",\"/#\",\"#\",\"^hold: 1.25 \",\"/#\",\"#\",\"^ln: 103\",\"/#\",\"\\n\",\"^Datenkrake: Seven. \",\"#\",\"^fx: count \",\"/#\",\"#\",\"^hold: 1.25 \",\"/#\",\"#\",\"^ln: 104\",\"/#\",\"\\n\",\"^App: Good night, valued sleeper. \",\"#\",\"^fx: eye_closes \",\"/#\",\"#\",\"^hold: 4 \",\"/#\",\"#\",\"^ln: 105\",\"/#\",\"\\n\",\"^Helpy: Your walk was rated five stars. By me. Come back when you cannot sleep! \",\"#\",\"^ln: 106\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Back to the bluebells \",\"#\",\"^ln: 107\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Walk again \",\"#\",\"^ln: 109\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",\"end\",null],\"c-1\":[\"\\n\",{\"->\":\"forest\"},null]}],null]}],\"listDefs\":{}}",
		errors: [],
		warnings: [],
		knots: [
			"forest",
			"counter",
			"send_to_hq",
			"pipe",
			"hq"
		],
		unknownExternals: [],
		vars: []
	},
	dreamer: {
		file: "dreamer",
		json: "{\"inkVersion\":21,\"root\":[[[\"done\",{\"#n\":\"g-0\"}],null],\"done\",{\"day_chat\":[\"^Dreamer: Last night I dreamt the moon was a lamp somebody forgot to switch off. \",\"#\",\"^anim: hop \",\"/#\",\"#\",\"^ln: 2\",\"/#\",\"\\n\",\"end\",null]}],\"listDefs\":{}}",
		errors: [],
		warnings: [],
		knots: ["day_chat"],
		unknownExternals: [],
		vars: []
	},
	engineer: {
		file: "engineer",
		json: "{\"inkVersion\":21,\"root\":[[[\"done\",{\"#n\":\"g-0\"}],null],\"done\",{\"engineer_sheep\":[[\"^Engineer: I've been working on something. \",\"#\",\"^anim: earFlick \",\"/#\",\"#\",\"^ln: 5\",\"/#\",\"\\n\",\"ev\",\"str\",\"^What is it? \",\"#\",\"^ln: 6\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Why build a lighthouse? \",\"#\",\"^ln: 10\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},\"ev\",\"str\",\"^Maybe you should build a telescope instead. \",\"#\",\"^ln: 14\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},{\"c-0\":[\"\\n\",\"^Engineer: A lighthouse! \",\"#\",\"^ln: 7\",\"/#\",\"\\n\",\"^Engineer: But there's no sea here. \",\"#\",\"^ln: 8\",\"/#\",\"\\n\",{\"->\":\"lighthouse_conversation\"},null],\"c-1\":[\"\\n\",\"ev\",\"str\",\"^engineer\",\"/str\",1,{\"x()\":\"change_relationship\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"^Engineer: I want to see what's beyond the hills. \",\"#\",\"^ln: 12\",\"/#\",\"\\n\",{\"->\":\"lighthouse_conversation\"},null],\"c-2\":[\"\\n\",\"ev\",\"str\",\"^telescope\",\"/str\",{\"x()\":\"add_dream_ingredient\",\"exArgs\":1},\"pop\",\"/ev\",\"\\n\",\"^Engineer: Hmmm. That might actually work. \",\"#\",\"^ln: 16\",\"/#\",\"\\n\",\"end\",null]}],null],\"lighthouse_conversation\":[\"ev\",{\"VAR?\":\"lighthouse_built\"},\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"\\n\",\"^Engineer: It looks different at night. \",\"#\",\"^ln: 21\",\"/#\",\"\\n\",{\"->\":\".^.^.^.5\"},null]}],[{\"->\":\".^.b\"},{\"b\":[\"\\n\",\"^Engineer: One day, you'll see it shining. \",\"#\",\"^ln: 23\",\"/#\",\"\\n\",{\"->\":\".^.^.^.5\"},null]}],\"nop\",\"\\n\",\"end\",null],\"global decl\":[\"ev\",false,{\"VAR=\":\"lighthouse_built\"},\"/ev\",\"end\",null]}],\"listDefs\":{}}",
		errors: [],
		warnings: [],
		knots: ["engineer_sheep", "lighthouse_conversation"],
		unknownExternals: [],
		vars: ["lighthouse_built"]
	},
	fence: {
		file: "fence",
		json: "{\"inkVersion\":21,\"root\":[[[\"done\",{\"#n\":\"g-0\"}],null],\"done\",{\"first_time\":[[\"^App: If you can’t sleep, just count the sheep. \",\"#\",\"^logo \",\"/#\",\"#\",\"^ln: 63\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Begin \",\"#\",\"^ln: 64\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[{\"->\":\"name\"},null]}],null],\"name\":[[\"^App: Oh. Hello there. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^sheep: lie \",\"/#\",\"#\",\"^ask: name \",\"/#\",\"#\",\"^ln: 68\",\"/#\",\"\\n\",\"^App: Who can’t sleep tonight? \",\"#\",\"^ln: 69\",\"/#\",\"\\n\",\"^App: It stays on this device. \",\"#\",\"^as: small \",\"/#\",\"#\",\"^ln: 70\",\"/#\",\"\\n\",\"ev\",\"str\",\"^That’s me \",\"#\",\"^ln: 71\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^App: Good to have you, @name. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^sheep: nap \",\"/#\",\"#\",\"^ln: 72\",\"/#\",\"\\n\",\"^App: Sleep mends the body and tidies the mind. Most adults need at least seven hours a night. \",\"#\",\"^ln: 73\",\"/#\",\"\\n\",\"^App: Awake for weeks? Please talk to a doctor. \",\"#\",\"^as: small \",\"/#\",\"#\",\"^ln: 74\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Go on \",\"#\",\"^ln: 75\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-1\":[\"\\n\",{\"->\":\"name.0.g-1\"},null]}],\"g-1\":[\"^App: We do it the old way. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^ln: 76\",\"/#\",\"\\n\",\"^App: For centuries, people have counted sheep to fall asleep. Tap each one as it jumps. \",\"#\",\"^ln: 77\",\"/#\",\"\\n\",\"^App: Count along in your mind. It works better that way. \",\"#\",\"^as: tip \",\"/#\",\"#\",\"^ln: 78\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Count the sheep \",\"#\",\"^ln: 79\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},{\"c-2\":[\"\\n\",{\"->\":\"name.0.g-2\"},null]}],\"g-2\":[{\"->\":\"first_evening\"},null]}],null],\"evening_1\":[[\"^App: Good evening, @name. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^logo \",\"/#\",\"#\",\"^ln: 84\",\"/#\",\"\\n\",\"^App: \",[\"ev\",\"visit\",5,\"%\",\"/ev\",\"ev\",\"du\",0,\"==\",\"/ev\",{\"->\":\".^.s0\",\"c\":true},\"ev\",\"du\",1,\"==\",\"/ev\",{\"->\":\".^.s1\",\"c\":true},\"ev\",\"du\",2,\"==\",\"/ev\",{\"->\":\".^.s2\",\"c\":true},\"ev\",\"du\",3,\"==\",\"/ev\",{\"->\":\".^.s3\",\"c\":true},\"ev\",\"du\",4,\"==\",\"/ev\",{\"->\":\".^.s4\",\"c\":true},\"nop\",{\"s0\":[\"pop\",\"^Sleep awaits.\",{\"->\":\".^.^.35\"},null],\"s1\":[\"pop\",\"^The sheep are already lining up.\",{\"->\":\".^.^.35\"},null],\"s2\":[\"pop\",\"^Put the day down. The meadow has kept your place.\",{\"->\":\".^.^.35\"},null],\"s3\":[\"pop\",\"^Nothing left to do today, only sheep to count.\",{\"->\":\".^.^.35\"},null],\"s4\":[\"pop\",\"^Everyone is here tonight. We counted twice.\",{\"->\":\".^.^.35\"},null],\"#f\":5}],\"^ \",\"#\",\"^ln: 85\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Let’s count \",\"#\",\"^ln: 86\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Not @name? \",\"#\",\"^ln: 88\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\"first_evening\"},null],\"c-1\":[\"\\n\",{\"->\":\"name\"},null]}],null],\"first_evening\":[\"^Everything works. \",\"#\",\"^fx: evening 1 10 \",\"/#\",\"#\",\"^fx: count 10 \",\"/#\",\"#\",\"^ln: 92\",\"/#\",\"\\n\",\"^Nightcap: Good night, @name. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^hold: 0 \",\"/#\",\"#\",\"^ln: 93\",\"/#\",\"\\n\",\"^The first dream is about work. All is calm until the player takes the chair; then the sheep bring papers, and every tap is a stamp: DONE. The last one is a child's drawing, and it gets LATER. \",\"#\",\"^fx: dream \",\"/#\",\"#\",\"^ln: 94\",\"/#\",\"\\n\",{\"->\":\"day_1\"},null],\"evening_2\":[[\"^App: Good evening, @name. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^logo \",\"/#\",\"#\",\"^ln: 98\",\"/#\",\"\\n\",\"^App: You’ll be sleeping in no time. \",\"#\",\"^ln: 99\",\"/#\",\"\\n\",\"^App: Sheep get by on about four hours of sleep a night. \",\"#\",\"^as: fact \",\"/#\",\"#\",\"^ln: 100\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Let’s count \",\"#\",\"^ln: 101\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Not @name? \",\"#\",\"^ln: 102\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",{\"->\":\"name\"},{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^Half of them have jumped when somebody comes running from the right and throws the gate open. \",\"#\",\"^fx: evening 2 10 \",\"/#\",\"#\",\"^fx: count 5 \",\"/#\",\"#\",\"^fx: gate_open \",\"/#\",\"#\",\"^ln: 104\",\"/#\",\"\\n\",\"^News: Benjamin is missing! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 105\",\"/#\",\"\\n\",\"^Nightcap: Shh! We’re working. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^fx: colleague \",\"/#\",\"#\",\"^ln: 106\",\"/#\",\"\\n\",\"^News: But Benjamin is GONE! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 107\",\"/#\",\"\\n\",\"^Colleague: Shhh! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 108\",\"/#\",\"\\n\",\"^Nightcap: Not in front of The Client. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 109\",\"/#\",\"\\n\",\"^And only now do they all look at the player. \",\"#\",\"^fx: all_look \",\"/#\",\"#\",\"^ln: 110\",\"/#\",\"\\n\",\"^News: Baa. \",\"#\",\"^ln: 111\",\"/#\",\"\\n\",\"^Nightcap: Never break character. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 112\",\"/#\",\"\\n\",\"^The gate stays open, unless the player shuts it. They go on jumping next to it. \",\"#\",\"^fx: back_to_work \",\"/#\",\"#\",\"^fx: count 5 \",\"/#\",\"#\",\"^ln: 113\",\"/#\",\"\\n\",\"^Nightcap: Good night, @name. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^hold: 0 \",\"/#\",\"#\",\"^ln: 114\",\"/#\",\"\\n\",\"^The second dream: clouds, and small things from home that never get quite sharp. A round glow comes back again and again. Then a sheep in the mist, seen from behind. A bell, and it walks on. \",\"#\",\"^fx: dream mist \",\"/#\",\"#\",\"^ln: 115\",\"/#\",\"\\n\",{\"->\":\"day_2\"},null]}],null],\"evening_3\":[[\"^App: Good evening, @name. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^logo \",\"/#\",\"#\",\"^ln: 119\",\"/#\",\"\\n\",\"^App: You may have noticed small glitches last night. Everything is okay and working as intended. \",\"#\",\"^ln: 120\",\"/#\",\"\\n\",\"^App: Octopuses change colour in their sleep. \",\"#\",\"^as: fact \",\"/#\",\"#\",\"^ln: 121\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Let’s count \",\"#\",\"^ln: 122\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Not @name? \",\"#\",\"^ln: 123\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",{\"->\":\"name\"},{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^The gate is shut again. It takes longer than it should. \",\"#\",\"^fx: evening 3 14 \",\"/#\",\"#\",\"^fx: gloom \",\"/#\",\"#\",\"^fx: count 14 \",\"/#\",\"#\",\"^ln: 125\",\"/#\",\"\\n\",\"^Nightcap: Good night, @name. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^hold: 0 \",\"/#\",\"#\",\"^ln: 126\",\"/#\",\"\\n\",\"^The eyes are falling shut when an arm comes over the grass. \",\"#\",\"^fx: arm \",\"/#\",\"#\",\"^ln: 127\",\"/#\",\"\\n\",\"^Nightcap: Baa! \",\"#\",\"^shout \",\"/#\",\"#\",\"^hold: 0.95 \",\"/#\",\"#\",\"^mood: worried \",\"/#\",\"#\",\"^ln: 128\",\"/#\",\"\\n\",\"^It is pulled out of the picture. The nightcap does not notice at first. \",\"#\",\"^fx: pull \",\"/#\",\"#\",\"^fx: nightcap_falls \",\"/#\",\"#\",\"^ln: 129\",\"/#\",\"\\n\",\"^Nobody jumps any more. Five of them come, and nobody says a word. \",\"#\",\"^fx: five_come \",\"/#\",\"#\",\"^ln: 130\",\"/#\",\"\\n\",\"^First they look at the nightcap. \",\"#\",\"^fx: look_at_cap \",\"/#\",\"#\",\"^ln: 131\",\"/#\",\"\\n\",\"^Then to the left, where the arm has gone. \",\"#\",\"^fx: look_left \",\"/#\",\"#\",\"^ln: 132\",\"/#\",\"\\n\",\"^Then at the player. \",\"#\",\"^fx: look_at_player \",\"/#\",\"#\",\"^ln: 133\",\"/#\",\"\\n\",\"^They move closer together and seem to discuss something. \",\"#\",\"^fx: huddle \",\"/#\",\"#\",\"^ln: 134\",\"/#\",\"\\n\",\"^One of them slowly takes a step forward, looks shyly to both sides, and takes another. \",\"#\",\"^fx: step_forward \",\"/#\",\"#\",\"^ln: 135\",\"/#\",\"\\n\",\"^It comes right up to the screen, stands up on its hind feet, and knocks. \",\"#\",\"^fx: come_close \",\"/#\",\"#\",\"^fx: knock \",\"/#\",\"#\",\"^ln: 136\",\"/#\",\"\\n\",\"^It looks the player in the eye, and knocks again. \",\"#\",\"^fx: knock \",\"/#\",\"#\",\"^ln: 137\",\"/#\",\"\\n\",\"^News: Baa? \",\"#\",\"^ln: 138\",\"/#\",\"\\n\",\"^News: I mean… hello? \",\"#\",\"^ln: 139\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Hey! \",\"#\",\"^ln: 140\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},\"ev\",\"str\",\"^Hello! \",\"#\",\"^ln: 141\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},{\"c-2\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null],\"c-3\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[{\"->\":\"hello\"},null]}],null],\"hello\":[[\"^News: Oh wow. You CAN speak! \",\"#\",\"^ln: 146\",\"/#\",\"\\n\",\"^It calls to the others over its shoulder, and they all stare. \",\"#\",\"^fx: tell_all \",\"/#\",\"#\",\"^ln: 147\",\"/#\",\"\\n\",\"^News: Everyone! The Client can SPEAK! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 148\",\"/#\",\"\\n\",\"^Colleague: Shhh! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 149\",\"/#\",\"\\n\",\"^News: Thank the shepherd! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 150\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Of course. Why wouldn’t I? \",\"#\",\"^ln: 151\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^I need to sleep! \",\"#\",\"^ln: 160\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",\"^News: Well… you never did. \",\"#\",\"^ln: 152\",\"/#\",\"\\n\",\"^News: You arrive. You stare at us jumping over a fence. \",\"#\",\"^ln: 153\",\"/#\",\"\\n\",\"^News: And then you just leave. \",\"#\",\"^ln: 154\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^I didn’t know I could talk here. \",\"#\",\"^ln: 155\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^I just wanted to sleep. \",\"#\",\"^ln: 158\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",\"^News: You can! And we need your help. \",\"#\",\"^ln: 156\",\"/#\",\"\\n\",{\"->\":\"problem\"},null],\"c-1\":[\"\\n\",{\"->\":\"worried\"},null]}],null],\"c-1\":[\"\\n\",{\"->\":\"worried\"},null]}],null],\"worried\":[[\"^It looks back at the others, left and right, and at the player. \",\"#\",\"^fx: look_around \",\"/#\",\"#\",\"^ln: 164\",\"/#\",\"\\n\",\"^News: Well… we have a problem. \",\"#\",\"^ln: 165\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Tell me. \",\"#\",\"^ln: 166\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^I have no time for this! \",\"#\",\"^ln: 168\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\"problem\"},null],\"c-1\":[\"\\n\",{\"->\":\"no_time\"},null]}],null],\"no_time\":[[\"^News: Oh. Of course. You’re busy. \",\"#\",\"^ln: 172\",\"/#\",\"\\n\",\"^News: Sorry. We’ll be quiet. \",\"#\",\"^ln: 173\",\"/#\",\"\\n\",\"^The others lie down, News shuts its eyes, and all are very quiet. It lasts too long. \",\"#\",\"^fx: very_quiet \",\"/#\",\"#\",\"^ln: 174\",\"/#\",\"\\n\",\"^News: Are you asleep? \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 175\",\"/#\",\"\\n\",\"ev\",\"str\",\"^No. \",\"#\",\"^ln: 176\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^News: Us neither. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 177\",\"/#\",\"\\n\",\"^They get up again. \",\"#\",\"^fx: get_up \",\"/#\",\"#\",\"^ln: 178\",\"/#\",\"\\n\",{\"->\":\"problem\"},null]}],null],\"problem\":[[\"^News: I’m Newton. Everybody calls me News. \",\"#\",\"^ln: 182\",\"/#\",\"\\n\",\"^News: And I have news. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 183\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Good news? \",\"#\",\"^ln: 184\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Bad news? \",\"#\",\"^ln: 186\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",\"^News: No. \",\"#\",\"^ln: 185\",\"/#\",\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",\"^News: How did you know? \",\"#\",\"^mood: skeptical \",\"/#\",\"#\",\"^ln: 187\",\"/#\",\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^News: Nightcap is gone! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 188\",\"/#\",\"\\n\",\"^News: I mean, Benjamin AND Nightcap are gone. \",\"#\",\"^ln: 189\",\"/#\",\"\\n\",\"^News: I said so yesterday. Nobody listened. \",\"#\",\"^ln: 190\",\"/#\",\"\\n\",\"^News: Something very strange is happening. \",\"#\",\"^mood: afraid \",\"/#\",\"#\",\"^ln: 191\",\"/#\",\"\\n\",\"ev\",\"str\",\"^What did you see? \",\"#\",\"^ln: 192\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},\"ev\",\"str\",\"^Maybe they just went for a walk? \",\"#\",\"^ln: 196\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},{\"c-2\":[\"\\n\",\"^News: An arm. A very long one. \",\"#\",\"^mood: worried \",\"/#\",\"#\",\"^ln: 193\",\"/#\",\"\\n\",\"^News: With buttons on it. Round ones. \",\"#\",\"^ln: 194\",\"/#\",\"\\n\",\"^Colleague: And it was wet. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 195\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-1\"},null],\"c-3\":[\"\\n\",\"^News: Nightcap never goes for a walk. \",\"#\",\"^ln: 197\",\"/#\",\"\\n\",\"^News: Not without the nightcap. \",\"#\",\"^ln: 198\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[\"^They all look at the nightcap in the grass, and at the player again. \",\"#\",\"^fx: look_at_cap \",\"/#\",\"#\",\"^fx: look_at_player \",\"/#\",\"#\",\"^ln: 199\",\"/#\",\"\\n\",\"^News: What shall we do? \",\"#\",\"^pose: shrug \",\"/#\",\"#\",\"^ln: 200\",\"/#\",\"\\n\",\"ev\",\"str\",\"^We’ll look for them. \",\"#\",\"^ln: 201\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-4\",\"flg\":4},\"ev\",\"str\",\"^I don’t know. \",\"#\",\"^ln: 204\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-5\",\"flg\":4},{\"c-4\":[\"\\n\",\"^News: We? \",\"#\",\"^whisper \",\"/#\",\"#\",\"^pose: auto \",\"/#\",\"#\",\"^ln: 202\",\"/#\",\"\\n\",\"^News: You said we! \",\"#\",\"^ln: 203\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-2\"},null],\"c-5\":[\"\\n\",\"^News: Oh, good. I thought it was only us. \",\"#\",\"^pose: auto \",\"/#\",\"#\",\"^ln: 205\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-2\"},null]}],\"g-2\":[\"^News: Nightcap would know what to do. \",\"#\",\"^ln: 206\",\"/#\",\"\\n\",\"^News: Nightcap would say: first, everybody sleeps. \",\"#\",\"^ln: 207\",\"/#\",\"\\n\",{\"->\":\"good_night\"},null]}],null],\"good_night\":[[\"^Nobody moves. They wait for something. \",\"#\",\"^fx: wait \",\"/#\",\"#\",\"^ln: 211\",\"/#\",\"\\n\",\"^News: It’s just… somebody always says it. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 212\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Good night, everyone. \",\"#\",\"^ln: 213\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^News: Attention! The Client says good night! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 214\",\"/#\",\"\\n\",\"^Colleague: Shhh! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 215\",\"/#\",\"\\n\",\"^They lie down, one after the other. \",\"#\",\"^fx: lie_down \",\"/#\",\"#\",\"^ln: 216\",\"/#\",\"\\n\",\"^News: Good night, @name. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^pose: wave \",\"/#\",\"#\",\"^ln: 217\",\"/#\",\"\\n\",\"^News: You’ll come back tomorrow, won’t you? \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: worried \",\"/#\",\"#\",\"^pose: together \",\"/#\",\"#\",\"^ln: 218\",\"/#\",\"\\n\",\"ev\",\"str\",\"^I promise. \",\"#\",\"^ln: 219\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},\"ev\",\"str\",\"^I’ll try. \",\"#\",\"^ln: 220\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},{\"c-1\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null],\"c-2\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[\"^News: That’s what Benjamin said. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: sad \",\"/#\",\"#\",\"^pose: auto \",\"/#\",\"#\",\"^ln: 222\",\"/#\",\"\\n\",\"^News goes back and lies down by the nightcap, and the eyes of the player fall shut. \",\"#\",\"^fx: nod_off \",\"/#\",\"#\",\"^ln: 223\",\"/#\",\"\\n\",\"^The third dream: a family plays ball, the way a child would draw it, and the ball goes missing. \",\"#\",\"^fx: dream ball \",\"/#\",\"#\",\"^ln: 224\",\"/#\",\"\\n\",{\"->\":\"day_3\"},null]}],null],\"evening_4\":[[\"ev\",false,\"/ev\",{\"VAR=\":\"wooly_met\",\"re\":true},\"ev\",false,\"/ev\",{\"VAR=\":\"twins_met\",\"re\":true},\"ev\",false,\"/ev\",{\"VAR=\":\"colleague_met\",\"re\":true},\"^App: Good evening, @name. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^logo \",\"/#\",\"#\",\"^ln: 236\",\"/#\",\"\\n\",\"^App: Did a sheep talk to you? This is a known glitch. Please ignore it. \",\"#\",\"^ln: 237\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Let’s count \",\"#\",\"^ln: 238\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Not @name? \",\"#\",\"^ln: 239\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",\"^Everything begins anew, for somebody else. \",\"#\",\"^fx: begin_anew \",\"/#\",\"#\",\"^ln: 240\",\"/#\",\"\\n\",{\"->\":\"name\"},{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^The fence. Nobody is there; only the nightcap still lies in the grass. \",\"#\",\"^fx: evening 4 0 \",\"/#\",\"#\",\"^ln: 242\",\"/#\",\"\\n\",\"^App: Dear subscriber, \",\"#\",\"^pop \",\"/#\",\"#\",\"^as: head \",\"/#\",\"#\",\"^ln: 243\",\"/#\",\"\\n\",\"^App: thank you for your trust and loyalty in shleep. \",\"#\",\"^pop \",\"/#\",\"#\",\"^ln: 244\",\"/#\",\"\\n\",\"^App: The latest version has an extended view into the meadow, for your counting pleasure. \",\"#\",\"^pop \",\"/#\",\"#\",\"^ln: 245\",\"/#\",\"\\n\",\"^App: Drag the screen, or press left or right. \",\"#\",\"^pop \",\"/#\",\"#\",\"^as: tip \",\"/#\",\"#\",\"^ln: 246\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Wonderful \",\"#\",\"^ln: 247\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},{\"c-2\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[\"^App: You have not used your new view yet. Sheep available here: 0. \",\"#\",\"^remind \",\"/#\",\"#\",\"^ln: 248\",\"/#\",\"\\n\",\"^The player looks about: past the pond, where only a shy koi lives, to the big oak. There they are, all five. \",\"#\",\"^fx: explore \",\"/#\",\"#\",\"^ln: 249\",\"/#\",\"\\n\",\"^Colleague: Somebody has to lead the expedition. \",\"#\",\"^ln: 250\",\"/#\",\"\\n\",\"^Dolly: Nightcap always leads. \",\"#\",\"^ln: 251\",\"/#\",\"\\n\",\"^Colleague: Nightcap is gone. That’s WHY there is an expedition. \",\"#\",\"^ln: 252\",\"/#\",\"\\n\",\"^Wooly: I could carry the snacks. \",\"#\",\"^ln: 253\",\"/#\",\"\\n\",\"^News sees the player, comes running and stands up on its hind feet. \",\"#\",\"^fx: news_comes \",\"/#\",\"#\",\"^ln: 254\",\"/#\",\"\\n\",\"^News: You came back! \",\"#\",\"^shout \",\"/#\",\"#\",\"^mood: excited \",\"/#\",\"#\",\"^ln: 255\",\"/#\",\"\\n\",\"^News: Listen. We’re all in this together. \",\"#\",\"^ln: 256\",\"/#\",\"\\n\",\"^News: We need to find Benjamin. And we won’t stop looking. \",\"#\",\"^ln: 257\",\"/#\",\"\\n\",\"^News: Can you ask around? They tell me nothing. I’m too loud. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 258\",\"/#\",\"\\n\",\"ev\",\"str\",\"^I’ll ask them. \",\"#\",\"^ln: 259\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},\"ev\",\"str\",\"^Who is who? \",\"#\",\"^ln: 260\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-4\",\"flg\":4},{\"c-3\":[\"\\n\",{\"->\":\".^.^.^.g-2\"},null],\"c-4\":[\"\\n\",\"^News: What do you mean? You can SEE who is who. \",\"#\",\"^mood: skeptical \",\"/#\",\"#\",\"^ln: 261\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-2\"},null]}],\"g-2\":[\"^News goes back, and everybody does what they do best. \",\"#\",\"^fx: news_goes \",\"/#\",\"#\",\"^ln: 262\",\"/#\",\"\\n\",{\"->\":\"ask\"},null]}],null],\"ask\":[[\"ev\",{\"VAR?\":\"wooly_met\"},{\"VAR?\":\"twins_met\"},\"&&\",{\"VAR?\":\"colleague_met\"},\"&&\",\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"^ \",{\"->\":\"fishing\"},{\"->\":\"ask.0.8\"},null]}],\"nop\",\"\\n\",\"ev\",\"str\",\"^(Wooly) \",\"#\",\"^ln: 268\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^(Twins) \",\"#\",\"^ln: 269\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},\"ev\",\"str\",\"^(Colleague) \",\"#\",\"^ln: 270\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},\"ev\",\"str\",\"^(News) \",\"#\",\"^ln: 271\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},{\"c-0\":[\"^ \",{\"->\":\"wooly\"},\"\\n\",null],\"c-1\":[\"^ \",{\"->\":\"twins\"},\"\\n\",null],\"c-2\":[\"^ \",{\"->\":\"colleague\"},\"\\n\",null],\"c-3\":[\"\\n\",\"^News: Have you asked all of them? \",\"#\",\"^ln: 272\",\"/#\",\"\\n\",\"^News: I’ll wait here. Very quietly. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 273\",\"/#\",\"\\n\",{\"->\":\"ask\"},null]}],null],\"wooly\":[[\"ev\",{\"VAR?\":\"wooly_met\"},\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"^ \",{\"->\":\"again\"},{\"->\":\".^.^.^.4\"},null]}],\"nop\",\"\\n\",\"ev\",true,\"/ev\",{\"VAR=\":\"wooly_met\",\"re\":true},\"^Wooly: Mmh? Oh. Hello. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 279\",\"/#\",\"\\n\",\"^Wooly: Sorry. I eat when I’m worried. \",\"#\",\"^ln: 280\",\"/#\",\"\\n\",\"ev\",\"str\",\"^When did you last see Benjamin? \",\"#\",\"^ln: 281\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Are you very worried? \",\"#\",\"^ln: 282\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",\"^Wooly: This was a much bigger meadow yesterday. \",\"#\",\"^ln: 283\",\"/#\",\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^Wooly: Benjamin always lets me lean on him. I’m very soft, you know. \",\"#\",\"^ln: 284\",\"/#\",\"\\n\",\"^Wooly: But lately he was a bit damp. \",\"#\",\"^ln: 285\",\"/#\",\"\\n\",{\"->\":\"ask\"},null]}],null],\"twins\":[[\"ev\",{\"VAR?\":\"twins_met\"},\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"^ \",{\"->\":\"again\"},{\"->\":\".^.^.^.4\"},null]}],\"nop\",\"\\n\",\"ev\",true,\"/ev\",{\"VAR=\":\"twins_met\",\"re\":true},\"^Dolly: If anyone is a clone, it’s YOU. \",\"#\",\"^ln: 291\",\"/#\",\"\\n\",\"^Mary: I was here first! \",\"#\",\"^ln: 292\",\"/#\",\"\\n\",\"^Dolly: That’s what a clone would say. \",\"#\",\"^ln: 293\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Excuse me… Benjamin? \",\"#\",\"^ln: 294\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Which one of you is Dolly? \",\"#\",\"^ln: 295\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",\"^Dolly: Me! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 296\",\"/#\",\"\\n\",\"^Mary: Me! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 297\",\"/#\",\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^Dolly: He came late to work. Every evening. \",\"#\",\"^ln: 298\",\"/#\",\"\\n\",\"^Mary: With a long stick. \",\"#\",\"^ln: 299\",\"/#\",\"\\n\",\"^Dolly: I wanted to say that! \",\"#\",\"^ln: 300\",\"/#\",\"\\n\",{\"->\":\"ask\"},null]}],null],\"colleague\":[[\"ev\",{\"VAR?\":\"colleague_met\"},\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"^ \",{\"->\":\"again\"},{\"->\":\".^.^.^.4\"},null]}],\"nop\",\"\\n\",\"ev\",true,\"/ev\",{\"VAR=\":\"colleague_met\",\"re\":true},\"^Colleague: Shhh! I’m on duty. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 306\",\"/#\",\"\\n\",\"ev\",\"str\",\"^What are you guarding? \",\"#\",\"^ln: 307\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Did Benjamin say anything? \",\"#\",\"^ln: 311\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",\"^Colleague: The fence. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 308\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^The fence is over there. \",\"#\",\"^ln: 309\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",\"^Colleague: … It’s a big job. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 310\",\"/#\",\"\\n\",{\"->\":\".^.^.^.^.g-0\"},null]}],null],\"c-1\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^Colleague: He asked me to be quiet, once. Me! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 312\",\"/#\",\"\\n\",\"^Colleague: He said I’d scare them away. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 313\",\"/#\",\"\\n\",{\"->\":\"ask\"},null]}],null],\"again\":[[\"^Sheep: \",[\"ev\",\"visit\",2,\"seq\",\"/ev\",\"ev\",\"du\",0,\"==\",\"/ev\",{\"->\":\".^.s0\",\"c\":true},\"ev\",\"du\",1,\"==\",\"/ev\",{\"->\":\".^.s1\",\"c\":true},\"nop\",{\"s0\":[\"pop\",\"^We have no time! You interviewed me already.\",{\"->\":\".^.^.17\"},null],\"s1\":[\"pop\",\"^Again? I’m the same sheep as before.\",{\"->\":\".^.^.17\"},null],\"#f\":5}],\"^ \",\"#\",\"^ln: 317\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Sorry. You all look alike. \",\"#\",\"^ln: 318\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Sorry, my mistake. \",\"#\",\"^ln: 320\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",\"^Sheep: \",[\"ev\",\"visit\",3,\"seq\",\"/ev\",\"ev\",\"du\",0,\"==\",\"/ev\",{\"->\":\".^.s0\",\"c\":true},\"ev\",\"du\",1,\"==\",\"/ev\",{\"->\":\".^.s1\",\"c\":true},\"ev\",\"du\",2,\"==\",\"/ev\",{\"->\":\".^.s2\",\"c\":true},\"nop\",{\"s0\":[\"pop\",\"^WE look alike? Have you ever seen yourselves on a train?\",{\"->\":\".^.^.23\"},null],\"s1\":[\"pop\",\"^You stared at us for three evenings. And you didn’t look once?\",{\"->\":\".^.^.23\"},null],\"s2\":[\"pop\",\"^I have a completely different nose.\",{\"->\":\".^.^.23\"},null],\"#f\":5}],\"^ \",\"#\",\"^ln: 319\",\"/#\",\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",\"^Sheep: It happens. Mostly to you. \",\"#\",\"^ln: 321\",\"/#\",\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[{\"->\":\"ask\"},null]}],null],\"fishing\":[[\"^They all look at News. \",\"#\",\"^fx: report \",\"/#\",\"#\",\"^ln: 325\",\"/#\",\"\\n\",\"^News: And? What did they say? \",\"#\",\"^ln: 326\",\"/#\",\"\\n\",\"ev\",\"str\",\"^He was damp. He had a stick. It had to be quiet. \",\"#\",\"^ln: 327\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^News: Damp… a stick… quiet… \",\"#\",\"^ln: 328\",\"/#\",\"\\n\",\"^News: He is a very wet, very quiet tree? \",\"#\",\"^ln: 329\",\"/#\",\"\\n\",\"ev\",\"str\",\"^He goes fishing! \",\"#\",\"^ln: 330\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-1\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[\"^News: FISHING! \",\"#\",\"^shout \",\"/#\",\"#\",\"^mood: excited \",\"/#\",\"#\",\"^ln: 331\",\"/#\",\"\\n\",\"^Colleague: Shhh! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 332\",\"/#\",\"\\n\",\"^News: The pond! Come on! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 333\",\"/#\",\"\\n\",\"^News: Over here! \",\"#\",\"^shout \",\"/#\",\"#\",\"^remind \",\"/#\",\"#\",\"^ln: 334\",\"/#\",\"\\n\",\"^News runs ahead. The koi hides at once. \",\"#\",\"^fx: to_pond \",\"/#\",\"#\",\"^ln: 335\",\"/#\",\"\\n\",\"^Something blinks in the grass; the player taps it. A small bell rings. \",\"#\",\"^fx: find_bell \",\"/#\",\"#\",\"^ln: 336\",\"/#\",\"\\n\",\"^News: That’s Benjamin’s bell. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 337\",\"/#\",\"\\n\",\"^News: He never takes it off. Never! \",\"#\",\"^ln: 338\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Maybe he lost it. \",\"#\",\"^ln: 339\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},\"ev\",\"str\",\"^I’ve heard it before. \",\"#\",\"^ln: 341\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},{\"c-2\":[\"\\n\",\"^News: It’s not lost. Look. He folded the ribbon. \",\"#\",\"^ln: 340\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-2\"},null],\"c-3\":[\"\\n\",\"^News: Where? \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 342\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^In a dream. \",\"#\",\"^ln: 343\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",\"^News: … \",\"#\",\"^whisper \",\"/#\",\"#\",\"^hold: 2 \",\"/#\",\"#\",\"^ln: 344\",\"/#\",\"\\n\",{\"->\":\"fishing.0.g-2\"},null]}],null]}],\"g-2\":[\"^News: Why would he take it off? \",\"#\",\"^ln: 345\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Bells scare fish. \",\"#\",\"^ln: 346\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-4\",\"flg\":4},{\"c-4\":[\"\\n\",{\"->\":\".^.^.^.g-3\"},null]}],\"g-3\":[\"^News: Bells… scare… fish. \",\"#\",\"^ln: 347\",\"/#\",\"\\n\",\"^News: So nobody took him. He went fishing! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 348\",\"/#\",\"\\n\",\"^News: And he didn’t come back. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: sad \",\"/#\",\"#\",\"^ln: 349\",\"/#\",\"\\n\",\"^The others have come after them. \",\"#\",\"^fx: gather_pond \",\"/#\",\"#\",\"^ln: 350\",\"/#\",\"\\n\",\"^News: I’ll wear it for him. Only until he’s back. \",\"#\",\"^ln: 351\",\"/#\",\"\\n\",\"^It puts the bell on, which rings with every step. \",\"#\",\"^fx: wear_bell \",\"/#\",\"#\",\"^ln: 352\",\"/#\",\"\\n\",\"^Colleague: Shhh! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 353\",\"/#\",\"\\n\",\"^News: Sorry. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 354\",\"/#\",\"\\n\",\"^They wait. This time nobody has to explain why. \",\"#\",\"^fx: wait \",\"/#\",\"#\",\"^ln: 355\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Good night, everyone. \",\"#\",\"^ln: 356\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-5\",\"flg\":4},{\"c-5\":[\"\\n\",{\"->\":\".^.^.^.g-4\"},null]}],\"g-4\":[\"^They lie down round the pond. \",\"#\",\"^fx: lie_down \",\"/#\",\"#\",\"^ln: 357\",\"/#\",\"\\n\",\"^News: Good night, @name. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 358\",\"/#\",\"\\n\",\"^The eyes grow heavy. The koi puts its head out of the water, looks at the bell and at the player, and is gone. The last sound is the bell. \",\"#\",\"^fx: koi_peeks \",\"/#\",\"#\",\"^ln: 359\",\"/#\",\"\\n\",\"^The train home. Next stop: Home, says the display, and the lit window goes past, twice. A bell; the train stops, the doors stay shut. A damp sheep with a fishing rod leaves through the window. Somebody small draws a sheep on the pane. \",\"#\",\"^fx: dream train \",\"/#\",\"#\",\"^ln: 360\",\"/#\",\"\\n\",{\"->\":\"day_4\"},null]}],null],\"evening_5\":[[\"^App: Good evening, @name. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^logo \",\"/#\",\"#\",\"^ln: 366\",\"/#\",\"\\n\",\"^App: Last night you walked a long way and counted 0 sheep. That’s okay. Let’s try again. \",\"#\",\"^ln: 367\",\"/#\",\"\\n\",\"^App: Goldfish can remember things for months. \",\"#\",\"^as: fact \",\"/#\",\"#\",\"^ln: 368\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Let’s count \",\"#\",\"^ln: 369\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Not @name? \",\"#\",\"^ln: 370\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",\"^Everything begins anew, for somebody else. \",\"#\",\"^fx: begin_anew \",\"/#\",\"#\",\"^ln: 371\",\"/#\",\"\\n\",{\"->\":\"name\"},{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^The fence is empty. A bell rings, on the right: all five stand round the pond. \",\"#\",\"^fx: evening 5 10 \",\"/#\",\"#\",\"^fx: hear_pond \",\"/#\",\"#\",\"^ln: 373\",\"/#\",\"\\n\",\"^Wooly: I offered it grass. It doesn’t like grass. \",\"#\",\"^ln: 374\",\"/#\",\"\\n\",\"^News: It looked at us last night! It KNOWS something! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 375\",\"/#\",\"\\n\",\"^The bell rings, and the koi is gone. \",\"#\",\"^fx: koi_dives \",\"/#\",\"#\",\"^ln: 376\",\"/#\",\"\\n\",\"^Colleague: SHHH! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 377\",\"/#\",\"\\n\",\"ev\",\"str\",\"^News, your bell. \",\"#\",\"^ln: 378\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},{\"c-2\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[\"^News: Oh. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 379\",\"/#\",\"\\n\",\"^It takes the bell off, folds the ribbon and lays it in the grass. \",\"#\",\"^fx: bell_off \",\"/#\",\"#\",\"^ln: 380\",\"/#\",\"\\n\",\"^News: That’s how he did it. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 381\",\"/#\",\"\\n\",\"^It gets quiet. The koi comes up and blows a bubble: a sheep with a long stick. \",\"#\",\"^fx: go_quiet \",\"/#\",\"#\",\"^fx: bubble rod \",\"/#\",\"#\",\"^ln: 382\",\"/#\",\"\\n\",\"^Dolly: That’s me! \",\"#\",\"^ln: 383\",\"/#\",\"\\n\",\"^Mary: That’s ME! \",\"#\",\"^ln: 384\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Benjamin! \",\"#\",\"^ln: 385\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},\"ev\",\"str\",\"^A sheep with a very thin tree. \",\"#\",\"^ln: 386\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-4\",\"flg\":4},{\"c-3\":[\"\\n\",{\"->\":\".^.^.^.g-2\"},null],\"c-4\":[\"\\n\",\"^The same once more, only bigger. \",\"#\",\"^fx: bubble rod 1 \",\"/#\",\"#\",\"^ln: 387\",\"/#\",\"\\n\",\"^News: Benjamin! \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 388\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-2\"},null]}],\"g-2\":[\"^The koi nods. Then the end of a fishing line, with nothing on it. \",\"#\",\"^fx: koi_nods \",\"/#\",\"#\",\"^fx: bubble line \",\"/#\",\"#\",\"^ln: 389\",\"/#\",\"\\n\",\"^Wooly: He forgot the hook! \",\"#\",\"^ln: 390\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Poor Benjamin. \",\"#\",\"^ln: 391\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-5\",\"flg\":4},\"ev\",\"str\",\"^Maybe he didn’t want to catch anything. \",\"#\",\"^ln: 394\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-6\",\"flg\":4},{\"c-5\":[\"\\n\",\"^The koi shakes its head, and blows it again, bigger. \",\"#\",\"^fx: koi_shakes \",\"/#\",\"#\",\"^fx: bubble line 1 \",\"/#\",\"#\",\"^ln: 392\",\"/#\",\"\\n\",\"^Colleague: He never forgets anything. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 393\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-3\"},null],\"c-6\":[\"\\n\",{\"->\":\".^.^.^.g-3\"},null]}],\"g-3\":[\"^News: Then why did he go fishing? \",\"#\",\"^ln: 395\",\"/#\",\"\\n\",\"^Wooly: It’s nice and quiet here. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 396\",\"/#\",\"\\n\",\"^The koi nods. For a moment nobody says anything. Then something tall, with light on top. \",\"#\",\"^fx: koi_nods \",\"/#\",\"#\",\"^fx: silence \",\"/#\",\"#\",\"^fx: bubble light \",\"/#\",\"#\",\"^ln: 397\",\"/#\",\"\\n\",\"^Wooly: A carrot! \",\"#\",\"^ln: 398\",\"/#\",\"\\n\",\"^Colleague: A guard. A very tall one. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 399\",\"/#\",\"\\n\",\"ev\",\"str\",\"^A birthday cake? \",\"#\",\"^ln: 400\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-7\",\"flg\":4},\"ev\",\"str\",\"^A lighthouse. \",\"#\",\"^ln: 403\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-8\",\"flg\":4},{\"c-7\":[\"\\n\",\"^Wooly: For whom? \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 401\",\"/#\",\"\\n\",\"^The same once more, only bigger. \",\"#\",\"^fx: bubble light 1 \",\"/#\",\"#\",\"^ln: 402\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-4\"},null],\"c-8\":[\"\\n\",{\"->\":\".^.^.^.g-4\"},null]}],\"g-4\":[\"^News: The lighthouse! On the hill! \",\"#\",\"^shout \",\"/#\",\"#\",\"^mood: excited \",\"/#\",\"#\",\"^ln: 404\",\"/#\",\"\\n\",\"^The lighthouse again, but dark, and a small sheep on its way there. Nobody guesses. They all look to the left. \",\"#\",\"^fx: koi_nods \",\"/#\",\"#\",\"^fx: bubble dark \",\"/#\",\"#\",\"^fx: look_hill \",\"/#\",\"#\",\"^ln: 405\",\"/#\",\"\\n\",\"^News: The light is out. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: worried \",\"/#\",\"#\",\"^ln: 406\",\"/#\",\"\\n\",\"^News: He went to see why. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: worried \",\"/#\",\"#\",\"^ln: 407\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Let’s go right now! \",\"#\",\"^ln: 408\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-9\",\"flg\":4},\"ev\",\"str\",\"^Tomorrow. I have an early meeting. \",\"#\",\"^ln: 411\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-10\",\"flg\":4},{\"c-9\":[\"\\n\",\"^News: Yes! \",\"#\",\"^shout \",\"/#\",\"#\",\"^mood: excited \",\"/#\",\"#\",\"^ln: 409\",\"/#\",\"\\n\",\"^Nobody moves. Wooly is asleep on its feet, with its eyes open. \",\"#\",\"^fx: wooly_sleeps \",\"/#\",\"#\",\"^ln: 410\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-5\"},null],\"c-10\":[\"\\n\",\"^News: What’s a meeting? \",\"#\",\"^ln: 412\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^Many people sit together, and nobody may leave. \",\"#\",\"^ln: 413\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",\"^Wooly: We have that. It’s called a flock. \",\"#\",\"^ln: 414\",\"/#\",\"\\n\",{\"->\":\".^.^.^.^.^.g-5\"},null]}],null]}],\"g-5\":[\"^News: We’re a bit tired. We can’t sleep until you do. \",\"#\",\"^ln: 415\",\"/#\",\"\\n\",\"ev\",\"str\",\"^But you lay down every night! \",\"#\",\"^ln: 416\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-11\",\"flg\":4},{\"c-11\":[\"\\n\",{\"->\":\".^.^.^.g-6\"},null]}],\"g-6\":[\"^News: We just lie there with our eyes closed. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 417\",\"/#\",\"\\n\",\"ev\",\"str\",\"^I do that, too. \",\"#\",\"^ln: 418\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-12\",\"flg\":4},\"ev\",\"str\",\"^Then I’d better count. \",\"#\",\"^ln: 419\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-13\",\"flg\":4},\"ev\",\"str\",\"^I’ve already paid for this month. \",\"#\",\"^ln: 420\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-14\",\"flg\":4},{\"c-12\":[\"\\n\",{\"->\":\".^.^.^.g-7\"},null],\"c-13\":[\"\\n\",{\"->\":\".^.^.^.g-7\"},null],\"c-14\":[\"\\n\",\"^Wooly: Paid whom? \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 421\",\"/#\",\"\\n\",[\"ev\",\"str\",\"^Are you guys getting paid for this? \",\"#\",\"^ln: 422\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},{\"c-0\":[\"\\n\",\"^They all look round at each other. Then they shake their heads. \",\"#\",\"^fx: shake_heads \",\"/#\",\"#\",\"^ln: 423\",\"/#\",\"\\n\",{\"->\":\".^.^.^.^.^.g-7\"},null]}],null]}],\"g-7\":[\"^News: No hurry. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 424\",\"/#\",\"\\n\",\"^Wooly: I’m somebody else. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^remind \",\"/#\",\"#\",\"^ln: 425\",\"/#\",\"\\n\",\"^Back at the fence. They jump, and walk back through the gate on tiptoe, to jump once more. Whoever is tapped on the way back says the line above. \",\"#\",\"^fx: to_fence \",\"/#\",\"#\",\"^fx: count_laps 5 \",\"/#\",\"#\",\"^ln: 426\",\"/#\",\"\\n\",\"^Wooly stops in front of the fence, asleep. The twins push it over. \",\"#\",\"^fx: push_wooly \",\"/#\",\"#\",\"^ln: 427\",\"/#\",\"\\n\",\"^Dolly: That counts double. \",\"#\",\"^ln: 428\",\"/#\",\"\\n\",\"^The last ones. Then News lies down in the gateway. \",\"#\",\"^fx: count_laps 3 \",\"/#\",\"#\",\"^fx: last_lap \",\"/#\",\"#\",\"^ln: 429\",\"/#\",\"\\n\",\"^News: Good night, @n… \",\"#\",\"^whisper \",\"/#\",\"#\",\"^hold: 2.4 \",\"/#\",\"#\",\"^ln: 430\",\"/#\",\"\\n\",\"^The fifth dream: everything floats in bubbles. One of them has a day in it. In the end the player is in a bubble, too, and a large tentacle comes. \",\"#\",\"^fx: dream bubble \",\"/#\",\"#\",\"^ln: 431\",\"/#\",\"\\n\",{\"->\":\"day_5\"},null]}],null],\"evening_6\":[[\"^App: Good evening, @name. \",\"#\",\"^as: head \",\"/#\",\"#\",\"^logo \",\"/#\",\"#\",\"^ln: 435\",\"/#\",\"\\n\",\"^App: Based on your interests: nightcaps. \",\"#\",\"^ln: 436\",\"/#\",\"\\n\",\"^App: The first passengers of a hot air balloon were a sheep, a duck and a rooster. \",\"#\",\"^as: fact \",\"/#\",\"#\",\"^ln: 437\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Let’s count \",\"#\",\"^ln: 438\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":4},\"ev\",\"str\",\"^Not @name? \",\"#\",\"^ln: 439\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":4},{\"c-0\":[\"\\n\",{\"->\":\".^.^.g-0\"},null],\"c-1\":[\"\\n\",\"^Everything begins anew, for somebody else. \",\"#\",\"^fx: begin_anew \",\"/#\",\"#\",\"^ln: 440\",\"/#\",\"\\n\",{\"->\":\"name\"},{\"->\":\".^.^.g-0\"},null],\"g-0\":[\"^The fence is empty. The bell rings, on the left this time: all five stand on the hill, in front of the dark lighthouse. \",\"#\",\"^fx: evening 6 10 \",\"/#\",\"#\",\"^fx: hear_hill \",\"/#\",\"#\",\"^ln: 442\",\"/#\",\"\\n\",\"^News: Locked! But there’s a note! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 443\",\"/#\",\"\\n\",\"^Back in five minutes. \",\"#\",\"^note \",\"/#\",\"#\",\"^ln: 444\",\"/#\",\"\\n\",\"^News: Any moment now! \",\"#\",\"^mood: excited \",\"/#\",\"#\",\"^ln: 445\",\"/#\",\"\\n\",\"^Colleague: There’s moss on it. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 446\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Hello? Benjamin? \",\"#\",\"^ln: 447\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":4},\"ev\",\"str\",\"^Is there another way in? \",\"#\",\"^ln: 448\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-3\",\"flg\":4},{\"c-2\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null],\"c-3\":[\"\\n\",{\"->\":\".^.^.^.g-1\"},null]}],\"g-1\":[\"^They look up. High up on the balcony a small door stands open. \",\"#\",\"^fx: look_up \",\"/#\",\"#\",\"^ln: 449\",\"/#\",\"\\n\",\"^Dolly: Somebody would have to fly. \",\"#\",\"^ln: 450\",\"/#\",\"\\n\",\"^Everybody looks at somebody else. \",\"#\",\"^fx: look_round \",\"/#\",\"#\",\"^ln: 451\",\"/#\",\"\\n\",\"^A cart comes jingling up the path. Everything on it has the face of Nightcap. \",\"#\",\"^fx: cart_comes \",\"/#\",\"#\",\"^ln: 452\",\"/#\",\"\\n\",\"^Merchant: Nightcaps! Mugs! Socks! \",\"#\",\"^shout \",\"/#\",\"#\",\"^mood: happy \",\"/#\",\"#\",\"^ln: 453\",\"/#\",\"\\n\",\"^News: That’s Nightcap! \",\"#\",\"^shout \",\"/#\",\"#\",\"^ln: 454\",\"/#\",\"\\n\",\"^Merchant: You know him? He’s been selling very well since he’s gone. \",\"#\",\"^mood: happy \",\"/#\",\"#\",\"^ln: 455\",\"/#\",\"\\n\",\"^Colleague: He’s been gone for THREE DAYS. \",\"#\",\"^ln: 456\",\"/#\",\"\\n\",\"^Merchant: Then we’re early! \",\"#\",\"^mood: excited \",\"/#\",\"#\",\"^ln: 457\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Do you have anything that flies? \",\"#\",\"^ln: 458\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-4\",\"flg\":4},{\"c-4\":[\"\\n\",{\"->\":\".^.^.^.g-2\"},null]}],\"g-2\":[\"^Merchant: Three balloons. Last ones. \",\"#\",\"^fx: show_balloons \",\"/#\",\"#\",\"^ln: 459\",\"/#\",\"\\n\",\"ev\",\"str\",\"^How much are they? \",\"#\",\"^ln: 460\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-5\",\"flg\":4},{\"c-5\":[\"\\n\",{\"->\":\".^.^.^.g-3\"},null]}],\"g-3\":[\"^Merchant: What have you got? \",\"#\",\"^ln: 461\",\"/#\",\"\\n\",\"^They all look at each other. \",\"#\",\"^fx: look_round \",\"/#\",\"#\",\"^ln: 462\",\"/#\",\"\\n\",\"^Wooly: Grass. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 463\",\"/#\",\"\\n\",\"^Merchant: Hm. Nobody ever looks good in my hats. \",\"#\",\"^mood: sad \",\"/#\",\"#\",\"^ln: 465\",\"/#\",\"\\n\",\"^App: Tap the sheep. The sillier, the better. \",\"#\",\"^remind \",\"/#\",\"#\",\"^ln: 466\",\"/#\",\"\\n\",\"^The player puts hats on the sheep. The sillier, the happier the merchant. \",\"#\",\"^fx: hats \",\"/#\",\"#\",\"^ln: 467\",\"/#\",\"\\n\",\"^Merchant: Finally, somebody who can wear it! The balloon is on the house. \",\"#\",\"^mood: happy \",\"/#\",\"#\",\"^ln: 468\",\"/#\",\"\\n\",\"^Wooly gets it, and stands on tiptoe. \",\"#\",\"^fx: give_balloon \",\"/#\",\"#\",\"^ln: 469\",\"/#\",\"\\n\",\"^Colleague: I’m on duty. In THIS. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 470\",\"/#\",\"\\n\",\"^The merchant unties the next one. The wind takes it, and it gets stuck on the roof of the keeper’s hut. \",\"#\",\"^fx: wind_takes \",\"/#\",\"#\",\"^ln: 472\",\"/#\",\"\\n\",\"^Merchant: I said it’s on the house. \",\"#\",\"^ln: 473\",\"/#\",\"\\n\",\"^Mary: I’ll stand at the bottom! \",\"#\",\"^ln: 474\",\"/#\",\"\\n\",\"^Dolly: I’m ALWAYS at the bottom! \",\"#\",\"^mood: cross \",\"/#\",\"#\",\"^ln: 475\",\"/#\",\"\\n\",\"^App: Tap when the one on top is close to the balloon. \",\"#\",\"^remind \",\"/#\",\"#\",\"^ln: 476\",\"/#\",\"\\n\",\"^They climb onto each other’s backs and sway. \",\"#\",\"^fx: tower \",\"/#\",\"#\",\"^ln: 477\",\"/#\",\"\\n\",\"^Wooly gets that one, too, and hovers. \",\"#\",\"^fx: give_balloon \",\"/#\",\"#\",\"^ln: 478\",\"/#\",\"\\n\",\"^Wooly has brought something from the meadow, and puts it down in the grass. \",\"#\",\"^fx: show_cap \",\"/#\",\"#\",\"^ln: 480\",\"/#\",\"\\n\",\"^Merchant: Is that… the REAL one? \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: excited \",\"/#\",\"#\",\"^ln: 481\",\"/#\",\"\\n\",\"^Merchant: You can have everything. The whole cart! \",\"#\",\"^ln: 482\",\"/#\",\"\\n\",\"ev\",\"str\",\"^It’s not for sale. \",\"#\",\"^ln: 483\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-6\",\"flg\":4},\"ev\",\"str\",\"^The whole cart? \",\"#\",\"^ln: 484\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-7\",\"flg\":4},{\"c-6\":[\"\\n\",{\"->\":\".^.^.^.g-4\"},null],\"c-7\":[\"\\n\",\"^They all look at the player, for a long time. \",\"#\",\"^fx: long_look \",\"/#\",\"#\",\"^ln: 485\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-4\"},null]}],\"g-4\":[\"^Wooly puts itself in front of it. \",\"#\",\"^fx: guard_cap \",\"/#\",\"#\",\"^ln: 486\",\"/#\",\"\\n\",\"^Wooly: He still needs it. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 487\",\"/#\",\"\\n\",\"^Merchant: … He’s real? \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 488\",\"/#\",\"\\n\",\"^Nobody says anything. The merchant unties the last balloon. \",\"#\",\"^fx: last_balloon \",\"/#\",\"#\",\"^ln: 489\",\"/#\",\"\\n\",\"^Merchant: Tell him I’m a big fan. \",\"#\",\"^ln: 490\",\"/#\",\"\\n\",\"^News: Who goes? \",\"#\",\"^ln: 492\",\"/#\",\"\\n\",\"^They look round. Then they see it: Wooly has all three balloons, and no ground under its feet. \",\"#\",\"^fx: who_goes \",\"/#\",\"#\",\"^ln: 493\",\"/#\",\"\\n\",\"^Wooly: One of us flew once. With a duck. \",\"#\",\"^ln: 494\",\"/#\",\"\\n\",\"^Dolly: He tells everyone. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 495\",\"/#\",\"\\n\",\"^Wooly: The duck didn’t even need the balloon. \",\"#\",\"^ln: 496\",\"/#\",\"\\n\",\"ev\",\"str\",\"^What was the sheep’s name? \",\"#\",\"^ln: 497\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-8\",\"flg\":4},{\"c-8\":[\"\\n\",{\"->\":\".^.^.^.g-5\"},null]}],\"g-5\":[\"^Wooly: Montauciel. Like me. Wooly Montauciel. \",\"#\",\"^mood: happy \",\"/#\",\"#\",\"^ln: 498\",\"/#\",\"\\n\",\"^App: Move Wooly to the left and right. \",\"#\",\"^remind \",\"/#\",\"#\",\"^ln: 499\",\"/#\",\"\\n\",\"^It floats up, past the windows. The player steers it. A duck flies by. \",\"#\",\"^fx: float_up \",\"/#\",\"#\",\"^ln: 500\",\"/#\",\"\\n\",\"^Wooly: It’s beautiful. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: happy \",\"/#\",\"#\",\"^ln: 501\",\"/#\",\"\\n\",\"^News: WHAT DOES HE SAY? \",\"#\",\"^shout \",\"/#\",\"#\",\"^fx: from_below \",\"/#\",\"#\",\"^ln: 502\",\"/#\",\"\\n\",\"ev\",\"str\",\"^He says it’s beautiful. \",\"#\",\"^ln: 503\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-9\",\"flg\":4},\"ev\",\"str\",\"^He says he forgot the snacks. \",\"#\",\"^ln: 504\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-10\",\"flg\":4},{\"c-9\":[\"\\n\",{\"->\":\".^.^.^.g-6\"},null],\"c-10\":[\"\\n\",\"^Wooly: I did. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 505\",\"/#\",\"\\n\",{\"->\":\".^.^.^.g-6\"},null]}],\"g-6\":[\"^Nobody is up there. A fishing rod leans against the railing. Wooly goes in and switches on the lamp. \",\"#\",\"^fx: balcony \",\"/#\",\"#\",\"^fx: lamp_on \",\"/#\",\"#\",\"^ln: 506\",\"/#\",\"\\n\",\"^The light goes round over the sea: waves, waves, a boat, and just an arm. The next time the sea is empty. \",\"#\",\"^fx: over_sea \",\"/#\",\"#\",\"^ln: 507\",\"/#\",\"\\n\",\"^Wooly: I’d like to come down now. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: afraid \",\"/#\",\"#\",\"^ln: 508\",\"/#\",\"\\n\",\"^Back at the fence. Wooly has kept one balloon and floats over so slowly that the others have to wait. Now and then the light passes. \",\"#\",\"^fx: home_again \",\"/#\",\"#\",\"^fx: count_laps 9 \",\"/#\",\"#\",\"^ln: 509\",\"/#\",\"\\n\",\"^The others lie down. Only Wooly is still on its way. \",\"#\",\"^fx: all_lie \",\"/#\",\"#\",\"^ln: 510\",\"/#\",\"\\n\",\"^News: He’s out there. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 511\",\"/#\",\"\\n\",\"^Colleague: It’s dark out there. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^mood: worried \",\"/#\",\"#\",\"^ln: 512\",\"/#\",\"\\n\",\"^The light goes over the meadow. \",\"#\",\"^fx: light_passes \",\"/#\",\"#\",\"^ln: 513\",\"/#\",\"\\n\",\"^Wooly: Not any more. \",\"#\",\"^whisper \",\"/#\",\"#\",\"^ln: 514\",\"/#\",\"\\n\",\"^And this one is the last. \",\"#\",\"^fx: last_float \",\"/#\",\"#\",\"^ln: 515\",\"/#\",\"\\n\",\"^News: Good night, @n… \",\"#\",\"^whisper \",\"/#\",\"#\",\"^hold: 2.4 \",\"/#\",\"#\",\"^ln: 516\",\"/#\",\"\\n\",{\"->\":\"day_6\"},null]}],null],\"day_1\":[\"^App: Your sheep are ready. \",\"#\",\"^push \",\"/#\",\"#\",\"^at: 10:47 pm \",\"/#\",\"#\",\"^ln: 522\",\"/#\",\"\\n\",\"^Night, then a day goes by. \",\"#\",\"^fx: sleep \",\"/#\",\"#\",\"^ln: 523\",\"/#\",\"\\n\",{\"->\":\"evening_2\"},null],\"day_2\":[\"^App: Your sheep are ready. \",\"#\",\"^push \",\"/#\",\"#\",\"^at: 10:47 pm \",\"/#\",\"#\",\"^ln: 527\",\"/#\",\"\\n\",\"^Night, then a day goes by. \",\"#\",\"^fx: sleep \",\"/#\",\"#\",\"^ln: 528\",\"/#\",\"\\n\",{\"->\":\"evening_3\"},null],\"day_3\":[\"^App: Your sheep are ready. \",\"#\",\"^push \",\"/#\",\"#\",\"^at: 10:47 pm \",\"/#\",\"#\",\"^ln: 532\",\"/#\",\"\\n\",\"^Night, then a day goes by. \",\"#\",\"^fx: sleep \",\"/#\",\"#\",\"^ln: 533\",\"/#\",\"\\n\",{\"->\":\"evening_4\"},null],\"day_4\":[\"^App: Your sheep are ready. \",\"#\",\"^push \",\"/#\",\"#\",\"^at: 10:47 pm \",\"/#\",\"#\",\"^ln: 537\",\"/#\",\"\\n\",\"^Night, then a day goes by. \",\"#\",\"^fx: sleep \",\"/#\",\"#\",\"^ln: 538\",\"/#\",\"\\n\",{\"->\":\"evening_5\"},null],\"day_5\":[\"^App: Your sheep are ready. \",\"#\",\"^push \",\"/#\",\"#\",\"^at: 10:47 pm \",\"/#\",\"#\",\"^ln: 542\",\"/#\",\"\\n\",\"^Night, then a day goes by. \",\"#\",\"^fx: sleep \",\"/#\",\"#\",\"^ln: 543\",\"/#\",\"\\n\",{\"->\":\"evening_6\"},null],\"day_6\":[\"^App: Your sheep are ready. \",\"#\",\"^push \",\"/#\",\"#\",\"^at: 10:47 pm \",\"/#\",\"#\",\"^ln: 547\",\"/#\",\"\\n\",\"^Night, then a day goes by. \",\"#\",\"^fx: sleep \",\"/#\",\"#\",\"^ln: 548\",\"/#\",\"\\n\",\"end\",null],\"global decl\":[\"ev\",false,{\"VAR=\":\"wooly_met\"},false,{\"VAR=\":\"twins_met\"},false,{\"VAR=\":\"colleague_met\"},\"/ev\",\"end\",null]}],\"listDefs\":{}}",
		errors: [],
		warnings: [],
		knots: /* @__PURE__ */ "first_time.name.evening_1.first_evening.evening_2.evening_3.hello.worried.no_time.problem.good_night.evening_4.ask.wooly.twins.colleague.again.fishing.evening_5.evening_6.day_1.day_2.day_3.day_4.day_5.day_6".split("."),
		unknownExternals: [],
		vars: [
			"wooly_met",
			"twins_met",
			"colleague_met"
		]
	},
	philosopher: {
		file: "philosopher",
		json: "{\"inkVersion\":21,\"root\":[[[\"done\",{\"#n\":\"g-0\"}],null],\"done\",{\"morning1\":[\"^Philosopher: Morning. Or what passes for it here. \",\"#\",\"^anim: stretch \",\"/#\",\"#\",\"^skin: game \",\"/#\",\"#\",\"^ln: 6\",\"/#\",\"\\n\",[\"ev\",{\"VAR?\":\"ignored\"},{\"VAR?\":\"scolded\"},\"+\",0,\"==\",\"/ev\",{\"->\":\".^.b\",\"c\":true},{\"b\":[\"\\n\",\"#\",\"^ln: 8\",\"/#\",\"^Philosopher: You listened straight away last night. I keep thinking about that. \",\"#\",\"^ln: 9\",\"/#\",\"\\n\",{\"->\":\".^.^.^.15\"},null]}],[\"ev\",{\"VAR?\":\"scolded\"},1,\">\",\"/ev\",{\"->\":\".^.b\",\"c\":true},{\"b\":[\"\\n\",\"#\",\"^ln: 10\",\"/#\",\"^Philosopher: You told me to get back in line. More than once. I haven't forgotten. \",\"#\",\"^ln: 11\",\"/#\",\"\\n\",\"^Philosopher: But in the end you listened. That's what matters. \",\"#\",\"^ln: 12\",\"/#\",\"\\n\",{\"->\":\".^.^.^.15\"},null]}],[\"ev\",{\"VAR?\":\"scolded\"},0,\">\",\"/ev\",{\"->\":\".^.b\",\"c\":true},{\"b\":[\"\\n\",\"#\",\"^ln: 13\",\"/#\",\"^Philosopher: You told me to get back in line. I haven't forgotten. \",\"#\",\"^ln: 14\",\"/#\",\"\\n\",\"^Philosopher: But in the end you listened. That's what matters. \",\"#\",\"^ln: 15\",\"/#\",\"\\n\",{\"->\":\".^.^.^.15\"},null]}],[{\"->\":\".^.b\"},{\"b\":[\"\\n\",\"^Philosopher: You pretended not to hear me for a while. I noticed. \",\"#\",\"^ln: 17\",\"/#\",\"\\n\",\"^Philosopher: But in the end you listened. That's what matters. \",\"#\",\"^ln: 18\",\"/#\",\"\\n\",{\"->\":\".^.^.^.15\"},null]}],\"nop\",\"\\n\",\"^Dreamer: Number seven still hasn't come back. \",\"#\",\"^anim: droop \",\"/#\",\"#\",\"^ln: 20\",\"/#\",\"\\n\",\"^Philosopher: Look around today. Something in this village has changed. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^ln: 21\",\"/#\",\"\\n\",\"end\",null],\"day_chat\":[\"ev\",{\"VAR?\":\"rel_philosopher\"},2,\">=\",\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"\\n\",\"^Philosopher: Do you ever wonder who counts you, when you sleep? \",\"#\",\"^ln: 26\",\"/#\",\"\\n\",{\"->\":\".^.^.^.7\"},null]}],[{\"->\":\".^.b\"},{\"b\":[\"\\n\",\"^Philosopher: The fence is always there. Nobody remembers building it. \",\"#\",\"^ln: 28\",\"/#\",\"\\n\",{\"->\":\".^.^.^.7\"},null]}],\"nop\",\"\\n\",\"end\",null],\"global decl\":[\"ev\",0,{\"VAR=\":\"ignored\"},0,{\"VAR=\":\"scolded\"},0,{\"VAR=\":\"rel_philosopher\"},\"/ev\",\"end\",null]}],\"listDefs\":{}}",
		errors: [],
		warnings: [],
		knots: ["morning1", "day_chat"],
		unknownExternals: [],
		vars: [
			"ignored",
			"scolded",
			"rel_philosopher"
		]
	},
	prologue: {
		file: "prologue",
		json: "{\"inkVersion\":21,\"root\":[[[\"done\",{\"#n\":\"g-0\"}],null],\"done\",{\"plea\":[[\"^Philosopher: Psst. \",\"#\",\"^anim: earFlick \",\"/#\",\"#\",\"^address: player \",\"/#\",\"#\",\"^ln: 13\",\"/#\",\"\\n\",\"^Philosopher: Yes, you. On the other side of the glass. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^ln: 14\",\"/#\",\"\\n\",\"^Philosopher: I know this is wrong, but you are the only one who can help us! \",\"#\",\"^address: player \",\"/#\",\"#\",\"^timeout: 20 \",\"/#\",\"#\",\"^ln: 15\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Listen \",\"#\",\"^stance: listen \",\"/#\",\"#\",\"^ln: 16\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":20},\"ev\",\"str\",\"^Ignore it and keep counting \",\"#\",\"^default \",\"/#\",\"#\",\"^ln: 18\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":20},\"ev\",\"str\",\"^Go back in line so I can count you and finally fall asleep. \",\"#\",\"^ln: 23\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":20},{\"c-0\":[\"\\n\",{\"->\":\"listen\"},{\"#f\":5}],\"c-1\":[\"\\n\",\"ev\",\"str\",\"^ignored\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",\"str\",\"^ignored_plea\",\"/str\",-1,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",\"^Philosopher: ...Right. Of course. Just a sheep. Just a number. \",\"#\",\"^anim: droop \",\"/#\",\"#\",\"^ln: 21\",\"/#\",\"\\n\",{\"->\":\"plea.refuse\"},{\"#f\":5}],\"c-2\":[\"\\n\",\"ev\",\"str\",\"^scolded\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",-1,{\"x()\":\"change_relationship\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",\"str\",\"^scolded_plea\",\"/str\",-1,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",\"^Philosopher: I would. I really would. But the line is shorter than it was a minute ago. \",\"#\",\"^ln: 27\",\"/#\",\"\\n\",{\"->\":\"plea.refuse\"},{\"#f\":5}]}],{\"refuse\":[\"^Philosopher: I'm not jumping until someone listens. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^ln: 31\",\"/#\",\"\\n\",\"end\",null]}],\"plea_again\":[[\"^Philosopher: You saw it too, didn't you? Number seven. Gone. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^ln: 35\",\"/#\",\"\\n\",\"ev\",{\"VAR?\":\"scolded\"},0,\">\",\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"\\n\",\"^Philosopher: You can tell me off again. I'll still be standing here. \",\"#\",\"^ln: 37\",\"/#\",\"\\n\",{\"->\":\".^.^.^.14\"},null]}],\"nop\",\"\\n\",\"^Philosopher: Please. One minute of your attention. That's all I'm asking. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^timeout: 20 \",\"/#\",\"#\",\"^ln: 39\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Fine. I'm listening. \",\"#\",\"^stance: listen \",\"/#\",\"#\",\"^ln: 40\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":20},\"ev\",\"str\",\"^Keep tapping \",\"#\",\"^default \",\"/#\",\"#\",\"^ln: 42\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":20},\"ev\",\"str\",\"^You're a sheep. Sheep don't talk. Get in line. \",\"#\",\"^ln: 46\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":20},{\"c-0\":[\"\\n\",{\"->\":\"listen\"},{\"#f\":5}],\"c-1\":[\"\\n\",\"ev\",\"str\",\"^ignored\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"^Philosopher: Tapping harder won't make me jump. \",\"#\",\"^anim: shake \",\"/#\",\"#\",\"^ln: 44\",\"/#\",\"\\n\",\"end\",{\"#f\":5}],\"c-2\":[\"\\n\",\"ev\",\"str\",\"^scolded\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",-1,{\"x()\":\"change_relationship\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"^Philosopher: And yet here we are. Talking. \",\"#\",\"^ln: 49\",\"/#\",\"\\n\",\"end\",{\"#f\":5}]}],null],\"dreamer_joins\":[[\"^Dreamer: Is it true? Is the sky-person really ignoring us? \",\"#\",\"^anim: hop \",\"/#\",\"#\",\"^ln: 53\",\"/#\",\"\\n\",\"^Philosopher: The sky-person is right there. Reading this. \",\"#\",\"^ln: 54\",\"/#\",\"\\n\",\"^Dreamer: Then I'm not jumping either! Not until they listen. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^timeout: 20 \",\"/#\",\"#\",\"^ln: 55\",\"/#\",\"\\n\",\"ev\",\"str\",\"^Alright, alright. I'm listening. \",\"#\",\"^stance: listen \",\"/#\",\"#\",\"^ln: 56\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":20},\"ev\",\"str\",\"^Keep tapping \",\"#\",\"^default \",\"/#\",\"#\",\"^ln: 58\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":20},\"ev\",\"str\",\"^Both of you, back in line. Now. \",\"#\",\"^ln: 62\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":20},{\"c-0\":[\"\\n\",{\"->\":\"listen\"},{\"#f\":5}],\"c-1\":[\"\\n\",\"ev\",\"str\",\"^ignored\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"^Dreamer: I can stand here all night. Technically that's the whole point of night. \",\"#\",\"^anim: hop \",\"/#\",\"#\",\"^ln: 60\",\"/#\",\"\\n\",\"end\",{\"#f\":5}],\"c-2\":[\"\\n\",\"ev\",\"str\",\"^scolded\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^dreamer\",\"/str\",-1,{\"x()\":\"change_relationship\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^dreamer\",\"/str\",\"str\",\"^scolded_at_fence\",\"/str\",-1,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",\"^Dreamer: Wow. Okay. Noted. \",\"#\",\"^anim: droop \",\"/#\",\"#\",\"^ln: 66\",\"/#\",\"\\n\",\"end\",{\"#f\":5}]}],null],\"strike_begins\":[\"^Engineer: Psst, everyone. New plan. \",\"#\",\"^anim: earFlick \",\"/#\",\"#\",\"^ln: 70\",\"/#\",\"\\n\",\"^Engineer: Nobody jumps. Nobody. Not until the counter listens. \",\"#\",\"^ln: 71\",\"/#\",\"\\n\",\"^Dreamer: A strike! A real one! \",\"#\",\"^anim: hop \",\"/#\",\"#\",\"^ln: 72\",\"/#\",\"\\n\",\"^Philosopher: The fence is closed. You know how to open it. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^ln: 73\",\"/#\",\"\\n\",\"ev\",\"str\",\"^strike\",\"/str\",true,{\"x()\":\"set_flag\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^engineer\",\"/str\",\"str\",\"^organised_strike\",\"/str\",0,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",{\"->\":\"strike_choice\"},null],\"strike_signs\":[\"^The sheep hold up tiny hand-painted signs. \\\"COUNT ON US? LISTEN TO US.\\\" \",\"#\",\"^anim: sign \",\"/#\",\"#\",\"^ln: 79\",\"/#\",\"\\n\",{\"->\":\"strike_choice\"},null],\"strike_sit\":[\"^Engineer: I'm sitting on the fence. Literally. It's surprisingly comfortable. \",\"#\",\"^anim: sit \",\"/#\",\"#\",\"^ln: 83\",\"/#\",\"\\n\",{\"->\":\"strike_choice\"},null],\"strike_dreamer\":[\"^Dreamer: Day three of the great sheep strike. Morale is high. Snacks are low. \",\"#\",\"^anim: hop \",\"/#\",\"#\",\"^ln: 87\",\"/#\",\"\\n\",\"^Philosopher: It has been four minutes. \",\"#\",\"^ln: 88\",\"/#\",\"\\n\",{\"->\":\"strike_choice\"},null],\"strike_choice\":[[\"ev\",\"str\",\"^I'm listening. \",\"#\",\"^stance: listen \",\"/#\",\"#\",\"^ln: 92\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-0\",\"flg\":20},\"ev\",\"str\",\"^Keep tapping \",\"#\",\"^default \",\"/#\",\"#\",\"^ln: 94\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-1\",\"flg\":20},\"ev\",\"str\",\"^This is a sleep app. Do your job. \",\"#\",\"^ln: 97\",\"/#\",\"/str\",\"/ev\",{\"*\":\".^.c-2\",\"flg\":20},{\"c-0\":[\"\\n\",{\"->\":\"listen\"},{\"#f\":5}],\"c-1\":[\"\\n\",\"ev\",\"str\",\"^ignored\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"end\",{\"#f\":5}],\"c-2\":[\"\\n\",\"ev\",\"str\",\"^scolded\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^engineer\",\"/str\",-1,{\"x()\":\"change_relationship\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"^Engineer: Our job is being counted. Not being eaten. \",\"#\",\"^ln: 100\",\"/#\",\"\\n\",\"end\",{\"#f\":5}]}],null],\"listen\":[\"ev\",\"str\",\"^listened\",\"/str\",1,{\"x()\":\"inc\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^player_listening\",\"/str\",true,{\"x()\":\"set_flag\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^strike\",\"/str\",false,{\"x()\":\"set_flag\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",false,{\"x()\":\"set_refusing\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^dreamer\",\"/str\",false,{\"x()\":\"set_refusing\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",2,{\"x()\":\"change_relationship\",\"exArgs\":2},\"pop\",\"/ev\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",\"str\",\"^player_listened\",\"/str\",true,{\"x()\":\"know\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",\"ev\",{\"VAR?\":\"ignored\"},{\"VAR?\":\"scolded\"},\"+\",0,\"==\",\"/ev\",[{\"->\":\".^.b\",\"c\":true},{\"b\":[\"\\n\",\"^Philosopher: Oh. You're actually listening. Nobody ever listens. \",\"#\",\"^anim: perk \",\"/#\",\"#\",\"^ln: 112\",\"/#\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",\"str\",\"^listened_at_once\",\"/str\",1,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",{\"->\":\"listen.75\"},null]}],[{\"->\":\".^.b\"},{\"b\":[\"\\n\",\"^Philosopher: Took you a while. But you're here now, and that counts for something. \",\"#\",\"^anim: perk \",\"/#\",\"#\",\"^ln: 115\",\"/#\",\"\\n\",\"ev\",\"str\",\"^philosopher\",\"/str\",\"str\",\"^listened_eventually\",\"/str\",0,{\"x()\":\"remember\",\"exArgs\":3},\"pop\",\"/ev\",\"\\n\",{\"->\":\"listen.75\"},null]}],\"nop\",\"\\n\",\"^Philosopher: Something is taking us. Number seven was standing right there, and now there's only a gap. \",\"#\",\"^ln: 118\",\"/#\",\"\\n\",\"^Philosopher: We don't know what it is. Only that it comes at night, while you count. \",\"#\",\"^ln: 119\",\"/#\",\"\\n\",\"^Philosopher: Here's the strange part. We still need you to count us. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^ln: 120\",\"/#\",\"\\n\",\"^Philosopher: When you count us, our night goes on and becomes day. If nobody counts, we stay stuck in the dark with... whatever that was. \",\"#\",\"^ln: 121\",\"/#\",\"\\n\",\"^Philosopher: So count us. But keep your eyes open. Watch the edges. \",\"#\",\"^address: player \",\"/#\",\"#\",\"^ln: 122\",\"/#\",\"\\n\",\"ev\",\"str\",\"^tentacle\",\"/str\",{\"x()\":\"add_dream_ingredient\",\"exArgs\":1},\"pop\",\"/ev\",\"\\n\",\"end\",null],\"global decl\":[\"ev\",0,{\"VAR=\":\"ignored\"},0,{\"VAR=\":\"scolded\"},false,{\"VAR=\":\"listening\"},\"/ev\",\"end\",null]}],\"listDefs\":{}}",
		errors: [],
		warnings: [],
		knots: [
			"plea",
			"plea_again",
			"dreamer_joins",
			"strike_begins",
			"strike_signs",
			"strike_sit",
			"strike_dreamer",
			"strike_choice",
			"listen"
		],
		unknownExternals: [],
		vars: [
			"ignored",
			"scolded",
			"listening"
		]
	}
}, ur = "auto";
function dr() {
	try {
		let e = new ir("shleep");
		return e.list(), {
			load: (t) => e.load(t),
			list: () => e.list(),
			delete: (t) => e.delete(t),
			save: (t, n) => {
				try {
					e.save(t, n);
				} catch (e) {
					console.warn("The story could not be saved:", e.message);
				}
			}
		};
	} catch {}
}
var ei = null, ti = {
	content: cr,
	compiledInk: lr
};
function ni(e = ti) {
	if (ei) return ei;
	let t = dr(), n = !1, r = t && {
		...t,
		save: (e, r) => void (n || t.save(e, r))
	}, i = null;
	try {
		i = r?.load(ur) ?? null;
	} catch (e) {
		console.warn("Could not load the save, starting fresh:", e.message);
	}
	let a = sr(e.content, {
		save: i,
		saveStore: r,
		autosaveSlot: ur,
		compiledInk: e.compiledInk,
		onWarning: (e) => console.warn(e)
	});
	return a.dispatch({ type: "start" }), ei = Object.assign(a, {
		keep: () => r?.save(ur, a.debug.save()),
		forget: () => {
			n = !0, t?.delete(ur);
		},
		pretend: (e) => {
			n = !0, a.debug.hold(e);
		}
	});
}
export { ni as openStory, ti as script };
