// node_modules/inkjs/dist/ink-full.mjs
var e = class {
	constructor() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null, t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : [], n = arguments.length > 2 && arguments[2] !== void 0 && arguments[2], r = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : null, i = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : null;
		this.sourceFilename = e, this.pluginNames = t, this.countAllVisits = n, this.errorHandler = r, this.fileHandler = i;
	}
}, t = class {
	constructor(e, t, n) {
		this.length = e, this.debugMetadata = t, this.text = n;
	}
}, n;
{
	let e = n ||= {};
	e[e.Author = 0] = "Author", e[e.Warning = 1] = "Warning", e[e.Error = 2] = "Error";
}
var r = class {
	constructor() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null, t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : null;
		this.identifier = e, this.isByReference = t, this.isDivertTarget = n;
	}
	get typeName() {
		return "Argument";
	}
};
function i(e, t) {
	return e instanceof t ? l(e) : null;
}
function a(e, t) {
	if (e instanceof t) return l(e);
	throw Error(`${e} is not of type ${t}`);
}
function o(e) {
	return e.hasValidName && e.name ? e : null;
}
function s(e) {
	return e === void 0 ? null : e;
}
function c(e) {
	return typeof e == "object" && typeof e.Equals == "function";
}
function l(e, t) {
	return e;
}
function u(e) {
	return e != null;
}
var d = class {
	constructor() {
		var e = this;
		this._alreadyHadError = !1, this._alreadyHadWarning = !1, this._debugMetadata = null, this._runtimeObject = null, this.content = [], this.parent = null, this.GetType = () => this.typeName, this.AddContent = (e) => {
			this.content === null && (this.content = []);
			let t = Array.isArray(e) ? e : [e];
			for (let e of t) e.hasOwnProperty("parent") && (e.parent = this), this.content.push(e);
			return Array.isArray(e) ? void 0 : e;
		}, this.InsertContent = (e, t) => (this.content === null && (this.content = []), t.parent = this, this.content.splice(e, 0, t), t), this.Find = (t) => function() {
			let n = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null, r = i(e, t);
			if (r !== null && (n === null || !0 === n(r))) return r;
			if (e.content === null) return null;
			for (let r of e.content) {
				let e = r.Find && r.Find(t)(n);
				if (e) return e;
			}
			return null;
		}, this.FindAll = (e) => (t, n) => {
			let r = Array.isArray(n) ? n : [], a = i(this, e);
			if (a === null || t && !0 !== t(a) || r.push(a), this.content === null) return [];
			for (let n of this.content) n.FindAll && n.FindAll(e)(t, r);
			return r;
		}, this.Warning = function(t) {
			let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null;
			e.Error(t, n, !0);
		};
	}
	get debugMetadata() {
		return this._debugMetadata === null && this.parent ? this.parent.debugMetadata : this._debugMetadata;
	}
	set debugMetadata(e) {
		this._debugMetadata = e;
	}
	get hasOwnDebugMetadata() {
		return !!this.debugMetadata;
	}
	get typeName() {
		return "ParsedObject";
	}
	get story() {
		let e = this;
		for (; e.parent;) e = e.parent;
		return e;
	}
	get runtimeObject() {
		return this._runtimeObject || (this._runtimeObject = this.GenerateRuntimeObject(), this._runtimeObject && (this._runtimeObject.debugMetadata = this.debugMetadata)), this._runtimeObject;
	}
	set runtimeObject(e) {
		this._runtimeObject = e;
	}
	get runtimePath() {
		if (!this.runtimeObject.path) throw Error();
		return this.runtimeObject.path;
	}
	get containerForCounting() {
		return this.runtimeObject;
	}
	get ancestry() {
		let e = [], t = this.parent;
		for (; t;) e.push(t), t = t.parent;
		return e = e.reverse();
	}
	ResolveReferences(e) {
		if (this.content !== null) for (let t of this.content) t.ResolveReferences(e);
	}
	Error(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, n = arguments.length > 2 && arguments[2] !== void 0 && arguments[2];
		if (t === null && (t = this), !(t._alreadyHadError && !n || t._alreadyHadWarning && n)) {
			if (!this.parent) throw Error(`No parent object to send error to: ${e}`);
			this.parent.Error(e, t, n), n ? t._alreadyHadWarning = !0 : t._alreadyHadError = !0;
		}
	}
}, f = class extends d {
	constructor(e) {
		super(), this.warningMessage = e, this.GenerateRuntimeObject = () => (this.Warning(this.warningMessage), null);
	}
	get typeName() {
		return "AuthorWarning";
	}
}, p = class e {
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
}, m, h, g;
p.parentId = "^", function(e) {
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
}(p ||= {}), function(e) {
	function t(e, t) {
		if (!e) throw t !== void 0 && console.warn(t), console.trace && console.trace(), /* @__PURE__ */ Error("");
	}
	e.AssertType = function(e, n, r) {
		t(e instanceof n, r);
	}, e.Assert = t;
}(m ||= {});
var ee = class extends Error {};
function _(e) {
	throw new ee(`${e} is null or undefined`);
}
var v = class {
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
			if (this.parent == null) this._path = new p();
			else {
				let e = [], t = this, n = i(t.parent, w);
				for (; n !== null;) {
					let r = o(t);
					if (r != null && r.hasValidName) {
						if (r.name === null) return _("namedChild.name");
						e.unshift(new p.Component(r.name));
					} else e.unshift(new p.Component(n.content.indexOf(t)));
					t = n, n = i(n.parent, w);
				}
				this._path = new p(e);
			}
		}
		return this._path;
	}
	ResolvePath(e) {
		if (e === null) return _("path");
		if (e.isRelative) {
			let t = i(this, w);
			return t === null && (m.Assert(this.parent !== null, "Can't resolve relative path because we don't have a parent"), t = i(this.parent, w), m.Assert(t !== null, "Expected parent to be a container"), m.Assert(e.GetComponent(0).isParent), e = e.tail), t === null ? _("nearestContainer") : t.ContentAtPath(e);
		}
		{
			let t = this.rootContentContainer;
			return t === null ? _("contentContainer") : t.ContentAtPath(e);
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
		for (let e = 0; e < i; ++e) a.push(p.Component.ToParent());
		for (let t = r + 1; t < e.componentCount; ++t) a.push(e.GetComponent(t));
		return new p(a, !0);
	}
	CompactPathString(e) {
		let t = null, n = null;
		return e.isRelative ? (n = e.componentsString, t = this.path.PathByAppendingPath(e).componentsString) : (n = this.ConvertPathToRelative(e).componentsString, t = e.componentsString), n.length < t.length ? n : t;
	}
	get rootContentContainer() {
		let e = this;
		for (; e.parent;) e = e.parent;
		return i(e, w);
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
}, te = class {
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
}, y = class e {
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
}, ne = class e extends Map {
	constructor() {
		if (super(arguments[0] instanceof e ? arguments[0] : []), this.origins = null, this._originNames = [], arguments[0] instanceof e) {
			let e = arguments[0], t = e.originNames;
			t !== null && (this._originNames = t.slice()), e.origins !== null && (this.origins = e.origins.slice());
		} else if (typeof arguments[0] == "string") {
			let e = arguments[0], t = arguments[1];
			if (this.SetInitialOriginName(e), t.listDefinitions === null) return _("originStory.listDefinitions");
			let n = t.listDefinitions.TryListGetDefinition(e, null);
			if (!n.exists) throw Error("InkList origin could not be found in story when constructing new list: " + e);
			if (n.result === null) return _("def.result");
			this.origins = [n.result];
		} else if (typeof arguments[0] == "object" && arguments[0].hasOwnProperty("Key") && arguments[0].hasOwnProperty("Value")) {
			let e = arguments[0];
			this.Add(e.Key, e.Value);
		}
	}
	static FromString(t, n) {
		if (t == null || t == "") return new e();
		let r = n.listDefinitions?.FindSingleItemListWithName(t);
		if (r) return r.value === null ? _("listValue.value") : new e(r.value);
		throw Error("Could not find the InkListItem from the string '" + t + "' to create an InkList because it doesn't exist in the original list definition in ink.");
	}
	AddItem(t) {
		let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null;
		if (t instanceof y) {
			let e = t;
			if (e.originName == null) return void this.AddItem(e.itemName);
			if (this.origins === null) return _("this.origins");
			for (let t of this.origins) if (t.name == e.originName) {
				let n = t.TryGetValueForItem(e, 0);
				if (n.exists) return void this.Add(e, n.result);
				throw Error("Could not add the item " + e + " to this list because it doesn't exist in the original list definition in ink.");
			}
			throw Error("Failed to add item to list because the item was from a new list definition that wasn't previously known to this list. Only items from previously known lists can be used, so that the int value can be found.");
		}
		if (t !== null) {
			let r = t, i = null;
			if (this.origins === null) return _("this.origins");
			for (let e of this.origins) {
				if (r === null) return _("itemName");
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
				let e = new y(i.name, r), t = i.ValueForItem(e);
				this.Add(e, t);
			}
		}
	}
	ContainsItemNamed(e) {
		for (let [t] of this) if (y.fromSerializedKey(t).itemName == e) return !0;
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
				let t = y.fromSerializedKey(e);
				if (t.originName === null) return _("item.originName");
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
			Key: y.Null,
			Value: 0
		};
		for (let [t, n] of this) {
			let r = y.fromSerializedKey(t);
			(e.Key.isNull || n > e.Value) && (e = {
				Key: r,
				Value: n
			});
		}
		return e;
	}
	get minItem() {
		let e = {
			Key: y.Null,
			Value: 0
		};
		for (let [t, n] of this) {
			let r = y.fromSerializedKey(t);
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
			let e = y.fromSerializedKey(n);
			this.ContainsKey(e) || t.Add(e, r);
		}
		return t;
	}
	get all() {
		let t = new e();
		if (this.origins != null) for (let e of this.origins) for (let [n, r] of e.items) {
			let e = y.fromSerializedKey(n);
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
			let r = y.fromSerializedKey(t);
			e.push({
				Key: r,
				Value: n
			});
		}
		return e.sort(((e, t) => e.Key.originName === null ? _("x.Key.originName") : t.Key.originName === null ? _("y.Key.originName") : e.Value == t.Value ? e.Key.originName.localeCompare(t.Key.originName) : e.Value < t.Value ? -1 : +(e.Value > t.Value))), e;
	}
	get singleItem() {
		for (let e of this.orderedItems) return e.Key;
		return null;
	}
	toString() {
		let e = this.orderedItems, t = new te();
		for (let n = 0; n < e.length; n++) {
			n > 0 && t.Append(", ");
			let r = e[n].Key;
			if (r.itemName === null) return _("item.itemName");
			t.Append(r.itemName);
		}
		return t.toString();
	}
	valueOf() {
		return NaN;
	}
}, re = class extends Error {
	constructor(e) {
		super(e), this.useEndLineNumber = !1, this.message = e, this.name = "StoryException";
	}
};
function ie(e, t, n) {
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
var ae = class e extends v {
	static Create(e, t) {
		if (t) {
			if (t === h.Int && Number.isInteger(Number(e))) return new x(Number(e));
			if (t === h.Float && !isNaN(e)) return new se(Number(e));
		}
		return typeof e == "boolean" ? new oe(!!e) : typeof e == "string" ? new S(String(e)) : Number.isInteger(Number(e)) ? new x(Number(e)) : isNaN(e) ? e instanceof p ? new ce(a(e, p)) : e instanceof ne ? new C(a(e, ne)) : null : new se(Number(e));
	}
	Copy() {
		return a(e.Create(this.valueObject), v);
	}
	BadCastException(e) {
		return new re("Can't cast " + this.valueObject + " from " + this.valueType + " to " + e);
	}
}, b = class extends ae {
	constructor(e) {
		super(), this.value = e;
	}
	get valueObject() {
		return this.value;
	}
	toString() {
		return this.value === null ? _("Value.value") : this.value.toString();
	}
}, oe = class extends b {
	constructor(e) {
		super(e || !1);
	}
	get isTruthy() {
		return !!this.value;
	}
	get valueType() {
		return h.Bool;
	}
	Cast(e) {
		if (this.value === null) return _("Value.value");
		if (e == this.valueType) return this;
		if (e == h.Int) return new x(+!!this.value);
		if (e == h.Float) return new se(+!!this.value);
		if (e == h.String) return new S(this.value ? "true" : "false");
		throw this.BadCastException(e);
	}
	toString() {
		return this.value ? "true" : "false";
	}
}, x = class extends b {
	constructor(e) {
		super(e || 0);
	}
	get isTruthy() {
		return this.value != 0;
	}
	get valueType() {
		return h.Int;
	}
	Cast(e) {
		if (this.value === null) return _("Value.value");
		if (e == this.valueType) return this;
		if (e == h.Bool) return new oe(this.value !== 0);
		if (e == h.Float) return new se(this.value);
		if (e == h.String) return new S("" + this.value);
		throw this.BadCastException(e);
	}
}, se = class extends b {
	constructor(e) {
		super(e || 0);
	}
	get isTruthy() {
		return this.value != 0;
	}
	get valueType() {
		return h.Float;
	}
	Cast(e) {
		if (this.value === null) return _("Value.value");
		if (e == this.valueType) return this;
		if (e == h.Bool) return new oe(this.value !== 0);
		if (e == h.Int) return new x(this.value);
		if (e == h.String) return new S("" + this.value);
		throw this.BadCastException(e);
	}
}, S = class extends b {
	constructor(e) {
		if (super(e || ""), this._isNewline = this.value == "\n", this._isInlineWhitespace = !0, this.value === null) return _("Value.value");
		this.value.length > 0 && this.value.split("").every(((e) => e == " " || e == "	" || (this._isInlineWhitespace = !1, !1)));
	}
	get valueType() {
		return h.String;
	}
	get isTruthy() {
		return this.value === null ? _("Value.value") : this.value.length > 0;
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
		if (e == h.Int) {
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
			if (t.exists) return new x(t.result);
			throw this.BadCastException(e);
		}
		if (e == h.Float) {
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
			if (t.exists) return new se(t.result);
			throw this.BadCastException(e);
		}
		throw this.BadCastException(e);
	}
}, ce = class extends b {
	constructor() {
		super(arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null);
	}
	get valueType() {
		return h.DivertTarget;
	}
	get targetPath() {
		return this.value === null ? _("Value.value") : this.value;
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
}, le = class e extends b {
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
		return this.value === null ? _("Value.value") : this.value;
	}
	set variableName(e) {
		this.value = e;
	}
	get valueType() {
		return h.VariablePointer;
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
}, C = class e extends b {
	get isTruthy() {
		return this.value === null ? _("this.value") : this.value.Count > 0;
	}
	get valueType() {
		return h.List;
	}
	Cast(e) {
		if (this.value === null) return _("Value.value");
		if (e == h.Int) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new x(0) : new x(e.Value);
		}
		if (e == h.Float) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new se(0) : new se(e.Value);
		}
		if (e == h.String) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new S("") : new S(e.Key.toString());
		}
		if (e == this.valueType) return this;
		throw this.BadCastException(e);
	}
	constructor(e, t) {
		super(null), e || t ? e instanceof ne ? this.value = new ne(e) : e instanceof y && typeof t == "number" && (this.value = new ne({
			Key: e,
			Value: t
		})) : this.value = new ne();
	}
	static RetainListOriginsForAssignment(t, n) {
		let r = i(t, e), a = i(n, e);
		return a && a.value === null ? _("newList.value") : r && r.value === null ? _("oldList.value") : void (r && a && a.value.Count == 0 && a.value.SetInitialOriginNames(r.value.originNames));
	}
};
{
	let e = h ||= {};
	e[e.Bool = -1] = "Bool", e[e.Int = 0] = "Int", e[e.Float = 1] = "Float", e[e.List = 2] = "List", e[e.String = 3] = "String", e[e.DivertTarget = 4] = "DivertTarget", e[e.VariablePointer = 5] = "VariablePointer";
}
var ue = class e {
	constructor() {
		this.obj = null, this.approximate = !1;
	}
	get correctObj() {
		return this.approximate ? null : this.obj;
	}
	get container() {
		return this.obj instanceof w ? this.obj : null;
	}
	copy() {
		let t = new e();
		return t.obj = this.obj, t.approximate = this.approximate, t;
	}
}, w = class e extends v {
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
			let r = a(n, v);
			e.set(t, r);
		}
		for (let t of this.content) {
			let n = o(t);
			n != null && n.hasValidName && e.delete(n.name);
		}
		return e.size == 0 && (e = null), e;
	}
	set namedOnlyContent(e) {
		let t = this.namedOnlyContent;
		if (t != null) for (let [e] of t) this.namedContent.delete(e);
		if (e != null) for (let [, t] of e) {
			let e = o(t);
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
		for (; n instanceof e;) n.content.length > 0 && (t.push(new p.Component(0)), n = n.content[0]);
		return new p(t);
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
		let t = o(e);
		t != null && t.hasValidName && this.AddToNamedContentOnly(t);
	}
	AddToNamedContentOnly(e) {
		if (m.AssertType(e, v, "Can only add Runtime.Objects to a Runtime.Container"), a(e, v).parent = this, e.name === null) return _("namedContentObj.name");
		this.namedContent.set(e.name, e);
	}
	ContentAtPath(t) {
		let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0, r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : -1;
		r == -1 && (r = t.length);
		let a = new ue();
		a.approximate = !1;
		let o = this, s = this;
		for (let c = n; c < r; ++c) {
			let n = t.GetComponent(c);
			if (o == null) {
				a.approximate = !0;
				break;
			}
			let l = o.ContentWithPathComponent(n);
			if (l == null) {
				a.approximate = !0;
				break;
			}
			let u = i(l, e);
			if (c < r - 1 && u == null) {
				a.approximate = !0;
				break;
			}
			s = l, o = u;
		}
		return a.obj = s, a;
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
			if (e.name === null) return _("component.name");
			let t = ie(this.namedContent, e.name, null);
			return t.exists ? a(t.result, v) : null;
		}
	}
	BuildStringOfHierarchy() {
		let t;
		if (arguments.length == 0) return t = new te(), this.BuildStringOfHierarchy(t, 0, null), t.toString();
		t = arguments[0];
		let n = arguments[1], r = arguments[2];
		function i() {
			for (let e = 0; e < 4 * n; ++e) t.Append(" ");
		}
		i(), t.Append("["), this.hasValidName && t.AppendFormat(" ({0})", this.name), this == r && t.Append("  <---"), t.AppendLine(), n++;
		for (let a = 0; a < this.content.length; ++a) {
			let o = this.content[a];
			o instanceof e ? o.BuildStringOfHierarchy(t, n, r) : (i(), o instanceof S ? (t.Append("\""), t.Append(o.toString().replace("\n", "\\n")), t.Append("\"")) : t.Append(o.toString())), a != this.content.length - 1 && t.Append(","), o instanceof e || o != r || t.Append("  <---"), t.AppendLine();
		}
		let o = /* @__PURE__ */ new Map();
		for (let [e, t] of this.namedContent) this.content.indexOf(a(t, v)) >= 0 || o.set(e, t);
		if (o.size > 0) {
			i(), t.AppendLine("-- named: --");
			for (let [, i] of o) m.AssertType(i, e, "Can only print out named Containers"), i.BuildStringOfHierarchy(t, n, r), t.AppendLine();
		}
		n--, i(), t.Append("]");
	}
};
(function(e) {
	var t;
	(t = e.CountFlags ||= {})[t.Start = 0] = "Start", t[t.Visits = 1] = "Visits", t[t.Turns = 2] = "Turns", t[t.CountStartOnly = 4] = "CountStartOnly";
})(w ||= {});
var T = class e extends v {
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
})(T ||= {});
var de = class extends d {
	constructor() {
		super(...arguments), this._prototypeRuntimeConstantExpression = null, this.outputWhenComplete = !1, this.GenerateRuntimeObject = () => {
			let e = new w();
			return e.AddContent(T.EvalStart()), this.GenerateIntoContainer(e), this.outputWhenComplete && e.AddContent(T.EvalOutput()), e.AddContent(T.EvalEnd()), e;
		}, this.GenerateConstantIntoContainer = (e) => {
			this._prototypeRuntimeConstantExpression === null && (this._prototypeRuntimeConstantExpression = new w(), this.GenerateIntoContainer(this._prototypeRuntimeConstantExpression));
			for (let t of this._prototypeRuntimeConstantExpression.content) {
				let n = t.Copy();
				n && e.AddContent(n);
			}
		}, this.toString = () => "No string value in JavaScript.";
	}
	get typeName() {
		return "Expression";
	}
	Equals(e) {
		return !1;
	}
}, fe = class extends v {
	toString() {
		return "Void";
	}
}, E = class e extends v {
	static CallWithName(t) {
		return new e(t);
	}
	static CallExistsWithName(e) {
		return this.GenerateNativeFunctionsIfNecessary(), this._nativeFunctions.get(e);
	}
	get name() {
		return this._name === null ? _("NativeFunctionCall._name") : this._name;
	}
	set name(t) {
		this._name = t, this._isPrototype || (e._nativeFunctions === null ? _("NativeFunctionCall._nativeFunctions") : this._prototype = e._nativeFunctions.get(this._name) || null);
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
			if (n instanceof fe) throw new re("Attempting to perform " + this.name + " on a void value. Did you forget to \"return\" a value from a function you called here?");
			n instanceof C && (t = !0);
		}
		if (e.length == 2 && t) return this.CallBinaryListOperation(e);
		let n = this.CoerceValuesToSingleType(e), r = n[0].valueType;
		return r == h.Int || r == h.Float || r == h.String || r == h.DivertTarget || r == h.List ? this.CallType(n) : null;
	}
	CallType(t) {
		let n = a(t[0], b), r = n.valueType, i = n, o = t.length;
		if (o == 2 || o == 1) {
			if (this._operationFuncs === null) return _("NativeFunctionCall._operationFuncs");
			let s = this._operationFuncs.get(r);
			if (!s) {
				let e = h[r];
				throw new re("Cannot perform operation " + this.name + " on " + e);
			}
			if (o == 2) {
				let e = a(t[1], b), n = s;
				if (i.value === null || e.value === null) return _("NativeFunctionCall.Call BinaryOp values");
				let r = n(i.value, e.value);
				return b.Create(r);
			}
			{
				let t = s;
				if (i.value === null) return _("NativeFunctionCall.Call UnaryOp value");
				let r = t(i.value);
				return this.name === e.Int ? b.Create(r, h.Int) : this.name === e.Float ? b.Create(r, h.Float) : b.Create(r, n.valueType);
			}
		}
		throw Error("Unexpected number of parameters to NativeFunctionCall: " + t.length);
	}
	CallBinaryListOperation(e) {
		if ((this.name == "+" || this.name == "-") && e[0] instanceof C && e[1] instanceof x) return this.CallListIncrementOperation(e);
		let t = a(e[0], b), n = a(e[1], b);
		if (!(this.name != "&&" && this.name != "||" || t.valueType == h.List && n.valueType == h.List)) {
			if (this._operationFuncs === null) return _("NativeFunctionCall._operationFuncs");
			let e = this._operationFuncs.get(h.Int);
			return e === null ? _("NativeFunctionCall.CallBinaryListOperation op") : new oe(function(e) {
				if (typeof e == "boolean") return e;
				throw Error(`${e} is not a boolean`);
			}(e(+!!t.isTruthy, +!!n.isTruthy)));
		}
		if (t.valueType == h.List && n.valueType == h.List) return this.CallType([t, n]);
		throw new re("Can not call use " + this.name + " operation on " + h[t.valueType] + " and " + h[n.valueType]);
	}
	CallListIncrementOperation(e) {
		let t = a(e[0], C), n = a(e[1], x), r = new ne();
		if (t.value === null) return _("NativeFunctionCall.CallListIncrementOperation listVal.value");
		for (let [e, i] of t.value) {
			let a = y.fromSerializedKey(e);
			if (this._operationFuncs === null) return _("NativeFunctionCall._operationFuncs");
			let o = this._operationFuncs.get(h.Int);
			if (n.value === null) return _("NativeFunctionCall.CallListIncrementOperation intVal.value");
			let s = o(i, n.value), c = null;
			if (t.value.origins === null) return _("NativeFunctionCall.CallListIncrementOperation listVal.value.origins");
			for (let e of t.value.origins) if (e.name == a.originName) {
				c = e;
				break;
			}
			if (c != null) {
				let e = c.TryGetItemWithValue(s, y.Null);
				e.exists && r.Add(e.result, s);
			}
		}
		return new C(r);
	}
	CoerceValuesToSingleType(e) {
		let t = h.Int, n = null;
		for (let r of e) {
			let e = a(r, b);
			e.valueType > t && (t = e.valueType), e.valueType == h.List && (n = i(e, C));
		}
		let r = [];
		if (h[t] == h[h.List]) for (let t of e) {
			let e = a(t, b);
			if (e.valueType == h.List) r.push(e);
			else {
				if (e.valueType != h.Int) throw new re("Cannot mix Lists and " + h[e.valueType] + " values in this operation");
				{
					let t = parseInt(e.valueObject);
					if ((n = a(n, C)).value === null) return _("NativeFunctionCall.CoerceValuesToSingleType specialCaseList.value");
					let i = n.value.originOfMaxItem;
					if (i === null) return _("NativeFunctionCall.CoerceValuesToSingleType list");
					let o = i.TryGetItemWithValue(t, y.Null);
					if (!o.exists) throw new re("Could not find List item with the value " + t + " in " + i.name);
					{
						let e = new C(o.result, t);
						r.push(e);
					}
				}
			}
		}
		else for (let n of e) {
			let e = a(n, b).Cast(t);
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
		this._nativeFunctions ?? (this._nativeFunctions = /* @__PURE__ */ new Map(), this.AddIntBinaryOp(this.Add, ((e, t) => e + t)), this.AddIntBinaryOp(this.Subtract, ((e, t) => e - t)), this.AddIntBinaryOp(this.Multiply, ((e, t) => e * t)), this.AddIntBinaryOp(this.Divide, ((e, t) => Math.floor(e / t))), this.AddIntBinaryOp(this.Mod, ((e, t) => e % t)), this.AddIntUnaryOp(this.Negate, ((e) => -e)), this.AddIntBinaryOp(this.Equal, ((e, t) => e == t)), this.AddIntBinaryOp(this.Greater, ((e, t) => e > t)), this.AddIntBinaryOp(this.Less, ((e, t) => e < t)), this.AddIntBinaryOp(this.GreaterThanOrEquals, ((e, t) => e >= t)), this.AddIntBinaryOp(this.LessThanOrEquals, ((e, t) => e <= t)), this.AddIntBinaryOp(this.NotEquals, ((e, t) => e != t)), this.AddIntUnaryOp(this.Not, ((e) => e == 0)), this.AddIntBinaryOp(this.And, ((e, t) => e != 0 && t != 0)), this.AddIntBinaryOp(this.Or, ((e, t) => e != 0 || t != 0)), this.AddIntBinaryOp(this.Max, ((e, t) => Math.max(e, t))), this.AddIntBinaryOp(this.Min, ((e, t) => Math.min(e, t))), this.AddIntBinaryOp(this.Pow, ((e, t) => e ** +t)), this.AddIntUnaryOp(this.Floor, e.Identity), this.AddIntUnaryOp(this.Ceiling, e.Identity), this.AddIntUnaryOp(this.Int, e.Identity), this.AddIntUnaryOp(this.Float, ((e) => e)), this.AddFloatBinaryOp(this.Add, ((e, t) => e + t)), this.AddFloatBinaryOp(this.Subtract, ((e, t) => e - t)), this.AddFloatBinaryOp(this.Multiply, ((e, t) => e * t)), this.AddFloatBinaryOp(this.Divide, ((e, t) => e / t)), this.AddFloatBinaryOp(this.Mod, ((e, t) => e % t)), this.AddFloatUnaryOp(this.Negate, ((e) => -e)), this.AddFloatBinaryOp(this.Equal, ((e, t) => e == t)), this.AddFloatBinaryOp(this.Greater, ((e, t) => e > t)), this.AddFloatBinaryOp(this.Less, ((e, t) => e < t)), this.AddFloatBinaryOp(this.GreaterThanOrEquals, ((e, t) => e >= t)), this.AddFloatBinaryOp(this.LessThanOrEquals, ((e, t) => e <= t)), this.AddFloatBinaryOp(this.NotEquals, ((e, t) => e != t)), this.AddFloatUnaryOp(this.Not, ((e) => e == 0)), this.AddFloatBinaryOp(this.And, ((e, t) => e != 0 && t != 0)), this.AddFloatBinaryOp(this.Or, ((e, t) => e != 0 || t != 0)), this.AddFloatBinaryOp(this.Max, ((e, t) => Math.max(e, t))), this.AddFloatBinaryOp(this.Min, ((e, t) => Math.min(e, t))), this.AddFloatBinaryOp(this.Pow, ((e, t) => e ** +t)), this.AddFloatUnaryOp(this.Floor, ((e) => Math.floor(e))), this.AddFloatUnaryOp(this.Ceiling, ((e) => Math.ceil(e))), this.AddFloatUnaryOp(this.Int, ((e) => Math.floor(e))), this.AddFloatUnaryOp(this.Float, e.Identity), this.AddStringBinaryOp(this.Add, ((e, t) => e + t)), this.AddStringBinaryOp(this.Equal, ((e, t) => e === t)), this.AddStringBinaryOp(this.NotEquals, ((e, t) => e !== t)), this.AddStringBinaryOp(this.Has, ((e, t) => e.includes(t))), this.AddStringBinaryOp(this.Hasnt, ((e, t) => !e.includes(t))), this.AddListBinaryOp(this.Add, ((e, t) => e.Union(t))), this.AddListBinaryOp(this.Subtract, ((e, t) => e.Without(t))), this.AddListBinaryOp(this.Has, ((e, t) => e.Contains(t))), this.AddListBinaryOp(this.Hasnt, ((e, t) => !e.Contains(t))), this.AddListBinaryOp(this.Intersect, ((e, t) => e.Intersect(t))), this.AddListBinaryOp(this.Equal, ((e, t) => e.Equals(t))), this.AddListBinaryOp(this.Greater, ((e, t) => e.GreaterThan(t))), this.AddListBinaryOp(this.Less, ((e, t) => e.LessThan(t))), this.AddListBinaryOp(this.GreaterThanOrEquals, ((e, t) => e.GreaterThanOrEquals(t))), this.AddListBinaryOp(this.LessThanOrEquals, ((e, t) => e.LessThanOrEquals(t))), this.AddListBinaryOp(this.NotEquals, ((e, t) => !e.Equals(t))), this.AddListBinaryOp(this.And, ((e, t) => e.Count > 0 && t.Count > 0)), this.AddListBinaryOp(this.Or, ((e, t) => e.Count > 0 || t.Count > 0)), this.AddListUnaryOp(this.Not, ((e) => +(e.Count == 0))), this.AddListUnaryOp(this.Invert, ((e) => e.inverse)), this.AddListUnaryOp(this.All, ((e) => e.all)), this.AddListUnaryOp(this.ListMin, ((e) => e.MinAsList())), this.AddListUnaryOp(this.ListMax, ((e) => e.MaxAsList())), this.AddListUnaryOp(this.Count, ((e) => e.Count)), this.AddListUnaryOp(this.ValueOfList, ((e) => e.maxItem.Value)), this.AddOpToNativeFunc(this.Equal, 2, h.DivertTarget, (e, t) => e.Equals(t)), this.AddOpToNativeFunc(this.NotEquals, 2, h.DivertTarget, (e, t) => !e.Equals(t)));
	}
	AddOpFuncForType(e, t) {
		this._operationFuncs ??= /* @__PURE__ */ new Map(), this._operationFuncs.set(e, t);
	}
	static AddOpToNativeFunc(t, n, r, i) {
		if (this._nativeFunctions === null) return _("NativeFunctionCall._nativeFunctions");
		let a = this._nativeFunctions.get(t);
		a || (a = new e(t, n), this._nativeFunctions.set(t, a)), a.AddOpFuncForType(r, i);
	}
	static AddIntBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, h.Int, t);
	}
	static AddIntUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, h.Int, t);
	}
	static AddFloatBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, h.Float, t);
	}
	static AddFloatUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, h.Float, t);
	}
	static AddStringBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, h.String, t);
	}
	static AddListBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, h.List, t);
	}
	static AddListUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, h.List, t);
	}
	toString() {
		return "Native \"" + this.name + "\"";
	}
};
E.Add = "+", E.Subtract = "-", E.Divide = "/", E.Multiply = "*", E.Mod = "%", E.Negate = "_", E.Equal = "==", E.Greater = ">", E.Less = "<", E.GreaterThanOrEquals = ">=", E.LessThanOrEquals = "<=", E.NotEquals = "!=", E.Not = "!", E.And = "&&", E.Or = "||", E.Min = "MIN", E.Max = "MAX", E.Pow = "POW", E.Floor = "FLOOR", E.Ceiling = "CEILING", E.Int = "INT", E.Float = "FLOAT", E.Has = "?", E.Hasnt = "!?", E.Intersect = "^", E.ListMin = "LIST_MIN", E.ListMax = "LIST_MAX", E.All = "LIST_ALL", E.Count = "LIST_COUNT", E.ValueOfList = "LIST_VALUE", E.Invert = "LIST_INVERT", E._nativeFunctions = null;
var pe = class e extends de {
	constructor(e, t) {
		if (super(), this.isInt = () => this.subtype == "int", this.isFloat = () => this.subtype == "float", this.isBool = () => this.subtype == "bool", this.GenerateIntoContainer = (e) => {
			this.isInt() ? e.AddContent(new x(this.value)) : this.isFloat() ? e.AddContent(new se(this.value)) : this.isBool() && e.AddContent(new oe(this.value));
		}, this.toString = () => String(this.value), (typeof e != "number" || Number.isNaN(e)) && typeof e != "boolean") throw Error("Unexpected object type in NumberExpression.");
		this.value = e, this.subtype = t;
	}
	get typeName() {
		return "Number";
	}
	Equals(t) {
		let n = i(t, e);
		return !!n && n.subtype == this.subtype && n.value == this.value;
	}
}, me = class extends de {
	get nativeNameForOp() {
		return this.op === "-" ? "_" : this.op === "not" ? "!" : this.op;
	}
	constructor(e, t) {
		super(), this.op = t, this.GenerateIntoContainer = (e) => {
			this.innerExpression.GenerateIntoContainer(e), e.AddContent(E.CallWithName(this.nativeNameForOp));
		}, this.toString = () => this.nativeNameForOp + this.innerExpression, this.innerExpression = this.AddContent(e);
	}
	get typeName() {
		return "UnaryExpression";
	}
};
me.WithInner = (e, t) => {
	let n = i(e, pe);
	if (n) {
		if (t === "-") {
			if (n.isInt()) return new pe(-n.value, "int");
			if (n.isFloat()) return new pe(-n.value, "float");
		} else if (t == "!" || t == "not") {
			if (n.isInt() || n.isFloat()) return new pe(n.value == 0, "bool");
			if (n.isBool()) return new pe(!n.value, "bool");
		}
		throw Error("Unexpected operation or number type");
	}
	return new me(e, t);
};
var he = class extends de {
	constructor(e, t, n) {
		super(), this.opName = n, this.GenerateIntoContainer = (e) => {
			this.leftExpression.GenerateIntoContainer(e), this.rightExpression.GenerateIntoContainer(e), this.opName = this.NativeNameForOp(this.opName), e.AddContent(E.CallWithName(this.opName));
		}, this.NativeNameForOp = (e) => e === "and" ? "&&" : e === "or" ? "||" : e === "mod" ? "%" : e === "has" ? "?" : e === "hasnt" ? "!?" : e, this.toString = () => `(${this.leftExpression} ${this.opName} ${this.rightExpression})`, this.leftExpression = this.AddContent(e), this.rightExpression = this.AddContent(t), this.opName = n;
	}
	get typeName() {
		return "BinaryExpression";
	}
	ResolveReferences(e) {
		if (super.ResolveReferences(e), this.NativeNameForOp(this.opName) === "?") {
			let e = i(this.leftExpression, me);
			e === null || e.op !== "not" && e.op !== "!" || this.Error(`Using 'not' or '!' here negates '${e.innerExpression}' rather than the result of the '?' or 'has' operator. You need to add parentheses around the (A ? B) expression.`);
		}
	}
}, D = class {
	constructor(e) {
		this.set = /* @__PURE__ */ new Set(), this.Add = (e) => this.set.add(e), this.AddRange = (e, t) => {
			for (let n = e.charCodeAt(0); n <= t.charCodeAt(0); ++n) this.Add(String.fromCharCode(n));
			return this;
		}, this.AddCharacters = (e) => {
			if (typeof e == "string" || Array.isArray(e)) for (let t of e) this.Add(t);
			else for (let t of e.set) this.Add(t);
			return this;
		}, e && this.AddCharacters(e);
	}
};
D.FromRange = (e, t) => new D().AddRange(e, t);
var ge = class {
	constructor(e, t) {
		let n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : [];
		if (this._start = e, this._end = t, this._correspondingCharSet = new D(), this._excludes = /* @__PURE__ */ new Set(), this.ToCharacterSet = () => {
			if (this._correspondingCharSet.set.size === 0) for (let e, t = this.start.charCodeAt(0); t <= this.end.charCodeAt(0); t += 1) e = String.fromCharCode(t), this._excludes.has(e) || this._correspondingCharSet.AddCharacters(e);
			return this._correspondingCharSet;
		}, n instanceof D) this._excludes = n.set;
		else for (let e of n) this._excludes.add(e);
	}
	get start() {
		return this._start;
	}
	get end() {
		return this._end;
	}
};
ge.Define = function(e, t) {
	return new ge(e, t, arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : []);
};
var _e = class extends v {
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
		return this._pathOnChoice === null ? _("ChoicePoint._pathOnChoice") : this.ResolvePath(this._pathOnChoice).container;
	}
	get pathStringOnChoice() {
		return this.pathOnChoice === null ? _("ChoicePoint.pathOnChoice") : this.CompactPathString(this.pathOnChoice);
	}
	set pathStringOnChoice(e) {
		this.pathOnChoice = new p(e);
	}
	get flags() {
		let e = 0;
		return this.hasCondition && (e |= 1), this.hasStartContent && (e |= 2), this.hasChoiceOnlyContent && (e |= 4), this.isInvisibleDefault && (e |= 8), this.onceOnly && (e |= 16), e;
	}
	set flags(e) {
		this.hasCondition = (1 & e) > 0, this.hasStartContent = (2 & e) > 0, this.hasChoiceOnlyContent = (4 & e) > 0, this.isInvisibleDefault = (8 & e) > 0, this.onceOnly = (16 & e) > 0;
	}
	toString() {
		return this.pathOnChoice === null ? _("ChoicePoint.pathOnChoice") : "Choice: -> " + this.pathOnChoice.toString();
	}
};
{
	let e = g ||= {};
	e[e.Tunnel = 0] = "Tunnel", e[e.Function = 1] = "Function", e[e.FunctionEvaluationFromGame = 2] = "FunctionEvaluationFromGame";
}
var O = class e {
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
		return this.isNull ? null : this.index >= 0 ? this.container.path.PathByAppendingComponent(new p.Component(this.index)) : this.container.path;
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
}, et = class e extends v {
	get targetPath() {
		if (this._targetPath != null && this._targetPath.isRelative) {
			let e = this.targetPointer.Resolve();
			e && (this._targetPath = e.path);
		}
		return this._targetPath;
	}
	set targetPath(e) {
		this._targetPath = e, this._targetPointer = O.Null;
	}
	get targetPointer() {
		if (this._targetPointer.isNull) {
			let e = this.ResolvePath(this._targetPath).obj;
			if (this._targetPath === null) return _("this._targetPath");
			if (this._targetPath.lastComponent === null) return _("this._targetPath.lastComponent");
			if (this._targetPath.lastComponent.isIndex) {
				if (e === null) return _("targetObj");
				this._targetPointer.container = e.parent instanceof w ? e.parent : null, this._targetPointer.index = this._targetPath.lastComponent.index;
			} else this._targetPointer = O.StartOf(e instanceof w ? e : null);
		}
		return this._targetPointer.copy();
	}
	get targetPathString() {
		return this.targetPath == null ? null : this.CompactPathString(this.targetPath);
	}
	set targetPathString(e) {
		this.targetPath = e == null ? null : new p(e);
	}
	get hasVariableTarget() {
		return this.variableDivertName != null;
	}
	constructor(e) {
		super(), this._targetPath = null, this._targetPointer = O.Null, this.variableDivertName = null, this.pushesToStack = !1, this.stackPushType = 0, this.isExternal = !1, this.externalArgs = 0, this.isConditional = !1, this.pushesToStack = !1, e !== void 0 && (this.pushesToStack = !0, this.stackPushType = e);
	}
	Equals(t) {
		let n = t;
		return n instanceof e && this.hasVariableTarget == n.hasVariableTarget && (this.hasVariableTarget ? this.variableDivertName == n.variableDivertName : this.targetPath === null ? _("this.targetPath") : this.targetPath.Equals(n.targetPath));
	}
	toString() {
		if (this.hasVariableTarget) return "Divert(variable: " + this.variableDivertName + ")";
		if (this.targetPath == null) return "Divert(null)";
		{
			let e = new te(), t = this.targetPath.toString();
			return e.Append("Divert"), this.isConditional && e.Append("?"), this.pushesToStack && (this.stackPushType == g.Function ? e.Append(" function") : e.Append(" tunnel")), e.Append(" -> "), e.Append(this.targetPathString), e.Append(" ("), e.Append(t), e.Append(")"), e.toString();
		}
	}
}, tt;
{
	let e = tt ||= {};
	e[e.Knot = 0] = "Knot", e[e.List = 1] = "List", e[e.ListItem = 2] = "ListItem", e[e.Var = 3] = "Var", e[e.SubFlowAndWeave = 4] = "SubFlowAndWeave", e[e.Arg = 5] = "Arg", e[e.Temp = 6] = "Temp";
}
var nt = class extends v {
	constructor(e, t) {
		super(), this.variableName = e || null, this.isNewDeclaration = !!t, this.isGlobal = !1;
	}
	toString() {
		return "VarAssign to " + this.variableName;
	}
}, rt = class extends d {
	get runtimeChoice() {
		if (!this._runtimeChoice) throw Error();
		return this._runtimeChoice;
	}
	get name() {
		return this.identifier?.name || null;
	}
	get condition() {
		return this._condition;
	}
	set condition(e) {
		this._condition = e, e && this.AddContent(e);
	}
	get runtimeContainer() {
		return this._innerContentContainer;
	}
	get innerContentContainer() {
		return this._innerContentContainer;
	}
	get containerForCounting() {
		return this._innerContentContainer;
	}
	get runtimePath() {
		if (!this.innerContentContainer || !this.innerContentContainer.path) throw Error();
		return this.innerContentContainer.path;
	}
	constructor(e, t, n) {
		super(), this._condition = null, this._innerContentContainer = null, this._outerContainer = null, this._runtimeChoice = null, this._returnToR1 = null, this._returnToR2 = null, this._r1Label = null, this._r2Label = null, this._divertToStartContentOuter = null, this._divertToStartContentInner = null, this._startContentRuntimeContainer = null, this.isInvisibleDefault = !1, this.hasWeaveStyleInlineBrackets = !1, this.GenerateRuntimeObject = () => {
			if (this._outerContainer = new w(), this._runtimeChoice = new _e(this.onceOnly), this._runtimeChoice.isInvisibleDefault = this.isInvisibleDefault, (this.startContent || this.choiceOnlyContent || this.condition) && this._outerContainer.AddContent(T.EvalStart()), this.startContent) {
				this._returnToR1 = new ce(), this._outerContainer.AddContent(this._returnToR1);
				let e = new nt("$r", !0);
				this._outerContainer.AddContent(e), this._outerContainer.AddContent(T.BeginString()), this._divertToStartContentOuter = new et(), this._outerContainer.AddContent(this._divertToStartContentOuter), this._startContentRuntimeContainer = this.startContent.GenerateRuntimeObject(), this._startContentRuntimeContainer.name = "s";
				let t = new et();
				t.variableDivertName = "$r", this._startContentRuntimeContainer.AddContent(t), this._outerContainer.AddToNamedContentOnly(this._startContentRuntimeContainer), this._r1Label = new w(), this._r1Label.name = "$r1", this._outerContainer.AddContent(this._r1Label), this._outerContainer.AddContent(T.EndString()), this._runtimeChoice.hasStartContent = !0;
			}
			if (this.choiceOnlyContent) {
				this._outerContainer.AddContent(T.BeginString());
				let e = this.choiceOnlyContent.GenerateRuntimeObject();
				this._outerContainer.AddContentsOfContainer(e), this._outerContainer.AddContent(T.EndString()), this._runtimeChoice.hasChoiceOnlyContent = !0;
			}
			if (this.condition && (this.condition.GenerateIntoContainer(this._outerContainer), this._runtimeChoice.hasCondition = !0), (this.startContent || this.choiceOnlyContent || this.condition) && this._outerContainer.AddContent(T.EvalEnd()), this._outerContainer.AddContent(this._runtimeChoice), this._innerContentContainer = new w(), this.startContent) {
				this._returnToR2 = new ce(), this._innerContentContainer.AddContent(T.EvalStart()), this._innerContentContainer.AddContent(this._returnToR2), this._innerContentContainer.AddContent(T.EvalEnd());
				let e = new nt("$r", !0);
				this._innerContentContainer.AddContent(e), this._divertToStartContentInner = new et(), this._innerContentContainer.AddContent(this._divertToStartContentInner), this._r2Label = new w(), this._r2Label.name = "$r2", this._innerContentContainer.AddContent(this._r2Label);
			}
			if (this.innerContent) {
				let e = this.innerContent.GenerateRuntimeObject();
				this._innerContentContainer.AddContentsOfContainer(e);
			}
			return this.story.countAllVisits && (this._innerContentContainer.visitsShouldBeCounted = !0), this._innerContentContainer.countingAtStartOnly = !0, this._outerContainer;
		}, this.toString = () => this.choiceOnlyContent === null ? `* ${this.startContent}...` : `* ${this.startContent}[${this.choiceOnlyContent}]...`, this.startContent = e, this.choiceOnlyContent = t, this.innerContent = n, this.indentationDepth = 1, e && this.AddContent(this.startContent), t && this.AddContent(this.choiceOnlyContent), n && this.AddContent(this.innerContent), this.onceOnly = !0;
	}
	get typeName() {
		return "Choice";
	}
	ResolveReferences(e) {
		if (this._innerContentContainer && (this.runtimeChoice.pathOnChoice = this._innerContentContainer.path, this.onceOnly && (this._innerContentContainer.visitsShouldBeCounted = !0)), this._returnToR1) {
			if (!this._r1Label) throw Error();
			this._returnToR1.targetPath = this._r1Label.path;
		}
		if (this._returnToR2) {
			if (!this._r2Label) throw Error();
			this._returnToR2.targetPath = this._r2Label.path;
		}
		if (this._divertToStartContentOuter) {
			if (!this._startContentRuntimeContainer) throw Error();
			this._divertToStartContentOuter.targetPath = this._startContentRuntimeContainer.path;
		}
		if (this._divertToStartContentInner) {
			if (!this._startContentRuntimeContainer) throw Error();
			this._divertToStartContentInner.targetPath = this._startContentRuntimeContainer.path;
		}
		super.ResolveReferences(e), this.identifier && (this.identifier?.name || "").length > 0 && e.CheckForNamingCollisions(this, this.identifier, tt.SubFlowAndWeave);
	}
}, it = class e {
	constructor() {
		this.characterIndex = 0, this.characterInLineIndex = 0, this.lineIndex = 0, this.reportedErrorInScope = !1, this.uniqueId = 0, this.customFlags = 0, this.CopyFrom = (t) => {
			e._uniqueIdCounter++, this.uniqueId = e._uniqueIdCounter, this.characterIndex = t.characterIndex, this.characterInLineIndex = t.characterInLineIndex, this.lineIndex = t.lineIndex, this.customFlags = t.customFlags, this.reportedErrorInScope = !1;
		}, this.SquashFrom = (e) => {
			this.characterIndex = e.characterIndex, this.characterInLineIndex = e.characterInLineIndex, this.lineIndex = e.lineIndex, this.reportedErrorInScope = e.reportedErrorInScope, this.customFlags = e.customFlags;
		};
	}
};
it._uniqueIdCounter = 1e3;
var at = class {
	get currentElement() {
		return this._stack[this._numElements - 1];
	}
	get lineIndex() {
		return this.currentElement.lineIndex;
	}
	set lineIndex(e) {
		this.currentElement.lineIndex = e;
	}
	get characterIndex() {
		return this.currentElement.characterIndex;
	}
	set characterIndex(e) {
		this.currentElement.characterIndex = e;
	}
	get characterInLineIndex() {
		return this.currentElement.characterInLineIndex;
	}
	set characterInLineIndex(e) {
		this.currentElement.characterInLineIndex = e;
	}
	get customFlags() {
		return this.currentElement.customFlags;
	}
	set customFlags(e) {
		this.currentElement.customFlags = e;
	}
	get errorReportedAlreadyInScope() {
		return this.currentElement.reportedErrorInScope;
	}
	get stackHeight() {
		return this._numElements;
	}
	constructor() {
		this._stack = [], this._numElements = 0, this.StringParserState = () => {
			this._stack = Array(200);
			for (let e = 0; e < 200; ++e) this._stack[e] = new it();
			this._numElements = 1;
		}, this.Push = () => {
			if (this._numElements >= this._stack.length && this._numElements > 0) throw Error("Stack overflow in parser state.");
			let e = this._stack[this._numElements - 1], t = this._stack[this._numElements];
			return this._numElements++, t.CopyFrom(e), t.uniqueId;
		}, this.Pop = (e) => {
			if (this._numElements == 1) throw Error("Attempting to remove final stack element is illegal! Mismatched Begin/Succceed/Fail?");
			if (this.currentElement.uniqueId != e) throw Error("Mismatched rule IDs while Poping - do you have mismatched Begin/Succeed/Fail?");
			--this._numElements;
		}, this.Peek = (e) => {
			if (this.currentElement.uniqueId != e) throw Error("Mismatched rule IDs while Peeking - do you have mismatched Begin/Succeed/Fail?");
			return this._stack[this._numElements - 1];
		}, this.PeekPenultimate = () => this._numElements >= 2 ? this._stack[this._numElements - 2] : null, this.Squash = () => {
			if (this._numElements < 2) throw Error("Attempting to remove final stack element is illegal! Mismatched Begin/Succceed/Fail?");
			let e = this._stack[this._numElements - 2], t = this._stack[this._numElements - 1];
			e.SquashFrom(t), --this._numElements;
		}, this.NoteErrorReported = () => {
			for (let e of this._stack) e.reportedErrorInScope = !0;
		};
		for (let e = 0; e < 200; e++) this._stack[e] = new it();
		this._numElements = 1;
	}
}, ot = Symbol("ParseSuccessStruct"), st = class e {
	constructor(t) {
		var n = this;
		this.ParseRule = null, this.errorHandler = null, this.hadError = !1, this.BeginRule = () => this.state.Push(), this.FailRule = (e) => (this.state.Pop(e), null), this.CancelRule = (e) => {
			this.state.Pop(e);
		}, this.SucceedRule = function(t) {
			let r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, i = n.state.Peek(t), a = n.state.PeekPenultimate();
			n.RuleDidSucceed && n.RuleDidSucceed(r, a, i), n.state.Squash();
			let o = r;
			return o === null && (o = e.ParseSuccess), o;
		}, this.Expect = function(e) {
			let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : null, i = n.ParseObject(e);
			if (i === null) {
				let a;
				t === null && (t = e.name);
				let o = n.LineRemainder();
				a = o === null || o.length === 0 ? "end of line" : `'${o}'`, n.Error(`Expected ${t} but saw ${a}`), r !== null && (i = r());
			}
			return i;
		}, this.Error = function(e) {
			let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1];
			n.ErrorOnLine(e, n.lineIndex + 1, t);
		}, this.ErrorWithParsedObject = function(e, t) {
			let r = arguments.length > 2 && arguments[2] !== void 0 && arguments[2];
			n.ErrorOnLine(e, t.debugMetadata ? t.debugMetadata.startLineNumber : -1, r);
		}, this.ErrorOnLine = (e, t, n) => {
			if (!this.state.errorReportedAlreadyInScope) {
				let r = n ? "Warning" : "Error";
				if (!this.errorHandler) throw Error(`${r} on line ${t}: ${e}`);
				this.errorHandler(e, this.index, t - 1, n), this.state.NoteErrorReported();
			}
			n || (this.hadError = !0);
		}, this.Warning = (e) => this.Error(e, !0), this.LineRemainder = () => this.Peek((() => this.ParseUntilCharactersFromString("\n\r"))), this.SetFlag = (e, t) => {
			t ? this.state.customFlags |= e : this.state.customFlags &= ~e;
		}, this.GetFlag = (e) => !!(this.state.customFlags & e), this.ParseObject = (e) => {
			let t = this.BeginRule(), n = this.state.stackHeight, r = e();
			if (n !== this.state.stackHeight) throw Error("Mismatched Begin/Fail/Succeed rules");
			return r === null ? this.FailRule(t) : (this.SucceedRule(t, r), r);
		}, this.Parse = (e) => {
			let t = this.BeginRule(), n = e();
			return n === null ? (this.FailRule(t), null) : (this.SucceedRule(t, n), n);
		}, this.OneOf = (e) => {
			for (let t of e) {
				let e = this.ParseObject(t);
				if (e !== null) return e;
			}
			return null;
		}, this.OneOrMore = (e) => {
			let t = [], n = null;
			do
				(n = this.ParseObject(e)) !== null && t.push(n);
			while (n !== null);
			return t.length > 0 ? t : null;
		}, this.Optional = (t) => () => {
			let n = this.ParseObject(t);
			return n === null ? e.ParseSuccess : n;
		}, this.Exclude = (t) => () => this.ParseObject(t) && e.ParseSuccess, this.OptionalExclude = (t) => () => (this.ParseObject(t), e.ParseSuccess), this.String = (e) => () => this.ParseString(e), this.TryAddResultToList = function(t, n) {
			let r = !(arguments.length > 2 && arguments[2] !== void 0) || arguments[2];
			if (t !== e.ParseSuccess) {
				if (r && Array.isArray(t)) {
					let e = t;
					if (e !== null) {
						for (let t of e) n.push(t);
						return;
					}
				}
				n.push(t);
			}
		}, this.Interleave = function(t, r) {
			let i = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : null, a = !(arguments.length > 3 && arguments[3] !== void 0) || arguments[3], o = n.BeginRule(), s = [], c = n.ParseObject(t);
			if (c === null) return n.FailRule(o);
			n.TryAddResultToList(c, s, a);
			let l = null, u = null;
			do {
				if (i !== null && n.Peek(i) !== null || (l = n.ParseObject(r)) === null) break;
				if (n.TryAddResultToList(l, s, a), u = null, l !== null) {
					if ((u = n.ParseObject(t)) === null) break;
					n.TryAddResultToList(u, s, a);
				}
			} while ((l !== null || u !== null) && (l !== e.ParseSuccess || u != e.ParseSuccess) && n.remainingLength > 0);
			return s.length === 0 ? n.FailRule(o) : n.SucceedRule(o, s);
		}, this.ParseString = (e) => {
			if (e.length > this.remainingLength) return null;
			let t = this.BeginRule(), n = this.index, r = this.characterInLineIndex, i = this.lineIndex, a = !0;
			for (let t = 0; t < e.length; t += 1) {
				let o = e[t];
				if (this._chars[n] !== o) {
					a = !1;
					break;
				}
				o === "\n" && (i++, r = -1), n++, r++;
			}
			return this.index = n, this.characterInLineIndex = r, this.lineIndex = i, a ? this.SucceedRule(t, e) : this.FailRule(t);
		}, this.ParseSingleCharacter = () => {
			if (this.remainingLength > 0) {
				let e = this._chars[this.index];
				return e === "\n" && (this.lineIndex += 1, this.characterInLineIndex = -1), this.index += 1, this.characterInLineIndex += 1, e;
			}
			return "0";
		}, this.ParseUntilCharactersFromString = function(e) {
			let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1;
			return n.ParseCharactersFromString(e, !1, t);
		}, this.ParseUntilCharactersFromCharSet = function(e) {
			let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1;
			return n.ParseCharactersFromCharSet(e, !1, t);
		}, this.ParseCharactersFromString = function(e) {
			let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1, r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : -1, i = new D(e);
			return typeof t == "number" ? n.ParseCharactersFromCharSet(i, !0, t) : n.ParseCharactersFromCharSet(i, t, r);
		}, this.ParseCharactersFromCharSet = function(e) {
			let t = !(arguments.length > 1 && arguments[1] !== void 0) || arguments[1], r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : -1;
			r === -1 && (r = 2 ** 53 - 1);
			let i = n.index, a = n.index, o = n.characterInLineIndex, s = n.lineIndex, c = 0;
			for (; a < n._chars.length && e.set.has(n._chars[a]) === t && c < r;) n._chars[a] === "\n" && (s += 1, o = -1), a += 1, o += 1, c += 1;
			return n.index = a, n.characterInLineIndex = o, n.lineIndex = s, n.index > i ? n._chars.slice(i, n.index).join("") : null;
		}, this.Peek = (e) => {
			let t = this.BeginRule(), n = e();
			return this.CancelRule(t), n;
		}, this.ParseInt = () => {
			let t = this.index, n = this.characterInLineIndex, r = this.ParseString("-") !== null;
			this.ParseCharactersFromString(" 	");
			let i = this.ParseCharactersFromCharSet(e.numbersCharacterSet), a;
			return i === null ? (this.index = t, this.characterInLineIndex = n, null) : Number.isNaN(Number(i)) ? (this.Error("Failed to read integer value: " + i + ". Perhaps it's out of the range of acceptable numbers ink supports? (" + -(2 ** 53 - 1) + " to " + (2 ** 53 - 1) + ")"), null) : (a = Number(i), r ? -a : a);
		}, this.ParseFloat = () => {
			let t = this.index, n = this.characterInLineIndex, r = this.ParseInt();
			if (r !== null && this.ParseString(".") !== null) {
				let t = this.ParseCharactersFromCharSet(e.numbersCharacterSet);
				return Number(`${r}.${t}`);
			}
			return this.index = t, this.characterInLineIndex = n, null;
		}, this.ParseNewline = () => {
			let e = this.BeginRule();
			return this.ParseString("\r"), this.ParseString("\n") === null ? this.FailRule(e) : this.SucceedRule(e, "\n");
		};
		let r = this.PreProcessInputString(t);
		this.state = new at(), this._chars = t ? r.split("") : [], this.inputString = r;
	}
	get currentCharacter() {
		return this.index >= 0 && this.remainingLength > 0 ? this._chars[this.index] : "0";
	}
	PreProcessInputString(e) {
		return e;
	}
	get endOfInput() {
		return this.index >= this._chars.length;
	}
	get remainingString() {
		return this._chars.slice(this.index, this.index + this.remainingLength).join("");
	}
	get remainingLength() {
		return this._chars.length - this.index;
	}
	get lineIndex() {
		return this.state.lineIndex;
	}
	set lineIndex(e) {
		this.state.lineIndex = e;
	}
	set characterInLineIndex(e) {
		this.state.characterInLineIndex = e;
	}
	get characterInLineIndex() {
		return this.state.characterInLineIndex;
	}
	get index() {
		return this.state.characterIndex;
	}
	set index(e) {
		this.state.characterIndex = e;
	}
	ParseUntil(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : null, r = this.BeginRule(), i = new D();
		t !== null && (i.set = /* @__PURE__ */ new Set([...i.set.values(), ...t.set.values()])), n !== null && (i.set = /* @__PURE__ */ new Set([...i.set.values(), ...n.set.values()]));
		let a = "";
		for (;;) {
			let n = this.ParseUntilCharactersFromCharSet(i);
			if (n && (a += n), this.Peek(e) !== null) break;
			{
				if (this.endOfInput) break;
				let e = this.currentCharacter;
				if (t !== null && t.set.has(e)) {
					a += e, e === "\n" && (this.lineIndex += 1, this.characterInLineIndex = -1), this.index += 1, this.characterInLineIndex += 1;
					continue;
				}
				break;
			}
		}
		return a.length > 0 ? this.SucceedRule(r, String(a)) : this.FailRule(r);
	}
};
st.ParseSuccess = ot, st.numbersCharacterSet = new D("0123456789");
var ct = class extends st {
	constructor() {
		super(...arguments), this._commentOrNewlineStartCharacter = new D("/\r\n"), this._commentBlockEndCharacter = new D("*"), this._newlineCharacters = new D("\n\r"), this.Process = () => {
			let e = this.Interleave(this.Optional(this.CommentsAndNewlines), this.Optional(this.MainInk));
			return e === null ? "" : e.join("");
		}, this.MainInk = () => this.ParseUntil(this.CommentsAndNewlines, this._commentOrNewlineStartCharacter, null), this.CommentsAndNewlines = () => {
			let e = this.Interleave(this.Optional(this.ParseNewline), this.Optional(this.ParseSingleComment));
			return e === null ? null : e.join("");
		}, this.ParseSingleComment = () => this.OneOf([this.EndOfLineComment, this.BlockComment]), this.EndOfLineComment = () => this.ParseString("//") === null ? null : (this.ParseUntilCharactersFromCharSet(this._newlineCharacters), ""), this.BlockComment = () => {
			if (this.ParseString("/*") === null) return null;
			let e = this.lineIndex, t = this.ParseUntil(this.String("*/"), this._commentBlockEndCharacter, null);
			return this.endOfInput || this.ParseString("*/"), t == null ? null : "\n".repeat(this.lineIndex - e);
		};
	}
	PreProcessInputString(e) {
		return e;
	}
}, lt = class extends d {
	constructor(e, t) {
		super(), this.initialCondition = e, this.branches = t, this._reJoinTarget = null, this.GenerateRuntimeObject = () => {
			let e = new w();
			this.initialCondition && e.AddContent(this.initialCondition.runtimeObject);
			for (let t of this.branches) {
				let n = t.runtimeObject;
				e.AddContent(n);
			}
			return this.initialCondition === null || this.branches[0].ownExpression === null || this.branches[this.branches.length - 1].isElse || e.AddContent(T.PopEvaluatedValue()), this._reJoinTarget = T.NoOp(), e.AddContent(this._reJoinTarget), e;
		}, this.initialCondition && this.AddContent(this.initialCondition), this.branches !== null && this.AddContent(this.branches);
	}
	get typeName() {
		return "Conditional";
	}
	ResolveReferences(e) {
		let t = this._reJoinTarget.path;
		for (let e of this.branches) {
			if (!e.returnDivert) throw Error();
			e.returnDivert.targetPath = t;
		}
		super.ResolveReferences(e);
	}
}, ut = class extends d {
	constructor(e) {
		super(), this.text = e, this.GenerateRuntimeObject = () => new S(this.text), this.toString = () => this.text;
	}
	get typeName() {
		return "Text";
	}
}, dt = class extends d {
	get constantName() {
		return this.constantIdentifier?.name;
	}
	get expression() {
		if (!this._expression) throw Error();
		return this._expression;
	}
	constructor(e, t) {
		super(), this._expression = null, this.GenerateRuntimeObject = () => null, this.constantIdentifier = e, t && (this._expression = this.AddContent(t));
	}
	get typeName() {
		return "CONST";
	}
	ResolveReferences(e) {
		super.ResolveReferences(e), e.CheckForNamingCollisions(this, this.constantIdentifier, tt.Var);
	}
}, k;
{
	let e = k ||= {};
	e[e.Story = 0] = "Story", e[e.Knot = 1] = "Knot", e[e.Stitch = 2] = "Stitch", e[e.WeavePoint = 3] = "WeavePoint";
}
var ft = class extends d {
	get name() {
		return this.identifier?.name || null;
	}
	get runtimeContainer() {
		return this.runtimeObject;
	}
	constructor(e, t) {
		super(), this.indentationDepth = t, this.GenerateRuntimeObject = () => {
			let e = new w();
			if (e.name = this.name, this.story.countAllVisits && (e.visitsShouldBeCounted = !0), e.countingAtStartOnly = !0, this.content) for (let t of this.content) e.AddContent(t.runtimeObject);
			return e;
		}, this.toString = () => "- " + (this.identifier?.name ? "(" + this.identifier?.name + ")" : "gather"), e && (this.identifier = e);
	}
	get typeName() {
		return "Gather";
	}
	ResolveReferences(e) {
		super.ResolveReferences(e), this.identifier && (this.identifier.name || "").length > 0 && e.CheckForNamingCollisions(this, this.identifier, tt.SubFlowAndWeave);
	}
}, pt = class {
	get baseTargetLevel() {
		return this.baseLevelIsAmbiguous ? k.Story : this._baseTargetLevel;
	}
	get baseLevelIsAmbiguous() {
		return !this._baseTargetLevel;
	}
	get firstComponent() {
		return this.components != null && this.components.length ? this.components[0].name : null;
	}
	get numberOfComponents() {
		return this.components ? this.components.length : 0;
	}
	get dotSeparatedComponents() {
		return this._dotSeparatedComponents ??= (this.components ? this.components : []).map(((e) => e.name)).filter(u).join("."), this._dotSeparatedComponents;
	}
	constructor(e, t) {
		this._dotSeparatedComponents = null, this.toString = () => this.components === null || this.components.length === 0 ? this.baseTargetLevel === k.WeavePoint ? "-> <next gather point>" : "<invalid Path>" : `-> ${this.dotSeparatedComponents}`, this.ResolveFromContext = (e) => {
			if (this.components == null || this.components.length == 0) return null;
			let t = this.ResolveBaseTarget(e);
			return t === null ? null : this.components.length > 1 ? this.ResolveTailComponents(t) : t;
		}, this.ResolveBaseTarget = (e) => {
			let t = this.firstComponent, n = e;
			for (; n;) {
				let r = n === e, i = this.GetChildFromContext(n, t, null, r);
				if (i) return i;
				n = n.parent;
			}
			return null;
		}, this.ResolveTailComponents = (e) => {
			let t = e;
			if (!this.components) return null;
			for (let e = 1; e < this.components.length; ++e) {
				let n = this.components[e].name, r, a = i(t, _t);
				if (r = a === null ? k.WeavePoint : a.flowLevel + 1, (t = this.GetChildFromContext(t, n, r)) === null) break;
			}
			return t;
		}, this.GetChildFromContext = function(e, t, n) {
			let r = arguments.length > 3 && arguments[3] !== void 0 && arguments[3], a = n === null, o = i(e, hn);
			if (t && o !== null && (a || n === k.WeavePoint)) return o.WeavePointNamed(t);
			let s = i(e, _t);
			if (t && s !== null) {
				let e = r || s.flowLevel === k.Knot;
				return s.ContentWithNameAtLevel(t, n, e);
			}
			return null;
		}, Object.values(k).includes(e) ? (this._baseTargetLevel = e, this.components = t || []) : Array.isArray(e) ? (this._baseTargetLevel = null, this.components = e || []) : (this._baseTargetLevel = null, this.components = [e]);
	}
	get typeName() {
		return "Path";
	}
}, mt = class extends d {
	constructor() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		super(), this.returnedExpression = null, this.GenerateRuntimeObject = () => {
			let e = new w();
			return this.returnedExpression ? e.AddContent(this.returnedExpression.runtimeObject) : (e.AddContent(T.EvalStart()), e.AddContent(new fe()), e.AddContent(T.EvalEnd())), e.AddContent(T.PopFunction()), e;
		}, e && (this.returnedExpression = this.AddContent(e));
	}
	get typeName() {
		return "ReturnType";
	}
};
function ht(e) {
	let t = e.parent;
	for (; t;) {
		if (t.hasOwnProperty("iamFlowbase") && t.iamFlowbase()) return t;
		t = t.parent;
	}
	return null;
}
var gt = class e {
	constructor(e) {
		this.debugMetadata = null, this.toString = () => this.name || "undefined identifer", this.name = e;
	}
	get typeName() {
		return "Identifier";
	}
	static Done() {
		return new e("DONE");
	}
}, _t = class e extends d {
	get hasParameters() {
		return this.args !== null && this.args.length > 0;
	}
	get subFlowsByName() {
		return this._subFlowsByName;
	}
	get typeName() {
		return this.isFunction ? "Function" : String(this.flowLevel);
	}
	get name() {
		return this.identifier?.name || null;
	}
	constructor(t) {
		var n;
		let r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, a = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : null, o = arguments.length > 3 && arguments[3] !== void 0 && arguments[3], s = arguments.length > 4 && arguments[4] !== void 0 && arguments[4];
		super(), n = this, this.isFunction = o, this._rootWeave = null, this._subFlowsByName = /* @__PURE__ */ new Map(), this._startingSubFlowDivert = null, this._startingSubFlowRuntime = null, this._firstChildFlow = null, this.variableDeclarations = /* @__PURE__ */ new Map(), this.identifier = null, this.args = null, this.iamFlowbase = () => !0, this.SplitWeaveAndSubFlowContent = (t, n) => {
			var r;
			let a = [], o = [];
			this._subFlowsByName = /* @__PURE__ */ new Map();
			for (let n of t) {
				let t = i(n, e);
				t ? (this._firstChildFlow === null && (this._firstChildFlow = t), o.push(n), (r = t.identifier) != null && r.name && this._subFlowsByName.set(t.identifier?.name, t)) : a.push(n);
			}
			n && a.push(new ft(null, 1), new sn(new pt(gt.Done())));
			let s = [];
			return a.length > 0 && (this._rootWeave = new hn(a, 0), s.push(this._rootWeave)), o.length > 0 && s.push(...o), s;
		}, this.ResolveVariableWithName = (e, t) => {
			let n = {}, r = t === null ? this : ht(t);
			if (r) {
				if (r.args !== null) {
					for (let t of r.args) if (t.identifier?.name === e) return n.found = !0, n.isArgument = !0, n.ownerFlow = r, n;
				}
				if (r !== this.story && r.variableDeclarations.has(e)) return n.found = !0, n.ownerFlow = r, n.isTemporary = !0, n;
			}
			return this.story.variableDeclarations.has(e) ? (n.found = !0, n.ownerFlow = this.story, n.isGlobal = !0, n) : (n.found = !1, n);
		}, this.AddNewVariableDeclaration = (e) => {
			let t = e.variableName;
			if (this.variableDeclarations.has(t)) {
				let n = this.variableDeclarations.get(t), r = "";
				n.debugMetadata && (r = ` (${n.debugMetadata})`), this.Error(`found declaration variable '${t}' that was already declared${r}`, e, !1);
			} else this.variableDeclarations.set(e.variableName, e);
		}, this.ResolveWeavePointNaming = () => {
			this._rootWeave && this._rootWeave.ResolveWeavePointNaming();
			for (let [, e] of this._subFlowsByName) e.hasOwnProperty("ResolveWeavePointNaming") && e.ResolveWeavePointNaming();
		}, this.GenerateRuntimeObject = () => {
			let t = null;
			this.isFunction ? this.CheckForDisallowedFunctionFlowControl() : this.flowLevel !== k.Knot && this.flowLevel !== k.Stitch || (t = this.Find(mt)()) !== null && this.Error(`Return statements can only be used in knots that are declared as functions: == function ${this.identifier} ==`, t);
			let n = new w();
			n.name = this.identifier?.name, this.story.countAllVisits && (n.visitsShouldBeCounted = !0), this.GenerateArgumentVariableAssignments(n);
			let r = 0;
			for (; this.content !== null && r < this.content.length;) {
				let t = this.content[r];
				if (t instanceof e) {
					let e = t, i = e.runtimeObject;
					r !== 0 || e.hasParameters || this.flowLevel !== k.Knot || (this._startingSubFlowDivert = new et(), n.AddContent(this._startingSubFlowDivert), this._startingSubFlowRuntime = i);
					let a = i, o = n.namedContent.get(a.name) || null;
					if (o) {
						let t = `${this.GetType()} already contains flow named '${a.name}' (at ${o.debugMetadata})`;
						this.Error(t, e);
					}
					n.AddToNamedContentOnly(a);
				} else t && n.AddContent(t.runtimeObject);
				r += 1;
			}
			return this.flowLevel === k.Story || this.isFunction || this._rootWeave === null || t !== null || this._rootWeave.ValidateTermination(this.WarningInTermination), n;
		}, this.GenerateArgumentVariableAssignments = (e) => {
			if (this.args !== null && this.args.length !== 0) for (let t = this.args.length - 1; t >= 0; --t) {
				let n = new nt(this.args[t].identifier?.name || null, !0);
				e.AddContent(n);
			}
		}, this.ContentWithNameAtLevel = function(e) {
			let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, r = arguments.length > 2 && arguments[2] !== void 0 && arguments[2];
			if ((t === n.flowLevel || t === null) && e === n.identifier?.name) return n;
			if (t === k.WeavePoint || t === null) {
				let i = null;
				if (n._rootWeave && (i = n._rootWeave.WeavePointNamed(e))) return i;
				if (t === k.WeavePoint) return r ? n.DeepSearchForAnyLevelContent(e) : null;
			}
			if (t !== null && t < n.flowLevel) return null;
			let i = n._subFlowsByName.get(e) || null;
			return !i || t !== null && t !== i.flowLevel ? r ? n.DeepSearchForAnyLevelContent(e) : null : i;
		}, this.DeepSearchForAnyLevelContent = (e) => {
			let t = this.ContentWithNameAtLevel(e, k.WeavePoint, !1);
			if (t) return t;
			for (let [, t] of this._subFlowsByName) {
				let n = t.ContentWithNameAtLevel(e, null, !0);
				if (n) return n;
			}
			return null;
		}, this.CheckForDisallowedFunctionFlowControl = () => {
			this.flowLevel !== k.Knot && this.Error("Functions cannot be stitches - i.e. they should be defined as '== function myFunc ==' rather than internal to another knot.");
			for (let [e, t] of this._subFlowsByName) this.Error(`Functions may not contain stitches, but saw '${e}' within the function '${this.identifier}'`, t);
			if (!this._rootWeave) throw Error();
			let e = this._rootWeave.FindAll(sn)();
			for (let t of e) t.isFunctionCall || t.parent instanceof on || this.Error(`Functions may not contain diverts, but saw '${t}'`, t);
			let t = this._rootWeave.FindAll(rt)();
			for (let e of t) this.Error(`Functions may not contain choices, but saw '${e}'`, e);
		}, this.WarningInTermination = (e) => {
			let t = "Apparent loose end exists where the flow runs out. Do you need a '-> DONE' statement, choice or divert?";
			e.parent === this._rootWeave && this._firstChildFlow && (t = `${t} Note that if you intend to enter '${this._firstChildFlow.identifier}' next, you need to divert to it explicitly.`);
			let n = i(e, sn);
			n && n.isTunnel && (t += ` When final tunnel to '${n.target} ->' returns it won't have anywhere to go.`), this.Warning(t, e);
		}, this.toString = () => `${this.typeName} '${this.identifier}'`, this.identifier = t, this.args = a, r === null && (r = []), this.PreProcessTopLevelObjects(r), r = this.SplitWeaveAndSubFlowContent(r, this.GetType() == "Story" && !s), this.AddContent(r);
	}
	PreProcessTopLevelObjects(e) {}
	ResolveReferences(e) {
		if (this._startingSubFlowDivert) {
			if (!this._startingSubFlowRuntime) throw Error();
			this._startingSubFlowDivert.targetPath = this._startingSubFlowRuntime.path;
		}
		if (super.ResolveReferences(e), this.args !== null) {
			for (let t of this.args) e.CheckForNamingCollisions(this, t.identifier, tt.Arg, "argument");
			for (let e = 0; e < this.args.length; e += 1) for (let t = e + 1; t < this.args.length; t += 1) this.args[e].identifier?.name == this.args[t].identifier?.name && this.Error(`Multiple arguments with the same name: '${this.args[e].identifier}'`);
		}
		if (this.flowLevel !== k.Story) {
			let t = this.flowLevel === k.Knot ? tt.Knot : tt.SubFlowAndWeave;
			e.CheckForNamingCollisions(this, this.identifier, t);
		}
	}
}, en = class extends d {
	get runtimeContainer() {
		return this.runtimeObject;
	}
	constructor(e) {
		super(), this.dontFlatten = !1, this.TrimTrailingWhitespace = () => {
			for (let e = this.content.length - 1; e >= 0; --e) {
				let t = i(this.content[e], ut);
				if (t === null || (t.text = t.text.replace(/* @__PURE__ */ new RegExp(/[ \t]/g), ""), t.text.length !== 0)) break;
				this.content.splice(e, 1);
			}
		}, this.GenerateRuntimeObject = () => {
			let e = new w();
			if (this.content !== null) for (let t of this.content) {
				let n = t.runtimeObject;
				n && e.AddContent(n);
			}
			return this.dontFlatten && this.story.DontFlattenContainer(e), e;
		}, this.toString = () => `ContentList(${this.content.join(", ")})`, e && this.AddContent(e);
		var t = [...arguments].slice(1);
		t && this.AddContent(t);
	}
	get typeName() {
		return "ContentList";
	}
}, tn = class extends v {
	get containerForCount() {
		return this.pathForCount === null ? null : this.ResolvePath(this.pathForCount).container;
	}
	get pathStringForCount() {
		return this.pathForCount === null ? null : this.CompactPathString(this.pathForCount);
	}
	set pathStringForCount(e) {
		this.pathForCount = e === null ? null : new p(e);
	}
	constructor() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		super(), this.pathForCount = null, this.name = e;
	}
	toString() {
		return this.name == null ? "read_count(" + this.pathStringForCount + ")" : "var(" + this.name + ")";
	}
}, nn = class extends de {
	get name() {
		return this.path.join(".");
	}
	get path() {
		return this.pathIdentifiers.map(((e) => e.name)).filter(u);
	}
	get identifier() {
		return !this.pathIdentifiers || this.pathIdentifiers.length == 0 ? null : new gt(this.path.join("."));
	}
	get runtimeVarRef() {
		return this._runtimeVarRef;
	}
	constructor(e) {
		super(), this.pathIdentifiers = e, this._runtimeVarRef = null, this.isConstantReference = !1, this.isListItemReference = !1, this.GenerateIntoContainer = (e) => {
			let t = this.story.constants.get(this.name);
			if (t) return t.GenerateConstantIntoContainer(e), void (this.isConstantReference = !0);
			if (this._runtimeVarRef = new tn(this.name), this.path.length === 1 || this.path.length === 2) {
				let e = "", t = "";
				this.path.length === 1 ? e = this.path[0] : (t = this.path[0], e = this.path[1]), this.story.ResolveListItem(t, e, this) && (this.isListItemReference = !0);
			}
			e.AddContent(this._runtimeVarRef);
		}, this.toString = () => `{${this.path.join(".")}}`;
	}
	get typeName() {
		return "ref";
	}
	ResolveReferences(e) {
		if (super.ResolveReferences(e), this.isConstantReference || this.isListItemReference) return;
		let t = new pt(this.pathIdentifiers), n = t.ResolveFromContext(this);
		if (n) {
			if (!n.containerForCounting) throw Error();
			if (n.containerForCounting.visitsShouldBeCounted = !0, this._runtimeVarRef === null) return;
			this._runtimeVarRef.pathForCount = n.runtimePath, this._runtimeVarRef.name = null;
			let e = i(n, _t);
			e && e.isFunction && (this.parent instanceof hn || this.parent instanceof en || this.parent instanceof _t) && this.Warning(`'${e.identifier}' being used as read count rather than being called as function. Perhaps you intended to write ${e.identifier}()`);
		} else {
			if (this.path.length > 1) {
				let e = `Could not find target for read count: ${t}`;
				this.path.length <= 2 && (e += `, or couldn't find list item with the name ${this.path.join(",")}`), this.Error(e);
				return;
			}
			e.ResolveVariableWithName(this.name, this).found || this.Error(`Unresolved variable: ${this.name}`, this);
		}
	}
}, rn = class e extends de {
	get proxyDivert() {
		return this._proxyDivert;
	}
	get name() {
		return this._proxyDivert.target.firstComponent || "";
	}
	get args() {
		return this._proxyDivert.args;
	}
	get runtimeDivert() {
		return this._proxyDivert.runtimeDivert;
	}
	get isChoiceCount() {
		return this.name === "CHOICE_COUNT";
	}
	get isTurns() {
		return this.name === "TURNS";
	}
	get isTurnsSince() {
		return this.name === "TURNS_SINCE";
	}
	get isRandom() {
		return this.name === "RANDOM";
	}
	get isSeedRandom() {
		return this.name === "SEED_RANDOM";
	}
	get isListRange() {
		return this.name === "LIST_RANGE";
	}
	get isListRandom() {
		return this.name === "LIST_RANDOM";
	}
	get isReadCount() {
		return this.name === "READ_COUNT";
	}
	constructor(t, n) {
		super(), this._divertTargetToCount = null, this._variableReferenceToCount = null, this.shouldPopReturnedValue = !1, this.GenerateIntoContainer = (t) => {
			let n = this.story.ResolveList(this.name), r = !1;
			if (this.isChoiceCount) this.args.length > 0 && this.Error("The CHOICE_COUNT() function shouldn't take any arguments"), t.AddContent(T.ChoiceCount());
			else if (this.isTurns) this.args.length > 0 && this.Error("The TURNS() function shouldn't take any arguments"), t.AddContent(T.Turns());
			else if (this.isTurnsSince || this.isReadCount) {
				let e = i(this.args[0], on), n = i(this.args[0], nn);
				if (this.args.length !== 1 || e === null && n === null) return void this.Error(`The ${this.name}() function should take one argument: a divert target to the target knot, stitch, gather or choice you want to check. e.g. TURNS_SINCE(-> myKnot)`);
				e ? (this._divertTargetToCount = e, this.AddContent(this._divertTargetToCount), this._divertTargetToCount.GenerateIntoContainer(t)) : n && (this._variableReferenceToCount = n, this.AddContent(this._variableReferenceToCount), this._variableReferenceToCount.GenerateIntoContainer(t)), this.isTurnsSince ? t.AddContent(T.TurnsSince()) : t.AddContent(T.ReadCount());
			} else if (this.isRandom) {
				this.args.length !== 2 && this.Error("RANDOM should take 2 parameters: a minimum and a maximum integer");
				for (let e = 0; e < this.args.length; e += 1) {
					let n = i(this.args[e], pe);
					if (n && !n.isInt()) {
						let t = e === 0 ? "minimum" : "maximum";
						this.Error(`RANDOM's ${t} parameter should be an integer`);
					}
					this.args[e].GenerateIntoContainer(t);
				}
				t.AddContent(T.Random());
			} else if (this.isSeedRandom) {
				this.args.length !== 1 && this.Error("SEED_RANDOM should take 1 parameter - an integer seed");
				let e = i(this.args[0], pe);
				e && !e.isInt() && this.Error("SEED_RANDOM's parameter should be an integer seed"), this.args[0].GenerateIntoContainer(t), t.AddContent(T.SeedRandom());
			} else if (this.isListRange) {
				this.args.length !== 3 && this.Error("LIST_RANGE should take 3 parameters - a list, a min and a max");
				for (let e = 0; e < this.args.length; e += 1) this.args[e].GenerateIntoContainer(t);
				t.AddContent(T.ListRange());
			} else if (this.isListRandom) this.args.length !== 1 && this.Error("LIST_RANDOM should take 1 parameter - a list"), this.args[0].GenerateIntoContainer(t), t.AddContent(T.ListRandom());
			else if (E.CallExistsWithName(this.name)) {
				let n = E.CallWithName(this.name);
				if (n.numberOfParameters !== this.args.length) {
					let t = `${e.name} should take ${n.numberOfParameters} parameter`;
					n.numberOfParameters > 1 && (t += "s"), this.Error(t);
				}
				for (let e = 0; e < this.args.length; e += 1) this.args[e].GenerateIntoContainer(t);
				t.AddContent(E.CallWithName(this.name));
			} else if (n !== null) {
				if (this.args.length > 1 && this.Error("Can currently only construct a list from one integer (or an empty list from a given list definition)"), this.args.length === 1) t.AddContent(new S(this.name)), this.args[0].GenerateIntoContainer(t), t.AddContent(T.ListFromInt());
				else {
					let e = new ne();
					e.SetInitialOriginName(this.name), t.AddContent(new C(e));
				}
			} else t.AddContent(this._proxyDivert.runtimeObject), r = !0;
			r || this.content.splice(this.content.indexOf(this._proxyDivert), 1), this.shouldPopReturnedValue && t.AddContent(T.PopEvaluatedValue());
		}, this.toString = () => {
			let e = this.args.join(", ");
			return `${this.name}(${e})`;
		}, this._proxyDivert = new sn(new pt(t), n), this._proxyDivert.isFunctionCall = !0, this.AddContent(this._proxyDivert);
	}
	get typeName() {
		return "FunctionCall";
	}
	ResolveReferences(t) {
		if (super.ResolveReferences(t), !this.content.includes(this._proxyDivert) && this.args !== null) for (let e of this.args) e.ResolveReferences(t);
		if (this._divertTargetToCount) {
			let e = this._divertTargetToCount.divert, t = e.runtimeDivert.variableDivertName != null;
			if (t) return void this.Error(`When getting the TURNS_SINCE() of a variable target, remove the '->' - i.e. it should just be TURNS_SINCE(${e.runtimeDivert.variableDivertName})`);
			let n = e.targetContent;
			if (n === null) t || this.Error(`Failed to find target for TURNS_SINCE: '${e.target}'`);
			else {
				if (!n.containerForCounting) throw Error();
				n.containerForCounting.turnIndexShouldBeCounted = !0;
			}
		} else if (this._variableReferenceToCount) {
			let t = this._variableReferenceToCount.runtimeVarRef;
			if (!t) throw Error();
			t.pathForCount !== null && this.Error(`Should be '${e.name}'(-> '${this._variableReferenceToCount.name}). Usage without the '->' only makes sense for variable targets.`);
		}
	}
};
rn.IsBuiltIn = (e) => !!E.CallExistsWithName(e) || e === "CHOICE_COUNT" || e === "TURNS_SINCE" || e === "TURNS" || e === "RANDOM" || e === "SEED_RANDOM" || e === "LIST_VALUE" || e === "LIST_RANDOM" || e === "READ_COUNT";
var an = class extends de {
	get subExpressions() {
		return this.content;
	}
	constructor(e) {
		super(), this.GenerateIntoContainer = (e) => {
			let t = !0;
			for (let n of this.subExpressions) n.GenerateIntoContainer(e), t || e.AddContent(E.CallWithName("&&")), t = !1;
		}, this.AddContent(e);
	}
	get typeName() {
		return "MultipleConditionExpression";
	}
}, on = class e extends de {
	get runtimeDivert() {
		if (!this._runtimeDivert) throw Error();
		return this._runtimeDivert;
	}
	get runtimeDivertTargetValue() {
		if (!this._runtimeDivertTargetValue) throw Error();
		return this._runtimeDivertTargetValue;
	}
	constructor(t) {
		super(), this._runtimeDivert = null, this._runtimeDivertTargetValue = null, this.GenerateIntoContainer = (e) => {
			this.divert.GenerateRuntimeObject(), this._runtimeDivert = this.divert.runtimeDivert, this._runtimeDivertTargetValue = new ce(), e.AddContent(this.runtimeDivertTargetValue);
		}, this.Equals = (t) => {
			let n = i(t, e);
			return !n || !this.divert.target || !n.divert.target ? !1 : this.divert.target.dotSeparatedComponents === n.divert.target.dotSeparatedComponents;
		}, this.divert = this.AddContent(t);
	}
	get typeName() {
		return "DivertTarget";
	}
	ResolveReferences(t) {
		if (super.ResolveReferences(t), this.divert.isDone || this.divert.isEnd) return void this.Error("Can't use -> DONE or -> END as variable divert targets", this);
		let n = this;
		for (; n && n instanceof de;) {
			let t = !1, r = !1, i = n.parent;
			if (i instanceof he) {
				let n = i;
				n.opName !== "==" && n.opName !== "!=" ? t = !0 : (n.leftExpression instanceof e || n.leftExpression instanceof nn) && (n.rightExpression instanceof e || n.rightExpression instanceof nn) || (t = !0), r = !0;
			} else if (i instanceof rn) {
				let e = i;
				e.isTurnsSince || e.isReadCount || (t = !0), r = !0;
			} else (i instanceof de || i instanceof an || i instanceof rt && i.condition === n || i instanceof lt || i instanceof gn) && (t = !0, r = !0);
			if (t && this.Error(`Can't use a divert target like that. Did you intend to call '${this.divert.target}' as a function: likeThis(), or check the read count: likeThis, with no arrows?`, this), r) break;
			n = i;
		}
		if (this.runtimeDivert.hasVariableTarget) {
			if (!this.divert.target) throw Error();
			this.Error(`Since '${this.divert.target.dotSeparatedComponents}' is a variable, it shouldn't be preceded by '->' here.`);
		}
		this.runtimeDivert.targetPath && (this.runtimeDivertTargetValue.targetPath = this.runtimeDivert.targetPath);
		let r = this.divert.targetContent;
		if (r !== null) {
			let e = r.containerForCounting;
			if (e !== null) {
				let t = i(this.parent, rn);
				t && t.isTurnsSince || (e.visitsShouldBeCounted = !0), e.turnIndexShouldBeCounted = !0;
			}
			let t = i(r, _t);
			if (t != null && t.args !== null) for (let e of t.args) e.isByReference && this.Error(`Can't store a divert target to a knot or function that has by-reference arguments ('${t.identifier}' has 'ref ${e.identifier}').`);
		}
	}
}, sn = class extends d {
	get runtimeDivert() {
		if (!this._runtimeDivert) throw Error();
		return this._runtimeDivert;
	}
	set runtimeDivert(e) {
		this._runtimeDivert = e;
	}
	get isEnd() {
		return !!(this.target && this.target.dotSeparatedComponents === "END");
	}
	get isDone() {
		return !!(this.target && this.target.dotSeparatedComponents === "DONE");
	}
	constructor(e, t) {
		super(), this.args = [], this.target = null, this.targetContent = null, this._runtimeDivert = null, this.isFunctionCall = !1, this.isEmpty = !1, this.isTunnel = !1, this.isThread = !1, this.GenerateRuntimeObject = () => {
			if (this.isEnd) return T.End();
			if (this.isDone) return T.Done();
			this.runtimeDivert = new et(), this.ResolveTargetContent(), this.CheckArgumentValidity();
			let e = this.args !== null && this.args.length > 0;
			if (e || this.isFunctionCall || this.isTunnel || this.isThread) {
				let t = new w();
				if (e) {
					this.isFunctionCall || t.AddContent(T.EvalStart());
					let e = null;
					this.targetContent && (e = this.targetContent.args);
					for (let n = 0; n < this.args.length; ++n) {
						let r = this.args[n], a = null;
						if (e && n < e.length && (a = e[n]), a && a.isByReference) {
							let e = i(r, nn);
							if (!e) {
								this.Error(`Expected variable name to pass by reference to 'ref ${a.identifier}' but saw ${r}`);
								break;
							}
							let n = new pt(e.pathIdentifiers);
							if (n.ResolveFromContext(this)) {
								this.Error(`can't pass a read count by reference. '${n.dotSeparatedComponents}' is a knot/stitch/label, but '${this.target.dotSeparatedComponents}' requires the name of a VAR to be passed.`);
								break;
							}
							let o = new le(e.name);
							t.AddContent(o);
						} else r.GenerateIntoContainer(t);
					}
					this.isFunctionCall || t.AddContent(T.EvalEnd());
				}
				return this.isThread ? t.AddContent(T.StartThread()) : (this.isFunctionCall || this.isTunnel) && (this.runtimeDivert.pushesToStack = !0, this.runtimeDivert.stackPushType = this.isFunctionCall ? g.Function : g.Tunnel), t.AddContent(this.runtimeDivert), t;
			}
			return this.runtimeDivert;
		}, this.PathAsVariableName = () => this.target ? this.target.firstComponent : null, this.ResolveTargetContent = () => {
			if (!this.isEmpty && !this.isEnd && this.targetContent === null) {
				let e = this.PathAsVariableName();
				if (e !== null) {
					let t = i(ht(this), _t);
					if (t) {
						let n = t.ResolveVariableWithName(e, this);
						if (n.found) {
							if (n.isArgument && n.ownerFlow && n.ownerFlow.args) {
								let t = n.ownerFlow.args.find(((t) => t.identifier?.name == e));
								t && !t.isDivertTarget && this.Error(`Since '${t.identifier}' is used as a variable divert target (on ${this.debugMetadata}), it should be marked as: -> ${t.identifier}`, n.ownerFlow);
							}
							this.runtimeDivert.variableDivertName = e;
							return;
						}
					}
				}
				if (!this.target) throw Error();
				this.targetContent = this.target.ResolveFromContext(this);
			}
		}, this.CheckArgumentValidity = () => {
			if (this.isEmpty) return;
			let e = 0;
			if (this.args !== null && this.args.length > 0 && (e = this.args.length), this.targetContent === null) return;
			let t = i(this.targetContent, _t);
			if (!(e !== 0 || t !== null && t.hasParameters)) return;
			if (t === null && e > 0) return void this.Error("target needs to be a knot or stitch in order to pass arguments");
			if (t !== null && (t.args === null || !t.args && e > 0)) return void this.Error(`target (${t.name}) doesn't take parameters`);
			if (this.parent instanceof on) return void (e > 0 && this.Error("can't store arguments in a divert target variable"));
			let n = t.args.length;
			if (n !== e) {
				let r;
				r = e === 0 ? "but there weren't any passed to it" : e < n ? `but only got ${e}` : `but got ${e}`, this.Error(`to '${t.identifier}' requires ${n} arguments, ${r}`);
			} else {
				for (let e = 0; e < n; ++e) {
					let n = t.args[e], r = this.args[e];
					if (n.isDivertTarget) {
						let e = i(r, nn);
						if (r instanceof on || e !== null) {
							if (e) {
								let t = new pt(e.pathIdentifiers);
								t.ResolveFromContext(e) && this.Error(`Passing read count of '${t.dotSeparatedComponents}' instead of a divert target. You probably meant '${t}'`);
							}
						} else this.Error(`Target '${t.identifier}' expects a divert target for the parameter named -> ${n.identifier} but saw ${r}`, r);
					}
				}
				t !== null || this.Error("Can't call as a function or with arguments unless it's a knot or stitch");
			}
		}, this.CheckExternalArgumentValidity = (e) => {
			let t = this.target ? this.target.firstComponent : null, n = e.externals.get(t);
			if (!n) throw Error("external not found");
			let r = n.argumentNames.length, i = 0;
			this.args && (i = this.args.length), i !== r && this.Error(`incorrect number of arguments sent to external function '${t}'. Expected ${r} but got ${i}`);
		}, this.toString = () => {
			let e = "";
			return this.target === null ? "-> <empty divert>" : (e += this.target.toString(), this.isTunnel && (e += " ->"), this.isFunctionCall && (e += " ()"), e);
		}, e && (this.target = e), t && (this.args = t, this.AddContent(t));
	}
	get typeName() {
		return "Divert";
	}
	ResolveReferences(e) {
		if (this.isEmpty || this.isEnd || this.isDone) return;
		if (!this.runtimeDivert) throw Error();
		this.targetContent && (this.runtimeDivert.targetPath = this.targetContent.runtimePath), super.ResolveReferences(e);
		let t = i(this.targetContent, _t);
		t && (!t.isFunction && this.isFunctionCall ? super.Error(`${t.identifier} hasn't been marked as a function, but it's being called as one. Do you need to declare the knot as '== function ${t.identifier} =='?`) : !t.isFunction || this.isFunctionCall || this.parent instanceof on || super.Error(t.identifier + " can't be diverted to. It can only be called as a function since it's been marked as such: '" + t.identifier + "(...)'"));
		let n = this.targetContent !== null, r = !1, a = !1;
		if (!this.target) throw Error();
		if (this.target.numberOfComponents === 1) {
			if (!this.target.firstComponent) throw Error();
			if (r = rn.IsBuiltIn(this.target.firstComponent), a = e.IsExternal(this.target.firstComponent), r || a) return this.isFunctionCall || super.Error(`${this.target.firstComponent} must be called as a function: ~ ${this.target.firstComponent}()`), void (a && (this.runtimeDivert.isExternal = !0, this.args !== null && (this.runtimeDivert.externalArgs = this.args.length), this.runtimeDivert.pushesToStack = !1, this.runtimeDivert.targetPath = new p(this.target.firstComponent), this.CheckExternalArgumentValidity(e)));
		}
		this.runtimeDivert.variableDivertName ?? (n || r || a || this.Error(`target not found: '${this.target}'`));
	}
	Error(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, n = arguments.length > 2 && arguments[2] !== void 0 && arguments[2];
		t !== this && t ? super.Error(e, t) : this.isFunctionCall ? super.Error(`Function call ${e}`, t, n) : super.Error(`Divert ${e}`, t, n);
	}
}, cn = class {
	constructor(e, t) {
		this.divert = e, this.targetRuntimeObj = t;
	}
}, ln = class {
	constructor(e, t) {
		this.divert = e, this.targetContent = t;
	}
}, A;
{
	let e = A ||= {};
	e[e.Stopping = 1] = "Stopping", e[e.Cycle = 2] = "Cycle", e[e.Shuffle = 4] = "Shuffle", e[e.Once = 8] = "Once";
}
var un = class extends d {
	constructor(e, t) {
		super(), this.sequenceType = t, this._sequenceDivertsToResolve = [], this.GenerateRuntimeObject = () => {
			let e = new w();
			e.visitsShouldBeCounted = !0, e.countingAtStartOnly = !0, this._sequenceDivertsToResolve = [], e.AddContent(T.EvalStart()), e.AddContent(T.VisitIndex());
			let t = (this.sequenceType & A.Once) > 0, n = (this.sequenceType & A.Cycle) > 0, r = (this.sequenceType & A.Stopping) > 0, i = (this.sequenceType & A.Shuffle) > 0, a = this.sequenceElements.length;
			if (t && (a += 1), r || t ? (e.AddContent(new x(a - 1)), e.AddContent(E.CallWithName("MIN"))) : n && (e.AddContent(new x(this.sequenceElements.length)), e.AddContent(E.CallWithName("%"))), i) {
				let n = T.NoOp();
				if (t || r) {
					let t = r ? this.sequenceElements.length - 1 : this.sequenceElements.length;
					e.AddContent(T.Duplicate()), e.AddContent(new x(t)), e.AddContent(E.CallWithName("=="));
					let i = new et();
					i.isConditional = !0, e.AddContent(i), this.AddDivertToResolve(i, n);
				}
				let i = this.sequenceElements.length;
				r && --i, e.AddContent(new x(i)), e.AddContent(T.SequenceShuffleIndex()), (t || r) && e.AddContent(n);
			}
			e.AddContent(T.EvalEnd());
			let o = T.NoOp();
			for (let t = 0; t < a; t += 1) {
				e.AddContent(T.EvalStart()), e.AddContent(T.Duplicate()), e.AddContent(new x(t)), e.AddContent(E.CallWithName("==")), e.AddContent(T.EvalEnd());
				let n = new et(), r;
				n.isConditional = !0, e.AddContent(n), r = t < this.sequenceElements.length ? this.sequenceElements[t].runtimeObject : new w(), r.name = `s${t}`, r.InsertContent(T.PopEvaluatedValue(), 0);
				let i = new et();
				r.AddContent(i), e.AddToNamedContentOnly(r), this.AddDivertToResolve(n, r), this.AddDivertToResolve(i, o);
			}
			return e.AddContent(o), e;
		}, this.AddDivertToResolve = (e, t) => {
			this._sequenceDivertsToResolve.push(new ln(e, t));
		}, this.sequenceType = t, this.sequenceElements = [];
		for (let t of e) {
			let e = t.content, n = null;
			n = e === null || e.length === 0 ? t : new hn(e), this.sequenceElements.push(n), this.AddContent(n);
		}
	}
	get typeName() {
		return "Sequence";
	}
	ResolveReferences(e) {
		super.ResolveReferences(e);
		for (let e of this._sequenceDivertsToResolve) e.divert.targetPath = e.targetContent.path;
	}
}, dn = class extends d {
	constructor() {
		super(...arguments), this._overrideDivertTarget = null, this._divertAfter = null, this.GenerateRuntimeObject = () => {
			let e = new w();
			if (e.AddContent(T.EvalStart()), this.divertAfter) {
				let t = this.divertAfter.GenerateRuntimeObject(), n = t;
				if (n) {
					let t = this.divertAfter.args;
					if (t !== null && t.length > 0) {
						let t = -1, r = -1;
						for (let e = 0; e < n.content.length; e += 1) {
							let i = n.content[e];
							i && (t == -1 && i.commandType === T.CommandType.EvalStart ? t = e : i.commandType === T.CommandType.EvalEnd && (r = e));
						}
						for (let i = t + 1; i < r; i += 1) n.content[i].parent = null, e.AddContent(n.content[i]);
					}
				}
				let r = i(t, et);
				if (r != null && r.hasVariableTarget) {
					let t = new tn(r.variableDivertName);
					e.AddContent(t);
				} else this._overrideDivertTarget = new ce(), e.AddContent(this._overrideDivertTarget);
			} else e.AddContent(new fe());
			return e.AddContent(T.EvalEnd()), e.AddContent(T.PopTunnel()), e;
		}, this.toString = () => ` -> ${this._divertAfter}`;
	}
	get divertAfter() {
		return this._divertAfter;
	}
	set divertAfter(e) {
		this._divertAfter = e, this._divertAfter && this.AddContent(this._divertAfter);
	}
	get typeName() {
		return "TunnelOnwards";
	}
	ResolveReferences(e) {
		super.ResolveReferences(e), this.divertAfter && this.divertAfter.targetContent && (this._overrideDivertTarget.targetPath = this.divertAfter.targetContent.runtimePath);
	}
}, fn = class {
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
				let n = new y(this.name, e);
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
			result: new y(this.name, t),
			exists: !0
		};
		return {
			result: y.Null,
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
}, pn = class extends d {
	get typeName() {
		return "ListDefinition";
	}
	get runtimeListDefinition() {
		let e = /* @__PURE__ */ new Map();
		for (let t of this.itemDefinitions) e.has(t.name) ? this.Error(`List '${this.identifier}' contains duplicate items called '${t.name}'`) : e.set(t.name, t.seriesValue);
		return new fn(this.identifier?.name || "", e);
	}
	constructor(e) {
		super(), this.itemDefinitions = e, this.identifier = null, this.variableAssignment = null, this._elementsByName = null, this.ItemNamed = (e) => {
			if (this._elementsByName === null) {
				this._elementsByName = /* @__PURE__ */ new Map();
				for (let e of this.itemDefinitions) this._elementsByName.set(e.name, e);
			}
			return this._elementsByName.get(e) || null;
		}, this.GenerateRuntimeObject = () => {
			let e = new ne();
			for (let t of this.itemDefinitions) if (t.inInitialList) {
				let n = new y(this.identifier?.name || null, t.name || null);
				e.Add(n, t.seriesValue);
			}
			return e.SetInitialOriginName(this.identifier?.name || ""), new C(e);
		};
		let t = 1;
		for (let e of this.itemDefinitions) e.explicitValue !== null && (t = e.explicitValue), e.seriesValue = t, t += 1;
		this.AddContent(e);
	}
	ResolveReferences(e) {
		super.ResolveReferences(e), e.CheckForNamingCollisions(this, this.identifier, tt.List);
	}
}, mn = class extends d {
	get variableName() {
		return this.variableIdentifier.name;
	}
	get typeName() {
		return this.isNewTemporaryDeclaration ? "temp" : this.isGlobalDeclaration ? this.listDefinition === null ? "VAR" : "LIST" : "variable assignment";
	}
	get isDeclaration() {
		return this.isGlobalDeclaration || this.isNewTemporaryDeclaration;
	}
	constructor(e) {
		let { assignedExpression: t, isGlobalDeclaration: n, isTemporaryNewDeclaration: r, listDef: i, variableIdentifier: a } = e;
		super(), this._runtimeAssignment = null, this.expression = null, this.listDefinition = null, this.GenerateRuntimeObject = () => {
			let e = null;
			if (this.isGlobalDeclaration ? e = this.story : this.isNewTemporaryDeclaration && (e = ht(this)), e && e.AddNewVariableDeclaration(this), this.isGlobalDeclaration) return null;
			let t = new w();
			return this.expression ? t.AddContent(this.expression.runtimeObject) : this.listDefinition && t.AddContent(this.listDefinition.runtimeObject), this._runtimeAssignment = new nt(this.variableName, this.isNewTemporaryDeclaration), t.AddContent(this._runtimeAssignment), t;
		}, this.toString = () => `${this.isGlobalDeclaration ? "VAR" : this.isNewTemporaryDeclaration ? "~ temp" : ""} ${this.variableName}`, this.variableIdentifier = a, this.isGlobalDeclaration = !!n, this.isNewTemporaryDeclaration = !!r, i instanceof pn ? (this.listDefinition = this.AddContent(i), this.listDefinition.variableAssignment = this, this.isGlobalDeclaration = !0) : t && (this.expression = this.AddContent(t));
	}
	ResolveReferences(e) {
		if (super.ResolveReferences(e), this.isDeclaration && this.listDefinition === null && e.CheckForNamingCollisions(this, this.variableIdentifier, this.isGlobalDeclaration ? tt.Var : tt.Temp), this.isGlobalDeclaration) {
			let e = i(this.expression, nn);
			!e || e.isConstantReference || e.isListItemReference || this.Error("global variable assignments cannot refer to other variables, only literal values, constants and list items");
		}
		if (!this.isNewTemporaryDeclaration) {
			let t = e.ResolveVariableWithName(this.variableName, this);
			t.found || (this.variableName in this.story.constants ? this.Error(`Can't re-assign to a constant (do you need to use VAR when declaring '${this.variableName}'?)`, this) : this.Error(`Variable could not be found to assign to: '${this.variableName}'`, this)), this._runtimeAssignment && (this._runtimeAssignment.isGlobal = t.isGlobal);
		}
	}
}, hn = class e extends d {
	get rootContainer() {
		return this._rootContainer ||= this.GenerateRuntimeObject(), this._rootContainer;
	}
	get namedWeavePoints() {
		return this._namedWeavePoints;
	}
	get lastParsedSignificantObject() {
		if (this.content.length === 0) return null;
		let t = null;
		for (let e = this.content.length - 1; e >= 0; --e) {
			t = this.content[e];
			let n = i(t, ut);
			if ((!n || n.text !== "\n") && !this.IsGlobalDeclaration(t)) break;
		}
		let n = i(t, e);
		return n && (t = n.lastParsedSignificantObject), t;
	}
	constructor(t) {
		let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1;
		super(), this.previousWeavePoint = null, this.addContentToPreviousWeavePoint = !1, this.hasSeenChoiceInSection = !1, this.currentContainer = null, this._unnamedGatherCount = 0, this._choiceCount = 0, this._rootContainer = null, this._namedWeavePoints = /* @__PURE__ */ new Map(), this.looseEnds = [], this.gatherPointsToResolve = [], this.ResolveWeavePointNaming = () => {
			var e;
			let t = [...this.FindAll(ft)(((e) => e.name !== null && e.name !== void 0)), ...this.FindAll(rt)(((e) => e.name !== null && e.name !== void 0))];
			this._namedWeavePoints = /* @__PURE__ */ new Map();
			for (let n of t) {
				let t = this.namedWeavePoints.get(n.identifier?.name || "");
				if (t) {
					let e = t instanceof ft ? "gather" : "choice", r = t;
					this.Error(`A ${e} with the same label name '${n.name}' already exists in this context on line ${r.debugMetadata ? r.debugMetadata.startLineNumber : "NO DEBUG METADATA AVAILABLE"}`, n);
				}
				(e = n.identifier) != null && e.name && this.namedWeavePoints.set(n.identifier?.name, n);
			}
		}, this.ConstructWeaveHierarchyFromIndentation = () => {
			let t = 0;
			for (; t < this.content.length;) {
				let n = this.content[t];
				if (n instanceof rt || n instanceof ft) {
					let r = n.indentationDepth - 1;
					if (r > this.baseIndentIndex) {
						let n = t;
						for (; t < this.content.length;) {
							let e = i(this.content[t], rt) || i(this.content[t], ft);
							if (e !== null && e.indentationDepth - 1 <= this.baseIndentIndex) break;
							t += 1;
						}
						let a = t - n, o = this.content.slice(n, n + a);
						this.content.splice(n, a);
						let s = new e(o, r);
						this.InsertContent(n, s), t = n;
					}
				}
				t += 1;
			}
		}, this.DetermineBaseIndentationFromContent = (e) => {
			for (let t of e) if (t instanceof rt || t instanceof ft) return t.indentationDepth - 1;
			return 0;
		}, this.GenerateRuntimeObject = () => {
			this._rootContainer = new w(), this.currentContainer = this._rootContainer, this.looseEnds = [], this.gatherPointsToResolve = [];
			for (let t of this.content) if (t instanceof rt || t instanceof ft) this.AddRuntimeForWeavePoint(t);
			else if (t instanceof e) {
				let e = t;
				this.AddRuntimeForNestedWeave(e), this.gatherPointsToResolve.splice(0, 0, ...e.gatherPointsToResolve);
			} else this.AddGeneralRuntimeContent(t.runtimeObject);
			return this.PassLooseEndsToAncestors(), this._rootContainer;
		}, this.AddRuntimeForGather = (e) => {
			let t = !this.hasSeenChoiceInSection;
			this.hasSeenChoiceInSection = !1;
			let n = e.runtimeContainer;
			if (e.name || (n.name = `g-${this._unnamedGatherCount}`, this._unnamedGatherCount += 1), t) {
				if (!this.currentContainer) throw Error();
				this.currentContainer.AddContent(n);
			} else this.rootContainer.AddToNamedContentOnly(n);
			for (let t of this.looseEnds) {
				let r = t;
				if (r instanceof ft && r.indentationDepth == e.indentationDepth) continue;
				let i = null;
				if (r instanceof sn) i = r.runtimeObject;
				else {
					i = new et();
					let e = r;
					if (!e.runtimeContainer) throw Error();
					e.runtimeContainer.AddContent(i);
				}
				this.gatherPointsToResolve.push(new cn(i, n));
			}
			this.looseEnds = [], this.currentContainer = n;
		}, this.AddRuntimeForWeavePoint = (e) => {
			if (e instanceof ft) this.AddRuntimeForGather(e);
			else if (e instanceof rt) {
				if (!this.currentContainer) throw Error();
				this.previousWeavePoint instanceof ft && this.looseEnds.splice(this.looseEnds.indexOf(this.previousWeavePoint), 1);
				let t = e;
				if (this.currentContainer.AddContent(t.runtimeObject), !t.innerContentContainer) throw Error();
				t.innerContentContainer.name = `c-${this._choiceCount}`, this.currentContainer.AddToNamedContentOnly(t.innerContentContainer), this._choiceCount += 1, this.hasSeenChoiceInSection = !0;
			}
			this.addContentToPreviousWeavePoint = !1, this.WeavePointHasLooseEnd(e) && (this.looseEnds.push(e), i(e, rt) && (this.addContentToPreviousWeavePoint = !0)), this.previousWeavePoint = e;
		}, this.AddRuntimeForNestedWeave = (e) => {
			this.AddGeneralRuntimeContent(e.rootContainer), this.previousWeavePoint !== null && (this.looseEnds.splice(this.looseEnds.indexOf(this.previousWeavePoint), 1), this.addContentToPreviousWeavePoint = !1);
		}, this.AddGeneralRuntimeContent = (e) => {
			if (e !== null) {
				if (this.addContentToPreviousWeavePoint) {
					if (!this.previousWeavePoint || !this.previousWeavePoint.runtimeContainer) throw Error();
					this.previousWeavePoint.runtimeContainer.AddContent(e);
				} else {
					if (!this.currentContainer) throw Error();
					this.currentContainer.AddContent(e);
				}
			}
		}, this.PassLooseEndsToAncestors = () => {
			if (this.looseEnds.length === 0) return;
			let t = null, n = null, r = !1;
			for (let a = this.parent; a !== null; a = a.parent) {
				let o = i(a, e);
				o && (r || t !== null || (t = o), r && n === null && (n = o)), (a instanceof un || a instanceof lt) && (r = !0);
			}
			if (t !== null || n !== null) for (let e = this.looseEnds.length - 1; e >= 0; --e) {
				let i = this.looseEnds[e], a = !1;
				if (r) {
					if (i instanceof rt && t !== null) t.ReceiveLooseEnd(i), a = !0;
					else if (!(i instanceof rt)) {
						let e = t || n;
						e !== null && (e.ReceiveLooseEnd(i), a = !0);
					}
				} else t != null && t.hasOwnProperty("ReceiveLooseEnd") && t.ReceiveLooseEnd(i), a = !0;
				a && this.looseEnds.splice(e, 1);
			}
		}, this.ReceiveLooseEnd = (e) => {
			this.looseEnds.push(e);
		}, this.WeavePointNamed = (e) => this.namedWeavePoints && this.namedWeavePoints.get(e) || null, this.IsGlobalDeclaration = (e) => {
			let t = i(e, mn);
			return t && t.isGlobalDeclaration && t.isDeclaration ? !0 : !!i(e, dt);
		}, this.ContentThatFollowsWeavePoint = (t) => {
			let n = [], r = t;
			if (r.content !== null) for (let e of r.content) this.IsGlobalDeclaration(e) || n.push(e);
			let a = i(r.parent, e);
			if (a === null) throw Error("Expected weave point parent to be weave?");
			for (let t = a.content.indexOf(r) + 1; t < a.content.length; t += 1) {
				let r = a.content[t];
				if (!this.IsGlobalDeclaration(r)) {
					if (r instanceof rt || r instanceof ft || r instanceof e) break;
					n.push(r);
				}
			}
			return n;
		}, this.ValidateTermination = (e) => {
			if (!(this.lastParsedSignificantObject instanceof f)) {
				if (this.looseEnds !== null && this.looseEnds.length > 0) for (let t of this.looseEnds) {
					let n = this.ContentThatFollowsWeavePoint(t);
					this.ValidateFlowOfObjectsTerminates(n, t, e);
				}
				else {
					for (let e of this.content) if (e instanceof rt || e instanceof sn) return;
					this.ValidateFlowOfObjectsTerminates(this.content, this, e);
				}
			}
		}, this.BadNestedTerminationHandler = (e) => {
			let t = null;
			for (let n = e.parent; n !== null; n = n.parent) if (n instanceof un || n instanceof lt) {
				t = i(n, lt);
				break;
			}
			let n = "Choices nested in conditionals or sequences need to explicitly divert afterwards.";
			t !== null && t.FindAll(rt)().length === 1 && (n = `Choices with conditions should be written: '* {condition} choice'. Otherwise, ${n.toLowerCase()}`), this.Error(n, e);
		}, this.ValidateFlowOfObjectsTerminates = (e, t, n) => {
			let r = !1, i = t;
			for (let t of e) {
				if (t.Find(sn)(((e) => !(e.isThread || e.isTunnel || e.isFunctionCall || e.parent instanceof on))) !== null && (r = !0), t.Find(dn)() != null) {
					r = !0;
					break;
				}
				i = t;
			}
			if (!r) {
				if (i instanceof f) return;
				n(i);
			}
		}, this.WeavePointHasLooseEnd = (e) => {
			if (e.content === null) return !0;
			for (let t = e.content.length - 1; t >= 0; --t) {
				let n = i(e.content[t], sn);
				if (n && !(n.isThread || n.isTunnel || n.isFunctionCall)) return !1;
			}
			return !0;
		}, this.CheckForWeavePointNamingCollisions = () => {
			if (!this.namedWeavePoints) return;
			let e = [];
			for (let t of this.ancestry) {
				let n = i(t, _t);
				if (!n) break;
				e.push(n);
			}
			for (let [t, n] of this.namedWeavePoints) for (let r of e) {
				let e = r.ContentWithNameAtLevel(t);
				if (e && e !== n) {
					let r = `${n.GetType()} '${t}' has the same label name as a ${e.GetType()} (on ${e.debugMetadata})`;
					this.Error(r, n);
				}
			}
		}, this.baseIndentIndex = n == -1 ? this.DetermineBaseIndentationFromContent(t) : n, this.AddContent(t), this.ConstructWeaveHierarchyFromIndentation();
	}
	get typeName() {
		return "Weave";
	}
	ResolveReferences(e) {
		if (super.ResolveReferences(e), this.looseEnds !== null && this.looseEnds.length > 0) {
			let e = !1;
			for (let t = this.parent; t !== null; t = t.parent) if (t instanceof un || t instanceof lt) {
				e = !0;
				break;
			}
			e && this.ValidateTermination(this.BadNestedTerminationHandler);
		}
		for (let e of this.gatherPointsToResolve) e.divert.targetPath = e.targetRuntimeObj.path;
		this.CheckForWeavePointNamingCollisions();
	}
}, gn = class extends d {
	get ownExpression() {
		return this._ownExpression;
	}
	set ownExpression(e) {
		this._ownExpression = e, this._ownExpression && this.AddContent(this._ownExpression);
	}
	constructor(e) {
		super(), this._contentContainer = null, this._conditionalDivert = null, this._ownExpression = null, this._innerWeave = null, this.isTrueBranch = !1, this.matchingEquality = !1, this.isElse = !1, this.isInline = !1, this.returnDivert = null, this.GenerateRuntimeObject = () => {
			if (this._innerWeave) for (let e of this._innerWeave.content) {
				let t = i(e, ut);
				t && t.text.startsWith("else:") && this.Warning("Saw the text 'else:' which is being treated as content. Did you mean '- else:'?", t);
			}
			let e = new w(), t = this.matchingEquality && !this.isElse;
			if (t && e.AddContent(T.Duplicate()), this._conditionalDivert = new et(), this._conditionalDivert.isConditional = !this.isElse, !this.isTrueBranch && !this.isElse) {
				let t = this.ownExpression !== null;
				t && e.AddContent(T.EvalStart()), this.ownExpression && this.ownExpression.GenerateIntoContainer(e), this.matchingEquality && e.AddContent(E.CallWithName("==")), t && e.AddContent(T.EvalEnd());
			}
			return e.AddContent(this._conditionalDivert), this._contentContainer = this.GenerateRuntimeForContent(), this._contentContainer.name = "b", this.isInline || this._contentContainer.InsertContent(new S("\n"), 0), (t || this.isElse && this.matchingEquality) && this._contentContainer.InsertContent(T.PopEvaluatedValue(), 0), e.AddToNamedContentOnly(this._contentContainer), this.returnDivert = new et(), this._contentContainer.AddContent(this.returnDivert), e;
		}, this.GenerateRuntimeForContent = () => this._innerWeave === null ? new w() : this._innerWeave.rootContainer, e && (this._innerWeave = new hn(e), this.AddContent(this._innerWeave));
	}
	get typeName() {
		return "ConditionalSingleBranch";
	}
	ResolveReferences(e) {
		if (!this._conditionalDivert || !this._contentContainer) throw Error();
		this._conditionalDivert.targetPath = this._contentContainer.path, super.ResolveReferences(e);
	}
}, _n;
{
	let e = _n ||= {};
	e[e.ParsingString = 1] = "ParsingString", e[e.TagActive = 2] = "TagActive";
}
var er = class e {
	constructor() {
		this.startLineNumber = 0, this.endLineNumber = 0, this.startCharacterNumber = 0, this.endCharacterNumber = 0, this.fileName = null, this.sourceName = null;
	}
	Merge(t) {
		let n = new e();
		return n.fileName = this.fileName, n.sourceName = this.sourceName, this.startLineNumber < t.startLineNumber ? (n.startLineNumber = this.startLineNumber, n.startCharacterNumber = this.startCharacterNumber) : this.startLineNumber > t.startLineNumber ? (n.startLineNumber = t.startLineNumber, n.startCharacterNumber = t.startCharacterNumber) : (n.startLineNumber = this.startLineNumber, n.startCharacterNumber = Math.min(this.startCharacterNumber, t.startCharacterNumber)), this.endLineNumber > t.endLineNumber ? (n.endLineNumber = this.endLineNumber, n.endCharacterNumber = this.endCharacterNumber) : this.endLineNumber < t.endLineNumber ? (n.endLineNumber = t.endLineNumber, n.endCharacterNumber = t.endCharacterNumber) : (n.endLineNumber = this.endLineNumber, n.endCharacterNumber = Math.max(this.endCharacterNumber, t.endCharacterNumber)), n;
	}
	toString() {
		return this.fileName === null ? "line " + this.startLineNumber : `line ${this.startLineNumber} of ${this.fileName}"`;
	}
}, tr = class extends d {
	get name() {
		return this.identifier?.name || null;
	}
	constructor(e, t) {
		super(), this.identifier = e, this.argumentNames = t, this.GenerateRuntimeObject = () => (this.story.AddExternal(this), null);
	}
	get typeName() {
		return "EXTERNAL";
	}
	toString() {
		return `EXTERNAL ${this.identifier?.name}`;
	}
}, nr = class {
	constructor(e, t, n) {
		this.name = e, this.args = t, this.isFunction = n;
	}
}, rr = class extends d {
	constructor(e) {
		super(), this._objToWrap = e, this.GenerateRuntimeObject = () => this._objToWrap;
	}
}, ir = class extends rr {
	constructor(e) {
		super(e);
	}
	get typeName() {
		return "Glue";
	}
}, ar = class extends v {
	toString() {
		return "Glue";
	}
}, or = class extends de {
	constructor(e, t, n) {
		super(), this.varIdentifier = e, this._runtimeAssignment = null, this.expression = null, this.GenerateIntoContainer = (e) => {
			e.AddContent(new tn(this.varIdentifier?.name || null)), this.expression ? this.expression.GenerateIntoContainer(e) : e.AddContent(new x(1)), e.AddContent(E.CallWithName(this.isInc ? "+" : "-")), this._runtimeAssignment = new nt(this.varIdentifier?.name || null, !1), e.AddContent(this._runtimeAssignment);
		}, this.toString = () => this.expression ? `${this.varIdentifier?.name}${this.isInc ? " += " : " -= "}${this.expression}` : `${this.varIdentifier?.name}` + (this.isInc ? "++" : "--"), t instanceof de ? (this.expression = t, this.AddContent(this.expression), this.isInc = !!n) : this.isInc = t;
	}
	get typeName() {
		return "IncDecExpression";
	}
	ResolveReferences(e) {
		super.ResolveReferences(e);
		let t = e.ResolveVariableWithName(this.varIdentifier?.name || "", this);
		if (t.found || this.Error(`variable for ${this.incrementDecrementWord} could not be found: '${this.varIdentifier}' after searching: {this.descriptionOfScope}`), !this._runtimeAssignment) throw Error();
		this._runtimeAssignment.isGlobal = t.isGlobal, this.parent instanceof hn || this.parent instanceof _t || this.parent instanceof en || this.Error(`Can't use ${this.incrementDecrementWord} as sub-expression`);
	}
	get incrementDecrementWord() {
		return this.isInc ? "increment" : "decrement";
	}
}, sr = class extends d {
	constructor(e) {
		super(), this.includedStory = e, this.GenerateRuntimeObject = () => null;
	}
	get typeName() {
		return "IncludedFile";
	}
}, cr = class {
	constructor(e, t, n) {
		this.type = e, this.precedence = t, this.requireWhitespace = n, this.toString = () => this.type;
	}
}, lr = class extends _t {
	get flowLevel() {
		return k.Knot;
	}
	constructor(e, t, n, r) {
		super(e, t, n, r);
	}
	get typeName() {
		return this.isFunction ? "Function" : "Knot";
	}
	ResolveReferences(e) {
		super.ResolveReferences(e);
		let t = this.story;
		for (let e in this.subFlowsByName) {
			let n = t.ContentWithNameAtLevel(e, k.Knot, !1);
			if (n) {
				let t = this.subFlowsByName.get(e), r = `Stitch '${t ? t.name : "NO STITCH FOUND"}' has the same name as a knot (on ${n.debugMetadata})`;
				this.Error(r, t);
			}
		}
	}
}, ur = class extends de {
	constructor(e) {
		super(), this.itemIdentifierList = e, this.GenerateIntoContainer = (e) => {
			let t = new ne();
			if (this.itemIdentifierList != null) for (let e of this.itemIdentifierList) {
				let n = (e?.name)?.split(".") || [], r = null, i = "";
				n.length > 1 ? (r = n[0], i = n[1]) : i = n[0];
				let a = this.story.ResolveListItem(r, i, this);
				if (a === null) r === null ? this.Error(`Could not find list definition that contains item '${e}'`) : this.Error(`Could not find list item ${e}`);
				else {
					if (a.parent == null) return void this.Error(`Could not find list definition for item ${e}`);
					r ||= a.parent.identifier?.name || null;
					let n = new y(r, a.name || null);
					t.has(n.serialized()) ? this.Warning(`Duplicate of item '${e}' in list.`) : t.Add(n, a.seriesValue);
				}
			}
			e.AddContent(new C(t));
		};
	}
	get typeName() {
		return "List";
	}
}, dr = class extends d {
	get fullName() {
		let e = this.parent;
		if (e === null) throw Error("Can't get full name without a parent list.");
		return `${e.identifier?.name}.${this.name}`;
	}
	get typeName() {
		return "ListElement";
	}
	get name() {
		return this.indentifier?.name || null;
	}
	constructor(e, t) {
		let n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : null;
		super(), this.indentifier = e, this.inInitialList = t, this.explicitValue = n, this.seriesValue = 0, this.parent = null, this.GenerateRuntimeObject = () => {
			throw Error("Not implemented.");
		}, this.toString = () => this.fullName, this.parent = this.parent;
	}
	ResolveReferences(e) {
		super.ResolveReferences(e), e.CheckForNamingCollisions(this, this.indentifier, tt.ListItem);
	}
}, fr;
{
	let e = fr ||= {};
	e[e.InnerBlock = 0] = "InnerBlock", e[e.Stitch = 1] = "Stitch", e[e.Knot = 2] = "Knot", e[e.Top = 3] = "Top";
}
var pr = class extends _t {
	get flowLevel() {
		return k.Stitch;
	}
	constructor(e, t, n, r) {
		super(e, t, n, r), this.baseToString = this.toString, this.toString = () => `${this.parent === null ? "" : this.parent + " > "}${this.baseToString()}`;
	}
	get typeName() {
		return "Stitch";
	}
}, mr = class extends v {
	constructor(e) {
		super(), this.text = e.toString() || "";
	}
	toString() {
		return "# " + this.text;
	}
}, hr = class e extends v {
	constructor() {
		super(...arguments), this.text = "", this.index = 0, this.threadAtGeneration = null, this.sourcePath = "", this.targetPath = null, this.isInvisibleDefault = !1, this.tags = null, this.originalThreadIndex = 0;
	}
	get pathStringOnChoice() {
		return this.targetPath === null ? _("Choice.targetPath") : this.targetPath.toString();
	}
	set pathStringOnChoice(e) {
		this.targetPath = new p(e);
	}
	Clone() {
		let t = new e();
		return t.text = this.text, t.sourcePath = this.sourcePath, t.index = this.index, t.targetPath = this.targetPath, t.originalThreadIndex = this.originalThreadIndex, t.isInvisibleDefault = this.isInvisibleDefault, this.threadAtGeneration !== null && (t.threadAtGeneration = this.threadAtGeneration.Copy()), t;
	}
}, gr = class {
	constructor(e) {
		this._lists = /* @__PURE__ */ new Map(), this._allUnambiguousListValueCache = /* @__PURE__ */ new Map();
		for (let t of e) {
			this._lists.set(t.name, t);
			for (let [e, n] of t.items) {
				let t = y.fromSerializedKey(e), r = new C(t, n);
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
		if (e === null) return _("name");
		let t = this._allUnambiguousListValueCache.get(e);
		return t === void 0 ? null : t;
	}
}, _r = class e {
	static JArrayToRuntimeObjList(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1], n = e.length;
		t && n--;
		let r = [];
		for (let t = 0; t < n; t++) {
			let n = e[t], i = this.JTokenToRuntimeObject(n);
			if (i === null) return _("runtimeObj");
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
		let r = i(n, w);
		if (r) return void this.WriteRuntimeContainer(t, r);
		let a = i(n, et);
		if (a) {
			let e, n = "->";
			a.isExternal ? n = "x()" : a.pushesToStack && (a.stackPushType == g.Function ? n = "f()" : a.stackPushType == g.Tunnel && (n = "->t->")), e = a.hasVariableTarget ? a.variableDivertName : a.targetPathString, t.WriteObjectStart(), t.WriteProperty(n, e), a.hasVariableTarget && t.WriteProperty("var", !0), a.isConditional && t.WriteProperty("c", !0), a.externalArgs > 0 && t.WriteIntProperty("exArgs", a.externalArgs), t.WriteObjectEnd();
			return;
		}
		let o = i(n, _e);
		if (o) return t.WriteObjectStart(), t.WriteProperty("*", o.pathStringOnChoice), t.WriteIntProperty("flg", o.flags), void t.WriteObjectEnd();
		let s = i(n, oe);
		if (s) return void t.WriteBool(s.value);
		let c = i(n, x);
		if (c) return void t.WriteInt(c.value);
		let l = i(n, se);
		if (l) return void t.WriteFloat(l.value);
		let u = i(n, S);
		if (u) return void (u.isNewline ? t.Write("\n", !1) : (t.WriteStringStart(), t.WriteStringInner("^"), t.WriteStringInner(u.value), t.WriteStringEnd()));
		let d = i(n, C);
		if (d) return void this.WriteInkList(t, d);
		let f = i(n, ce);
		if (f) return t.WriteObjectStart(), f.value === null ? _("divTargetVal.value") : (t.WriteProperty("^->", f.value.componentsString), void t.WriteObjectEnd());
		let p = i(n, le);
		if (p) return t.WriteObjectStart(), t.WriteProperty("^var", p.value), t.WriteIntProperty("ci", p.contextIndex), void t.WriteObjectEnd();
		if (i(n, ar)) return void t.Write("<>");
		let m = i(n, T);
		if (m) return void t.Write(e._controlCommandNames[m.commandType]);
		let h = i(n, E);
		if (h) {
			let e = h.name;
			e == "^" && (e = "L^"), t.Write(e);
			return;
		}
		let ee = i(n, tn);
		if (ee) {
			t.WriteObjectStart();
			let e = ee.pathStringForCount;
			e == null ? t.WriteProperty("VAR?", ee.name) : t.WriteProperty("CNT?", e), t.WriteObjectEnd();
			return;
		}
		let v = i(n, nt);
		if (v) {
			t.WriteObjectStart();
			let e = v.isGlobal ? "VAR=" : "temp=";
			t.WriteProperty(e, v.variableName), v.isNewDeclaration || t.WriteProperty("re", !0), t.WriteObjectEnd();
			return;
		}
		if (i(n, fe)) return void t.Write("void");
		let te = i(n, mr);
		if (te) return t.WriteObjectStart(), t.WriteProperty("#", te.text), void t.WriteObjectEnd();
		let y = i(n, hr);
		if (!y) throw Error("Failed to convert runtime object to Json token: " + n);
		this.WriteChoice(t, y);
	}
	static JObjectToDictionaryRuntimeObjs(e) {
		let t = /* @__PURE__ */ new Map();
		for (let n in e) if (e.hasOwnProperty(n)) {
			let r = this.JTokenToRuntimeObject(e[n]);
			if (r === null) return _("inkObject");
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
		if (typeof t == "number" && !isNaN(t) || typeof t == "boolean") return b.Create(t);
		if (typeof t == "string") {
			let n = t.toString(), r = /^([0-9]+.[0-9]+f)$/.exec(n);
			if (r) return new se(parseFloat(r[0]));
			let i = n[0];
			if (i == "^") return new S(n.substring(1));
			if (i == "\n" && n.length == 1) return new S("\n");
			if (n == "<>") return new ar();
			for (let t = 0; t < e._controlCommandNames.length; ++t) if (n == e._controlCommandNames[t]) return new T(t);
			if (n == "L^" && (n = "^"), E.CallExistsWithName(n)) return E.CallWithName(n);
			if (n == "->->") return T.PopTunnel();
			if (n == "~ret") return T.PopFunction();
			if (n == "void") return new fe();
		}
		if (typeof t == "object" && !Array.isArray(t)) {
			let e, n = t;
			if (n["^->"]) return e = n["^->"], new ce(new p(e.toString()));
			if (n["^var"]) {
				e = n["^var"];
				let t = new le(e.toString());
				return "ci" in n && (e = n.ci, t.contextIndex = parseInt(e)), t;
			}
			let r = !1, i = !1, a = g.Function, o = !1;
			if ((e = n["->"]) ? r = !0 : (e = n["f()"]) ? (r = !0, i = !0, a = g.Function) : (e = n["->t->"]) ? (r = !0, i = !0, a = g.Tunnel) : (e = n["x()"]) && (r = !0, o = !0, i = !1, a = g.Function), r) {
				let t = new et();
				t.pushesToStack = i, t.stackPushType = a, t.isExternal = o;
				let r = e.toString();
				return (e = n.var) ? t.variableDivertName = r : t.targetPathString = r, t.isConditional = !!n.c, o && (e = n.exArgs) && (t.externalArgs = parseInt(e)), t;
			}
			if (e = n["*"]) {
				let t = new _e();
				return t.pathStringOnChoice = e.toString(), (e = n.flg) && (t.flags = parseInt(e)), t;
			}
			if (e = n["VAR?"]) return new tn(e.toString());
			if (e = n["CNT?"]) {
				let t = new tn();
				return t.pathStringForCount = e.toString(), t;
			}
			let s = !1, c = !1;
			if ((e = n["VAR="]) ? (s = !0, c = !0) : (e = n["temp="]) && (s = !0, c = !1), s) {
				let t = new nt(e.toString(), !n.re);
				return t.isGlobal = c, t;
			}
			if (n["#"] !== void 0) return e = n["#"], new mr(e.toString());
			if (e = n.list) {
				let t = e, r = new ne();
				if (e = n.origins) {
					let t = e;
					r.SetInitialOriginNames(t);
				}
				for (let e in t) if (t.hasOwnProperty(e)) {
					let n = t[e], i = new y(e), a = parseInt(n);
					r.Add(i, a);
				}
				return new C(r);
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
		if (e.WriteArrayStart(), t === null) return _("container");
		for (let n of t.content) this.WriteRuntimeObject(e, n);
		let r = t.namedOnlyContent, a = t.countFlags, o = t.name != null && !n, s = r != null || a > 0 || o;
		if (s && e.WriteObjectStart(), r != null) for (let [t, n] of r) {
			let r = t, a = i(n, w);
			e.WritePropertyStart(r), this.WriteRuntimeContainer(e, a, !0), e.WritePropertyEnd();
		}
		a > 0 && e.WriteIntProperty("#f", a), o && e.WriteProperty("#n", t.name), s ? e.WriteObjectEnd() : e.WriteNull(), e.WriteArrayEnd();
	}
	static JArrayToContainer(e) {
		let t = new w();
		t.content = this.JArrayToRuntimeObjList(e, !0);
		let n = e[e.length - 1];
		if (n != null) {
			let e = /* @__PURE__ */ new Map();
			for (let r in n) if (r == "#f") t.countFlags = parseInt(n[r]);
			else if (r == "#n") t.name = n[r].toString();
			else {
				let t = this.JTokenToRuntimeObject(n[r]), a = i(t, w);
				a && (a.name = r), e.set(r, t);
			}
			t.namedOnlyContent = e;
		}
		return t;
	}
	static JObjectToChoice(e) {
		let t = new hr();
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
		if (n === null) return _("rawList");
		e.WriteObjectStart(), e.WritePropertyStart("list"), e.WriteObjectStart();
		for (let [t, r] of n) {
			let n = y.fromSerializedKey(t), i = r;
			if (n.itemName === null) return _("item.itemName");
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
				let n = y.fromSerializedKey(t);
				if (n.itemName === null) return _("item.itemName");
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
			let o = new fn(r, a);
			n.push(o);
		}
		return new gr(n);
	}
};
_r._controlCommandNames = (() => {
	let e = [];
	e[T.CommandType.EvalStart] = "ev", e[T.CommandType.EvalOutput] = "out", e[T.CommandType.EvalEnd] = "/ev", e[T.CommandType.Duplicate] = "du", e[T.CommandType.PopEvaluatedValue] = "pop", e[T.CommandType.PopFunction] = "~ret", e[T.CommandType.PopTunnel] = "->->", e[T.CommandType.BeginString] = "str", e[T.CommandType.EndString] = "/str", e[T.CommandType.NoOp] = "nop", e[T.CommandType.ChoiceCount] = "choiceCnt", e[T.CommandType.Turns] = "turn", e[T.CommandType.TurnsSince] = "turns", e[T.CommandType.ReadCount] = "readc", e[T.CommandType.Random] = "rnd", e[T.CommandType.SeedRandom] = "srnd", e[T.CommandType.VisitIndex] = "visit", e[T.CommandType.SequenceShuffleIndex] = "seq", e[T.CommandType.StartThread] = "thread", e[T.CommandType.Done] = "done", e[T.CommandType.End] = "end", e[T.CommandType.ListFromInt] = "listInt", e[T.CommandType.ListRange] = "range", e[T.CommandType.ListRandom] = "lrnd", e[T.CommandType.BeginTag] = "#", e[T.CommandType.EndTag] = "/#";
	for (let t = 0; t < T.CommandType.TOTAL_VALUES; ++t) if (e[t] == null) throw Error("Control command not accounted for in serialisation");
	return e;
})();
var ei = class e {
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
		m.Assert(this._threads.length == 1, "Shouldn't be directly setting the current thread when we have a stack of them"), this._threads.length = 0, this._threads.push(e);
	}
	get canPop() {
		return this.callStack.length > 1;
	}
	constructor() {
		if (this._threadCounter = 0, this._startOfRoot = O.Null, arguments[0] instanceof li) {
			let e = arguments[0];
			this._startOfRoot = O.StartOf(e.rootContentContainer), this.Reset();
		} else {
			let e = arguments[0];
			this._threads = [];
			for (let t of e._threads) this._threads.push(t.Copy());
			this._threadCounter = e._threadCounter, this._startOfRoot = e._startOfRoot.copy();
		}
	}
	Reset() {
		this._threads = [], this._threads.push(new e.Thread()), this._threads[0].callstack.push(new e.Element(g.Tunnel, this._startOfRoot));
	}
	SetJsonToken(t, n) {
		this._threads.length = 0;
		let r = t.threads;
		for (let t of r) {
			let r = t, i = new e.Thread(r, n);
			this._threads.push(i);
		}
		this._threadCounter = parseInt(t.threadCounter), this._startOfRoot = O.StartOf(n.rootContentContainer);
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
		return this.currentElement.type == g.FunctionEvaluationFromGame;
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
		let n = ie(this.callStack[t - 1].temporaryVariables, e, null);
		return n.exists ? n.result : null;
	}
	SetTemporaryVariable(e, t, n) {
		let r = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : -1;
		r == -1 && (r = this.currentElementIndex + 1);
		let i = this.callStack[r - 1];
		if (!n && !i.temporaryVariables.get(e)) throw Error("Could not find temporary variable to set: " + e);
		let a = ie(i.temporaryVariables, e, null);
		a.exists && C.RetainListOriginsForAssignment(a.result, t), i.temporaryVariables.set(e, t);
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
		let e = new te();
		for (let t = 0; t < this._threads.length; t++) {
			let n = this._threads[t], r = t == this._threads.length - 1;
			e.AppendFormat("=== THREAD {0}/{1} {2}===\n", t + 1, this._threads.length, r ? "(current) " : "");
			for (let t = 0; t < n.callstack.length; t++) {
				n.callstack[t].type == g.Function ? e.Append("  [FUNCTION] ") : e.Append("  [TUNNEL] ");
				let r = n.callstack[t].currentPointer;
				if (!r.isNull) {
					if (e.Append("<SOMEWHERE IN "), r.container === null) return _("pointer.container");
					e.Append(r.container.path.toString()), e.AppendLine(">");
				}
			}
		}
		return e.toString();
	}
};
{
	let e = ei ||= {};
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
			if (this.threadIndex = 0, this.previousPointer = O.Null, this.callstack = [], arguments[0] && arguments[1]) {
				let e = arguments[0], n = arguments[1];
				this.threadIndex = parseInt(e.threadIndex);
				let r = e.callstack;
				for (let e of r) {
					let r, i = e, a = parseInt(i.type), o = O.Null, s = i.cPath;
					if (s !== void 0) {
						r = s.toString();
						let e = n.ContentAtPath(new p(r));
						if (o.container = e.container, o.index = parseInt(i.idx), e.obj == null) throw Error("When loading state, internal story location couldn't be found: " + r + ". Has the story changed since this save data was created?");
						e.approximate && (o.container === null ? n.Warning("When loading state, exact internal story location couldn't be found: '" + r + "' and it may not be recoverable. Has the story changed since this save data was created?") : n.Warning("When loading state, exact internal story location couldn't be found: '" + r + "', so it was approximated to '" + o.container.path.toString() + "' to recover. Has the story changed since this save data was created?"));
					}
					let c = !!i.exp, l = new t(a, o, c), u = i.temp;
					u === void 0 ? l.temporaryVariables.clear() : l.temporaryVariables = _r.JObjectToDictionaryRuntimeObjs(u), this.callstack.push(l);
				}
				let i = e.previousContentObject;
				if (i !== void 0) {
					let e = new p(i.toString());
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
					if (t.currentPointer.container === null) return _("el.currentPointer.container");
					e.WriteProperty("cPath", t.currentPointer.container.path.componentsString), e.WriteIntProperty("idx", t.currentPointer.index);
				}
				e.WriteProperty("exp", t.inExpressionEvaluation), e.WriteIntProperty("type", t.type), t.temporaryVariables.size > 0 && (e.WritePropertyStart("temp"), _r.WriteDictionaryRuntimeObjs(e, t.temporaryVariables), e.WritePropertyEnd()), e.WriteObjectEnd();
			}
			if (e.WriteArrayEnd(), e.WritePropertyEnd(), e.WriteIntProperty("threadIndex", this.threadIndex), !this.previousPointer.isNull) {
				let t = this.previousPointer.Resolve();
				if (t === null) return _("this.previousPointer.Resolve()");
				e.WriteProperty("previousContentObject", t.path.toString());
			}
			e.WriteObjectEnd();
		}
	}
	e.Thread = n;
}
var ti = class e extends class {} {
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
			if (this._defaultGlobalVariables.get(e) === void 0) throw new re("Cannot assign to a variable (" + e + ") that hasn't been declared in the story");
			let n = b.Create(t);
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
		if (this.patch === null) return _("this.patch");
		for (let [e, t] of this.patch.globals) this._globalVariables.set(e, t);
		if (this._changedVariablesForBatchObs !== null) for (let e of this.patch.changedVariables) this._changedVariablesForBatchObs.add(e);
		this.patch = null;
	}
	SetJsonToken(e) {
		this._globalVariables.clear();
		for (let [t, n] of this._defaultGlobalVariables) {
			let r = e[t];
			if (r !== void 0) {
				let e = _r.JTokenToRuntimeObject(r);
				if (e === null) return _("tokenInkObject");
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
			t.WritePropertyStart(i), _r.WriteRuntimeObject(t, a), t.WritePropertyEnd();
		}
		t.WriteObjectEnd();
	}
	RuntimeObjectsEqual(e, t) {
		if (e === null) return _("obj1");
		if (t === null) return _("obj2");
		if (e.constructor !== t.constructor) return !1;
		let n = i(e, oe);
		if (n !== null) return n.value === a(t, oe).value;
		let r = i(e, x);
		if (r !== null) return r.value === a(t, x).value;
		let o = i(e, se);
		if (o !== null) return o.value === a(t, se).value;
		let s = i(e, b), l = i(t, b);
		if (s !== null && l !== null) return c(s.valueObject) && c(l.valueObject) ? s.valueObject.Equals(l.valueObject) : s.valueObject === l.valueObject;
		throw Error("FastRoughDefinitelyEquals: Unsupported runtime object type: " + e.constructor.name);
	}
	GetVariableWithName(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1, n = this.GetRawVariableWithName(e, t), r = i(n, le);
		return r !== null && (n = this.ValueAtVariablePointer(r)), n;
	}
	TryGetDefaultVariableValue(e) {
		let t = ie(this._defaultGlobalVariables, e, null);
		return t.exists ? t.result : null;
	}
	GlobalVariableExistsWithName(e) {
		return this._globalVariables.has(e) || this._defaultGlobalVariables !== null && this._defaultGlobalVariables.has(e);
	}
	GetRawVariableWithName(e, t) {
		if (t == 0 || t == -1) {
			let t = null;
			if (this.patch !== null && (t = this.patch.TryGetGlobal(e, null), t.exists) || (t = ie(this._globalVariables, e, null), t.exists) || this._defaultGlobalVariables !== null && (t = ie(this._defaultGlobalVariables, e, null), t.exists)) return t.result;
			if (this._listDefsOrigin === null) return _("VariablesState._listDefsOrigin");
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
		if (n === null) return _("name");
		let r = -1, a = !1;
		if (a = e.isNewDeclaration ? e.isGlobal : this.GlobalVariableExistsWithName(n), e.isNewDeclaration) {
			let e = i(t, le);
			e !== null && (t = this.ResolveVariablePointer(e));
		} else {
			let e = null;
			do
				(e = i(this.GetRawVariableWithName(n, r), le)) != null && (n = e.variableName, r = e.contextIndex, a = r == 0);
			while (e != null);
		}
		a ? this.SetGlobal(n, t) : this._callStack.SetTemporaryVariable(n, t, e.isNewDeclaration, r);
	}
	SnapshotDefaultGlobals() {
		this._defaultGlobalVariables = new Map(this._globalVariables);
	}
	RetainListOriginsForAssignment(e, t) {
		let n = a(e, C), r = a(t, C);
		n.value && r.value && r.value.Count == 0 && r.value.SetInitialOriginNames(n.value.originNames);
	}
	SetGlobal(e, t) {
		let n = null;
		if (this.patch === null && (n = ie(this._globalVariables, e, null)), this.patch !== null && ((n = this.patch.TryGetGlobal(e, null)).exists || (n = ie(this._globalVariables, e, null))), C.RetainListOriginsForAssignment(n.result, t), e === null) return _("variableName");
		if (this.patch === null ? this._globalVariables.set(e, t) : this.patch.SetGlobal(e, t), this.variableChangedEvent !== null && n !== null && t !== n.result) {
			if (this._batchObservingVariableChanges) {
				if (this._changedVariablesForBatchObs === null) return _("this._changedVariablesForBatchObs");
				this.patch === null ? this._changedVariablesForBatchObs !== null && this._changedVariablesForBatchObs.add(e) : this.patch.AddChangedVariable(e);
			} else this.variableChangedEvent(e, t);
		}
	}
	ResolveVariablePointer(e) {
		let t = e.contextIndex;
		return t == -1 && (t = this.GetContextIndexOfVariableNamed(e.variableName)), i(this.GetRawVariableWithName(e.variableName, t), le) ?? new le(e.variableName, t);
	}
	GetContextIndexOfVariableNamed(e) {
		return this.GlobalVariableExistsWithName(e) ? 0 : this._callStack.currentElementIndex;
	}
	ObserveVariableChange(e) {
		this.variableChangedEventCallbacks.push(e);
	}
};
ti.dontSaveDefaultValues = !0;
var ni = class {
	constructor(e) {
		this.seed = e % 0x7fffffff, this.seed <= 0 && (this.seed += 0x7ffffffe);
	}
	next() {
		return this.seed = 48271 * this.seed % 0x7fffffff;
	}
	nextFloat() {
		return (this.next() - 1) / 0x7ffffffe;
	}
}, ri = class {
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
}, ii = class e {
	static TextToDictionary(t) {
		return new e.Reader(t).ToDictionary();
	}
	static TextToArray(t) {
		return new e.Reader(t).ToArray();
	}
};
{
	let e = ii ||= {};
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
var ai = class {
	constructor() {
		let e = arguments[0], t = arguments[1];
		if (this.name = e, this.callStack = new ei(t), arguments[2]) {
			let e = arguments[2];
			this.callStack.SetJsonToken(e.callstack, t), this.outputStream = _r.JArrayToRuntimeObjList(e.outputStream), this.currentChoices = _r.JArrayToRuntimeObjList(e.currentChoices);
			let n = e.choiceThreads;
			n !== void 0 && this.LoadFlowChoiceThreads(n, t);
		} else this.outputStream = [], this.currentChoices = [];
	}
	WriteJson(e) {
		e.WriteObjectStart(), e.WriteProperty("callstack", ((e) => this.callStack.WriteJson(e))), e.WriteProperty("outputStream", ((e) => _r.WriteListRuntimeObjs(e, this.outputStream)));
		let t = !1;
		for (let n of this.currentChoices) {
			if (n.threadAtGeneration === null) return _("c.threadAtGeneration");
			n.originalThreadIndex = n.threadAtGeneration.threadIndex, this.callStack.ThreadWithIndex(n.originalThreadIndex) === null && (t || (t = !0, e.WritePropertyStart("choiceThreads"), e.WriteObjectStart()), e.WritePropertyStart(n.originalThreadIndex), n.threadAtGeneration.WriteJson(e), e.WritePropertyEnd());
		}
		t && (e.WriteObjectEnd(), e.WritePropertyEnd()), e.WriteProperty("currentChoices", ((e) => {
			e.WriteArrayStart();
			for (let t of this.currentChoices) _r.WriteChoice(e, t);
			e.WriteArrayEnd();
		})), e.WriteObjectEnd();
	}
	LoadFlowChoiceThreads(e, t) {
		for (let n of this.currentChoices) {
			let r = this.callStack.ThreadWithIndex(n.originalThreadIndex);
			if (r !== null) n.threadAtGeneration = r.Copy();
			else {
				let r = e[`${n.originalThreadIndex}`];
				n.threadAtGeneration = new ei.Thread(r, t);
			}
		}
	}
}, oi = class e {
	ToJson() {
		let e = new ii.Writer();
		return this.WriteJson(e), e.toString();
	}
	toJson() {
		let e = arguments.length > 0 && arguments[0] !== void 0 && arguments[0];
		return this.ToJson(e);
	}
	LoadJson(e) {
		let t = ii.TextToDictionary(e);
		this.LoadJsonObj(t), this.onDidLoadState !== null && this.onDidLoadState();
	}
	VisitCountAtPathString(e) {
		let t;
		if (this._patch !== null) {
			let n = this.story.ContentAtPath(new p(e)).container;
			if (n === null) throw Error("Content at path not found: " + e);
			if ((t = this._patch.TryGetVisitCount(n, 0)).exists) return t.result;
		}
		return (t = ie(this._visitCounts, e, null)).exists ? t.result : 0;
	}
	VisitCountForContainer(e) {
		if (e === null) return _("container");
		if (!e.visitsShouldBeCounted) return this.story.Error("Read count for target (" + e.name + " - on " + e.debugMetadata + ") unknown. The story may need to be compiled with countAllVisits flag (-c)."), 0;
		if (this._patch !== null) {
			let t = this._patch.TryGetVisitCount(e, 0);
			if (t.exists) return t.result;
		}
		let t = e.path.toString(), n = ie(this._visitCounts, t, null);
		return n.exists ? n.result : 0;
	}
	IncrementVisitCountForContainer(e) {
		if (this._patch !== null) {
			let t = this.VisitCountForContainer(e);
			t++, this._patch.SetVisitCount(e, t);
			return;
		}
		let t = e.path.toString(), n = ie(this._visitCounts, t, null);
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
		let t = e.path.toString(), n = ie(this._turnIndices, t, 0);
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
		return e.isNull ? null : e.path === null ? _("pointer.path") : e.path.toString();
	}
	get previousPathString() {
		let e = this.previousPointer;
		return e.isNull ? null : e.path === null ? _("previousPointer.path") : e.path.toString();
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
			let e = new te(), t = !1;
			for (let n of this.outputStream) {
				let r = i(n, S);
				if (t || r === null) {
					let e = i(n, T);
					e !== null && (e.commandType == T.CommandType.BeginTag ? t = !0 : e.commandType == T.CommandType.EndTag && (t = !1));
				} else e.Append(r.value);
			}
			this._currentText = this.CleanOutputWhitespace(e.toString()), this._outputStreamTextDirty = !1;
		}
		return this._currentText;
	}
	CleanOutputWhitespace(e) {
		let t = new te(), n = -1, r = 0;
		for (let i = 0; i < e.length; i++) {
			let a = e.charAt(i), o = a == " " || a == "	";
			o && n == -1 && (n = i), o || (a != "\n" && n > 0 && n != r && t.Append(" "), n = -1), a == "\n" && (r = i + 1), o || t.Append(a);
		}
		return t.toString();
	}
	get currentTags() {
		if (this._outputStreamTagsDirty) {
			this._currentTags = [];
			let e = !1, t = new te();
			for (let n of this.outputStream) {
				let r = i(n, T);
				if (r != null) {
					if (r.commandType == T.CommandType.BeginTag) {
						if (e && t.Length > 0) {
							let e = this.CleanOutputWhitespace(t.toString());
							this._currentTags.push(e), t.Clear();
						}
						e = !0;
					} else if (r.commandType == T.CommandType.EndTag) {
						if (t.Length > 0) {
							let e = this.CleanOutputWhitespace(t.toString());
							this._currentTags.push(e), t.Clear();
						}
						e = !1;
					}
				} else if (e) {
					let e = i(n, S);
					e !== null && t.Append(e.value);
				} else {
					let e = i(n, mr);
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
		this.kInkSaveStateVersion = 10, this.kMinCompatibleLoadVersion = 8, this.onDidLoadState = null, this._currentErrors = null, this._currentWarnings = null, this.divertedPointer = O.Null, this._currentTurnIndex = 0, this.storySeed = 0, this.previousRandom = 0, this.didSafeExit = !1, this._currentText = null, this._currentTags = null, this._outputStreamTextDirty = !0, this._outputStreamTagsDirty = !0, this._patch = null, this._aliveFlowNames = null, this._namedFlows = null, this.kDefaultFlowName = "DEFAULT_FLOW", this._aliveFlowNamesDirty = !0, this.story = e, this._currentFlow = new ai(this.kDefaultFlowName, e), this.OutputStreamDirty(), this._aliveFlowNamesDirty = !0, this._evaluationStack = [], this._variablesState = new ti(this.callStack, e.listDefinitions), this._visitCounts = /* @__PURE__ */ new Map(), this._turnIndices = /* @__PURE__ */ new Map(), this.currentTurnIndex = -1;
		let t = (/* @__PURE__ */ new Date()).getTime();
		this.storySeed = new ni(t).next() % 100, this.previousRandom = 0, this.GoToStart();
	}
	GoToStart() {
		this.callStack.currentElement.currentPointer = O.StartOf(this.story.mainContentContainer);
	}
	SwitchFlow_Internal(e) {
		if (e === null) throw Error("Must pass a non-null string to Story.SwitchFlow");
		if (this._namedFlows === null && (this._namedFlows = /* @__PURE__ */ new Map(), this._namedFlows.set(this.kDefaultFlowName, this._currentFlow)), e === this._currentFlow.name) return;
		let t, n = ie(this._namedFlows, e, null);
		n.exists ? t = n.result : (t = new ai(e, this.story), this._namedFlows.set(e, t), this._aliveFlowNamesDirty = !0), this._currentFlow = t, this.variablesState.callStack = this._currentFlow.callStack, this.OutputStreamDirty();
	}
	SwitchToDefaultFlow_Internal() {
		this._namedFlows !== null && this.SwitchFlow_Internal(this.kDefaultFlowName);
	}
	RemoveFlow_Internal(e) {
		if (e === null) throw Error("Must pass a non-null string to Story.DestroyFlow");
		if (e === this.kDefaultFlowName) throw Error("Cannot destroy default flow");
		if (this._currentFlow.name === e && this.SwitchToDefaultFlow_Internal(), this._namedFlows === null) return _("this._namedFlows");
		this._namedFlows.delete(e), this._aliveFlowNamesDirty = !0;
	}
	CopyAndStartPatching(t) {
		let n = new e(this.story);
		if (n._patch = new ri(this._patch), n._currentFlow.name = this._currentFlow.name, n._currentFlow.callStack = new ei(this._currentFlow.callStack), n._currentFlow.outputStream.push(...this._currentFlow.outputStream), n.OutputStreamDirty(), t) for (let e of this._currentFlow.currentChoices) n._currentFlow.currentChoices.push(e.Clone());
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
		if (e.WriteObjectEnd(), e.WritePropertyEnd(), e.WriteProperty("currentFlowName", this._currentFlow.name), e.WriteProperty("variablesState", ((e) => this.variablesState.WriteJson(e))), e.WriteProperty("evalStack", ((e) => _r.WriteListRuntimeObjs(e, this.evaluationStack))), !this.divertedPointer.isNull) {
			if (this.divertedPointer.path === null) return _("divertedPointer");
			e.WriteProperty("currentDivertTarget", this.divertedPointer.path.componentsString);
		}
		e.WriteProperty("visitCounts", ((e) => _r.WriteIntDictionary(e, this._visitCounts))), e.WriteProperty("turnIndices", ((e) => _r.WriteIntDictionary(e, this._turnIndices))), e.WriteIntProperty("turnIdx", this.currentTurnIndex), e.WriteIntProperty("storySeed", this.storySeed), e.WriteIntProperty("previousRandom", this.previousRandom), e.WriteIntProperty("inkSaveVersion", this.kInkSaveStateVersion), e.WriteIntProperty("inkFormatVersion", li.inkVersionCurrent), e.WriteObjectEnd();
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
				let n = t, i = r, a = new ai(n, this.story, i);
				if (Object.keys(e).length === 1) this._currentFlow = new ai(n, this.story, i);
				else {
					if (this._namedFlows === null) return _("this._namedFlows");
					this._namedFlows.set(n, a);
				}
			}
			if (this._namedFlows != null && this._namedFlows.size > 1) {
				let e = t.currentFlowName;
				this._currentFlow = this._namedFlows.get(e);
			}
		} else {
			this._namedFlows = null, this._currentFlow.name = this.kDefaultFlowName, this._currentFlow.callStack.SetJsonToken(t.callstackThreads, this.story), this._currentFlow.outputStream = _r.JArrayToRuntimeObjList(t.outputStream), this._currentFlow.currentChoices = _r.JArrayToRuntimeObjList(t.currentChoices);
			let e = t.choiceThreads;
			this._currentFlow.LoadFlowChoiceThreads(e, this.story);
		}
		this.OutputStreamDirty(), this._aliveFlowNamesDirty = !0, this.variablesState.SetJsonToken(t.variablesState), this.variablesState.callStack = this._currentFlow.callStack, this._evaluationStack = _r.JArrayToRuntimeObjList(t.evalStack);
		let i = t.currentDivertTarget;
		if (i != null) {
			let e = new p(i.toString());
			this.divertedPointer = this.story.PointerAtPath(e);
		}
		this._visitCounts = _r.JObjectToIntDictionary(t.visitCounts), this._turnIndices = _r.JObjectToIntDictionary(t.turnIndices), this.currentTurnIndex = parseInt(t.turnIdx), this.storySeed = parseInt(t.storySeed), this.previousRandom = parseInt(t.previousRandom);
	}
	ResetErrors() {
		this._currentErrors = null, this._currentWarnings = null;
	}
	ResetOutput() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		this.outputStream.length = 0, e !== null && this.outputStream.push(...e), this.OutputStreamDirty();
	}
	PushToOutputStream(e) {
		let t = i(e, S);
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
		if (t === null) return _("single.value");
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
				let e = new S(t.substring(0, n));
				o.push(e);
			}
			o.push(new S("\n")), s = r + 1;
		}
		if (i != -1 && (c = a), c > s) {
			let e = t.substring(s, c);
			o.push(new S(e));
		}
		if (i != -1 && a > r && (o.push(new S("\n")), i < t.length - 1)) {
			let e = t.length - i - 1, n = new S(t.substring(i + 1, i + 1 + e));
			o.push(n);
		}
		return o;
	}
	PushToOutputStreamIndividual(e) {
		let t = i(e, ar), n = i(e, S), r = !0;
		if (t) this.TrimNewlinesFromOutputStream(), r = !0;
		else if (n) {
			let e = -1, t = this.callStack.currentElement;
			t.type == g.Function && (e = t.functionStartInOutputStream);
			let i = -1;
			for (let t = this.outputStream.length - 1; t >= 0; t--) {
				let n = this.outputStream[t], r = n instanceof T ? n : null;
				if ((n instanceof ar ? n : null) != null) {
					i = t;
					break;
				}
				if (r != null && r.commandType == T.CommandType.BeginString) {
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
						if (n.type != g.Function) break;
						n.functionStartInOutputStream = -1;
					}
				}
			} else n.isNewline && (!this.outputStreamEndsInNewline && this.outputStreamContainsContent || (r = !1));
		}
		if (r) {
			if (e === null) return _("obj");
			this.outputStream.push(e), this.OutputStreamDirty();
		}
	}
	TrimNewlinesFromOutputStream() {
		let e = -1, t = this.outputStream.length - 1;
		for (; t >= 0;) {
			let n = this.outputStream[t], r = i(n, T), a = i(n, S);
			if (r != null || a != null && a.isNonWhitespace) break;
			a != null && a.isNewline && (e = t), t--;
		}
		if (e >= 0) for (t = e; t < this.outputStream.length;) i(this.outputStream[t], S) ? this.outputStream.splice(t, 1) : t++;
		this.OutputStreamDirty();
	}
	RemoveExistingGlue() {
		for (let e = this.outputStream.length - 1; e >= 0; e--) {
			let t = this.outputStream[e];
			if (t instanceof ar) this.outputStream.splice(e, 1);
			else if (t instanceof T) break;
		}
		this.OutputStreamDirty();
	}
	get outputStreamEndsInNewline() {
		if (this.outputStream.length > 0) for (let e = this.outputStream.length - 1; e >= 0 && !(this.outputStream[e] instanceof T); e--) {
			let t = this.outputStream[e];
			if (t instanceof S) {
				if (t.isNewline) return !0;
				if (t.isNonWhitespace) break;
			}
		}
		return !1;
	}
	get outputStreamContainsContent() {
		for (let e of this.outputStream) if (e instanceof S) return !0;
		return !1;
	}
	get inStringEvaluation() {
		for (let e = this.outputStream.length - 1; e >= 0; e--) {
			let t = i(this.outputStream[e], T);
			if (t instanceof T && t.commandType == T.CommandType.BeginString) return !0;
		}
		return !1;
	}
	PushEvaluationStack(e) {
		let t = i(e, C);
		if (t) {
			let e = t.value;
			if (e === null) return _("rawList");
			if (e.originNames != null) {
				e.origins ||= [], e.origins.length = 0;
				for (let t of e.originNames) {
					if (this.story.listDefinitions === null) return _("StoryState.story.listDefinitions");
					let n = this.story.listDefinitions.TryListGetDefinition(t, null);
					if (n.result === null) return _("StoryState def.result");
					e.origins.indexOf(n.result) < 0 && e.origins.push(n.result);
				}
			}
		}
		if (e === null) return _("obj");
		this.evaluationStack.push(e);
	}
	PopEvaluationStack(e) {
		if (e === void 0) return s(this.evaluationStack.pop());
		if (e > this.evaluationStack.length) throw Error("trying to pop too many objects");
		return s(this.evaluationStack.splice(this.evaluationStack.length - e, e));
	}
	PeekEvaluationStack() {
		return this.evaluationStack[this.evaluationStack.length - 1];
	}
	ForceEnd() {
		this.callStack.Reset(), this._currentFlow.currentChoices.length = 0, this.currentPointer = O.Null, this.previousPointer = O.Null, this.didSafeExit = !0;
	}
	TrimWhitespaceFromFunctionEnd() {
		m.Assert(this.callStack.currentElement.type == g.Function);
		let e = this.callStack.currentElement.functionStartInOutputStream;
		e == -1 && (e = 0);
		for (let t = this.outputStream.length - 1; t >= e; t--) {
			let e = this.outputStream[t], n = i(e, S), r = i(e, T);
			if (n != null) {
				if (r || !n.isNewline && !n.isInlineWhitespace) break;
				this.outputStream.splice(t, 1), this.OutputStreamDirty();
			}
		}
	}
	PopCallStack() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		this.callStack.currentElement.type == g.Function && this.TrimWhitespaceFromFunctionEnd(), this.callStack.Pop(e);
	}
	SetChosenPath(e, t) {
		this._currentFlow.currentChoices.length = 0;
		let n = this.story.PointerAtPath(e);
		n.isNull || n.index != -1 || (n.index = 0), this.currentPointer = n, t && this.currentTurnIndex++;
	}
	StartFunctionEvaluationFromGame(e, t) {
		this.callStack.Push(g.FunctionEvaluationFromGame, this.evaluationStack.length), this.callStack.currentElement.currentPointer = O.StartOf(e), this.PassArgumentsToEvaluationStack(t);
	}
	PassArgumentsToEvaluationStack(e) {
		if (e !== null) for (let t = 0; t < e.length; t++) {
			if (!(typeof e[t] == "number" || typeof e[t] == "string" || typeof e[t] == "boolean" || e[t] instanceof ne)) throw Error("ink arguments when calling EvaluateFunction / ChoosePathStringWithParameters must benumber, string, bool or InkList. Argument was " + (s(e[t]) === null ? "null" : e[t].constructor.name));
			this.PushEvaluationStack(b.Create(e[t]));
		}
	}
	TryExitFunctionEvaluationFromGame() {
		return this.callStack.currentElement.type == g.FunctionEvaluationFromGame && (this.currentPointer = O.Null, this.didSafeExit = !0, !0);
	}
	CompleteFunctionEvaluationFromGame() {
		if (this.callStack.currentElement.type != g.FunctionEvaluationFromGame) throw Error("Expected external function evaluation to be complete. Stack trace: " + this.callStack.callStackTrace);
		let e = this.callStack.currentElement.evaluationStackHeightWhenPushed, t = null;
		for (; this.evaluationStack.length > e;) {
			let e = this.PopEvaluationStack();
			t === null && (t = e);
		}
		if (this.PopCallStack(g.FunctionEvaluationFromGame), t) {
			if (t instanceof fe) return null;
			let e = a(t, b);
			return e.valueType == h.DivertTarget ? "-> " + e.valueObject.toString() : e.valueObject;
		}
		return null;
	}
	AddError(e, t) {
		t ? (this._currentWarnings ??= [], this._currentWarnings.push(e)) : (this._currentErrors ??= [], this._currentErrors.push(e));
	}
	OutputStreamDirty() {
		this._outputStreamTextDirty = !0, this._outputStreamTagsDirty = !0;
	}
}, si = class {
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
}, ci;
(function(e) {
	e[e.Author = 0] = "Author", e[e.Warning = 1] = "Warning", e[e.Error = 2] = "Error";
})(ci ||= {}), Number.isInteger || (Number.isInteger = function(e) {
	return typeof e == "number" && isFinite(e) && e > -0x20000000000000 && e < 0x20000000000000 && Math.floor(e) === e;
});
var li = class e extends v {
	get currentChoices() {
		let e = [];
		if (this._state === null) return _("this._state");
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
		if (arguments[0] instanceof w) t = arguments[0], arguments[1] !== void 0 && (n = arguments[1]), this._mainContentContainer = t;
		else if (typeof arguments[0] == "string") {
			let e = arguments[0];
			r = ii.TextToDictionary(e);
		} else r = arguments[0];
		if (n != null && (this._listDefinitions = new gr(n)), this._externals = /* @__PURE__ */ new Map(), r !== null) {
			let t = r, n = t.inkVersion;
			if (n == null) throw Error("ink version number not found. Are you sure it's a valid .ink.json file?");
			let i = parseInt(n);
			if (i > e.inkVersionCurrent) throw Error("Version of ink used to build story was newer than the current version of the engine");
			if (i < this.inkVersionMinimumCompatible) throw Error("Version of ink used to build story is too old to be loaded by this version of the engine");
			i != e.inkVersionCurrent && console.warn(`WARNING: Version of ink ${e.inkVersionCurrent} used to build story doesn't match current version of engine (${i}). Non-critical, but recommend synchronising.`);
			let o, s = t.root;
			if (s == null) throw Error("Root node for ink not found. Are you sure it's a valid .ink.json file?");
			(o = t.listDefs) && (this._listDefinitions = _r.JTokenToListDefinitions(o)), this._mainContentContainer = a(_r.JTokenToRuntimeObject(s), w), this.ResetState();
		}
	}
	ToJson(t) {
		let n = !1;
		if ((t ||= (n = !0, new ii.Writer())).WriteObjectStart(), t.WriteIntProperty("inkVersion", e.inkVersionCurrent), t.WriteProperty("root", ((e) => _r.WriteRuntimeContainer(e, this._mainContentContainer))), this._listDefinitions != null) {
			t.WritePropertyStart("listDefs"), t.WriteObjectStart();
			for (let e of this._listDefinitions.lists) {
				t.WritePropertyStart(e.name), t.WriteObjectStart();
				for (let [n, r] of e.items) {
					let e = y.fromSerializedKey(n), i = r;
					t.WriteIntProperty(e.itemName, i);
				}
				t.WriteObjectEnd(), t.WritePropertyEnd();
			}
			t.WriteObjectEnd(), t.WritePropertyEnd();
		}
		if (t.WriteObjectEnd(), n) return t.toString();
	}
	ResetState() {
		this.IfAsyncWeCant("ResetState"), this._state = new oi(this), this._state.variablesState.ObserveVariableChange(this.VariableStateDidChangeEvent.bind(this)), this.ResetGlobals();
	}
	ResetErrors() {
		if (this._state === null) return _("this._state");
		this._state.ResetErrors();
	}
	ResetCallstack() {
		if (this.IfAsyncWeCant("ResetCallstack"), this._state === null) return _("this._state");
		this._state.ForceEnd();
	}
	ResetGlobals() {
		if (this._mainContentContainer.namedContent.get("global decl")) {
			let e = this.state.currentPointer.copy();
			this.ChoosePath(new p("global decl"), !1), this.ContinueInternal(), this.state.currentPointer = e;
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
		let n = new si();
		n.Start();
		let r = !1;
		this._sawLookaheadUnsafeFunctionAfterNewline = !1;
		do {
			try {
				r = this.ContinueSingleStep();
			} catch (e) {
				if (!(e instanceof re)) throw e;
				this.AddError(e.message, void 0, e.useEndLineNumber);
				break;
			}
			if (r || this._asyncContinueActive && n.ElapsedMilliseconds > e) break;
		} while (this.canContinue);
		n.Stop();
		let i = null;
		if (!r && this.canContinue || (this._stateSnapshotAtLastNewline !== null && this.RestoreStateSnapshot(), this.canContinue || (this.state.callStack.canPopThread && this.AddError("Thread available to pop, threads should always be flat by the end of evaluation?"), this.state.generatedChoices.length != 0 || this.state.didSafeExit || this._temporaryEvaluationContainer != null || (this.state.callStack.CanPop(g.Tunnel) ? this.AddError("unexpectedly reached end of content. Do you need a '->->' to return from a tunnel?") : this.state.callStack.CanPop(g.Function) ? this.AddError("unexpectedly reached end of content. Do you need a '~ return'?") : this.state.callStack.canPop ? this.AddError("unexpectedly reached end of content for unknown reason. Please debug compiler!") : this.AddError("ran out of content. Do you need a '-> DONE' or '-> END'?"))), this.state.didSafeExit = !1, this._sawLookaheadUnsafeFunctionAfterNewline = !1, this._recursiveContinueCount == 1 && (i = this._state.variablesState.CompleteVariableObservation()), this._asyncContinueActive = !1, this.onDidContinue !== null && this.onDidContinue()), this._recursiveContinueCount--, this._profiler != null && this._profiler.PostContinue(), this.state.hasError || this.state.hasWarning) {
			if (this.onError === null) {
				let e = new te();
				throw e.Append("Ink had "), this.state.hasError && (e.Append(`${this.state.currentErrors.length}`), e.Append(this.state.currentErrors.length == 1 ? " error" : " errors"), this.state.hasWarning && e.Append(" and ")), this.state.hasWarning && (e.Append(`${this.state.currentWarnings.length}`), e.Append(this.state.currentWarnings.length == 1 ? " warning" : " warnings"), this.state.hasWarning && e.Append(" and ")), e.Append(". It is strongly suggested that you assign an error handler to story.onError. The first issue was: "), e.Append(this.state.hasError ? this.state.currentErrors[0] : this.state.currentWarnings[0]), new re(e.toString());
			}
			if (this.state.hasError) for (let e of this.state.currentErrors) this.onError(e, ci.Error);
			if (this.state.hasWarning) for (let e of this.state.currentWarnings) this.onError(e, ci.Warning);
			this.ResetErrors();
		}
		i != null && Object.keys(i).length > 0 && this._state.variablesState.NotifyObservers(i);
	}
	ContinueSingleStep() {
		if (this._profiler != null && this._profiler.PreStep(), this.Step(), this._profiler != null && this._profiler.PostStep(), this.canContinue || this.state.callStack.elementIsEvaluateFromGame || this.TryFollowDefaultInvisibleChoice(), this._profiler != null && this._profiler.PreSnapshot(), !this.state.inStringEvaluation) {
			if (this._stateSnapshotAtLastNewline !== null) {
				if (this._stateSnapshotAtLastNewline.currentTags === null) return _("this._stateAtLastNewline.currentTags");
				if (this.state.currentTags === null) return _("this.state.currentTags");
				let t = this.CalculateNewlineOutputStateChange(this._stateSnapshotAtLastNewline.currentText, this.state.currentText, this._stateSnapshotAtLastNewline.currentTags.length, this.state.currentTags.length);
				if (t == e.OutputStateChange.ExtendedBeyondNewline || this._sawLookaheadUnsafeFunctionAfterNewline) return this.RestoreStateSnapshot(), !0;
				t == e.OutputStateChange.NewlineRemoved && this.DiscardSnapshot();
			}
			this.state.outputStreamEndsInNewline && (this.canContinue ? this._stateSnapshotAtLastNewline ?? this.StateSnapshot() : this.DiscardSnapshot());
		}
		return this._profiler != null && this._profiler.PostSnapshot(), !1;
	}
	CalculateNewlineOutputStateChange(t, n, r, i) {
		if (t === null) return _("prevText");
		if (n === null) return _("currText");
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
		let e = new te();
		for (; this.canContinue;) e.Append(this.Continue());
		return e.toString();
	}
	ContentAtPath(e) {
		return this.mainContentContainer.ContentAtPath(e);
	}
	KnotContainerWithName(e) {
		let t = this.mainContentContainer.namedContent.get(e);
		return t instanceof w ? t : null;
	}
	PointerAtPath(e) {
		if (e.length == 0) return O.Null;
		let t = new O(), n = e.length, r = null;
		return e.lastComponent === null ? _("path.lastComponent") : (e.lastComponent.isIndex ? (n = e.length - 1, r = this.mainContentContainer.ContentAtPath(e, void 0, n), t.container = r.container, t.index = e.lastComponent.index) : (r = this.mainContentContainer.ContentAtPath(e), t.container = r.container, t.index = -1), r.obj == null || r.obj == this.mainContentContainer && n > 0 ? this.Error("Failed to find content at path '" + e + "', and no approximation of it was possible.") : r.approximate && this.Warning("Failed to find content at path '" + e + "', so it was approximated to: '" + r.obj.path + "'."), t);
	}
	StateSnapshot() {
		this._stateSnapshotAtLastNewline = this._state, this._state = this._state.CopyAndStartPatching(!1);
	}
	RestoreStateSnapshot() {
		this._stateSnapshotAtLastNewline === null && _("_stateSnapshotAtLastNewline"), this._stateSnapshotAtLastNewline.RestoreAfterPatch(), this._state = this._stateSnapshotAtLastNewline, this._stateSnapshotAtLastNewline = null, this._asyncSaving || this._state.ApplyAnyPatch();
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
		let n = i(t.Resolve(), w);
		for (; n && (this.VisitContainer(n, !0), n.content.length != 0);) t = O.StartOf(n), n = i(t.Resolve(), w);
		this.state.currentPointer = t.copy(), this._profiler != null && this._profiler.Step(this.state.callStack);
		let r = t.Resolve(), a = this.PerformLogicAndFlowControl(r);
		if (this.state.currentPointer.isNull) return;
		a && (e = !1);
		let o = i(r, _e);
		if (o) {
			let t = this.ProcessChoice(o);
			t && this.state.generatedChoices.push(t), r = null, e = !1;
		}
		if (r instanceof w && (e = !1), e) {
			let e = i(r, le);
			if (e && e.contextIndex == -1) {
				let t = this.state.callStack.ContextForVariableNamed(e.variableName);
				r = new le(e.variableName, t);
			}
			this.state.inExpressionEvaluation ? this.state.PushEvaluationStack(r) : this.state.PushToOutputStream(r);
		}
		this.NextContent();
		let s = i(r, T);
		s && s.commandType == T.CommandType.StartThread && this.state.callStack.PushThread();
	}
	VisitContainer(e, t) {
		e.countingAtStartOnly && !t || (e.visitsShouldBeCounted && this.state.IncrementVisitCountForContainer(e), e.turnIndexShouldBeCounted && this.state.RecordTurnIndexVisitToContainer(e));
	}
	VisitChangedContainersDueToDivert() {
		let e = this.state.previousPointer.copy(), t = this.state.currentPointer.copy();
		if (t.isNull || t.index == -1) return;
		if (this._prevContainers.length = 0, !e.isNull) {
			let t = i(e.Resolve(), w) || i(e.container, w);
			for (; t;) this._prevContainers.push(t), t = i(t.parent, w);
		}
		let n = t.Resolve();
		if (n == null) return;
		let r = i(n.parent, w), a = !0;
		for (; r && (this._prevContainers.indexOf(r) < 0 || r.countingAtStartOnly);) {
			let e = r.content.length > 0 && n == r.content[0] && a;
			e || (a = !1), this.VisitContainer(r, e), n = r, r = i(r.parent, w);
		}
	}
	PopChoiceStringAndTags(e) {
		let t = a(this.state.PopEvaluationStack(), S);
		for (; this.state.evaluationStack.length > 0 && i(this.state.PeekEvaluationStack(), mr) != null;) {
			let t = i(this.state.PopEvaluationStack(), mr);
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
		let a = new hr();
		return a.targetPath = e.pathOnChoice, a.sourcePath = e.path.toString(), a.isInvisibleDefault = e.isInvisibleDefault, a.threadAtGeneration = this.state.callStack.ForkThread(), a.tags = i.reverse(), a.text = (n + r).replace(/^[ \t]+|[ \t]+$/g, ""), a;
	}
	IsTruthy(e) {
		if (e instanceof b) {
			let t = e;
			if (t instanceof ce) {
				let e = t;
				return this.Error("Shouldn't use a divert target (to " + e.targetPath + ") as a conditional value. Did you intend a function call 'likeThis()' or a read count check 'likeThis'? (no arrows)"), !1;
			}
			return t.isTruthy;
		}
		return !1;
	}
	PerformLogicAndFlowControl(e) {
		if (e == null) return !1;
		if (e instanceof et) {
			let t = e;
			if (t.isConditional) {
				let e = this.state.PopEvaluationStack();
				if (!this.IsTruthy(e)) return !0;
			}
			if (t.hasVariableTarget) {
				let e = t.variableDivertName, n = this.state.variablesState.GetVariableWithName(e);
				if (n == null) this.Error("Tried to divert using a target from a variable that could not be found (" + e + ")");
				else if (!(n instanceof ce)) {
					let t = i(n, x), r = "Tried to divert to a target from a variable, but the variable (" + e + ") didn't contain a divert target, it ";
					t instanceof x && t.value == 0 ? r += "was empty/null (the value 0)." : r += "contained '" + n + "'.", this.Error(r);
				}
				let r = a(n, ce);
				this.state.divertedPointer = this.PointerAtPath(r.targetPath);
			} else {
				if (t.isExternal) return this.CallExternalFunction(t.targetPathString, t.externalArgs), !0;
				this.state.divertedPointer = t.targetPointer.copy();
			}
			return t.pushesToStack && this.state.callStack.Push(t.stackPushType, void 0, this.state.outputStream.length), this.state.divertedPointer.isNull && !t.isExternal && (t && t.debugMetadata && t.debugMetadata.sourceName != null ? this.Error("Divert target doesn't exist: " + t.debugMetadata.sourceName) : this.Error("Divert resolution failed: " + t)), !0;
		}
		if (e instanceof T) {
			let t = e;
			switch (t.commandType) {
				case T.CommandType.EvalStart:
					this.Assert(!1 === this.state.inExpressionEvaluation, "Already in expression evaluation?"), this.state.inExpressionEvaluation = !0;
					break;
				case T.CommandType.EvalEnd:
					this.Assert(!0 === this.state.inExpressionEvaluation, "Not in expression evaluation mode"), this.state.inExpressionEvaluation = !1;
					break;
				case T.CommandType.EvalOutput:
					if (this.state.evaluationStack.length > 0) {
						let e = this.state.PopEvaluationStack();
						if (!(e instanceof fe)) {
							let t = new S(e.toString());
							this.state.PushToOutputStream(t);
						}
					}
					break;
				case T.CommandType.NoOp: break;
				case T.CommandType.Duplicate:
					this.state.PushEvaluationStack(this.state.PeekEvaluationStack());
					break;
				case T.CommandType.PopEvaluatedValue:
					this.state.PopEvaluationStack();
					break;
				case T.CommandType.PopFunction:
				case T.CommandType.PopTunnel:
					let e = t.commandType == T.CommandType.PopFunction ? g.Function : g.Tunnel, n = null;
					if (e == g.Tunnel) {
						let e = this.state.PopEvaluationStack();
						(n = i(e, ce)) === null && this.Assert(e instanceof fe, "Expected void if ->-> doesn't override target");
					}
					if (this.state.TryExitFunctionEvaluationFromGame()) break;
					if (this.state.callStack.currentElement.type == e && this.state.callStack.canPop) this.state.PopCallStack(), n && (this.state.divertedPointer = this.PointerAtPath(n.targetPath));
					else {
						let t = /* @__PURE__ */ new Map();
						t.set(g.Function, "function return statement (~ return)"), t.set(g.Tunnel, "tunnel onwards statement (->->)");
						let n = t.get(this.state.callStack.currentElement.type);
						this.state.callStack.canPop || (n = "end of flow (-> END or choice)");
						let r = "Found " + t.get(e) + ", when expected " + n;
						this.Error(r);
					}
					break;
				case T.CommandType.BeginString:
					this.state.PushToOutputStream(t), this.Assert(!0 === this.state.inExpressionEvaluation, "Expected to be in an expression when evaluating a string"), this.state.inExpressionEvaluation = !1;
					break;
				case T.CommandType.BeginTag:
					this.state.PushToOutputStream(t);
					break;
				case T.CommandType.EndTag:
					if (this.state.inStringEvaluation) {
						let e = [], t = 0;
						for (let n = this.state.outputStream.length - 1; n >= 0; --n) {
							let r = this.state.outputStream[n];
							t++;
							let a = i(r, T);
							if (a != null) {
								if (a.commandType == T.CommandType.BeginTag) break;
								this.Error("Unexpected ControlCommand while extracting tag from choice");
								break;
							}
							r instanceof S && e.push(r);
						}
						this.state.PopFromOutputStream(t);
						let n = new te();
						for (let t of e.reverse()) n.Append(t.toString());
						let r = new mr(this.state.CleanOutputWhitespace(n.toString()));
						this.state.PushEvaluationStack(r);
					} else this.state.PushToOutputStream(t);
					break;
				case T.CommandType.EndString: {
					let e = [], t = [], n = 0;
					for (let r = this.state.outputStream.length - 1; r >= 0; --r) {
						let a = this.state.outputStream[r];
						n++;
						let o = i(a, T);
						if (o && o.commandType == T.CommandType.BeginString) break;
						a instanceof mr && t.push(a), a instanceof S && e.push(a);
					}
					this.state.PopFromOutputStream(n);
					for (let e of t) this.state.PushToOutputStream(e);
					e = e.reverse();
					let r = new te();
					for (let t of e) r.Append(t.toString());
					this.state.inExpressionEvaluation = !0, this.state.PushEvaluationStack(new S(r.toString()));
					break;
				}
				case T.CommandType.ChoiceCount:
					let r = this.state.generatedChoices.length;
					this.state.PushEvaluationStack(new x(r));
					break;
				case T.CommandType.Turns:
					this.state.PushEvaluationStack(new x(this.state.currentTurnIndex + 1));
					break;
				case T.CommandType.TurnsSince:
				case T.CommandType.ReadCount:
					let o = this.state.PopEvaluationStack();
					if (!(o instanceof ce)) {
						let e = "";
						o instanceof x && (e = ". Did you accidentally pass a read count ('knot_name') instead of a target ('-> knot_name')?"), this.Error("TURNS_SINCE / READ_COUNT expected a divert target (knot, stitch, label name), but saw " + o + e);
						break;
					}
					let s, c = a(o, ce), l = i(this.ContentAtPath(c.targetPath).correctObj, w);
					l == null ? (s = t.commandType == T.CommandType.TurnsSince ? -1 : 0, this.Warning("Failed to find container for " + t.toString() + " lookup at " + c.targetPath.toString())) : s = t.commandType == T.CommandType.TurnsSince ? this.state.TurnsSinceForContainer(l) : this.state.VisitCountForContainer(l), this.state.PushEvaluationStack(new x(s));
					break;
				case T.CommandType.Random: {
					let e = i(this.state.PopEvaluationStack(), x), t = i(this.state.PopEvaluationStack(), x);
					if (t == null || t instanceof x == 0) return this.Error("Invalid value for minimum parameter of RANDOM(min, max)");
					if (e == null || e instanceof x == 0) return this.Error("Invalid value for maximum parameter of RANDOM(min, max)");
					if (e.value === null) return _("maxInt.value");
					if (t.value === null) return _("minInt.value");
					let n = e.value - t.value + 1;
					(!isFinite(n) || n > 2 ** 53 - 1) && (n = 2 ** 53 - 1, this.Error("RANDOM was called with a range that exceeds the size that ink numbers can use.")), n <= 0 && this.Error("RANDOM was called with minimum as " + t.value + " and maximum as " + e.value + ". The maximum must be larger");
					let r = new ni(this.state.storySeed + this.state.previousRandom).next(), a = r % n + t.value;
					this.state.PushEvaluationStack(new x(a)), this.state.previousRandom = r;
					break;
				}
				case T.CommandType.SeedRandom:
					let u = i(this.state.PopEvaluationStack(), x);
					if (u == null || u instanceof x == 0) return this.Error("Invalid value passed to SEED_RANDOM");
					if (u.value === null) return _("minInt.value");
					this.state.storySeed = u.value, this.state.previousRandom = 0, this.state.PushEvaluationStack(new fe());
					break;
				case T.CommandType.VisitIndex:
					let d = this.state.VisitCountForContainer(this.state.currentPointer.container) - 1;
					this.state.PushEvaluationStack(new x(d));
					break;
				case T.CommandType.SequenceShuffleIndex:
					let f = this.NextSequenceShuffleIndex();
					this.state.PushEvaluationStack(new x(f));
					break;
				case T.CommandType.StartThread: break;
				case T.CommandType.Done:
					this.state.callStack.canPopThread ? this.state.callStack.PopThread() : (this.state.didSafeExit = !0, this.state.currentPointer = O.Null);
					break;
				case T.CommandType.End:
					this.state.ForceEnd();
					break;
				case T.CommandType.ListFromInt:
					let p = i(this.state.PopEvaluationStack(), x), m = a(this.state.PopEvaluationStack(), S);
					if (p === null) throw new re("Passed non-integer when creating a list element from a numerical value.");
					let h = null;
					if (this.listDefinitions === null) return _("this.listDefinitions");
					let ee = this.listDefinitions.TryListGetDefinition(m.value, null);
					if (!ee.exists) throw new re("Failed to find LIST called " + m.value);
					{
						if (p.value === null) return _("minInt.value");
						let e = ee.result.TryGetItemWithValue(p.value, y.Null);
						e.exists && (h = new C(e.result, p.value));
					}
					h ??= new C(), this.state.PushEvaluationStack(h);
					break;
				case T.CommandType.ListRange:
					let v = i(this.state.PopEvaluationStack(), b), ie = i(this.state.PopEvaluationStack(), b), ae = i(this.state.PopEvaluationStack(), C);
					if (ae === null || ie === null || v === null) throw new re("Expected list, minimum and maximum for LIST_RANGE");
					if (ae.value === null) return _("targetList.value");
					let oe = ae.value.ListWithSubRange(ie.valueObject, v.valueObject);
					this.state.PushEvaluationStack(new C(oe));
					break;
				case T.CommandType.ListRandom: {
					let e = this.state.PopEvaluationStack();
					if (e === null) throw new re("Expected list for LIST_RANDOM");
					let t = e.value, n = null;
					if (t === null) throw _("list");
					if (t.Count == 0) n = new ne();
					else {
						let e = new ni(this.state.storySeed + this.state.previousRandom).next(), r = e % t.Count, i = t.entries();
						for (let e = 0; e <= r - 1; e++) i.next();
						let a = i.next().value, o = {
							Key: y.fromSerializedKey(a[0]),
							Value: a[1]
						};
						if (o.Key.originName === null) return _("randomItem.Key.originName");
						n = new ne(o.Key.originName, this), n.Add(o.Key, o.Value), this.state.previousRandom = e;
					}
					this.state.PushEvaluationStack(new C(n));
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
		if (e instanceof tn) {
			let t = e, n = null;
			if (t.pathForCount != null) {
				let e = t.containerForCount;
				n = new x(this.state.VisitCountForContainer(e));
			} else n = this.state.variablesState.GetVariableWithName(t.name), n ??= (this.Warning("Variable not found: '" + t.name + "'. Using default value of 0 (false). This can happen with temporary variables if the declaration hasn't yet been hit. Globals are always given a default value on load if a value doesn't exist in the save state."), new x(0));
			return this.state.PushEvaluationStack(n), !0;
		}
		if (e instanceof E) {
			let t = e, n = this.state.PopEvaluationStack(t.numberOfParameters), r = t.Call(n);
			return this.state.PushEvaluationStack(r), !0;
		}
		return !1;
	}
	ChoosePathString(e) {
		let t = !(arguments.length > 1 && arguments[1] !== void 0) || arguments[1], n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : [];
		if (this.IfAsyncWeCant("call ChoosePathString right now"), this.onChoosePathString !== null && this.onChoosePathString(e, n), t) this.ResetCallstack();
		else if (this.state.callStack.currentElement.type == g.Function) {
			let t = "", n = this.state.callStack.currentElement.currentPointer.container;
			throw n != null && (t = "(" + n.path.toString() + ") "), /* @__PURE__ */ Error("Story was running a function " + t + "when you called ChoosePathString(" + e + ") - this is almost certainly not not what you want! Full stack trace: \n" + this.state.callStack.callStackTrace);
		}
		this.state.PassArgumentsToEvaluationStack(n), this.ChoosePath(new p(e));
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
		return this.onMakeChoice !== null && this.onMakeChoice(n), n.threadAtGeneration === null ? _("choiceToChoose.threadAtGeneration") : n.targetPath === null ? _("choiceToChoose.targetPath") : (this.state.callStack.currentThread = n.threadAtGeneration, void this.ChoosePath(n.targetPath));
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
		let a = new te();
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
		this.state.callStack.Push(g.Tunnel), this._temporaryEvaluationContainer = e, this.state.GoToStart();
		let n = this.state.evaluationStack.length;
		return this.Continue(), this._temporaryEvaluationContainer = null, this.state.callStack.elements.length > t && this.state.PopCallStack(), this.state.evaluationStack.length > n ? this.state.PopEvaluationStack() : null;
	}
	CallExternalFunction(e, t) {
		if (e === null) return _("funcName");
		let n = this._externals.get(e), r = null, i = n !== void 0;
		if (i && !n.lookAheadSafe && this._state.inStringEvaluation && this.Error("External function " + e + " could not be called because 1) it wasn't marked as lookaheadSafe when BindExternalFunction was called and 2) the story is in the middle of string generation, either because choice text is being generated, or because you have ink like \"hello {func()}\". You can work around this by generating the result of your function into a temporary variable before the string or choice gets generated: ~ temp x = " + e + "()"), i && !n.lookAheadSafe && this._stateSnapshotAtLastNewline !== null) return void (this._sawLookaheadUnsafeFunctionAfterNewline = !0);
		if (!i) {
			if (this.allowExternalFunctionFallbacks) return r = this.KnotContainerWithName(e), this.Assert(r !== null, "Trying to call EXTERNAL function '" + e + "' which has not been bound, and fallback ink function could not be found."), this.state.callStack.Push(g.Function, void 0, this.state.outputStream.length), void (this.state.divertedPointer = O.StartOf(r));
			this.Assert(!1, "Trying to call EXTERNAL function '" + e + "' which has not been bound (and ink fallbacks disabled).");
		}
		let o = [];
		for (let e = 0; e < t; ++e) {
			let e = a(this.state.PopEvaluationStack(), b).valueObject;
			o.push(e);
		}
		o.reverse();
		let s = n.function(o), c = null;
		s == null ? c = new fe() : (c = b.Create(s), this.Assert(c !== null, "Could not create ink value from returned object of type " + typeof s)), this.state.PushEvaluationStack(c);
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
		if (arguments[0] instanceof w && (e = arguments[0]), arguments[0] instanceof v && (t = arguments[0]), e === null && t === null) {
			if (this.ValidateExternalBindings(this._mainContentContainer, n), this._hasValidatedExternals = !0, n.size == 0) this._hasValidatedExternals = !0;
			else {
				let e = "Error: Missing function binding for external";
				e += n.size > 1 ? "s" : "", e += ": '", e += Array.from(n).join("', '"), e += "' ", e += this.allowExternalFunctionFallbacks ? ", and no fallback ink function found." : " (ink fallbacks disabled)", this.Error(e);
			}
		} else if (e != null) {
			for (let t of e.content) t != null && t.hasValidName || this.ValidateExternalBindings(t, n);
			for (let [, t] of e.namedContent) this.ValidateExternalBindings(i(t, v), n);
		} else if (t != null) {
			let e = i(t, et);
			if (e && e.isExternal) {
				let t = e.targetPathString;
				if (t === null) return _("name");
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
			if (!(t instanceof b)) throw Error("Tried to get the value of a variable that isn't a standard type");
			let r = a(t, b);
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
		let t = new p(e), n = this.ContentAtPath(t).container;
		if (n === null) return _("flowContainer");
		for (;;) {
			let e = n.content[0];
			if (!(e instanceof w)) break;
			n = e;
		}
		let r = !1, a = null;
		for (let e of n.content) {
			let t = i(e, T);
			if (t != null) t.commandType == T.CommandType.BeginTag ? r = !0 : t.commandType == T.CommandType.EndTag && (r = !1);
			else {
				if (!r) break;
				{
					let t = i(e, S);
					t === null ? this.Error("Tag contained non-text content. Only plain text is allowed when using globalTags or TagsAtContentPath. If you want to evaluate dynamic content, you need to use story.Continue().") : (a === null && (a = []), t.value !== null && a.push(t.value));
				}
			}
		}
		return a;
	}
	BuildStringOfHierarchy() {
		let e = new te();
		return this.mainContentContainer.BuildStringOfHierarchy(e, 0, this.state.currentPointer.Resolve()), e.toString();
	}
	BuildStringOfContainer(e) {
		let t = new te();
		return e.BuildStringOfHierarchy(t, 0, this.state.currentPointer.Resolve()), t.toString();
	}
	NextContent() {
		if (this.state.previousPointer = this.state.currentPointer.copy(), !(!this.state.divertedPointer.isNull && (this.state.currentPointer = this.state.divertedPointer.copy(), this.state.divertedPointer = O.Null, this.VisitChangedContainersDueToDivert(), !this.state.currentPointer.isNull)) && !this.IncrementContentPointer()) {
			let e = !1;
			this.state.callStack.CanPop(g.Function) ? (this.state.PopCallStack(g.Function), this.state.inExpressionEvaluation && this.state.PushEvaluationStack(new fe()), e = !0) : this.state.callStack.canPopThread ? (this.state.callStack.PopThread(), e = !0) : this.state.TryExitFunctionEvaluationFromGame(), e && !this.state.currentPointer.isNull && this.NextContent();
		}
	}
	IncrementContentPointer() {
		let e = !0, t = this.state.callStack.currentElement.currentPointer.copy();
		if (t.index++, t.container === null) return _("pointer.container");
		for (; t.index >= t.container.content.length;) {
			e = !1;
			let n = i(t.container.parent, w);
			if (n instanceof w == 0) break;
			let r = n.content.indexOf(t.container);
			if (r == -1) break;
			if (t = new O(n, r), t.index++, e = !0, t.container === null) return _("pointer.container");
		}
		return e || (t = O.Null), this.state.callStack.currentElement.currentPointer = t.copy(), e;
	}
	TryFollowDefaultInvisibleChoice() {
		let e = this._state.currentChoices, t = e.filter(((e) => e.isInvisibleDefault));
		if (t.length == 0 || e.length > t.length) return !1;
		let n = t[0];
		return n.targetPath === null ? _("choice.targetPath") : n.threadAtGeneration === null ? _("choice.threadAtGeneration") : (this.state.callStack.currentThread = n.threadAtGeneration, this._stateSnapshotAtLastNewline !== null && (this.state.callStack.currentThread = this.state.callStack.ForkThread()), this.ChoosePath(n.targetPath, !1), !0);
	}
	NextSequenceShuffleIndex() {
		let e = i(this.state.PopEvaluationStack(), x);
		if (!(e instanceof x)) return this.Error("expected number of elements in sequence for shuffle index"), 0;
		let t = this.state.currentPointer.container;
		if (t === null) return _("seqContainer");
		if (e.value === null) return _("numElementsIntVal.value");
		let n = e.value, r = a(this.state.PopEvaluationStack(), x).value;
		if (r === null) return _("seqCount");
		let o = r / n, s = r % n, c = t.path.toString(), l = 0;
		for (let e = 0, t = c.length; e < t; e++) l += c.charCodeAt(e) || 0;
		let u = l + o + this.state.storySeed, d = new ni(Math.floor(u)), f = [];
		for (let e = 0; e < n; ++e) f.push(e);
		for (let e = 0; e <= s; ++e) {
			let t = d.next() % f.length, n = f[t];
			if (f.splice(t, 1), e == s) return n;
		}
		throw Error("Should never reach here");
	}
	Error(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1], n = new re(e);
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
li.inkVersionCurrent = 21, function(e) {
	var t;
	(t = e.OutputStateChange ||= {})[t.NoChange = 0] = "NoChange", t[t.ExtendedBeyondNewline = 1] = "ExtendedBeyondNewline", t[t.NewlineRemoved = 2] = "NewlineRemoved";
}(li ||= {});
var ui = class e extends _t {
	get flowLevel() {
		return k.Story;
	}
	get hadError() {
		return this._hadError;
	}
	get hadWarning() {
		return this._hadWarning;
	}
	constructor(t) {
		var r;
		super(null, t, null, !1, arguments.length > 1 && arguments[1] !== void 0 && arguments[1]), r = this, this._errorHandler = null, this._hadError = !1, this._hadWarning = !1, this._dontFlattenContainers = /* @__PURE__ */ new Set(), this._listDefs = /* @__PURE__ */ new Map(), this.constants = /* @__PURE__ */ new Map(), this.externals = /* @__PURE__ */ new Map(), this.countAllVisits = !1, this.ExportRuntime = function() {
			let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
			var t;
			r._errorHandler = e, r.constants = /* @__PURE__ */ new Map();
			for (let e of r.FindAll(dt)()) {
				let t = r.constants.get(e.constantName);
				if (t && !t.Equals(e.expression)) {
					let n = `CONST '${e.constantName}' has been redefined with a different value. Multiple definitions of the same CONST are valid so long as they contain the same value. Initial definition was on ${t.debugMetadata}.`;
					r.Error(n, e, !1);
				}
				r.constants.set(e.constantName, e.expression);
			}
			r._listDefs = /* @__PURE__ */ new Map();
			for (let e of r.FindAll(pn)()) (t = e.identifier) != null && t.name && r._listDefs.set(e.identifier?.name, e);
			r.externals = /* @__PURE__ */ new Map(), r.ResolveWeavePointNaming();
			let n = r.runtimeObject, i = new w();
			i.AddContent(T.EvalStart());
			let a = [];
			for (let [e, t] of r.variableDeclarations) if (t.isGlobalDeclaration) {
				if (t.listDefinition) r._listDefs.set(e, t.listDefinition), i.AddContent(t.listDefinition.runtimeObject), a.push(t.listDefinition.runtimeListDefinition);
				else {
					if (!t.expression) throw Error();
					t.expression.GenerateIntoContainer(i);
				}
				let n = new nt(e, !0);
				n.isGlobal = !0, i.AddContent(n);
			}
			i.AddContent(T.EvalEnd()), i.AddContent(T.End()), r.variableDeclarations.size > 0 && (i.name = "global decl", n.AddToNamedContentOnly(i)), n.AddContent(T.Done());
			let o = new li(n, a);
			return r.runtimeObject = o, r.hadError ? null : (r.FlattenContainersIn(n), r.ResolveReferences(r), r.hadError ? null : (o.ResetState(), o));
		}, this.ResolveList = (e) => this._listDefs.get(e) || null, this.ResolveListItem = function(e, t) {
			let n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : null, i = null;
			if (e) return (i = r._listDefs.get(e)) ? i.ItemNamed(t) : null;
			{
				let e = null, i = null;
				for (let [, a] of r._listDefs.entries()) {
					let o = a.ItemNamed(t);
					o && (e ? r.Error(`Ambiguous item name '${t}' found in multiple sets, including ${i.identifier} and ${a.identifier}`, n, !1) : (e = o, i = a));
				}
				return e;
			}
		}, this.FlattenContainersIn = (e) => {
			let t = /* @__PURE__ */ new Set();
			if (e.content) for (let n of e.content) {
				let e = i(n, w);
				e && t.add(e);
			}
			if (e.namedContent) for (let [, n] of e.namedContent) {
				let e = i(n, w);
				e && t.add(e);
			}
			for (let e of t) this.TryFlattenContainer(e), this.FlattenContainersIn(e);
		}, this.TryFlattenContainer = (e) => {
			if (e.namedContent && e.namedContent.size > 0 || e.hasValidName || this._dontFlattenContainers.has(e)) return;
			let t = i(e.parent, w);
			if (t) {
				let n = t.content.indexOf(e);
				t.content.splice(n, 1);
				let r = e.ownDebugMetadata;
				if (e.content) for (let i of e.content) i.parent = null, r !== null && i.ownDebugMetadata === null && (i.debugMetadata = r), t.InsertContent(i, n), n += 1;
			}
		}, this.Error = (e, t, r) => {
			let i = r ? n.Warning : n.Error, a = "";
			if (t instanceof f ? (a += "TODO: ", i = n.Author) : a += r ? "WARNING: " : "ERROR: ", t && t.debugMetadata !== null && t.debugMetadata.startLineNumber >= 1 && (t.debugMetadata.fileName != null && (a += `'${t.debugMetadata.fileName}' `), a += `line ${t.debugMetadata.startLineNumber}: `), e = a += e, this._errorHandler === null) throw Error(e);
			this._errorHandler(e, i), this._hadError = i === n.Error, this._hadWarning = i === n.Warning;
		}, this.ResetError = () => {
			this._hadError = !1, this._hadWarning = !1;
		}, this.IsExternal = (e) => this.externals.has(e), this.AddExternal = (e) => {
			this.externals.has(e.name) ? this.Error(`Duplicate EXTERNAL definition of '${e.name}'`, e, !1) : e.name && this.externals.set(e.name, e);
		}, this.DontFlattenContainer = (e) => {
			this._dontFlattenContainers.add(e);
		}, this.NameConflictError = (e, t, n, r) => {
			e.Error(`${r} '${t}': name has already been used for a ${n.typeName.toLowerCase()} on ${n.debugMetadata}`);
		}, this.CheckForNamingCollisions = function(t, n, a) {
			let o = (arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : "") || t.typeName;
			if (e.IsReservedKeyword(n?.name)) return void t.Error(`'${n}' cannot be used for the name of a ${o.toLowerCase()} because it's a reserved keyword`);
			if (rn.IsBuiltIn(n?.name || "")) return void t.Error(`'${n}' cannot be used for the name of a ${o.toLowerCase()} because it's a built in function`);
			let s = i(r.ContentWithNameAtLevel(n?.name || "", k.Knot), _t);
			if (s && (s !== t || a === tt.Arg)) return void r.NameConflictError(t, n?.name || "", s, o);
			if (a < tt.List) return;
			for (let [e, i] of r._listDefs) if (n?.name === e && t !== i && i.variableAssignment !== t && r.NameConflictError(t, n?.name, i, o), !(t instanceof dr)) for (let e of i.itemDefinitions) n?.name === e.name && r.NameConflictError(t, n?.name || "", e, o);
			if (a <= tt.Var) return;
			let c = n?.name && r.variableDeclarations.get(n?.name) || null;
			if (c && c !== t && c.isGlobalDeclaration && c.listDefinition == null && r.NameConflictError(t, n?.name || "", c, o), a < tt.SubFlowAndWeave) return;
			let l = new pt(n).ResolveFromContext(t);
			if (l && l !== t) r.NameConflictError(t, n?.name || "", l, o);
			else if (!(a < tt.Arg) && a !== tt.Arg) {
				let e = i(t, _t);
				if ((e ||= ht(t)) && e.hasParameters && e.args) {
					for (let r of e.args) if (r.identifier?.name === n?.name) return void t.Error(`${o} '${n}': name has already been used for a argument to ${e.identifier} on ${e.debugMetadata}`);
				}
			}
		};
	}
	get typeName() {
		return "Story";
	}
	PreProcessTopLevelObjects(e) {
		super.PreProcessTopLevelObjects(e);
		let t = [];
		for (let n of e) if (n instanceof sr) {
			let r = n, i = e.indexOf(n);
			if (e.splice(i, 1), r.includedStory) {
				let n = [], a = r.includedStory;
				if (a.content != null) {
					for (let e of a.content) e instanceof _t ? t.push(e) : n.push(e);
					n.push(new ut("\n")), e.splice(i, 0, ...n);
				}
			}
		}
		e.splice(0, 0, ...t);
	}
};
ui.IsReservedKeyword = (e) => {
	switch (e) {
		case "true":
		case "false":
		case "not":
		case "return":
		case "else":
		case "VAR":
		case "CONST":
		case "temp":
		case "LIST":
		case "function": return !0;
	}
	return !1;
};
var di = class e extends de {
	get isSingleString() {
		return this.content.length === 1 && this.content[0] instanceof ut;
	}
	constructor(e) {
		super(), this.GenerateIntoContainer = (e) => {
			e.AddContent(T.BeginString());
			for (let t of this.content) e.AddContent(t.runtimeObject);
			e.AddContent(T.EndString());
		}, this.toString = () => {
			let e = "";
			for (let t of this.content) e += t;
			return e;
		}, this.AddContent(e);
	}
	get typeName() {
		return "String";
	}
	Equals(t) {
		let n = i(t, e);
		return n === null || !this.isSingleString || !n.isSingleString ? !1 : this.toString() === n.toString();
	}
}, fi = class extends d {
	constructor(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1];
		super(), this.GenerateRuntimeObject = () => this.isStart ? T.BeginTag() : T.EndTag(), this.toString = () => this.isStart ? "#StartTag" : "#EndTag", this.isStart = e, this.inChoice = t;
	}
	get typeName() {
		return "Tag";
	}
}, pi = class {
	constructor(e) {
		this.rootPath = e, this.ResolveInkFilename = () => {
			throw Error("Can't resolve filename because no FileHandler was provided when instantiating the parser / compiler.");
		}, this.LoadInkFileContents = () => {
			throw Error("Can't load ink content because no FileHandler was provided when instantiating the parser / compiler.");
		};
	}
}, j = class e extends st {
	get fileHandler() {
		if (!this._fileHandler) throw Error("No FileHandler defined");
		return this._fileHandler;
	}
	set fileHandler(e) {
		this._fileHandler = e;
	}
	constructor(t) {
		var a;
		let o = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null, s = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : null, c = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : null, l = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : null;
		if (super(t), a = this, this.ParseStory = () => new ui(this.StatementsAtLevel(fr.Top), this._rootParser !== this), this.SeparatedList = (e, t) => {
			let n = this.Parse(e);
			if (n === null) return null;
			let r = [];
			for (r.push(n);;) {
				let n = this.BeginRule();
				if (t() === null) {
					this.FailRule(n);
					break;
				}
				let i = this.Parse(e);
				if (i === null) {
					this.FailRule(n);
					break;
				}
				this.SucceedRule(n), r.push(i);
			}
			return r;
		}, this.CreateDebugMetadata = (e, t) => {
			let n = new er();
			return n.startLineNumber = (e?.lineIndex || 0) + 1, n.endLineNumber = t.lineIndex + 1, n.startCharacterNumber = (e?.characterInLineIndex || 0) + 1, n.endCharacterNumber = t.characterInLineIndex + 1, n.fileName = this._filename, n;
		}, this.RuleDidSucceed = (e, t, n) => {
			let r = i(e, d);
			r && (r.debugMetadata = this.CreateDebugMetadata(t, n));
			let a = Array.isArray(e) ? e : null;
			if (a !== null) for (let e of a) i(e, d) && (e.hasOwnDebugMetadata || (e.debugMetadata = this.CreateDebugMetadata(t, n)));
			let o = i(e, gt);
			o != null && (o.debugMetadata = this.CreateDebugMetadata(t, n));
		}, this.OnStringParserError = function(e, t) {
			let r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : 0, i = arguments.length > 3 && arguments[3] !== void 0 && arguments[3], o = i ? "WARNING:" : "ERROR:";
			if (a._filename !== null && (o += ` '${a._filename}'`), o += ` line ${r + 1}: ${e}`, a._externalErrorHandler === null) throw Error(o);
			a._externalErrorHandler(o, i ? n.Warning : n.Error);
		}, this.AuthorWarning = () => {
			this.Whitespace();
			let e = this.Parse(this.IdentifierWithMetadata);
			if (e === null || e.name !== "TODO") return null;
			this.Whitespace(), this.ParseString(":"), this.Whitespace();
			let t = this.ParseUntilCharactersFromString("\n\r");
			return t ? new f(t) : null;
		}, this.ExtendIdentifierCharacterRanges = (t) => {
			let n = e.ListAllCharacterRanges();
			for (let e of n) t.AddCharacters(e.ToCharacterSet());
		}, this._parsingChoice = !1, this.Choice = () => {
			let e = !0, t = this.Interleave(this.OptionalExclude(this.Whitespace), this.String("*"));
			if (!t) {
				if ((t = this.Interleave(this.OptionalExclude(this.Whitespace), this.String("+"))) === null) return null;
				e = !1;
			}
			let n = this.Parse(this.BracketedName);
			this.Whitespace(), n != null && this.Newline();
			let r = this.Parse(this.ChoiceCondition);
			if (this.Whitespace(), this._parsingChoice) throw Error("Already parsing a choice - shouldn't have nested choices");
			this._parsingChoice = !0;
			let a = null, o = this.Parse(this.MixedTextAndLogic);
			o && (a = new en(o));
			let s = null, c = null, l = this.ParseString("[") !== null;
			if (l) {
				this.EndTagIfNecessary(a);
				let e = this.Parse(this.MixedTextAndLogic);
				e !== null && (s = new en(e)), this.Expect(this.String("]"), "closing ']' for weave-style option"), this.EndTagIfNecessary(s);
				let t = this.Parse(this.MixedTextAndLogic);
				t !== null && (c = new en(t));
			}
			this.Whitespace(), this.EndTagIfNecessary(c ?? a);
			let u = this.Parse(this.MultiDivert);
			this._parsingChoice = !1, this.Whitespace();
			let d = !a && !c && !s;
			if (d && u === null && this.Warning("Choice is completely empty. Interpretting as a default fallback choice. Add a divert arrow to remove this warning: * ->"), a || !l || s || this.Warning("Blank choice - if you intended a default fallback choice, use the `* ->` syntax"), c ||= new en(), this.EndTagIfNecessary(c), u !== null) for (let e of u) {
				let t = i(e, sn);
				t && t.isEmpty || c.AddContent(e);
			}
			c.AddContent(new ut("\n"));
			let f = new rt(a, s, c);
			return n && (f.identifier = n), f.indentationDepth = t.length, f.hasWeaveStyleInlineBrackets = l, f.condition = r, f.onceOnly = e, f.isInvisibleDefault = d, f;
		}, this.ChoiceCondition = () => {
			let e = this.Interleave(this.ChoiceSingleCondition, this.ChoiceConditionsSpace);
			return e === null ? null : e.length === 1 ? e[0] : new an(e);
		}, this.ChoiceConditionsSpace = () => (this.Newline(), this.Whitespace(), ot), this.ChoiceSingleCondition = () => {
			if (this.ParseString("{") === null) return null;
			let e = this.Expect(this.Expression, "choice condition inside { }");
			return this.DisallowIncrement(e), this.Expect(this.String("}"), "closing '}' for choice condition"), e;
		}, this.Gather = () => {
			let e = this.Parse(this.GatherDashes);
			if (e === null) return null;
			let t = Number(e), n = new ft(this.Parse(this.BracketedName), t);
			return this.Newline(), n;
		}, this.GatherDashes = () => {
			this.Whitespace();
			let e = 0;
			for (; this.ParseDashNotArrow() !== null;) e += 1, this.Whitespace();
			return e === 0 ? null : e;
		}, this.ParseDashNotArrow = () => {
			let e = this.BeginRule();
			return this.ParseString("->") === null && this.ParseSingleCharacter() === "-" ? this.SucceedRule(e) : this.FailRule(e);
		}, this.BracketedName = () => {
			if (this.ParseString("(") === null) return null;
			this.Whitespace();
			let e = this.Parse(this.IdentifierWithMetadata);
			return e === null ? null : (this.Whitespace(), this.Expect(this.String(")"), "closing ')' for bracketed name"), e);
		}, this.InnerConditionalContent = (e) => {
			if (e === void 0) {
				let e = this.Parse(this.ConditionExpression), t = this.Parse((() => this.InnerConditionalContent(e)));
				return t === null ? null : t;
			}
			let t, n = e !== null, r = this.Parse(this.Newline) === null;
			if (r && !n) return null;
			if (r) t = this.InlineConditionalBranches();
			else {
				if ((t = this.MultilineConditionalBranches()) === null) {
					if (e) {
						let e = this.StatementsAtLevel(fr.InnerBlock);
						if (e !== null) {
							t = [new gn(e)];
							let n = this.Parse(this.SingleMultilineCondition);
							n && (n.isElse ||= (this.ErrorWithParsedObject("Expected an '- else:' clause here rather than an extra condition", n), !0), t.push(n));
						}
					}
					if (t === null) return null;
				} else if (t.length === 1 && t[0].isElse && e) {
					let e = new gn(null);
					e.isTrueBranch = !0, t.unshift(e);
				}
				if (e) {
					let e = !1;
					for (let n = 0; n < t.length; ++n) {
						let r = t[n], i = n === t.length - 1;
						r.ownExpression ? (r.matchingEquality = !0, e = !0) : e && i ? (r.matchingEquality = !0, r.isElse = !0) : !i && t.length > 2 ? this.ErrorWithParsedObject("Only final branch can be an 'else'. Did you miss a ':'?", r) : n === 0 ? r.isTrueBranch = !0 : r.isElse = !0;
					}
				} else {
					for (let e = 0; e < t.length; ++e) {
						let n = t[e], r = e === t.length - 1;
						if (n.ownExpression === null) {
							if (r) n.isElse = !0;
							else if (n.isElse) {
								let e = t[t.length - 1];
								e.isElse ? this.ErrorWithParsedObject("Multiple 'else' cases. Can have a maximum of one, at the end.", e) : this.ErrorWithParsedObject("'else' case in conditional should always be the final one", n);
							} else this.ErrorWithParsedObject("Branch doesn't have condition. Are you missing a ':'? ", n);
						}
					}
					t.length === 1 && t[0].ownExpression === null && this.ErrorWithParsedObject("Condition block with no conditions", t[0]);
				}
			}
			if (t === null) return null;
			for (let e of t) e.isInline = r;
			return new lt(e, t);
		}, this.InlineConditionalBranches = () => {
			let e = this.Interleave(this.MixedTextAndLogic, this.Exclude(this.String("|")), null, !1);
			if (e === null || e.length === 0) return null;
			let t = [];
			if (e.length > 2) this.Error("Expected one or two alternatives separated by '|' in inline conditional");
			else {
				let n = new gn(e[0]);
				if (n.isTrueBranch = !0, t.push(n), e.length > 1) {
					let n = new gn(e[1]);
					n.isElse = !0, t.push(n);
				}
			}
			return t;
		}, this.MultilineConditionalBranches = () => {
			this.MultilineWhitespace();
			let e = this.OneOrMore(this.SingleMultilineCondition);
			return e === null ? null : (this.MultilineWhitespace(), e);
		}, this.SingleMultilineCondition = () => {
			if (this.Whitespace(), this.ParseString("->") !== null || this.ParseString("-") === null) return null;
			this.Whitespace();
			let e = null, t = this.Parse(this.ElseExpression) !== null;
			t || (e = this.Parse(this.ConditionExpression));
			let n = this.StatementsAtLevel(fr.InnerBlock);
			e === null && n === null && (this.Error("expected content for the conditional branch following '-'"), n = [new ut("")]), this.MultilineWhitespace();
			let r = new gn(n);
			return r.ownExpression = e, r.isElse = t, r;
		}, this.ConditionExpression = () => {
			let e = this.Parse(this.Expression);
			return e === null ? null : (this.DisallowIncrement(e), this.Whitespace(), this.ParseString(":") === null ? null : e);
		}, this.ElseExpression = () => this.ParseString("else") === null ? null : (this.Whitespace(), this.ParseString(":") === null ? null : ot), this._nonTextPauseCharacters = null, this._nonTextEndCharacters = null, this._notTextEndCharactersChoice = null, this._notTextEndCharactersString = null, this.TrimEndWhitespace = (e, t) => {
			if (e.length > 0) {
				let n = e.length - 1, r = e[n];
				if (r instanceof ut) {
					let i = r;
					i.text = i.text.replace(/* @__PURE__ */ new RegExp(/[ \t]+$/g), ""), t ? i.text += " " : i.text.length === 0 && (e.splice(n, 1), this.TrimEndWhitespace(e, !1));
				}
			}
		}, this.LineOfMixedTextAndLogic = () => {
			this.Parse(this.Whitespace);
			let e = this.Parse(this.MixedTextAndLogic);
			if (!e || !e.length) return null;
			let t = e[0];
			return t && t.text && t.text.startsWith("return") && this.Warning("Do you need a '~' before 'return'? If not, perhaps use a glue: <> (since it's lowercase) or rewrite somehow?"), e.length === 0 ? null : (e[e.length - 1] instanceof sn || this.TrimEndWhitespace(e, !1), this.EndTagIfNecessary(e), e.length > 0 && e[0] instanceof fi && e[0].isStart || e.push(new ut("\n")), this.Expect(this.EndOfLine, "end of line", this.SkipToNextLine), e);
		}, this.MixedTextAndLogic = () => {
			this.ParseObject(this.Spaced(this.String("~"))) !== null && this.Error("You shouldn't use a '~' here - tildas are for logic that's on its own line. To do inline logic, use { curly braces } instead");
			let e = this.Interleave(this.Optional(this.ContentText), this.Optional(this.InlineLogicOrGlueOrStartTag));
			if (!this._parsingChoice) {
				let t = this.Parse(this.MultiDivert);
				t !== null && (e === null && (e = []), this.EndTagIfNecessary(e), this.TrimEndWhitespace(e, !0), e.push(...t));
			}
			return e || null;
		}, this.ContentText = () => this.ContentTextAllowingEscapeChar(), this.ContentTextAllowingEscapeChar = () => {
			let e = null;
			for (;;) {
				let t = this.Parse(this.ContentTextNoEscape), n = this.ParseString("\\") !== null;
				if (!n && t === null) break;
				e === null && (e = ""), t !== null && (e += String(t)), n && (e += this.ParseSingleCharacter());
			}
			return e === null ? null : new ut(e);
		}, this.ContentTextNoEscape = () => {
			this._nonTextPauseCharacters === null && (this._nonTextPauseCharacters = new D("-<")), this._nonTextEndCharacters === null && (this._nonTextEndCharacters = new D("{}|\n\r\\#"), this._notTextEndCharactersChoice = new D(this._nonTextEndCharacters), this._notTextEndCharactersChoice.AddCharacters("[]"), this._notTextEndCharactersString = new D(this._nonTextEndCharacters), this._notTextEndCharactersString.AddCharacters("\""));
			let e = null;
			e = this.parsingStringExpression ? this._notTextEndCharactersString : this._parsingChoice ? this._notTextEndCharactersChoice : this._nonTextEndCharacters;
			let t = this.ParseUntil((() => this.OneOf([
				this.ParseDivertArrow,
				this.ParseThreadArrow,
				this.EndOfLine,
				this.Glue
			])), this._nonTextPauseCharacters, e);
			return t === null ? null : t;
		}, this.MultiDivert = () => {
			this.Whitespace();
			let e = [], t = this.Parse(this.StartThread);
			if (t) return e = [t];
			let n = this.Interleave(this.ParseDivertArrowOrTunnelOnwards, this.DivertIdentifierWithArguments);
			if (!n) return null;
			e = [], this.EndTagIfNecessary(e);
			for (let t = 0; t < n.length; ++t) if (t % 2 == 0) {
				if (n[t] === "->->") {
					t === 0 || t === n.length - 1 || t === n.length - 2 || this.Error("Tunnel onwards '->->' must only come at the begining or the start of a divert");
					let r = new dn();
					t < n.length - 1 && (r.divertAfter = i(n[t + 1], sn)), e.push(r);
					break;
				}
			} else {
				let r = n[t];
				t < n.length - 1 && (r.isTunnel = !0), e.push(r);
			}
			if (e.length === 0 && n.length === 1) {
				let t = new sn(null);
				t.isEmpty = !0, e.push(t), this._parsingChoice || this.Error("Empty diverts (->) are only valid on choices");
			}
			return e;
		}, this.StartThread = () => {
			if (this.Whitespace(), this.ParseThreadArrow() === null) return null;
			this.Whitespace();
			let e = this.Expect(this.DivertIdentifierWithArguments, "target for new thread", (() => new sn(null)));
			return e.isThread = !0, e;
		}, this.DivertIdentifierWithArguments = () => {
			this.Whitespace();
			let e = this.Parse(this.DotSeparatedDivertPathComponents);
			if (!e) return null;
			this.Whitespace();
			let t = this.Parse(this.ExpressionFunctionCallArguments);
			return this.Whitespace(), new sn(new pt(e), t);
		}, this.SingleDivert = () => {
			let e = this.Parse(this.MultiDivert);
			if (!e || e.length !== 1 || e[0] instanceof dn) return null;
			let t = e[0];
			return t.isTunnel ? null : t;
		}, this.DotSeparatedDivertPathComponents = () => this.Interleave(this.Spaced(this.IdentifierWithMetadata), this.Exclude(this.String("."))), this.ParseDivertArrowOrTunnelOnwards = () => {
			let e = 0;
			for (; this.ParseString("->") !== null;) e += 1;
			return e === 0 ? null : e === 1 ? "->" : (e === 2 || this.Error("Unexpected number of arrows in divert. Should only have '->' or '->->'"), "->->");
		}, this.ParseDivertArrow = () => this.ParseString("->"), this.ParseThreadArrow = () => this.ParseString("<-"), this._binaryOperators = [], this._maxBinaryOpLength = 0, this.TempDeclarationOrAssignment = () => {
			this.Whitespace();
			let e = this.ParseTempKeyword();
			this.Whitespace();
			let t = null;
			if ((t = e ? this.Expect(this.IdentifierWithMetadata, "variable name") : this.Parse(this.IdentifierWithMetadata)) === null) return null;
			this.Whitespace();
			let n = this.ParseString("+") !== null, r = this.ParseString("-") !== null;
			if (n && r && this.Error("Unexpected sequence '+-'"), this.ParseString("=") === null) return e && this.Error("Expected '='"), null;
			let i = this.Expect(this.Expression, "value expression to be assigned");
			return n || r ? new or(t, i, n) : new mn({
				variableIdentifier: t,
				assignedExpression: i,
				isTemporaryNewDeclaration: e
			});
		}, this.DisallowIncrement = (e) => {
			e instanceof or && this.Error("Can't use increment/decrement here. It can only be used on a ~ line");
		}, this.ParseTempKeyword = () => {
			let e = this.BeginRule();
			return this.Parse(this.Identifier) === "temp" ? (this.SucceedRule(e), !0) : (this.FailRule(e), !1);
		}, this.ReturnStatement = () => (this.Whitespace(), this.Parse(this.Identifier) === "return" ? (this.Whitespace(), new mt(this.Parse(this.Expression))) : null), this.Expression = function() {
			let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : 0;
			a.Whitespace();
			let t = a.ExpressionUnary();
			if (t === null) return null;
			for (a.Whitespace();;) {
				let n = a.BeginRule(), r = a.ParseInfixOperator();
				if (!(r !== null && r.precedence > e)) {
					a.FailRule(n);
					break;
				}
				{
					let e = `right side of '${r.type}' expression`, i = a.Expect((() => a.ExpressionInfixRight(t, r)), e);
					if (i === null) return a.FailRule(n), null;
					t = a.SucceedRule(n, i);
				}
			}
			return a.Whitespace(), t;
		}, this.ExpressionUnary = () => {
			let e = this.Parse(this.ExpressionDivertTarget);
			if (e !== null) return e;
			let t = this.OneOf([this.String("-"), this.String("!")]);
			t === null && (t = this.Parse(this.ExpressionNot)), this.Whitespace();
			let n = this.OneOf([
				this.ExpressionList,
				this.ExpressionParen,
				this.ExpressionFunctionCall,
				this.ExpressionVariableName,
				this.ExpressionLiteral
			]);
			if (n === null && t !== null && (n = this.ExpressionUnary()), n === null) return null;
			t !== null && (n = me.WithInner(n, t)), this.Whitespace();
			let r = this.OneOf([this.String("++"), this.String("--")]);
			if (r !== null) {
				let e = r === "++";
				n instanceof nn ? n = new or(n.identifier, e) : this.Error(`can only increment and decrement variables, but saw '${n}'.`);
			}
			return n;
		}, this.ExpressionNot = () => {
			let e = this.Identifier();
			return e === "not" ? e : null;
		}, this.ExpressionLiteral = () => this.OneOf([
			this.ExpressionFloat,
			this.ExpressionInt,
			this.ExpressionBool,
			this.ExpressionString
		]), this.ExpressionDivertTarget = () => {
			this.Whitespace();
			let e = this.Parse(this.SingleDivert);
			return !e || e && e.isThread ? null : (this.Whitespace(), new on(e));
		}, this.ExpressionInt = () => {
			let e = this.ParseInt();
			return e === null ? null : new pe(e, "int");
		}, this.ExpressionFloat = () => {
			let e = this.ParseFloat();
			return e === null ? null : new pe(e, "float");
		}, this.ExpressionString = () => {
			if (this.ParseString("\"") === null) return null;
			this.parsingStringExpression = !0;
			let e = this.Parse(this.MixedTextAndLogic);
			return this.Expect(this.String("\""), "close quote for string expression"), this.parsingStringExpression = !1, e === null ? e = [new ut("")] : e.find(((e) => e instanceof sn)) && this.Error("String expressions cannot contain diverts (->)"), new di(e);
		}, this.ExpressionBool = () => {
			let e = this.Parse(this.Identifier);
			return e === "true" ? new pe(!0, "bool") : e === "false" ? new pe(!1, "bool") : null;
		}, this.ExpressionFunctionCall = () => {
			let e = this.Parse(this.IdentifierWithMetadata);
			if (e === null) return null;
			this.Whitespace();
			let t = this.Parse(this.ExpressionFunctionCallArguments);
			return t === null ? null : new rn(e, t);
		}, this.ExpressionFunctionCallArguments = () => {
			if (this.ParseString("(") === null) return null;
			let e = this.Exclude(this.String(",")), t = this.Interleave(this.Expression, e);
			return t === null && (t = []), this.Whitespace(), this.Expect(this.String(")"), "closing ')' for function call"), t;
		}, this.ExpressionVariableName = () => {
			let e = this.Interleave(this.IdentifierWithMetadata, this.Exclude(this.Spaced(this.String("."))));
			return e === null || ui.IsReservedKeyword(e[0].name) ? null : new nn(e);
		}, this.ExpressionParen = () => {
			if (this.ParseString("(") === null) return null;
			let e = this.Parse(this.Expression);
			return e === null ? null : (this.Whitespace(), this.Expect(this.String(")"), "closing parenthesis ')' for expression"), e);
		}, this.ExpressionInfixRight = (e, t) => {
			if (!e) return null;
			this.Whitespace();
			let n = this.Parse((() => this.Expression(t.precedence)));
			return n ? new he(e, n, t.type) : null;
		}, this.ParseInfixOperator = () => {
			for (let e of this._binaryOperators) {
				let t = this.BeginRule();
				if (this.ParseString(e.type) !== null) {
					if (e.requireWhitespace && this.Whitespace() === null) {
						this.FailRule(t);
						continue;
					}
					return this.SucceedRule(t, e);
				}
				this.FailRule(t);
			}
			return null;
		}, this.ExpressionList = () => {
			if (this.Whitespace(), this.ParseString("(") === null) return null;
			this.Whitespace();
			let e = this.SeparatedList(this.ListMember, this.Spaced(this.String(",")));
			return this.Whitespace(), this.ParseString(")") === null ? null : new ur(e);
		}, this.ListMember = () => {
			this.Whitespace();
			let e = this.Parse(this.IdentifierWithMetadata);
			if (e === null) return null;
			if (this.ParseString(".") !== null) {
				let t = this.Expect(this.IdentifierWithMetadata, `element name within the set ${e}`);
				e.name += `.${t?.name}`;
			}
			return this.Whitespace(), e;
		}, this.RegisterExpressionOperators = () => {
			this.RegisterBinaryOperator("&&", 1), this.RegisterBinaryOperator("||", 1), this.RegisterBinaryOperator("and", 1, !0), this.RegisterBinaryOperator("or", 1, !0), this.RegisterBinaryOperator("==", 2), this.RegisterBinaryOperator(">=", 2), this.RegisterBinaryOperator("<=", 2), this.RegisterBinaryOperator("<", 2), this.RegisterBinaryOperator(">", 2), this.RegisterBinaryOperator("!=", 2), this.RegisterBinaryOperator("?", 3), this.RegisterBinaryOperator("has", 3, !0), this.RegisterBinaryOperator("!?", 3), this.RegisterBinaryOperator("hasnt", 3, !0), this.RegisterBinaryOperator("^", 3), this.RegisterBinaryOperator("+", 4), this.RegisterBinaryOperator("-", 5), this.RegisterBinaryOperator("*", 6), this.RegisterBinaryOperator("/", 7), this.RegisterBinaryOperator("%", 8), this.RegisterBinaryOperator("mod", 8, !0);
		}, this.RegisterBinaryOperator = function(e, t) {
			let n = new cr(e, t, arguments.length > 2 && arguments[2] !== void 0 && arguments[2]);
			a._binaryOperators.push(n), a._maxBinaryOpLength = Math.max(a._maxBinaryOpLength, e.length);
		}, this._openFilenames = [], this.IncludeStatement = () => {
			if (this.Whitespace(), this.ParseString("INCLUDE") === null) return null;
			this.Whitespace();
			let t = this.Expect((() => this.ParseUntilCharactersFromString("\n\r")), "filename for include statement");
			t = t.replace(/* @__PURE__ */ new RegExp(/[ \t]+$/g), "");
			let n = this.fileHandler.ResolveInkFilename(t, this._filename);
			if (this.FilenameIsAlreadyOpen(n)) return this.Error(`Recursive INCLUDE detected: '${n}' is already open.`), this.ParseUntilCharactersFromString("\r\n"), new sr(null);
			this.AddOpenFilename(n);
			let r = null, i = "";
			try {
				i = this._rootParser.fileHandler.LoadInkFileContents(n, this._filename);
			} catch (e) {
				this.Error(`Failed to load: '${t}'.
Error:${e}`);
			}
			return i != null && (r = new e(i, t, this._externalErrorHandler, this._rootParser, this.fileHandler).ParseStory()), this.RemoveOpenFilename(n), new sr(r);
		}, this.FilenameIsAlreadyOpen = (e) => this._rootParser._openFilenames.includes(e), this.AddOpenFilename = (e) => {
			this._rootParser._openFilenames.push(e);
		}, this.RemoveOpenFilename = (e) => {
			this._rootParser._openFilenames.splice(this._rootParser._openFilenames.indexOf(e), 1);
		}, this.KnotDefinition = () => {
			let e = this.Parse(this.KnotDeclaration);
			if (e === null) return null;
			this.Expect(this.EndOfLine, "end of line after knot name definition", this.SkipToNextLine);
			let t = this.Expect((() => this.StatementsAtLevel(fr.Knot)), "at least one line within the knot", this.KnotStitchNoContentRecoveryRule);
			return new lr(e.name, t, e.args, e.isFunction);
		}, this.KnotDeclaration = () => {
			if (this.Whitespace(), this.KnotTitleEquals() === null) return null;
			this.Whitespace();
			let e = this.Parse(this.IdentifierWithMetadata), t, n = e?.name === "function";
			n ? (this.Expect(this.Whitespace, "whitespace after the 'function' keyword"), t = this.Parse(this.IdentifierWithMetadata)) : t = e, t === null && (this.Error("Expected the name of the " + (n ? "function" : "knot")), t = new gt("")), this.Whitespace();
			let r = this.Parse(this.BracketedKnotDeclArguments);
			return this.Whitespace(), this.Parse(this.KnotTitleEquals), new nr(t, r, n);
		}, this.KnotTitleEquals = () => {
			let e = this.ParseCharactersFromString("=");
			return e === null || e.length <= 1 ? null : e;
		}, this.StitchDefinition = () => {
			let e = this.Parse(this.StitchDeclaration);
			if (e === null) return null;
			this.Expect(this.EndOfLine, "end of line after stitch name", this.SkipToNextLine);
			let t = this.Expect((() => this.StatementsAtLevel(fr.Stitch)), "at least one line within the stitch", this.KnotStitchNoContentRecoveryRule);
			return new pr(e.name, t, e.args, e.isFunction);
		}, this.StitchDeclaration = () => {
			if (this.Whitespace(), this.ParseString("=") === null || this.ParseString("=") !== null) return null;
			this.Whitespace();
			let e = this.ParseString("function") !== null;
			e && this.Whitespace();
			let t = this.Parse(this.IdentifierWithMetadata);
			if (t === null) return null;
			this.Whitespace();
			let n = this.Parse(this.BracketedKnotDeclArguments);
			return this.Whitespace(), new nr(t, n, e);
		}, this.KnotStitchNoContentRecoveryRule = () => (this.ParseUntil(this.KnotDeclaration, new D("="), null), [new ut("<ERROR IN FLOW>")]), this.BracketedKnotDeclArguments = () => {
			if (this.ParseString("(") === null) return null;
			let e = this.Interleave(this.Spaced(this.FlowDeclArgument), this.Exclude(this.String(",")));
			return this.Expect(this.String(")"), "closing ')' for parameter list"), e === null && (e = []), e;
		}, this.FlowDeclArgument = () => {
			let e = this.Parse(this.IdentifierWithMetadata);
			this.Whitespace();
			let t = this.ParseDivertArrow();
			this.Whitespace();
			let n = this.Parse(this.IdentifierWithMetadata);
			if (e == null && n === null) return null;
			let i = new r();
			return t !== null && (i.isDivertTarget = !0), e !== null && e.name === "ref" ? (n === null && this.Error("Expected an parameter name after 'ref'"), i.identifier = n, i.isByReference = !0) : (i.identifier = i.isDivertTarget ? n : e, i.identifier === null && this.Error("Expected an parameter name"), i.isByReference = !1), i;
		}, this.ExternalDeclaration = () => {
			this.Whitespace();
			let e = this.Parse(this.IdentifierWithMetadata);
			if (e === null || e.name != "EXTERNAL") return null;
			this.Whitespace();
			let t = this.Expect(this.IdentifierWithMetadata, "name of external function") || new gt("");
			this.Whitespace();
			let n = this.Expect(this.BracketedKnotDeclArguments, `declaration of arguments for EXTERNAL, even if empty, i.e. 'EXTERNAL ${t}()'`);
			return n === null && (n = []), new tr(t, n.map(((e) => e.identifier?.name)).filter(u));
		}, this._identifierCharSet = null, this.LogicLine = () => {
			if (this.Whitespace(), this.ParseString("~") === null) return null;
			this.Whitespace();
			let e = this.Expect((() => this.OneOf([
				this.ReturnStatement,
				this.TempDeclarationOrAssignment,
				this.Expression
			])), "expression after '~'", this.SkipToNextLine);
			if (e === null) return new en();
			e instanceof de && !(e instanceof rn || e instanceof or) && this.Error("Logic following a '~' can't be that type of expression. It can only be something like:\n	~ return\n	~ var x = blah\n	~ x++\n	~ myFunction()");
			let t = i(e, rn);
			return t && (t.shouldPopReturnedValue = !0), e.Find(rn)() !== null && (e = new en(e, new ut("\n"))), this.Expect(this.EndOfLine, "end of line", this.SkipToNextLine), e;
		}, this.VariableDeclaration = () => {
			if (this.Whitespace(), this.Parse(this.Identifier) !== "VAR") return null;
			this.Whitespace();
			let e = this.Expect(this.IdentifierWithMetadata, "variable name");
			this.Whitespace(), this.Expect(this.String("="), "the '=' for an assignment of a value, e.g. '= 5' (initial values are mandatory)"), this.Whitespace();
			let t = this.Expect(this.Expression, "initial value for ");
			return t ? (t instanceof pe || t instanceof di || t instanceof on || t instanceof nn || t instanceof ur || this.Error("initial value for a variable must be a number, constant, list or divert target"), this.Parse(this.ListElementDefinitionSeparator) === null ? t instanceof di && (t.isSingleString || this.Error("Constant strings cannot contain any logic.")) : this.Error("Unexpected ','. If you're trying to declare a new list, use the LIST keyword, not VAR"), new mn({
				assignedExpression: t,
				isGlobalDeclaration: !0,
				variableIdentifier: e
			})) : null;
		}, this.ListDeclaration = () => {
			if (this.Whitespace(), this.Parse(this.Identifier) != "LIST") return null;
			this.Whitespace();
			let e = this.Expect(this.IdentifierWithMetadata, "list name");
			this.Whitespace(), this.Expect(this.String("="), "the '=' for an assignment of the list definition"), this.Whitespace();
			let t = this.Expect(this.ListDefinition, "list item names");
			return t ? (t.identifier = new gt(e.name), new mn({
				variableIdentifier: e,
				listDef: t
			})) : null;
		}, this.ListDefinition = () => {
			this.AnyWhitespace();
			let e = this.SeparatedList(this.ListElementDefinition, this.ListElementDefinitionSeparator);
			return e === null ? null : new pn(e);
		}, this.ListElementDefinitionSeparator = () => (this.AnyWhitespace(), this.ParseString(",") === null ? null : (this.AnyWhitespace(), ",")), this.ListElementDefinition = () => {
			let e = this.ParseString("(") !== null, t = e;
			this.Whitespace();
			let n = this.Parse(this.IdentifierWithMetadata);
			if (n === null) return null;
			this.Whitespace(), e && this.ParseString(")") != null && (t = !1, this.Whitespace());
			let r = null;
			if (this.ParseString("=") !== null) {
				this.Whitespace();
				let e = this.Expect(this.ExpressionInt, "value to be assigned to list item");
				e !== null && (r = e.value), t && (this.Whitespace(), this.ParseString(")") !== null && (t = !1));
			}
			return t && this.Error("Expected closing ')'"), new dr(n, e, r);
		}, this.ConstDeclaration = () => {
			if (this.Whitespace(), this.Parse(this.Identifier) !== "CONST") return null;
			this.Whitespace();
			let e = this.Expect(this.IdentifierWithMetadata, "constant name");
			this.Whitespace(), this.Expect(this.String("="), "the '=' for an assignment of a value, e.g. '= 5' (initial values are mandatory)"), this.Whitespace();
			let t = this.Expect(this.Expression, "initial value for ");
			return t instanceof pe || t instanceof on || t instanceof di ? t instanceof di && (t.isSingleString || this.Error("Constant strings cannot contain any logic.")) : this.Error("initial value for a constant must be a number or divert target"), new dt(e, t);
		}, this.InlineLogicOrGlueOrStartTag = () => this.OneOf([
			this.InlineLogic,
			this.Glue,
			this.StartTag
		]), this.Glue = () => this.ParseString("<>") === null ? null : new ir(new ar()), this.InlineLogic = () => {
			if (this.ParseString("{") === null) return null;
			let e = this.parsingStringExpression, t = this.tagActive;
			this.Whitespace();
			let n = this.Expect(this.InnerLogic, "some kind of logic, conditional or sequence within braces: { ... }");
			if (n === null) return this.parsingStringExpression = e, null;
			this.DisallowIncrement(n);
			let r = i(n, en);
			return r ||= new en(n), this.Whitespace(), this.Expect(this.String("}"), "closing brace '}' for inline logic"), this.parsingStringExpression = e, t || this.EndTagIfNecessary(r), r;
		}, this.InnerLogic = () => {
			this.Whitespace();
			let e = this.ParseObject(this.SequenceTypeAnnotation);
			if (e !== null) {
				let t = this.Expect(this.InnerSequenceObjects, "sequence elements (for cycle/stoping etc)");
				return t === null ? null : new un(t, e);
			}
			let t = this.Parse(this.ConditionExpression);
			if (t) return this.Expect((() => this.InnerConditionalContent(t)), "conditional content following query");
			let n = [
				this.InnerConditionalContent,
				this.InnerSequence,
				this.InnerExpression
			];
			for (let e of n) {
				let t = this.BeginRule(), n = this.ParseObject(e);
				if (n) {
					if (this.Peek(this.Spaced(this.String("}"))) !== null) return this.SucceedRule(t, n);
					this.FailRule(t);
				} else this.FailRule(t);
			}
			return null;
		}, this.InnerExpression = () => {
			let e = this.Parse(this.Expression);
			return e && (e.outputWhenComplete = !0), e;
		}, this.IdentifierWithMetadata = () => {
			let e = this.Identifier();
			return e === null ? null : new gt(e);
		}, this.Identifier = () => {
			let e = this.ParseCharactersFromCharSet(this.identifierCharSet);
			if (e === null) return null;
			let t = !0;
			for (let n of e) if (!(n >= "0" && n <= "9")) {
				t = !1;
				break;
			}
			return t ? null : e;
		}, this._sequenceTypeSymbols = new D("!&~$"), this.InnerSequence = () => {
			this.Whitespace();
			let e = A.Stopping, t = this.Parse(this.SequenceTypeAnnotation);
			t !== null && (e = t);
			let n = this.Parse(this.InnerSequenceObjects);
			return n === null || n.length <= 1 ? null : new un(n, e);
		}, this.SequenceTypeAnnotation = () => {
			let e = this.Parse(this.SequenceTypeSymbolAnnotation);
			if (e === null && (e = this.Parse(this.SequenceTypeWordAnnotation)), e === null) return null;
			switch (e) {
				case A.Once:
				case A.Cycle:
				case A.Stopping:
				case A.Shuffle:
				case A.Shuffle | A.Stopping:
				case A.Shuffle | A.Once: break;
				default: return this.Error(`Sequence type combination not supported: ${e}`), A.Stopping;
			}
			return e;
		}, this.SequenceTypeSymbolAnnotation = () => {
			this._sequenceTypeSymbols === null && (this._sequenceTypeSymbols = new D("!&~$ "));
			let e = 0, t = this.ParseCharactersFromCharSet(this._sequenceTypeSymbols);
			if (t === null) return null;
			for (let n of t) switch (n) {
				case "!":
					e |= A.Once;
					break;
				case "&":
					e |= A.Cycle;
					break;
				case "~":
					e |= A.Shuffle;
					break;
				case "$": e |= A.Stopping;
			}
			return e === 0 ? null : e;
		}, this.SequenceTypeWordAnnotation = () => {
			let e = this.Interleave(this.SequenceTypeSingleWord, this.Exclude(this.Whitespace));
			if (e === null || e.length === 0 || this.ParseString(":") === null) return null;
			let t = 0;
			for (let n of e) t |= n;
			return t;
		}, this.SequenceTypeSingleWord = () => {
			let e = null, t = this.Parse(this.IdentifierWithMetadata);
			if (t !== null) switch (t.name) {
				case "once":
					e = A.Once;
					break;
				case "cycle":
					e = A.Cycle;
					break;
				case "shuffle":
					e = A.Shuffle;
					break;
				case "stopping": e = A.Stopping;
			}
			return e === null ? null : e;
		}, this.InnerSequenceObjects = () => this.Parse(this.Newline) === null ? this.Parse(this.InnerInlineSequenceObjects) : this.Parse(this.InnerMultilineSequenceObjects), this.InnerInlineSequenceObjects = () => {
			let e = this.Interleave(this.Optional(this.MixedTextAndLogic), this.String("|"), null, !1);
			if (e === null) return null;
			let t = [], n = !1;
			for (let r of e) if (r === "|") n || t.push(new en()), n = !1;
			else {
				let e = r;
				e === null ? this.Error(`Expected content, but got ${r} (this is an ink compiler bug!)`) : t.push(new en(e)), n = !0;
			}
			return n || t.push(new en()), t;
		}, this.InnerMultilineSequenceObjects = () => {
			this.MultilineWhitespace();
			let e = this.OneOrMore(this.SingleMultilineSequenceElement);
			return e === null ? null : e;
		}, this.SingleMultilineSequenceElement = () => {
			if (this.Whitespace(), this.ParseString("->") !== null || this.ParseString("-") === null) return null;
			this.Whitespace();
			let e = this.StatementsAtLevel(fr.InnerBlock);
			return e === null ? this.MultilineWhitespace() : e.unshift(new ut("\n")), new en(e);
		}, this._statementRulesAtLevel = [], this._statementBreakRulesAtLevel = [], this.StatementsAtLevel = (e) => (e === fr.InnerBlock && this.Parse(this.GatherDashes) !== null && this.Error("You can't use a gather (the dashes) within the { curly braces } context. For multi-line sequences and conditions, you should only use one dash."), this.Interleave(this.Optional(this.MultilineWhitespace), (() => this.StatementAtLevel(e)), (() => this.StatementsBreakForLevel(e)))), this.StatementAtLevel = (e) => {
			let t = this._statementRulesAtLevel[e], n = this.OneOf(t);
			return e === fr.Top && n instanceof mt && this.Error("should not have return statement outside of a knot"), n;
		}, this.StatementsBreakForLevel = (e) => {
			this.Whitespace();
			let t = this._statementBreakRulesAtLevel[e], n = this.OneOf(t);
			return n === null ? null : n;
		}, this.GenerateStatementLevelRules = () => {
			let e = Object.values(fr);
			this._statementRulesAtLevel = "f".repeat(e.length).split("f").map((() => [])), this._statementBreakRulesAtLevel = "f".repeat(e.length).split("f").map((() => []));
			for (let t of e) {
				let e = [], n = [];
				e.push(this.Line(this.MultiDivert)), t >= fr.Top && e.push(this.KnotDefinition), e.push(this.Line(this.Choice)), e.push(this.Line(this.AuthorWarning)), t > fr.InnerBlock && e.push(this.Gather), t >= fr.Knot && e.push(this.StitchDefinition), e.push(this.Line(this.ListDeclaration)), e.push(this.Line(this.VariableDeclaration)), e.push(this.Line(this.ConstDeclaration)), e.push(this.Line(this.ExternalDeclaration)), e.push(this.Line(this.IncludeStatement)), e.push(this.LogicLine), e.push(this.LineOfMixedTextAndLogic), t <= fr.Knot && n.push(this.KnotDeclaration), t <= fr.Stitch && n.push(this.StitchDeclaration), t <= fr.InnerBlock && (n.push(this.ParseDashNotArrow), n.push(this.String("}"))), this._statementRulesAtLevel[t] = e, this._statementBreakRulesAtLevel[t] = n;
			}
		}, this.SkipToNextLine = () => (this.ParseUntilCharactersFromString("\n\r"), this.ParseNewline(), ot), this.Line = (e) => () => {
			let t = this.ParseObject(e);
			return t === null ? null : (this.Expect(this.EndOfLine, "end of line", this.SkipToNextLine), t);
		}, this.StartTag = () => {
			if (this.Whitespace(), this.ParseString("#") === null) return null;
			this.parsingStringExpression && this.Error("Tags aren't allowed inside of strings. Please use \\# if you want a hash symbol.");
			let e = null;
			if (this.tagActive) {
				let t = new en();
				t.AddContent(new fi(!1)), t.AddContent(new fi(!0)), e = t;
			} else e = new fi(!0);
			return this.tagActive = !0, this.Whitespace(), e;
		}, this._inlineWhitespaceChars = new D(" 	"), this.EndOfLine = () => this.OneOf([this.Newline, this.EndOfFile]), this.Newline = () => (this.Whitespace(), this.ParseNewline() === null ? null : ot), this.EndOfFile = () => (this.Whitespace(), this.endOfInput ? ot : null), this.MultilineWhitespace = () => {
			let e = this.OneOrMore(this.Newline);
			return e === null ? null : e.length >= 1 ? ot : null;
		}, this.Whitespace = () => this.ParseCharactersFromCharSet(this._inlineWhitespaceChars) === null ? null : ot, this.Spaced = (e) => () => {
			this.Whitespace();
			let t = this.ParseObject(e);
			return t === null ? null : (this.Whitespace(), t);
		}, this.AnyWhitespace = () => {
			let e = !1;
			for (; this.OneOf([this.Whitespace, this.MultilineWhitespace]) !== null;) e = !0;
			return e ? ot : null;
		}, this.MultiSpaced = (e) => () => {
			this.AnyWhitespace();
			let t = this.ParseObject(e);
			return t === null ? null : (this.AnyWhitespace(), t);
		}, this._filename = null, this._externalErrorHandler = null, this._fileHandler = null, this._filename = o, this.RegisterExpressionOperators(), this.GenerateStatementLevelRules(), this.errorHandler = this.OnStringParserError, this._externalErrorHandler = s, this._fileHandler = l === null ? new pi() : l, c === null) {
			if (this._rootParser = this, this._openFilenames = [], this._filename !== null) {
				let e = this.fileHandler.ResolveInkFilename(this._filename);
				this._openFilenames.push(e);
			}
		} else this._rootParser = c;
	}
	PreProcessInputString(e) {
		return new ct(e).Process();
	}
	get parsingStringExpression() {
		return this.GetFlag(Number(_n.ParsingString));
	}
	set parsingStringExpression(e) {
		this.SetFlag(Number(_n.ParsingString), e);
	}
	get tagActive() {
		return this.GetFlag(Number(_n.TagActive));
	}
	set tagActive(e) {
		this.SetFlag(Number(_n.TagActive), e);
	}
	get identifierCharSet() {
		return this._identifierCharSet === null && ((this._identifierCharSet = new D()).AddRange("A", "Z").AddRange("a", "z").AddRange("0", "9").Add("_"), this.ExtendIdentifierCharacterRanges(this._identifierCharSet)), this._identifierCharSet;
	}
	EndTagIfNecessary(e) {
		this.tagActive &&= (e != null && (e instanceof en ? e.AddContent(new fi(!1)) : e.push(new fi(!1))), !1);
	}
};
j.LatinBasic = ge.Define("A", "z", new D().AddRange("[", "`")), j.LatinExtendedA = ge.Define("Ā", "ſ"), j.LatinExtendedB = ge.Define("ƀ", "ɏ"), j.Greek = ge.Define("Ͱ", "Ͽ", new D().AddRange("͸", "΅").AddCharacters("ʹ͵͸·΋΍΢")), j.Cyrillic = ge.Define("Ѐ", "ӿ", new D().AddRange("҂", "҉")), j.Armenian = ge.Define("԰", "֏", new D().AddCharacters("԰").AddRange("՗", "ՠ").AddRange("ֈ", "֎")), j.Hebrew = ge.Define("֐", "׿", new D()), j.Arabic = ge.Define("؀", "ۿ", new D()), j.Korean = ge.Define("가", "힯", new D()), j.Latin1Supplement = ge.Define("", "ÿ", new D()), j.Chinese = ge.Define("一", "鿿", new D()), j.ListAllCharacterRanges = () => [
	j.LatinBasic,
	j.LatinExtendedA,
	j.LatinExtendedB,
	j.Arabic,
	j.Armenian,
	j.Cyrillic,
	j.Greek,
	j.Hebrew,
	j.Korean,
	j.Latin1Supplement,
	j.Chinese
];
var mi = class {
	get errors() {
		return this._errors;
	}
	get warnings() {
		return this._warnings;
	}
	get authorMessages() {
		return this._authorMessages;
	}
	get inputString() {
		return this._inputString;
	}
	get options() {
		return this._options;
	}
	get parsedStory() {
		if (!this._parsedStory) throw Error();
		return this._parsedStory;
	}
	get runtimeStory() {
		if (!this._runtimeStory) throw Error("Compilation failed.");
		return this._runtimeStory;
	}
	get parser() {
		if (!this._parser) throw Error();
		return this._parser;
	}
	get debugSourceRanges() {
		return this._debugSourceRanges;
	}
	constructor(r) {
		let a = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null;
		this._errors = [], this._warnings = [], this._authorMessages = [], this._parsedStory = null, this._runtimeStory = null, this._parser = null, this._debugSourceRanges = [], this.Compile = () => (this._parser = new j(this.inputString, this.options.sourceFilename || null, this.OnError, null, this.options.fileHandler), this._parsedStory = this.parser.ParseStory(), this.errors.length === 0 ? (this.parsedStory.countAllVisits = this.options.countAllVisits, this._runtimeStory = this.parsedStory.ExportRuntime(this.OnError)) : this._runtimeStory = null, this.runtimeStory), this.RetrieveDebugSourceForLatestContent = () => {
			for (let e of this.runtimeStory.state.outputStream) {
				let n = i(e, S);
				if (n !== null) {
					let e = new t(n.value?.length || 0, n.debugMetadata, n.value || "unknown");
					this.debugSourceRanges.push(e);
				}
			}
		}, this.GenerateStats = () => this._parsedStory === null ? null : function(e) {
			let t = e.FindAll(ut)(), n = 0;
			for (let e of t) {
				let t = 0, r = !0;
				for (let n of e.text) n == " " || n == "	" || n == "\n" || n == "\r" ? r = !0 : r &&= (t++, !1);
				n += t;
			}
			let r = e.FindAll(lr)(), i = e.FindAll(pr)(), a = e.FindAll(rt)(), o = e.FindAll(ft)(((e) => e.debugMetadata != null)), s = e.FindAll(sn)();
			return {
				words: n,
				knots: r.length,
				functions: r.filter(((e) => e.isFunction)).length,
				stitches: i.length,
				gathers: o.length,
				diverts: s.length - 1,
				choices: a.length
			};
		}(this._parsedStory), this.DebugMetadataForContentAtOffset = (e) => {
			let t = 0, n = null;
			for (let r of this.debugSourceRanges) {
				if (r.debugMetadata !== null && (n = r.debugMetadata), e >= t && e < t + r.length) return n;
				t += r.length;
			}
			return null;
		}, this.OnError = (e, t) => {
			switch (t) {
				case n.Author:
					this._authorMessages.push(e);
					break;
				case n.Warning:
					this._warnings.push(e);
					break;
				case n.Error: this._errors.push(e);
			}
			this.options.errorHandler !== null && this.options.errorHandler(e, t);
		}, this._inputString = r, this._options = a || new e();
	}
}, hi = (e, t) => {
	if (typeof e != "string" || e.length === 0) throw Error(`${t} must be a non-empty string`);
	return e;
}, gi = (e, t) => {
	if (typeof e != "number" || !Number.isFinite(e)) throw Error(`${t} must be a number`);
	return e;
}, _i = (e, t) => {
	if (typeof e == "string" || typeof e == "number" || typeof e == "boolean") return e;
	throw Error(`${t} must be a string, number or boolean`);
}, ea = (e, t) => {
	let n = hi(e, "character");
	if (!t.isCharacter(n)) throw Error(`unknown character "${n}"`);
	return n;
}, ta = {
	get: {
		params: ["path"],
		description: "Read a whitelisted state value, e.g. get(\"counters.ignored\")",
		run: ([e], t) => ({ value: t.read(hi(e, "path")) ?? 0 })
	},
	set_flag: {
		params: ["key", "value"],
		description: "Set a declared flag",
		run: ([e, t], n) => {
			let r = hi(e, "key");
			if (!n.isFlag(r)) throw Error(`flag "${r}" is not declared in content/world/flags.json`);
			return { effects: [{
				type: "setFlag",
				key: r,
				value: _i(t, "value")
			}] };
		}
	},
	inc: {
		params: ["counter", "by"],
		description: "Add to a declared counter",
		run: ([e, t], n) => {
			let r = hi(e, "counter");
			if (!n.isCounter(r)) throw Error(`counter "${r}" is not declared in content/world/counters.json`);
			return { effects: [{
				type: "incrementCounter",
				key: r,
				by: gi(t, "by")
			}] };
		}
	},
	change_relationship: {
		params: ["character", "delta"],
		description: "Change a sheep's relationship with the player (max ±3 per call)",
		run: ([e, t], n) => {
			let r = Math.max(-3, Math.min(3, gi(t, "delta")));
			return { effects: [{
				type: "changeRelationship",
				character: ea(e, n),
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
			let i = Math.sign(gi(n, "sentiment"));
			return { effects: [{
				type: "addCharacterMemory",
				character: ea(e, r),
				memory: {
					about: hi(t, "about"),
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
			character: ea(e, r),
			fact: hi(t, "fact"),
			value: _i(n, "value")
		}] })
	},
	trigger_event: {
		params: ["event"],
		description: "Ask the director to consider an event next (its conditions still apply)",
		run: ([e], t) => {
			let n = hi(e, "event");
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
			ingredient: hi(e, "ingredient"),
			source: t.knot
		}] })
	},
	set_refusing: {
		params: ["character", "refusing"],
		description: "Make a sheep refuse (true) or agree (false) to jump the fence",
		run: ([e, t], n) => ({ effects: [{
			type: "setRefusing",
			character: ea(e, n),
			refusing: !!t
		}] })
	},
	set_count_target: {
		params: ["target"],
		description: "Change how many sheep must be counted tonight",
		run: ([e]) => ({ effects: [{
			type: "setCountingTarget",
			target: Math.max(1, Math.round(gi(e, "target")))
		}] })
	}
}, na = /^\s*EXTERNAL\s+(\w+)\s*\(.*$/gm, ra = /^\s*VAR\s+(\w+)\s*=/gm;
function ia(e, t) {
	let n = [...t.matchAll(na)].map((e) => e[1]).filter((e) => !(e in ta)), r = t.replace(na, (e, t) => t in ta ? `// ${e.trim()} (declared by the engine)` : e), i = Object.entries(ta).map(([e, t]) => `EXTERNAL ${e}(${t.params.join(", ")})`).join("\n"), a = i.split("\n").length, o = new mi(`${i}
${r}`), s = [...t.matchAll(ra)].map((e) => e[1]), c = (e) => e.replace(/line (\d+)/, (e, t) => `line ${Number(t) - a}`);
	try {
		let t = o.Compile(), r = t.ToJson() ?? null, i = [...t.mainContentContainer.namedContent.keys()].filter((e) => e !== "global decl");
		return {
			file: e,
			json: r,
			errors: o.errors.map(c),
			warnings: o.warnings.map(c),
			knots: i,
			unknownExternals: n,
			vars: s
		};
	} catch {
		return {
			file: e,
			json: null,
			errors: o.errors.map(c),
			warnings: o.warnings.map(c),
			knots: [],
			unknownExternals: n,
			vars: s
		};
	}
}
function aa(e) {
	let t = {};
	for (let [n, r] of Object.entries(e)) t[n] = ia(n, r);
	return t;
}
var oa = (e) => {
	let [t, ...n] = e.split(/(?<!\\)#/);
	return [t.trimEnd(), n.map((e) => e.trim()).filter(Boolean)];
}, sa = (e) => [...e.matchAll(/->\s*([A-Za-z_][\w.]*)/g)].at(-1)?.[1] ?? "";
function ca(e) {
	let t = e.match(/^\{\s*([^{}:|~&!\s](?:[^{}:|]|\|\|)*?)\s*:\s*(.*)\}(\s*(?:\/\/.*)?)$/) ?? e.match(/^\{\s*(!\s*[A-Za-z_(](?:[^{}:|]|\|\|)*?)\s*:\s*(.*)\}(\s*(?:\/\/.*)?)$/);
	if (!t || !t[2].trim() || /^(->|<-|~)/.test(t[2])) return null;
	let n = 0;
	for (let e of t[2]) if (e === "{" && n++, e === "}" && --n < 0 || e === "|" && !n) return null;
	return n ? null : {
		cond: t[1],
		body: t[2].trimEnd(),
		post: `}${t[3]}`
	};
}
function la(e) {
	let t = 0;
	return e.split("\n").map((e, n) => {
		let r = {
			n: n + 1,
			raw: e,
			kind: "code",
			depth: t,
			pre: "",
			cond: "",
			who: "",
			text: "",
			tags: [],
			post: "",
			to: "",
			gather: !1
		}, i = e.trim();
		if (!i) return {
			...r,
			kind: "blank"
		};
		if (i.startsWith("//")) return {
			...r,
			kind: "comment",
			text: i.replace(/^\/\/\s?/, "")
		};
		let a = i.match(/^={2,}\s*(?:function\s+)?(\w+)/);
		if (a) return t = 0, {
			...r,
			kind: "knot",
			depth: 0,
			text: a[1],
			to: a[1]
		};
		if (/^(~|VAR\b|CONST\b|LIST\b|EXTERNAL\b|INCLUDE\b|=)/.test(i)) return r;
		let o = e.match(/^(\s*(?:[*+]\s*)+(?:\(\w+\)\s*)?)((?:\{[^}]*\}\s*)*)\[([^\]]*)(\].*)$/);
		if (o) {
			let e = o[1].replace(/[({].*/, "").replace(/[^*+]/g, "").length;
			t = e;
			let [n, i] = oa(o[3]), a = [...o[2].matchAll(/\{([^}]*)\}/g)].map((e) => e[1].trim());
			return {
				...r,
				kind: "choice",
				depth: e - 1,
				pre: o[1],
				cond: a.length > 1 ? a.map((e) => `(${e})`).join(" and ") : a[0] ?? "",
				text: n,
				tags: i,
				post: o[4],
				to: sa(o[4])
			};
		}
		if (/^[*+]/.test(i)) return r;
		let [, s] = e.match(/^(\s*(?:-(?!>)\s*)*)/), c = s.replace(/[^-]/g, "").length;
		if (c && /^\s*else\s*:/.test(e.slice(s.length))) return r;
		c && (r.depth = t = c - 1), r.gather = c > 0, r.pre = s + (e.slice(s.length).match(/^\(\w+\)\s*/)?.[0] ?? "");
		let l = e.slice(r.pre.length);
		if (!l || /^(->|<-)/.test(l)) return {
			...r,
			kind: "flow",
			post: l,
			to: sa(l)
		};
		let u = ca(l);
		if (u && (r.cond = u.cond, l = u.body), /^[{}]/.test(l)) return {
			...r,
			to: sa(l)
		};
		let [, d, f] = l.match(/^(.*?)(\s*(?:\s\/\/.*)?)$/), [p, m] = oa(d), h = p.match(/^([A-Z][\w-]{0,20}):\s+(.*)$/);
		return {
			...r,
			kind: h ? "line" : "stage",
			who: h?.[1] ?? "",
			text: h?.[2] ?? p,
			tags: m,
			post: u?.post ?? f
		};
	});
}
function ua(e) {
	let t = e.tags.map((e) => `# ${e}`).join(" "), n = e.kind === "choice", r = n ? `${e.cond ? `{${e.cond}} ` : ""}[` : e.cond ? `{${e.cond}: ` : "", i = n ? e.post : e.cond ? e.post.startsWith("}") ? e.post : `}${e.post}` : e.post.replace(/^\}/, "");
	return e.pre + r + [(e.who ? `${e.who}: ` : "") + e.text, t].filter(Boolean).join(" ") + i;
}
function da(e) {
	return la(e).map((e) => [
		"choice",
		"line",
		"stage"
	].includes(e.kind) && !/->/.test(e.text) ? ua({
		...e,
		tags: [...e.tags, `ln: ${e.n}`]
	}) : e.raw).join("\n");
}
// src/engine/state/paths.ts
var fa = {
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
}, pa = {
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
function ma(e) {
	let [t, ...n] = e.split("."), r = pa[t];
	return !!r && r(n);
}
function ha(e, t) {
	if (!ma(t)) throw Error(`State path "${t}" is not readable by content`);
	let [n, ...r] = t.split(".");
	return fa[n](e, r);
}
// src/engine/rules/conditions.ts
function ga(e, t, n) {
	switch (t) {
		case "equals": return e === n;
		case "notEquals": return e !== n;
		case "greaterThan": return typeof e == "number" && typeof n == "number" && e > n;
		case "greaterThanOrEqual": return typeof e == "number" && typeof n == "number" && e >= n;
		case "lessThan": return typeof e == "number" && typeof n == "number" && e < n;
		case "lessThanOrEqual": return typeof e == "number" && typeof n == "number" && e <= n;
	}
}
var _a = {
	equals: "=",
	notEquals: "≠",
	greaterThan: ">",
	greaterThanOrEqual: "≥",
	lessThan: "<",
	lessThanOrEqual: "≤"
}, eo = (e, t, n, r, i) => ({
	passed: t,
	condition: e,
	actual: n,
	reason: r,
	children: i
}), to = (e, t) => e.history.events.filter((e) => e.event === t).length, no = {
	flag: (e, t) => {
		let n = t.progression.flags[e.key] ?? !1;
		return eo(e, ga(n, e.operator, e.value), n, `flag ${e.key} = ${String(n)}, needs ${_a[e.operator]} ${String(e.value)}`);
	},
	number: (e, t) => {
		let n = ha(t, e.key) ?? 0;
		return eo(e, ga(n, e.operator, e.value), n, `${e.key} = ${String(n)}, needs ${_a[e.operator]} ${e.value}`);
	},
	eventHappened: (e, t) => {
		let n = to(t, e.event), r = e.times ?? 1;
		return eo(e, n >= r, n, `event ${e.event} happened ${n}×, needs ≥ ${r}`);
	},
	eventNotHappened: (e, t) => {
		let n = to(t, e.event);
		return eo(e, n === 0, n, `event ${e.event} happened ${n}×, needs 0`);
	},
	relationship: (e, t) => {
		let n = t.characters[e.character]?.relationship ?? 0;
		return eo(e, ga(n, e.operator, e.value), n, `relationship(${e.character}) = ${n}, needs ${_a[e.operator]} ${e.value}`);
	},
	hasObject: (e, t) => {
		let n = t.village.objects[e.object], r = n?.location === "inventory";
		return eo(e, r, n?.location ?? "nowhere", `object ${e.object} is ${r ? "" : "not "}in the inventory`);
	},
	activityCompleted: (e, t) => {
		let n = t.progression.completedActivities.includes(e.activity);
		return eo(e, n, n, `activity ${e.activity} ${n ? "completed" : "not completed"}`);
	},
	intrusionLevel: (e, t) => {
		let n = t.octopus.intrusionLevel;
		return eo(e, ga(n, e.operator, e.value), n, `intrusion level = ${n}, needs ${_a[e.operator]} ${e.value}`);
	},
	dayRange: (e, t) => {
		let n = t.progression.day;
		return eo(e, (e.min === void 0 || n >= e.min) && (e.max === void 0 || n <= e.max), n, `day = ${n}, needs ${e.min ?? "-∞"}..${e.max ?? "∞"}`);
	},
	phase: (e, t) => {
		let n = t.progression.phase;
		return eo(e, e.in.includes(n), n, `phase = ${n}, needs one of ${e.in.join(", ")}`);
	},
	characterKnows: (e, t) => {
		let n = t.characters[e.character]?.knowledge[e.fact];
		return eo(e, e.value === void 0 ? n !== void 0 : n === e.value, n, `${e.character} knows ${e.fact} = ${String(n)}${e.value === void 0 ? "" : `, needs ${String(e.value)}`}`);
	},
	refusingToJump: (e, t) => {
		let n = t.counting.refusing, r = t.progression.flags.strike === !0, i = e.character === "anyone" ? r || n.length > 0 : r || n.includes(e.character);
		return eo(e, i, r ? "strike" : n, `${e.character} ${i ? "refuses" : "does not refuse"} to jump`);
	},
	all: (e, t) => {
		let n = e.of.map((e) => ro(e, t)), r = n.every((e) => e.passed);
		return eo(e, r, null, r ? "all passed" : `${n.filter((e) => !e.passed).length} of ${n.length} failed`, n);
	},
	any: (e, t) => {
		let n = e.of.map((e) => ro(e, t)), r = n.some((e) => e.passed);
		return eo(e, r, null, r ? "at least one passed" : "none passed", n);
	},
	not: (e, t) => {
		let n = ro(e.condition, t);
		return eo(e, !n.passed, null, `not (${n.reason})`, [n]);
	}
};
Object.keys(no);
function ro(e, t) {
	let n = no[e.type];
	if (!n) return eo(e, !1, null, `unsupported condition type "${e.type}"`);
	try {
		return n(e, t);
	} catch (t) {
		return eo(e, !1, null, `error: ${t.message}`);
	}
}
var io = (e, t, n) => Math.max(t, Math.min(n, e));
function ao(e, t) {
	let n = e.characters[t];
	if (!n) throw Error(`unknown character "${t}"`);
	return n;
}
function oo(e, t, n) {
	if (e.includes(t)) return [];
	let r = [...e];
	return e.push(t), [{
		path: n,
		before: r,
		after: [...e]
	}];
}
var so = {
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
	changeRelationship: (e, t) => {
		let n = ao(e, t.character), r = n.relationship;
		return n.relationship = io(r + t.by, -5, 10), [{
			path: `characters.${t.character}.relationship`,
			before: r,
			after: n.relationship
		}];
	},
	addCharacterMemory: (e, t, n) => {
		let r = ao(e, t.character), i = {
			id: `m${n.seq}_${r.memories.length}`,
			at: n,
			...t.memory
		};
		return r.memories.push(i), [{
			path: `characters.${t.character}.memories`,
			before: r.memories.length - 1,
			after: i
		}];
	},
	setCharacterKnowledge: (e, t) => {
		let n = ao(e, t.character), r = n.knowledge[t.fact];
		return n.knowledge[t.fact] = t.value, [{
			path: `characters.${t.character}.knowledge.${t.fact}`,
			before: r,
			after: t.value
		}];
	},
	setCharacterAvailability: (e, t) => {
		let n = ao(e, t.character), r = n.location;
		return n.location = t.location, [{
			path: `characters.${t.character}.location`,
			before: r,
			after: t.location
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
	unlockLocation: (e, t) => oo(e.village.unlockedLocations, t.location, "village.unlockedLocations"),
	unlockActivity: (e, t) => oo(e.village.availableActivities, t.activity, "village.availableActivities"),
	completeActivity: (e, t) => oo(e.progression.completedActivities, t.activity, "progression.completedActivities"),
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
Object.keys(so);
// node_modules/zod/v4/core/util.js
function co(e) {
	let t = Object.values(e).filter((e) => typeof e == "number");
	return Object.entries(e).filter(([e, n]) => t.indexOf(+e) === -1).map(([e, t]) => t);
}
function lo(e, t = "|") {
	return e.map((e) => ms(e)).join(t);
}
function uo(e, t) {
	return typeof t == "bigint" ? t.toString() : t;
}
var fo = class {
	constructor(e) {
		this._getter = e, this._value = void 0;
	}
	get value() {
		let e = this._getter;
		return e !== void 0 && (this._value = e(), this._getter = void 0), this._value;
	}
};
function po(e) {
	return new fo(e);
}
function mo(e) {
	let t = +!!e.startsWith("^"), n = e.endsWith("$") ? e.length - 1 : e.length;
	return e.slice(t, n);
}
function ho(e, t, n) {
	Object.defineProperty(e, t, {
		value: n,
		writable: !0,
		enumerable: !0,
		configurable: !0
	});
}
function go(e) {
	let t = Object.getOwnPropertyDescriptor(e, "shape");
	return t?.get ? t.get.raw : t?.value;
}
function _o(e) {
	return go(e._zod.def) ?? e._zod.def.shape;
}
function es(e, t, n) {
	Object.defineProperty(e, t, {
		get() {
			let e = n();
			return ho(this, t, e), e;
		},
		enumerable: !0,
		configurable: !0
	});
}
function ts(e, t, n) {
	t in e ? ho(e, t, n) : e[t] = n;
}
function ns(e, t, n, r) {
	let i = _o(t);
	for (let a of n) {
		let n = Object.getOwnPropertyDescriptor(i, a);
		n.enumerable && (n.get ? es(e, a, () => {
			let e = t._zod.def.shape[a];
			return r ? r(e, a) : e;
		}) : ts(e, a, r ? r(n.value, a) : n.value));
	}
}
function rs(e, t) {
	for (let n of Reflect.ownKeys(t)) {
		let r = Object.getOwnPropertyDescriptor(t, n);
		r.enumerable && (r.get ? es(e, n, () => t[n]) : ts(e, n, r.value));
	}
}
function is(...e) {
	let t = {};
	for (let n of e) {
		let e = Object.getOwnPropertyDescriptors(n);
		Object.assign(t, e);
	}
	return Object.defineProperties({}, t);
}
function as(e) {
	return JSON.stringify(e);
}
var os = "captureStackTrace" in Error ? Error.captureStackTrace : (...e) => {};
function ss(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
var cs = /* @__PURE__*/ po(() => {
	if (_l.jitless || typeof navigator < "u" && navigator?.userAgent?.includes("Cloudflare")) return !1;
	try {
		return Function(""), !0;
	} catch {
		return !1;
	}
});
function ls(e) {
	if (ss(e) === !1) return !1;
	let t = e.constructor;
	if (t === void 0 || typeof t != "function") return !0;
	let n = t.prototype;
	return ss(n) !== !1 && Object.prototype.hasOwnProperty.call(n, "isPrototypeOf") !== !1;
}
function us(e) {
	return ls(e) ? { ...e } : Array.isArray(e) ? [...e] : e instanceof Map ? new Map(e) : e instanceof Set ? new Set(e) : e;
}
var ds = /* @__PURE__*/ new Set([
	"string",
	"number",
	"symbol"
]);
function fs(e) {
	return e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function ps(e, t, n) {
	let r = new e._zod.constr(t ?? e._zod.def);
	return (!t || n?.parent) && (r._zod.parent = e), r;
}
function M(e) {
	let t = e;
	if (!t) return {};
	if (typeof t == "string") return { error: () => t };
	if (t?.message !== void 0) {
		if (t?.error !== void 0) throw Error("Cannot specify both `message` and `error` params");
		t.error = t.message;
	}
	return delete t.message, typeof t.error == "string" ? {
		...t,
		error: () => t.error
	} : t;
}
function ms(e) {
	return typeof e == "bigint" ? e.toString() + "n" : typeof e == "string" ? `"${e}"` : `${e}`;
}
var hs = {
	safeint: [-(2 ** 53 - 1), 2 ** 53 - 1],
	int32: [-0x80000000, 0x7fffffff],
	uint32: [0, 0xffffffff],
	float32: [-34028234663852886e22, 34028234663852886e22],
	float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}, gs = {
	int64: [/* @__PURE__*/ BigInt("-9223372036854775808"), /* @__PURE__*/ BigInt("9223372036854775807")],
	uint64: [/* @__PURE__*/ BigInt(0), /* @__PURE__*/ BigInt("18446744073709551615")]
};
function _s(e, t) {
	let n = e._zod.def, r = n.checks;
	if (r && r.length > 0) throw Error(".pick() cannot be used on object schemas containing refinements");
	let i = {};
	return ns(i, e, ec(e, t)), ps(e, is(n, {
		shape: i,
		checks: []
	}));
}
function ec(e, t) {
	let n = _o(e), r = [];
	for (let e of Reflect.ownKeys(t)) {
		if (!Object.getOwnPropertyDescriptor(n, e)?.enumerable) throw Error(`Unrecognized key: "${String(e)}"`);
		t[e] && r.push(e);
	}
	return r;
}
function tc(e, t) {
	let n = e._zod.def, r = n.checks;
	if (r && r.length > 0) throw Error(".omit() cannot be used on object schemas containing refinements");
	let i = new Set(ec(e, t)), a = {};
	return ns(a, e, Reflect.ownKeys(_o(e)).filter((e) => !i.has(e))), ps(e, is(n, {
		shape: a,
		checks: []
	}));
}
function nc(e, t) {
	if (!ls(t)) throw Error("Invalid input to extend: expected a plain object");
	let n = e._zod.def.checks;
	if (n && n.length > 0) {
		let n = _o(e);
		for (let e of Reflect.ownKeys(t)) if (Object.getOwnPropertyDescriptor(n, e) !== void 0) throw Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
	}
	return ps(e, is(e._zod.def, { shape: rc(e, t) }));
}
function rc(e, t) {
	let n = {};
	return ns(n, e, Reflect.ownKeys(_o(e))), rs(n, t), n;
}
function ic(e, t) {
	if (!t?._zod?.def) throw Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
	if (e._zod.def.checks?.length) throw Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
	let n = {};
	return ns(n, e, Reflect.ownKeys(_o(e))), ns(n, t, Reflect.ownKeys(_o(t))), ps(e, is(e._zod.def, {
		shape: n,
		get catchall() {
			return t._zod.def.catchall;
		},
		checks: t._zod.def.checks ?? []
	}));
}
function ac(e, t, n, r = "partial") {
	let i = t._zod.def.checks;
	if (i && i.length > 0) throw Error(`.${r}() cannot be used on object schemas containing refinements`);
	let a = n ? new Set(ec(t, n)) : void 0, o = {};
	return ns(o, t, Reflect.ownKeys(_o(t)), e && ((t, n) => a && !a.has(n) ? t : new e({
		type: "optional",
		innerType: t
	}))), ps(t, is(t._zod.def, {
		shape: o,
		checks: []
	}));
}
function oc(e, t, n) {
	let r = n ? new Set(ec(t, n)) : void 0, i = {};
	return ns(i, t, Reflect.ownKeys(_o(t)), (t, n) => r && !r.has(n) ? t : new e({
		type: "nonoptional",
		innerType: t
	})), ps(t, is(t._zod.def, { shape: i }));
}
function sc(e, t = 0) {
	if (e.aborted === !0) return !0;
	for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue !== !0) return !0;
	return !1;
}
function cc(e, t = 0) {
	if (e.aborted === !0) return !0;
	for (let n = t; n < e.issues.length; n++) if (e.issues[n]?.continue === !1) return !0;
	return !1;
}
function lc(e, t) {
	return t.map((t) => {
		var n;
		return (n = t).path ?? (n.path = []), t.path.unshift(e), t;
	});
}
function uc(e) {
	return typeof e == "string" ? e : e?.message;
}
function dc(e) {
	let t = [];
	for (let n of e ?? []) {
		let e = n._zod.def;
		if (!/_(length|size)$|_equals$/.test(e.check)) break;
		let r = e.maximum ?? e.length ?? e.size;
		r >= 0 && t.push([r, n]);
	}
	return t;
}
function fc(e, t, n) {
	var r;
	for (let i = t; i < e.length; i++) (r = e[i]).schema ?? (r.schema = n);
}
function pc(e, t, n) {
	var r;
	let i = e.inst?._zod?.traits;
	i?.has("$ZodType") && (i.has("$ZodCheck") ? (r = e).schema ?? (r.schema = e.inst) : e.schema = e.inst);
	let a = e.schema === e.inst ? void 0 : e.schema?._zod.def?.error, o = e.message ? e.message : uc(e.inst?._zod.def?.error?.(e)) ?? uc(a?.(e)) ?? uc(t?.error?.(e)) ?? uc(n.customError?.(e)) ?? uc(n.localeError?.(e)) ?? "Invalid input", s = {};
	for (let t of Object.keys(e)) t !== "inst" && t !== "schema" && t !== "continue" && t !== "input" && t !== "__proto__" && (s[t] = e[t]);
	return s.path ??= [], s.message = o, t?.reportInput && (s.input = e.input), s;
}
var mc = /[\uD800-\uDBFF]/;
function hc(e) {
	let t = e.length;
	if (!mc.test(e)) return t;
	let n = t;
	for (let r = 0; r < t - 1; r++) (e.charCodeAt(r) & 64512) == 55296 && (e.charCodeAt(r + 1) & 64512) == 56320 && (n--, r++);
	return n;
}
function gc(e) {
	return Array.isArray(e) ? "array" : typeof e == "string" ? "string" : "unknown";
}
function _c(e) {
	let t = typeof e;
	switch (t) {
		case "number": return Number.isNaN(e) ? "nan" : "number";
		case "object": {
			if (e === null) return "null";
			if (Array.isArray(e)) return "array";
			let t = e;
			if (t && Object.getPrototypeOf(t) !== Object.prototype && "constructor" in t && t.constructor) return t.constructor.name;
		}
	}
	return t;
}
function el(...e) {
	let [t, n, r] = e;
	return typeof t == "string" ? {
		message: t,
		code: "custom",
		input: n,
		inst: r
	} : { ...t };
}
function tl(e, t) {
	for (let n in t) {
		let r = Object.getOwnPropertyDescriptor(t, n);
		r.get ? Object.defineProperty(e, n, {
			...r,
			enumerable: !1
		}) : al(e, n, r.value);
	}
}
function nl(e, t, n, r = !0) {
	return Object.defineProperty(e, t, {
		configurable: !0,
		writable: !0,
		enumerable: r,
		value: n
	}), n;
}
function rl(e, t, n) {
	return nl(e, t, n, !1);
}
/* @__NO_SIDE_EFFECTS__ */
function il(e, t) {
	for (let n in e) {
		let r = e[n];
		Object.defineProperty(t, n, {
			configurable: !0,
			enumerable: !0,
			get() {
				return nl(this, n, r(this));
			},
			set(e) {
				nl(this, n, e);
			}
		});
	}
	return t;
}
function al(e, t, n) {
	Object.defineProperty(e, t, {
		configurable: !0,
		get() {
			return this == null ? n : nl(this, t, n.bind(this));
		},
		set(e) {
			nl(this, t, e);
		}
	});
}
var ol, sl = !1, cl = {
	configurable: !0,
	get() {
		sl = !0;
	}
};
function N(e, t, n) {
	let r = Object.getPrototypeOf(e._zod);
	t in r && ol !== e._zod ? ol = void 0 : (ol = e._zod, Object.defineProperty(r, t, {
		configurable: !0,
		get() {
			Object.defineProperty(this, t, cl);
			let e = sl;
			sl = !1;
			try {
				let r = n(this);
				return sl ? delete this[t] : Object.defineProperty(this, t, {
					configurable: !0,
					writable: !0,
					value: r
				}), sl ||= e, r;
			} catch (n) {
				throw delete this[t], sl ||= e, n;
			}
		},
		set(e) {
			Object.defineProperty(this, t, {
				configurable: !0,
				writable: !0,
				value: e
			});
		}
	}));
}
function ll(e, t, n, r) {
	let i = function(e, t) {
		let n = Object.getPrototypeOf(e);
		return t in n ? void 0 : n;
	}(e, t);
	i && Object.defineProperty(i, t, {
		configurable: !0,
		get() {
			let e = {
				configurable: !0,
				writable: !0,
				enumerable: r,
				value: void 0
			};
			return Object.defineProperty(this, t, e), e.value = n(this), Object.defineProperty(this, t, e), e.value;
		},
		set(e) {
			Object.defineProperty(this, t, {
				configurable: !0,
				writable: !0,
				enumerable: r,
				value: e
			});
		}
	});
}
var ul = "~constantCatch", dl, fl = {
	value: void 0,
	enumerable: !1
}, pl = "captureStackTrace" in Error ? Error : null;
function ml(e) {
	let t = pl;
	if (t) {
		let n = t.stackTraceLimit;
		if (typeof n == "number") {
			try {
				t.stackTraceLimit = 0;
			} catch {
				return pl = null, new e();
			}
			try {
				return new e();
			} finally {
				t.stackTraceLimit = n;
			}
		}
	}
	return new e();
}
/* @__NO_SIDE_EFFECTS__ */
function P(e, t, n, r) {
	function i(e) {
		this.def = e, this.constr = u, this.traits = /* @__PURE__ */ new Set();
	}
	i.prototype = {};
	let a = n, o = a && /* @__PURE__ */ new WeakSet();
	function s(n, r) {
		if (!n._zod) {
			fl.value = new i(r);
			try {
				Object.defineProperty(n, "_zod", fl);
			} finally {
				fl.value = void 0;
			}
		} else if (n._zod.traits.has(e)) return;
		if (n._zod.traits.add(e), t(n, r), o) {
			let e = Object.getPrototypeOf(n), t = n._zod.constr.prototype, r = e;
			for (; r && r !== t;) r = Object.getPrototypeOf(r);
			let i = r ?? e;
			o.has(i) || (o.add(i), tl(i, a));
		}
		let s = u.prototype;
		for (let e in s) Object.prototype.hasOwnProperty.call(s, e) && (e in n || (n[e] = s[e].bind(n)));
	}
	let c = r?.Parent ?? Object;
	class l extends c {}
	Object.defineProperty(l, "name", { value: e });
	function u(e) {
		let t = r?.Parent ? ml(l) : this;
		s(t, e);
		let n = t._zod.deferred;
		if (n) {
			for (let e of n) e();
			t._zod.deferred = void 0;
		}
		let i = globalThis.__zod_globalConfig?.postProcessor;
		return i && i(t), t;
	}
	return Object.defineProperty(u, "init", { value: s }), Object.defineProperty(u, Symbol.hasInstance, { value: (t) => r?.Parent && t instanceof r.Parent ? !0 : t?._zod?.traits?.has(e) }), Object.defineProperty(u, "name", { value: e }), u;
}
var hl = class extends Error {
	constructor() {
		super("Encountered Promise during synchronous parse. Use .parseAsync() instead.");
	}
}, gl = class extends Error {
	constructor(e) {
		super(`Encountered unidirectional transform during encode: ${e}`), this.name = "ZodEncodeError";
	}
};
(dl = globalThis).__zod_globalConfig ?? (dl.__zod_globalConfig = {});
var _l = globalThis.__zod_globalConfig;
function eu(e) {
	return e && Object.assign(_l, e), _l;
}
var tu = {
	get: 
	// node_modules/zod/v4/core/errors.js
	function() {
		let e = this._zod;
		return e.message ??= JSON.stringify(e.def, uo, 2), e.message;
	},
	set: function(e) {
		this._zod.message = e;
	},
	enumerable: !0,
	configurable: !0
}, nu = {
	value: void 0,
	enumerable: !1
}, ru = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]), iu = /* @__PURE__ */ P("$ZodError", (e, t) => {
	e.name = "$ZodError", nu.value = t, Object.defineProperty(e, "issues", nu), nu.value = void 0, Object.defineProperty(e, "message", tu);
	let n = Object.getPrototypeOf(e);
	ru.has(n) || (ru.add(n), Object.defineProperty(n, "toString", {
		configurable: !0,
		enumerable: !1,
		get() {
			let e = () => this.message;
			return Object.defineProperty(this, "toString", {
				value: e,
				configurable: !0,
				writable: !0
			}), e;
		},
		set(e) {
			Object.defineProperty(this, "toString", {
				value: e,
				configurable: !0,
				writable: !0
			});
		}
	}));
});
function au(e, t, n) {
	return Object.prototype.hasOwnProperty.call(e, t) || (t === "__proto__" ? Object.defineProperty(e, t, {
		value: n(),
		writable: !0,
		enumerable: !0,
		configurable: !0
	}) : e[t] = n()), e[t];
}
function ou(e, t = (e) => e.message) {
	let n = {}, r = [];
	for (let i of e.issues) i.path.length > 0 ? au(n, i.path[0], () => []).push(t(i)) : r.push(t(i));
	return {
		formErrors: r,
		fieldErrors: n
	};
}
function su(e, t = (e) => e.message) {
	let n = { _errors: [] }, r = (e, i = []) => {
		for (let a of e.issues) if (a.code === "invalid_union" && a.errors.length) a.errors.map((e) => r({ issues: e }, [...i, ...a.path]));
		else if (a.code === "invalid_key") r({ issues: a.issues }, [...i, ...a.path]);
		else if (a.code === "invalid_element") r({ issues: a.issues }, [...i, ...a.path]);
		else {
			let e = [...i, ...a.path];
			if (e.length === 0) n._errors.push(t(a));
			else {
				let r = n, i = 0;
				for (; i < e.length;) {
					let n = e[i], o = i === e.length - 1;
					if (n === "_errors") {
						o && r._errors.push(t(a)), i++;
						continue;
					}
					Object.prototype.hasOwnProperty.call(r, n) || Object.defineProperty(r, n, {
						value: { _errors: [] },
						enumerable: !0,
						writable: !0,
						configurable: !0
					});
					let s = r[n];
					o && s._errors.push(t(a)), r = s, i++;
				}
			}
		}
	};
	return r(e), n;
}
// node_modules/zod/v4/core/parse.js
function cu(e, t) {
	return {
		callee: t?.callee ?? e,
		Err: t?.Err
	};
}
var lu = (e) => {
	let t = (n, r, i, a) => {
		let o = i ? {
			...i,
			async: !1
		} : { async: !1 }, s = n._zod.run({
			value: r,
			issues: []
		}, o);
		if (s instanceof Promise) throw new hl();
		if (s.issues.length) {
			let n = new ((a?.Err) ?? e)(s.issues.map((e) => pc(e, o, eu())));
			throw os(n, a?.callee ?? t), n;
		}
		return s.value;
	};
	return t;
}, uu = (e) => {
	let t = async (n, r, i, a) => {
		let o = i ? {
			...i,
			async: !0
		} : { async: !0 }, s = n._zod.run({
			value: r,
			issues: []
		}, o);
		if (s instanceof Promise && (s = await s), s.issues.length) {
			let n = new ((a?.Err) ?? e)(s.issues.map((e) => pc(e, o, eu())));
			throw os(n, a?.callee ?? t), n;
		}
		return s.value;
	};
	return t;
}, du = (e) => (t, n, r) => {
	let i = r ? {
		...r,
		async: !1
	} : { async: !1 }, a = t._zod.run({
		value: n,
		issues: []
	}, i);
	if (a instanceof Promise) throw new hl();
	return a.issues.length ? fu(e, a.issues, i) : {
		success: !0,
		data: a.value
	};
};
function fu(e, t, n) {
	let r;
	return {
		success: !1,
		get error() {
			return r || (r = new e(t.map((e) => pc(e, n, eu()))), n = t = void 0), r;
		},
		set error(e) {
			r = e, n = t = void 0;
		}
	};
}
var pu = (e) => async (t, n, r) => {
	let i = r ? {
		...r,
		async: !0
	} : { async: !0 }, a = t._zod.run({
		value: n,
		issues: []
	}, i);
	return a instanceof Promise && (a = await a), a.issues.length ? fu(e, a.issues, i) : {
		success: !0,
		data: a.value
	};
}, mu = /* @__PURE__ */ Symbol.for("zod.compile.invalid"), hu = /* @__PURE__ */ Symbol.for("zod.compile.fallback"), gu = ((e, t, n) => {
	let r = e._zod.bag.validator;
	if (r !== void 0) {
		if (r(t) !== mu) return !0;
		if (r.definite === !0 && n === void 0) return !1;
	}
	return _u(e, t, n);
});
function _u(e, t, n) {
	let r = n ? {
		...n,
		async: !1,
		abortEarly: !0
	} : {
		async: !1,
		abortEarly: !0
	}, i = e._zod.bag.fallbackRun, a;
	if (i ? (r[hu] = !0, a = i({
		value: t,
		issues: []
	}, r)) : a = e._zod.run({
		value: t,
		issues: []
	}, r), a instanceof Promise) throw new hl();
	return a.issues.length === 0;
}
var ed = async (e, t, n) => {
	let r = n ? {
		...n,
		async: !0,
		abortEarly: !0
	} : {
		async: !0,
		abortEarly: !0
	}, i = e._zod.run({
		value: t,
		issues: []
	}, r);
	return i instanceof Promise && (i = await i), i.issues.length === 0;
}, td = (e) => {
	let t = lu(e), n = (e, r, i, a) => {
		let o = i ? {
			...i,
			direction: "backward"
		} : { direction: "backward" };
		return t(e, r, o, cu(n, a));
	};
	return n;
}, nd = (e) => {
	let t = lu(e), n = (e, r, i, a) => t(e, r, i, cu(n, a));
	return n;
}, rd = (e) => {
	let t = uu(e), n = async (e, r, i, a) => {
		let o = i ? {
			...i,
			direction: "backward"
		} : { direction: "backward" };
		return await t(e, r, o, cu(n, a));
	};
	return n;
}, id = (e) => {
	let t = uu(e), n = async (e, r, i, a) => await t(e, r, i, cu(n, a));
	return n;
}, ad = (e) => (t, n, r) => {
	let i = r ? {
		...r,
		direction: "backward"
	} : { direction: "backward" };
	return du(e)(t, n, i);
}, od = (e) => (t, n, r) => du(e)(t, n, r), sd = (e) => async (t, n, r) => {
	let i = r ? {
		...r,
		direction: "backward"
	} : { direction: "backward" };
	return pu(e)(t, n, i);
}, cd = (e) => async (t, n, r) => pu(e)(t, n, r), ld = /^[cC][0-9a-z]{6,}$/, ud = /^[0-9a-z]+$/, dd = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/, fd = /^[0-9a-vA-V]{20}$/, pd = /^[A-Za-z0-9]{27}$/, md = /^[a-zA-Z0-9_-]{21}$/, hd = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/, gd = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/, _d = (e) => e ? RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${e}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`) : /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/, ef = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/, tf = "^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$", nf = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/, rf = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/, af = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/, of = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/, sf = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/, cf = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/, lf = /^https?$/, uf = /^\+[1-9]\d{6,14}$/, df = "(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))", ff = /*@__PURE__*/ function(e) {
	return RegExp(`^${e}$`);
}(df);
function pf(e) {
	let t = "(?:[01]\\d|2[0-3]):[0-5]\\d";
	return typeof e.precision == "number" ? e.precision === -1 ? `${t}` : e.precision === 0 ? `${t}:[0-5]\\d` : `${t}:[0-5]\\d\\.\\d{${e.precision}}` : e.seconds ? `${t}:[0-5]\\d(?:\\.\\d+)?` : `${t}(?::[0-5]\\d(?:\\.\\d+)?)?`;
}
function mf(e) {
	let t = ["Z"];
	e.offset && t.push("([+-](?:[01]\\d|2[0-3]):[0-5]\\d)");
	let n = `${pf({
		precision: e.precision,
		seconds: !0
	})}(?:${t.join("|")})`, r = e.local ? `${n}|${pf({ precision: e.precision })}` : n;
	return RegExp(`^${df}T(?:${r})$`);
}
var hf = /^[\s\S]{0,}$/, gf = /^-?\d+$/, _f = /^-?\d+(?:\.\d+)?$/, ep = /^(?:true|false)$/i, tp = /^[^A-Z]*$/, np = /^[^a-z]*$/, rp = /*@__PURE__*/ P("$ZodCheck", (e, t) => {
	var n;
	e._zod ??= {}, e._zod.def = t, (n = e._zod).onattach ?? (n.onattach = []);
}), ip = (e) => {
	let t = e.value;
	return t != null && t.length !== void 0;
}, ap = {
	number: "number",
	bigint: "bigint",
	object: "date"
}, op = /*@__PURE__*/ P("$ZodCheckLessThan", (e, t) => {
	rp.init(e, t);
	let n = ap[typeof t.value];
	e._zod.check = (r) => {
		(t.inclusive ? r.value <= t.value : r.value < t.value) || r.issues.push({
			origin: ap[typeof r.value] ?? n,
			code: "too_big",
			maximum: typeof t.value == "object" ? t.value.getTime() : t.value,
			input: r.value,
			inclusive: t.inclusive,
			inst: e,
			continue: !t.abort
		});
	};
}), sp = /*@__PURE__*/ P("$ZodCheckGreaterThan", (e, t) => {
	rp.init(e, t);
	let n = ap[typeof t.value];
	e._zod.check = (r) => {
		(t.inclusive ? r.value >= t.value : r.value > t.value) || r.issues.push({
			origin: ap[typeof r.value] ?? n,
			code: "too_small",
			minimum: typeof t.value == "object" ? t.value.getTime() : t.value,
			input: r.value,
			inclusive: t.inclusive,
			inst: e,
			continue: !t.abort
		});
	};
}), cp = /*@__PURE__*/ P("$ZodCheckMultipleOf", (e, t) => {
	rp.init(e, t), e._zod.check = (n) => {
		if (typeof n.value != typeof t.value) throw Error("Cannot mix number and bigint in multiple_of check.");
		(typeof n.value == "bigint" ? t.value !== BigInt(0) && n.value % t.value === BigInt(0) : function(e, t) {
			let n = e / t, r = Math.round(n), i = 4 * 2 ** -52 * Math.max(Math.abs(n), 1);
			return Math.abs(n - r) < i ? 0 : n - r;
		}(n.value, t.value) === 0) || n.issues.push({
			origin: typeof n.value,
			code: "not_multiple_of",
			divisor: t.value,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), lp = /*@__PURE__*/ P("$ZodCheckNumberFormat", (e, t) => {
	rp.init(e, t), t.format = t.format || "float64";
	let n = t.format?.includes("int"), r = n ? "int" : "number", [i, a] = hs[t.format];
	e._zod.check = (o) => {
		let s = o.value;
		if (n) {
			if (!Number.isInteger(s)) {
				o.issues.push({
					expected: r,
					format: t.format,
					code: "invalid_type",
					continue: !1,
					input: s,
					inst: e
				});
				return;
			}
			if (!Number.isSafeInteger(s)) {
				s > 0 ? o.issues.push({
					input: s,
					code: "too_big",
					maximum: 2 ** 53 - 1,
					note: "Integers must be within the safe integer range.",
					inst: e,
					origin: r,
					inclusive: !0,
					continue: !t.abort
				}) : o.issues.push({
					input: s,
					code: "too_small",
					minimum: -(2 ** 53 - 1),
					note: "Integers must be within the safe integer range.",
					inst: e,
					origin: r,
					inclusive: !0,
					continue: !t.abort
				});
				return;
			}
		}
		s < i && o.issues.push({
			origin: "number",
			input: s,
			code: "too_small",
			minimum: i,
			inclusive: !0,
			inst: e,
			continue: !t.abort
		}), s > a && o.issues.push({
			origin: "number",
			input: s,
			code: "too_big",
			maximum: a,
			inclusive: !0,
			inst: e,
			continue: !t.abort
		});
	};
}), up = /*@__PURE__*/ P("$ZodCheckMaxLength", (e, t) => {
	var n;
	rp.init(e, t), (n = e._zod.def).when ?? (n.when = ip), e._zod.check = (n) => {
		let r = n.value, i = r.length;
		if ((typeof r == "string" && i > t.maximum ? hc(r) : i) <= t.maximum) return;
		let a = gc(r);
		n.issues.push({
			origin: a,
			code: "too_big",
			maximum: t.maximum,
			inclusive: !0,
			input: r,
			inst: e,
			continue: !t.abort
		});
	};
}), dp = /*@__PURE__*/ P("$ZodCheckMinLength", (e, t) => {
	var n;
	rp.init(e, t), (n = e._zod.def).when ?? (n.when = ip), e._zod.check = (n) => {
		let r = n.value, i = r.length;
		if ((typeof r == "string" && i >= t.minimum && i < t.minimum * 2 ? hc(r) : i) >= t.minimum) return;
		let a = gc(r);
		n.issues.push({
			origin: a,
			code: "too_small",
			minimum: t.minimum,
			inclusive: !0,
			input: r,
			inst: e,
			continue: !t.abort
		});
	};
}), fp = /*@__PURE__*/ P("$ZodCheckLengthEquals", (e, t) => {
	var n;
	rp.init(e, t), (n = e._zod.def).when ?? (n.when = ip), e._zod.check = (n) => {
		let r = n.value, i = r.length, a = typeof r == "string" && i >= t.length && i <= t.length * 2 ? hc(r) : i;
		if (a === t.length) return;
		let o = gc(r), s = a > t.length;
		n.issues.push({
			origin: o,
			...s ? {
				code: "too_big",
				maximum: t.length
			} : {
				code: "too_small",
				minimum: t.length
			},
			inclusive: !0,
			exact: !0,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), pp = /*@__PURE__*/ P("$ZodCheckStringFormat", (e, t) => {
	var n, r;
	rp.init(e, t), t.pattern ? (n = e._zod).check ?? (n.check = (n) => {
		t.pattern.lastIndex = 0, t.pattern.test(n.value) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: t.format,
			input: n.value,
			...t.pattern ? { pattern: t.pattern.toString() } : {},
			inst: e,
			continue: !t.abort
		});
	}) : (r = e._zod).check ?? (r.check = () => {});
}), mp = /*@__PURE__*/ P("$ZodCheckRegex", (e, t) => {
	pp.init(e, t), e._zod.check = (n) => {
		t.pattern.lastIndex = 0, t.pattern.test(n.value) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "regex",
			input: n.value,
			pattern: t.pattern.toString(),
			inst: e,
			continue: !t.abort
		});
	};
}), hp = /*@__PURE__*/ P("$ZodCheckLowerCase", (e, t) => {
	t.pattern ??= tp, pp.init(e, t);
}), gp = /*@__PURE__*/ P("$ZodCheckUpperCase", (e, t) => {
	t.pattern ??= np, pp.init(e, t);
}), _p = /*@__PURE__*/ P("$ZodCheckIncludes", (e, t) => {
	rp.init(e, t);
	let n = fs(t.includes);
	t.pattern = new RegExp(typeof t.position == "number" ? `^.{${t.position},}${n}` : n), e._zod.check = (n) => {
		n.value.includes(t.includes, t.position) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "includes",
			includes: t.includes,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), em = /*@__PURE__*/ P("$ZodCheckStartsWith", (e, t) => {
	rp.init(e, t);
	let n = RegExp(`^${fs(t.prefix)}.*`);
	t.pattern ??= n, e._zod.check = (n) => {
		n.value.startsWith(t.prefix) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "starts_with",
			prefix: t.prefix,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), tm = /*@__PURE__*/ P("$ZodCheckEndsWith", (e, t) => {
	rp.init(e, t);
	let n = RegExp(`.*${fs(t.suffix)}$`);
	t.pattern ??= n, e._zod.check = (n) => {
		n.value.endsWith(t.suffix) || n.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "ends_with",
			suffix: t.suffix,
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), nm = /*@__PURE__*/ P("$ZodCheckOverwrite", (e, t) => {
	rp.init(e, t), e._zod.check = (e) => {
		e.value = t.tx(e.value);
	};
}), rm = class {
	constructor(e = [], t = {}) {
		this.content = [], this.indent = 0, this.args = e, this.closed = t;
	}
	indented(e) {
		this.indent += 1;
		try {
			e(this);
		} finally {
			--this.indent;
		}
	}
	write(e) {
		if (typeof e == "function") {
			e(this, { execution: "sync" }), e(this, { execution: "async" });
			return;
		}
		let t = e.split("\n").filter((e) => e), n = Math.min(...t.map((e) => e.length - e.trimStart().length)), r = t.map((e) => e.slice(n)).map((e) => " ".repeat(this.indent * 2) + e);
		for (let e of r) this.content.push(e);
	}
	compile() {
		let e = Function, t = this?.content ?? [""];
		return new e(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {
${t.join("\n")}
};`)(...Object.values(this.closed));
	}
}, im = {
	major: 4,
	minor: 6,
	patch: 7
}, F = /*@__PURE__*/ P("$ZodType", (e, t) => {
	var n;
	e ??= {}, e._zod.def = t, e._zod.bag = e._zod.bag || {}, e._zod.version = im;
	let r = e._zod.def.checks, i = e._zod.traits.has("$ZodCheck") ? [e, ...r ?? []] : r?.length ? [...r] : [];
	for (let t of i) for (let n of t._zod.onattach) n(e);
	if (i.length === 0) (n = e._zod).deferred ?? (n.deferred = []), e._zod.deferred?.push(() => {
		e._zod.run = e._zod.parse;
	});
	else {
		let t = (t, n, r) => {
			if (t.memo) return t;
			let i = sc(t), a;
			for (let o of n) {
				if (o._zod.def.when) {
					if (cc(t) || !o._zod.def.when(t)) continue;
				} else if (i) continue;
				let n = t.issues.length, s = o._zod.check(t);
				if (s instanceof Promise && r?.async === !1) throw new hl();
				if (a || s instanceof Promise) a = (a ?? Promise.resolve()).then(async () => {
					await s, t.issues.length !== n && (fc(t.issues, n, e), i ||= sc(t, n));
				});
				else {
					if (t.issues.length === n) continue;
					fc(t.issues, n, e), i ||= sc(t, n);
				}
			}
			return a ? a.then(() => t) : t;
		}, n = (n, r, a) => {
			if (sc(n)) return n.aborted = !0, n;
			let o = t(r, i, a);
			if (o instanceof Promise) {
				if (a.async === !1) throw new hl();
				return o.then((t) => e._zod.parse(t, a));
			}
			return e._zod.parse(o, a);
		};
		e._zod.run = (r, a) => {
			if (a.skipChecks) return e._zod.parse(r, a);
			if (a.direction === "backward") {
				let t = e._zod.parse({
					value: r.value,
					issues: []
				}, {
					...a,
					skipChecks: !0
				});
				return t instanceof Promise ? t.then((e) => n(e, r, a)) : n(t, r, a);
			}
			let o = e._zod.parse(r, a);
			if (o instanceof Promise) {
				if (a.async === !1) throw new hl();
				return o.then((e) => t(e, i, a));
			}
			return t(o, i, a);
		};
	}
}, {
	get "~standard"() {
		return rl(this, "~standard", sm(this));
	},
	set "~standard"(e) {
		nl(this, "~standard", e);
	}
}), am = (e, t) => e.issues.length ? { issues: e.issues.map((e) => pc(e, t, eu())) } : { value: e.value };
async function om(e, t) {
	let n = { async: !0 };
	return am(await e._zod.run({
		value: t,
		issues: []
	}, n), n);
}
function sm(e) {
	return {
		validate: (t) => {
			let n = { async: !1 };
			try {
				let r = e._zod.run({
					value: t,
					issues: []
				}, n);
				if (!(r instanceof Promise)) return am(r, n);
			} catch {}
			return om(e, t);
		},
		vendor: "zod",
		version: 1
	};
}
var cm = /*@__PURE__*/ P("$ZodString", (e, t) => {
	F.init(e, t), e._zod.pattern = t.pattern ?? hf, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = String(n.value);
		} catch {}
		return typeof n.value == "string" || n.issues.push({
			expected: "string",
			code: "invalid_type",
			input: n.value,
			inst: e
		}), n;
	};
}), I = /*@__PURE__*/ P("$ZodStringFormat", (e, t) => {
	pp.init(e, t), cm.init(e, t);
}), lm = /*@__PURE__*/ P("$ZodGUID", (e, t) => {
	t.pattern ??= gd, I.init(e, t);
}), um = /*@__PURE__*/ P("$ZodUUID", (e, t) => {
	if (t.version) {
		let e = {
			v1: 1,
			v2: 2,
			v3: 3,
			v4: 4,
			v5: 5,
			v6: 6,
			v7: 7,
			v8: 8
		}[t.version];
		if (e === void 0) throw Error(`Invalid UUID version: "${t.version}"`);
		t.pattern ??= _d(e);
	} else t.pattern ??= _d();
	I.init(e, t);
}), dm = /*@__PURE__*/ P("$ZodEmail", (e, t) => {
	t.pattern ??= ef, I.init(e, t);
});
function fm(e) {
	try {
		return typeof URL < "u" && typeof URL.canParse == "function" ? URL.canParse(e) : (new URL(e), !0);
	} catch {
		return !1;
	}
}
function pm(e, t) {
	return !("normalize" in t) && !("hostname" in t) && !("protocol" in t) ? fm(e) || 2 : mm(e, t);
}
function mm(e, t) {
	if (!t.normalize && t.protocol?.source === lf.source && !/^https?:\/\//i.test(e)) return 1;
	try {
		if (typeof URL < "u") {
			let t = URL;
			if (typeof t.parse == "function") return t.parse(e) ?? 2;
		}
		return new URL(e);
	} catch {
		return 2;
	}
}
var hm = /[\t\n\r]/g;
function gm(e) {
	return e.replace(hm, "");
}
function _m(e, t) {
	return t.lastIndex = 0, t.test(e.hostname);
}
function eh(e, t) {
	return t.lastIndex = 0, t.test(e.protocol.endsWith(":") ? e.protocol.slice(0, -1) : e.protocol);
}
var th = /*@__PURE__*/ P("$ZodURL", (e, t) => {
	I.init(e, t), e._zod.check = (n) => {
		try {
			let r = n.value.trim(), i = pm(r, t);
			if (i === 1) {
				n.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid URL format",
					input: n.value,
					inst: e,
					continue: !t.abort
				});
				return;
			}
			if (i === 2) {
				n.issues.push({
					code: "invalid_format",
					format: "url",
					input: n.value,
					inst: e,
					continue: !t.abort
				});
				return;
			}
			if (i === !0) {
				n.value = gm(r);
				return;
			}
			t.hostname && !_m(i, t.hostname) && n.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid hostname",
				pattern: t.hostname.source,
				input: n.value,
				inst: e,
				continue: !t.abort
			}), t.protocol && !eh(i, t.protocol) && n.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid protocol",
				pattern: t.protocol.source,
				input: n.value,
				inst: e,
				continue: !t.abort
			}), n.value = t.normalize ? i.href : gm(r);
		} catch {
			n.issues.push({
				code: "invalid_format",
				format: "url",
				input: n.value,
				inst: e,
				continue: !t.abort
			});
		}
	};
}), nh = /*@__PURE__*/ P("$ZodEmoji", (e, t) => {
	t.pattern ??= new RegExp(tf, "u"), I.init(e, t);
}), rh = /*@__PURE__*/ P("$ZodNanoID", (e, t) => {
	if (t.length !== void 0 && (!Number.isInteger(t.length) || t.length < 1)) throw Error(`Invalid nanoid length: ${t.length}`);
	t.pattern ??= t.length === void 0 ? md : function(e) {
		return RegExp(`^[a-zA-Z0-9_-]{${e}}$`);
	}(t.length), I.init(e, t);
}), ih = /*@__PURE__*/ P("$ZodCUID", (e, t) => {
	t.pattern ??= ld, I.init(e, t);
}), ah = /*@__PURE__*/ P("$ZodCUID2", (e, t) => {
	t.pattern ??= ud, I.init(e, t);
}), oh = /*@__PURE__*/ P("$ZodULID", (e, t) => {
	t.pattern ??= dd, I.init(e, t);
}), sh = /*@__PURE__*/ P("$ZodXID", (e, t) => {
	t.pattern ??= fd, I.init(e, t);
}), ch = /*@__PURE__*/ P("$ZodKSUID", (e, t) => {
	t.pattern ??= pd, I.init(e, t);
}), lh = /*@__PURE__*/ P("$ZodISODateTime", (e, t) => {
	t.pattern ??= mf(t), I.init(e, t);
}), uh = /*@__PURE__*/ P("$ZodISODate", (e, t) => {
	t.pattern ??= ff, I.init(e, t);
}), dh = /*@__PURE__*/ P("$ZodISOTime", (e, t) => {
	t.pattern ??= function(e) {
		return RegExp(`^${pf(e)}$`);
	}(t), I.init(e, t);
}), fh = /*@__PURE__*/ P("$ZodISODuration", (e, t) => {
	t.pattern ??= hd, I.init(e, t);
}), ph = /*@__PURE__*/ P("$ZodIPv4", (e, t) => {
	t.pattern ??= nf, I.init(e, t);
}), mh = /^[0-9a-fA-F:.]+$/;
function hh(e) {
	return mh.test(e) ? fm(`http://[${e}]`) : !1;
}
var gh = /*@__PURE__*/ P("$ZodIPv6", (e, t) => {
	t.pattern ??= rf, I.init(e, t), e._zod.check = (n) => {
		hh(n.value) || n.issues.push({
			code: "invalid_format",
			format: "ipv6",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), _h = /*@__PURE__*/ P("$ZodCIDRv4", (e, t) => {
	t.pattern ??= af, I.init(e, t);
});
function eg(e) {
	let t = e.split("/");
	if (t.length !== 2) return !1;
	let [n, r] = t;
	if (!r) return !1;
	let i = Number(r);
	return `${i}` !== r || i < 0 || i > 128 ? !1 : hh(n);
}
var tg = /*@__PURE__*/ P("$ZodCIDRv6", (e, t) => {
	t.pattern ??= of, I.init(e, t), e._zod.check = (n) => {
		eg(n.value) || n.issues.push({
			code: "invalid_format",
			format: "cidrv6",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
});
function ng(e) {
	if (e === "") return !0;
	if (/\s/.test(e) || e.length % 4 != 0) return !1;
	try {
		return atob(e), !0;
	} catch {
		return !1;
	}
}
var rg = /^[0-9a-zA-Z+/]*={0,2}$/, ig = /*@__PURE__*/ P("$ZodBase64", (e, t) => {
	t.pattern ??= rg, I.init(e, t), e._zod.check = (n) => {
		ng(n.value) || n.issues.push({
			code: "invalid_format",
			format: "base64",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), ag = /^[A-Za-z0-9_-]*$/;
function og(e) {
	if (!ag.test(e)) return !1;
	let t = e.replace(/[-_]/g, (e) => e === "-" ? "+" : "/");
	return ng(t.padEnd(Math.ceil(t.length / 4) * 4, "="));
}
var sg = /*@__PURE__*/ P("$ZodBase64URL", (e, t) => {
	t.pattern ??= ag, I.init(e, t), e._zod.check = (n) => {
		og(n.value) || n.issues.push({
			code: "invalid_format",
			format: "base64url",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), cg = /*@__PURE__*/ P("$ZodE164", (e, t) => {
	t.pattern ??= uf, I.init(e, t);
});
function lg(e, t = null) {
	try {
		let n = e.split(".");
		if (n.length !== 3) return !1;
		let [r] = n;
		if (!r) return !1;
		let i = JSON.parse(atob(r));
		return !("typ" in i && i?.typ !== "JWT" || !i.alg || t && (!("alg" in i) || i.alg !== t));
	} catch {
		return !1;
	}
}
var ug = /*@__PURE__*/ P("$ZodJWT", (e, t) => {
	I.init(e, t), e._zod.check = (n) => {
		lg(n.value, t.alg) || n.issues.push({
			code: "invalid_format",
			format: "jwt",
			input: n.value,
			inst: e,
			continue: !t.abort
		});
	};
}), dg = /*@__PURE__*/ P("$ZodNumber", (e, t) => {
	F.init(e, t), e._zod.pattern = _f, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = Number(n.value);
		} catch {}
		let i = n.value;
		if (typeof i == "number" && !Number.isNaN(i) && Number.isFinite(i)) return n;
		let a = typeof i == "number" ? Number.isNaN(i) ? "NaN" : Number.isFinite(i) ? void 0 : String(i) : void 0;
		return n.issues.push({
			expected: "number",
			code: "invalid_type",
			input: i,
			inst: e,
			...a ? { received: a } : {}
		}), n;
	};
}), fg = /*@__PURE__*/ P("$ZodNumberFormat", (e, t) => {
	lp.init(e, t), dg.init(e, t);
}), pg = /*@__PURE__*/ P("$ZodBoolean", (e, t) => {
	F.init(e, t), e._zod.pattern = ep, e._zod.parse = (n, r) => {
		if (t.coerce) try {
			n.value = !!n.value;
		} catch {}
		let i = n.value;
		return typeof i == "boolean" || n.issues.push({
			expected: "boolean",
			code: "invalid_type",
			input: i,
			inst: e
		}), n;
	};
}), mg = /*@__PURE__*/ P("$ZodUnknown", (e, t) => {
	F.init(e, t), e._zod.parse = (e) => e;
}), hg = /*@__PURE__*/ P("$ZodNever", (e, t) => {
	F.init(e, t), e._zod.parse = (t, n) => (t.issues.push({
		expected: "never",
		code: "invalid_type",
		input: t.value,
		inst: e
	}), t);
});
function gg(e, t) {
	let n = dc(e._zod.def.checks);
	if (!n.length) return;
	let r = Math.min(...n.map((e) => e[0])), i = e._zod.parse;
	e._zod.parse = (n, a) => {
		let o = t(n.value);
		if (o > r && !a?.skipChecks && a?.direction !== "backward") {
			for (let [t, r] of dc(e._zod.def.checks)) if (o > t && r._zod.def.when(n)) {
				let t = n.issues.length;
				return r._zod.check(n), n.issues[t].continue = !1, fc(n.issues, t, e), n;
			}
		}
		return i(n, a);
	};
}
var _g = (e) => Array.isArray(e) ? e.length : -1;
function e_(e, t, n) {
	e.issues.length && t.issues.push(...lc(n, e.issues)), t.value[n] = e.value;
}
var t_ = /*@__PURE__*/ P("$ZodArray", (e, t) => {
	F.init(e, t);
	let n = _l.memoizer;
	n?.attach(e), e._zod.parse = (r, i) => {
		let a = r.value;
		if (!Array.isArray(a)) return r.issues.push({
			expected: "array",
			code: "invalid_type",
			input: a,
			inst: e
		}), r;
		r.value = n ? n.alloc(e, r, Array(a.length), i) : Array(a.length);
		let o = [], s = i?.abortEarly;
		for (let e = 0; e < a.length; e++) {
			let n = a[e], c = t.element._zod.run({
				value: n,
				issues: []
			}, i);
			if (c instanceof Promise) o.push(c.then((t) => e_(t, r, e)));
			else if (e_(c, r, e), s && c.issues.length !== 0 && sc(c)) break;
		}
		return o.length ? Promise.all(o).then(() => r) : r;
	}, gg(e, _g);
});
function n_(e, t, n, r, i, a) {
	let o = n in r, s = a === "optional";
	if (o || !s || i !== "optional") {
		if (e.issues.length) {
			if (i !== void 0 && s && !o) return;
			t.issues.push(...lc(n, e.issues));
		}
		!o && i === void 0 ? e.issues.length || t.issues.push({
			code: "invalid_type",
			expected: "nonoptional",
			input: void 0,
			path: [n]
		}) : e.value === void 0 ? (o || i === "defaulted" && !s) && (t.value[n] = void 0) : t.value[n] = e.value;
	}
}
var r_ = [];
function i_(e) {
	let t = Object.keys(e.shape), n = Object.getOwnPropertySymbols(e.shape), r = n.length ? n : r_, i = r.length ? [...t, ...r] : t;
	for (let t of i) if (!e.shape?.[t]?._zod?.traits?.has("$ZodType")) throw Error(`Invalid element at key "${String(t)}": expected a Zod schema`);
	let a = function(e) {
		return Object.keys(e).filter((t) => e[t]._zod.optin !== void 0 && e[t]._zod.optout === "optional");
	}(e.shape);
	return {
		...e,
		allKeys: i,
		symbolKeys: r,
		keySet: new Set(t),
		numKeys: t.length,
		optionalKeys: new Set(a)
	};
}
function a_(e, t, n, r, i, a, o) {
	let s = [], c = i.keySet, l = i.catchall._zod, u = l.def.type, d = l.optin, f = l.optout, p = 0;
	for (let i in t) {
		if (o && n.issues.length !== p) {
			if (sc(n, p)) break;
			p = n.issues.length;
		}
		if (c.has(i)) continue;
		if (i === "__proto__") {
			u === "never" && s.push(i);
			continue;
		}
		if (u === "never") {
			s.push(i);
			continue;
		}
		let a = l.run({
			value: t[i],
			issues: []
		}, r);
		a instanceof Promise ? e.push(a.then((e) => n_(e, n, i, t, d, f))) : n_(a, n, i, t, d, f);
	}
	return s.length && n.issues.push({
		code: "unrecognized_keys",
		keys: s,
		input: t,
		inst: a,
		continue: !0
	}), e.length ? Promise.all(e).then(() => n) : n;
}
var o_ = /*@__PURE__*/ P("$ZodObject", (e, t) => {
	F.init(e, t);
	let n = Object.getOwnPropertyDescriptor(t, "shape"), r = n?.get ? n.get.raw : t.shape ?? {};
	if (r) {
		let e = () => {
			let n = { ...r };
			return Object.defineProperty(t, "shape", { value: n }), e.raw = n, n;
		};
		e.raw = r, Object.defineProperty(t, "shape", { get: e });
	}
	let i = po(() => i_(t));
	N(e, "propValues", (e) => {
		let t = e.def.shape, n = {};
		for (let e in t) {
			let r = t[e]._zod;
			if (r.values) {
				Object.prototype.hasOwnProperty.call(n, e) || ho(n, e, /* @__PURE__ */ new Set());
				for (let t of r.values) n[e].add(t);
				r.optin !== void 0 && n[e].add(void 0);
			}
		}
		return n;
	});
	let a = ss, o = t.catchall, s, c = _l.memoizer;
	c?.attach(e), e._zod.parse = (t, n) => {
		s ??= i.value;
		let r = t.value;
		if (!a(r)) return t.issues.push({
			expected: "object",
			code: "invalid_type",
			input: r,
			inst: e
		}), t;
		t.value = c ? c.alloc(e, t, {}, n) : {};
		let l = [], u = s.shape, d = n?.abortEarly, f = t.issues.length;
		for (let e of s.allKeys) {
			if (d && t.issues.length !== f) {
				if (sc(t, f)) break;
				f = t.issues.length;
			}
			if (e === "__proto__") continue;
			let i = u[e], a = i._zod.optin, o = i._zod.optout, s = i._zod.run({
				value: r[e],
				issues: []
			}, n);
			s instanceof Promise ? l.push(s.then((n) => n_(n, t, e, r, a, o))) : n_(s, t, e, r, a, o);
		}
		return o ? a_(l, r, t, n, i.value, e, d === !0) : l.length ? Promise.all(l).then(() => t) : t;
	};
}), s_ = /*@__PURE__*/ P("$ZodObjectJIT", (e, t) => {
	o_.init(e, t);
	let n = e._zod.parse, r = po(() => i_(t)), i = _l.memoizer, a = (t) => {
		let n = r.value, a = n.symbolKeys, o = new rm(["payload", "ctx"], {
			shape: t,
			inst: e,
			memo: i,
			syms: a
		}), s = (e) => `shape[${e}]._zod.run({ value: input[${e}], issues: [] }, ctx)`, c = (e, t) => `
          let ${e}_ab = false;
          for (let i = 0; i < ${e}.issues.length; i++) {
            const iss = ${e}.issues[i];
            iss.path = iss.path ? [${t}, ...iss.path] : [${t}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${e}_ab = true;
          }
          if (${e}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
		o.write("const input = payload.value;");
		let l = Object.create(null), u = 0;
		for (let e of n.allKeys) l[e] = `key_${u++}`;
		o.write(i ? "const newResult = memo.alloc(inst, payload, {}, ctx);" : "const newResult = {};");
		for (let e of n.allKeys) {
			if (e === "__proto__") continue;
			let n = l[e], r = typeof e == "symbol" ? `syms[${a.indexOf(e)}]` : as(e), i = `${r} in input`, u = t[e], d = u?._zod?.optin, f = d !== void 0, p = u?._zod?.optout === "optional";
			if (o.write(`const ${n} = ${s(r)};`), f && p) {
				let e = d === "optional" ? `${n}_present` : `${n}.value !== undefined || ${n}_present`;
				o.write(`
        const ${n}_present = ${i};
        if (!${n}.issues.length || ${n}_present) {
          if (${n}.issues.length) {${c(n, r)}
          }

          if (${e}) {
            newResult[${r}] = ${n}.value;
          }
        }

      `);
			} else f ? (o.write(`
        if (${n}.issues.length) {${c(n, r)}
        }
      `), d === "defaulted" ? o.write(`newResult[${r}] = ${n}.value;`) : o.write(`
        if (${n}.value !== undefined || ${i}) {
          newResult[${r}] = ${n}.value;
        }
      `)) : o.write(`
        const ${n}_present = ${i};
        if (${n}.issues.length) {${c(n, r)}
        }
        if (!${n}_present && !${n}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${r}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${n}_present) {
          newResult[${r}] = ${n}.value;
        }

      `);
		}
		return o.write("payload.value = newResult;"), o.write("return payload;"), o.compile();
	}, o, s = ss, c = !_l.jitless, l = c && cs.value, u = t.catchall, d;
	e._zod.parse = (i, f) => {
		d ??= r.value;
		let p = i.value;
		return s(p) ? c && l && f?.async === !1 && f.jitless !== !0 ? (o ||= a(t.shape), i = o(i, f), u ? a_([], p, i, f, d, e, f?.abortEarly === !0) : i) : n(i, f) : (i.issues.push({
			expected: "object",
			code: "invalid_type",
			input: p,
			inst: e
		}), i);
	};
});
function c_(e, t, n, r) {
	for (let n of e) if (n.issues.length === 0) return t.value = n.value, t;
	let i = e.filter((e) => !sc(e));
	return i.length === 1 ? (t.value = i[0].value, i[0]) : (t.issues.push({
		code: "invalid_union",
		input: t.value,
		inst: n,
		errors: e.map((e) => e.issues.map((e) => pc(e, r, eu())))
	}), t);
}
var l_ = /*@__PURE__*/ P("$ZodUnion", (e, t) => {
	F.init(e, t), N(e, "optin", (e) => e.def.options.some((e) => e._zod.optin === "defaulted") ? "defaulted" : e.def.options.some((e) => e._zod.optin !== void 0) ? "optional" : void 0), N(e, "optout", (e) => e.def.options.some((e) => e._zod.optout === "optional") ? "optional" : void 0), N(e, "values", (e) => {
		if (e.def.options.every((e) => e._zod.values)) return new Set(e.def.options.flatMap((e) => Array.from(e._zod.values)));
	}), N(e, "pattern", (e) => {
		if (e.def.options.every((e) => e._zod.pattern)) {
			let t = e.def.options.map((e) => e._zod.pattern);
			return RegExp(`^(${t.map((e) => mo(e.source)).join("|")})$`);
		}
	});
	let n = t.options.length === 1 ? t.options[0]._zod.run : null;
	e._zod.parse = (r, i) => {
		if (n) return n(r, i);
		let a = !1, o = [];
		for (let e of t.options) {
			let t = e._zod.run({
				value: r.value,
				issues: []
			}, i);
			if (t instanceof Promise) o.push(t), a = !0;
			else {
				if (t.issues.length === 0) return t;
				o.push(t);
			}
		}
		return a ? Promise.all(o).then((t) => c_(t, r, e, i)) : c_(o, r, e, i);
	};
});
function u_(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.options) {
		let r = n._zod.propValues?.[e.discriminator];
		if (!r || r.size === 0) throw Error(`Invalid discriminated union option at index "${e.options.indexOf(n)}"`);
		for (let e of r) if (t.has(e)) {
			if (e !== void 0) throw Error(`Duplicate discriminator value "${String(e)}"`);
			t.set(e, null);
		} else t.set(e, n);
	}
	return t;
}
var d_ = /*@__PURE__*/ P("$ZodDiscriminatedUnion", (e, t) => {
	t.inclusive = !1, l_.init(e, t);
	let n = e._zod.parse;
	N(e, "propValues", (e) => {
		let t = {}, n = 0;
		for (let r of e.def.options) {
			let i = r._zod.propValues;
			if (!i || Object.keys(i).length === 0) throw Error(`Invalid discriminated union option at index "${e.def.options.indexOf(r)}"`);
			i[e.def.discriminator]?.has(void 0) && n++;
			for (let [e, n] of Object.entries(i)) {
				Object.prototype.hasOwnProperty.call(t, e) || ho(t, e, /* @__PURE__ */ new Set());
				for (let r of n) t[e].add(r);
			}
		}
		return !e.def.unionFallback && n > 1 && t[e.def.discriminator]?.delete(void 0), t;
	}), t.options.forEach((e, n) => {
		let r = go(e._zod.def);
		if (r && !Object.prototype.hasOwnProperty.call(r, t.discriminator)) throw Error(`Invalid discriminated union option at index "${n}"`);
	});
	let r = po(() => u_(t));
	e._zod.parse = (i, a) => {
		let o = i.value;
		if (!ss(o)) return i.issues.push({
			code: "invalid_type",
			expected: "object",
			input: o,
			inst: e
		}), i;
		let s = o?.[t.discriminator], c = r.value.get(s);
		return c && (s !== void 0 || a.direction !== "backward") ? c._zod.run(i, a) : t.unionFallback || a.direction === "backward" ? n(i, a) : (i.issues.push({
			code: "invalid_union",
			errors: [],
			note: "No matching discriminator",
			discriminator: t.discriminator,
			options: Array.from(r.value.keys()).filter((e) => r.value.get(e) !== null),
			input: o,
			path: [t.discriminator],
			inst: e
		}), i);
	};
}), f_ = /*@__PURE__*/ P("$ZodIntersection", (e, t) => {
	F.init(e, t), e._zod.parse = (e, n) => {
		let r = e.value, i = t.left._zod.run({
			value: r,
			issues: []
		}, n), a = t.right._zod.run({
			value: r,
			issues: []
		}, n);
		return i instanceof Promise || a instanceof Promise ? Promise.all([i, a]).then(([t, n]) => m_(e, t, n)) : m_(e, i, a);
	};
});
function p_(e, t) {
	if (e === t || e instanceof Date && t instanceof Date && +e == +t) return {
		valid: !0,
		data: e
	};
	if (ls(e) && ls(t)) {
		let n = Object.keys(t), r = Object.keys(e).filter((e) => n.indexOf(e) !== -1), i = {
			...e,
			...t
		};
		Object.prototype.hasOwnProperty.call(i, "__proto__") && delete i.__proto__;
		for (let n of r) {
			if (n === "__proto__") continue;
			let r = p_(e[n], t[n]);
			if (!r.valid) return {
				valid: !1,
				mergeErrorPath: [n, ...r.mergeErrorPath]
			};
			i[n] = r.data;
		}
		return {
			valid: !0,
			data: i
		};
	}
	if (Array.isArray(e) && Array.isArray(t)) {
		if (e.length !== t.length) return {
			valid: !1,
			mergeErrorPath: []
		};
		let n = [];
		for (let r = 0; r < e.length; r++) {
			let i = p_(e[r], t[r]);
			if (!i.valid) return {
				valid: !1,
				mergeErrorPath: [r, ...i.mergeErrorPath]
			};
			n.push(i.data);
		}
		return {
			valid: !0,
			data: n
		};
	}
	return {
		valid: !1,
		mergeErrorPath: []
	};
}
function m_(e, t, n) {
	let r = /* @__PURE__ */ new Map(), i, a = /* @__PURE__ */ new Map(), o = (e, t) => {
		let n;
		if (e.code === "unrecognized_keys" && !e.path?.length) i ??= e, n = e.keys;
		else if (e.code === "invalid_key" && e.origin === "record" && e.path?.length === 1) {
			let t = String(e.path[0]);
			a.has(t) || a.set(t, e), n = [t];
		} else return !1;
		for (let e of n) r.has(e) || r.set(e, {}), r.get(e)[t] = !0;
		return !0;
	};
	for (let n of t.issues) o(n, "l") || e.issues.push(n);
	for (let t of n.issues) o(t, "r") || e.issues.push(t);
	let s = [...r].filter(([, e]) => e.l && e.r).map(([e]) => e);
	if (s.length) {
		let t = i ? s.filter((e) => i.keys.includes(e)) : [];
		t.length && e.issues.push({
			...i,
			keys: t
		});
		for (let n of s) !t.includes(n) && a.has(n) && e.issues.push(a.get(n));
	}
	let c = p_(t.value, n.value);
	if (!c.valid) {
		if (sc(e)) return e;
		throw Error(`Unmergable intersection. Error path: ${JSON.stringify(c.mergeErrorPath)}`);
	}
	return e.value = c.data, e;
}
var h_ = /*@__PURE__*/ P("$ZodRecord", (e, t) => {
	F.init(e, t);
	let n = _l.memoizer;
	n?.attach(e), e._zod.parse = (r, i) => {
		let a = r.value;
		if (!ls(a)) return r.issues.push({
			expected: "record",
			code: "invalid_type",
			input: a,
			inst: e
		}), r;
		let o = [], s = t.keyType._zod.values;
		if (s && !t.partial) {
			r.value = n ? n.alloc(e, r, {}, i) : {};
			let c = /* @__PURE__ */ new Set(), l;
			for (let n of s) if (typeof n == "string" || typeof n == "number" || typeof n == "symbol") {
				if (c.add(typeof n == "number" ? n.toString() : n), n === "__proto__") continue;
				let s = t.keyType._zod.run({
					value: n,
					issues: []
				}, i);
				if (s instanceof Promise) throw Error("Async schemas not supported in object keys currently");
				if (s.issues.length) {
					r.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: s.issues.map((e) => pc(e, i, eu())),
						input: n,
						path: [n],
						inst: e
					});
					continue;
				}
				let l = s.value;
				if (l === "__proto__") continue;
				let u = t.valueType._zod.run({
					value: a[n],
					issues: []
				}, i);
				u instanceof Promise ? o.push(u.then((e) => {
					e.issues.length && r.issues.push(...lc(n, e.issues)), r.value[l] = e.value;
				})) : (u.issues.length && r.issues.push(...lc(n, u.issues)), r.value[l] = u.value);
			}
			for (let e in a) if (!c.has(e)) {
				if (t.mode === "loose") {
					if (e === "__proto__") continue;
					r.value[e] = a[e];
				} else (l ??= []).push(e);
			}
			l && l.length > 0 && r.issues.push({
				code: "unrecognized_keys",
				input: a,
				inst: e,
				keys: l,
				continue: !0
			});
		} else {
			r.value = n ? n.alloc(e, r, {}, i) : {};
			let c;
			for (let n of Reflect.ownKeys(a)) {
				if (n === "__proto__" || !Object.prototype.propertyIsEnumerable.call(a, n)) continue;
				let l = t.keyType._zod.run({
					value: n,
					issues: []
				}, i);
				if (l instanceof Promise) throw Error("Async schemas not supported in object keys currently");
				if (typeof n == "string" && _f.test(n) && l.issues.length) {
					let e = t.keyType._zod.run({
						value: Number(n),
						issues: []
					}, i);
					if (e instanceof Promise) throw Error("Async schemas not supported in object keys currently");
					e.issues.length === 0 && (l = e);
				}
				if (l.issues.length) {
					t.mode === "loose" ? r.value[n] = a[n] : s ? (c ??= []).push(n) : r.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: l.issues.map((e) => pc(e, i, eu())),
						input: n,
						path: [n],
						inst: e
					});
					continue;
				}
				let u = l.value;
				if (u === "__proto__") continue;
				let d = t.valueType._zod.run({
					value: a[n],
					issues: []
				}, i);
				d instanceof Promise ? o.push(d.then((e) => {
					e.issues.length && r.issues.push(...lc(n, e.issues)), r.value[u] = e.value;
				})) : (d.issues.length && r.issues.push(...lc(n, d.issues)), r.value[u] = d.value);
			}
			c && c.length > 0 && r.issues.push({
				code: "unrecognized_keys",
				input: a,
				inst: e,
				keys: c,
				continue: !0
			});
		}
		return o.length ? Promise.all(o).then(() => r) : r;
	};
}), g_ = /*@__PURE__*/ P("$ZodEnum", (e, t) => {
	F.init(e, t);
	let n = co(t.entries), r = new Set(n);
	e._zod.values = r, N(e, "pattern", (e) => {
		let t = co(e.def.entries).filter((e) => ds.has(typeof e));
		return RegExp(t.length ? `^(${t.map((e) => fs(e.toString())).join("|")})$` : "^[^\\s\\S]$");
	}), e._zod.parse = (t, i) => {
		let a = t.value;
		return r.has(a) || t.issues.push({
			code: "invalid_value",
			values: n,
			input: a,
			inst: e
		}), t;
	};
}), __ = /*@__PURE__*/ P("$ZodLiteral", (e, t) => {
	F.init(e, t);
	let n = new Set(t.values);
	e._zod.values = n, N(e, "pattern", (e) => {
		let t = e.def.values;
		return RegExp(t.length ? `^(${t.map((e) => typeof e == "string" ? fs(e) : e ? fs(e.toString()) : String(e)).join("|")})$` : "^[^\\s\\S]$");
	}), e._zod.parse = (r, i) => {
		let a = r.value;
		return n.has(a) || r.issues.push({
			code: "invalid_value",
			values: t.values,
			input: a,
			inst: e
		}), r;
	};
}), e1 = /*@__PURE__*/ P("$ZodTransform", (e, t) => {
	F.init(e, t), e._zod.optin = "optional", _l.memoizer?.guard(e), e._zod.parse = (n, r) => {
		if (r.direction === "backward") throw new gl(e.constructor.name);
		let i = t.transform(n.value, n);
		if (r.async) return (i instanceof Promise ? i : Promise.resolve(i)).then((e) => (n.value = e, n));
		if (i instanceof Promise) throw new hl();
		return n.value = i, n;
	};
});
function t1(e, t) {
	return e.value = t.issues.length ? void 0 : t.value, e;
}
var n1 = /*@__PURE__*/ P("$ZodOptional", (e, t) => {
	F.init(e, t), N(e, "optin", (e) => e.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional"), e._zod.optout = "optional", N(e, "values", (e) => {
		let t = e.def.innerType._zod.values;
		return t ? /* @__PURE__ */ new Set([...t, void 0]) : void 0;
	}), N(e, "pattern", (e) => {
		let t = e.def.innerType._zod.pattern;
		return t ? RegExp(`^(${mo(t.source)})?$`) : void 0;
	}), e._zod.parse = (e, n) => {
		if (e.value === void 0) {
			if (t.innerType._zod.optin !== "defaulted") return e;
			let r = t.innerType._zod.run({
				value: e.value,
				issues: []
			}, n);
			return r instanceof Promise ? r.then((t) => t1(e, t)) : t1(e, r);
		}
		return t.innerType._zod.run(e, n);
	};
}), r1 = /*@__PURE__*/ P("$ZodExactOptional", (e, t) => {
	n1.init(e, t), N(e, "values", (e) => e.def.innerType._zod.values), N(e, "pattern", (e) => e.def.innerType._zod.pattern), e._zod.parse = (e, n) => t.innerType._zod.run(e, n);
}), i1 = /*@__PURE__*/ P("$ZodNullable", (e, t) => {
	F.init(e, t), N(e, "optin", (e) => e.def.innerType._zod.optin), N(e, "optout", (e) => e.def.innerType._zod.optout), N(e, "pattern", (e) => {
		let t = e.def.innerType._zod.pattern;
		return t ? RegExp(`^(${mo(t.source)}|null)$`) : void 0;
	}), N(e, "values", (e) => e.def.innerType._zod.values ? /* @__PURE__ */ new Set([...e.def.innerType._zod.values, null]) : void 0), e._zod.parse = (e, n) => e.value === null ? e : t.innerType._zod.run(e, n);
}), a1 = /*@__PURE__*/ P("$ZodDefault", (e, t) => {
	F.init(e, t), e._zod.optin = "defaulted", N(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		if (e.value === void 0) return e.value = t.defaultValue, e;
		let r = t.innerType._zod.run(e, n);
		return r instanceof Promise ? r.then((e) => o1(e, t)) : o1(r, t);
	};
});
function o1(e, t) {
	return e.value === void 0 && (e.value = t.defaultValue), e;
}
var s1 = /*@__PURE__*/ P("$ZodPrefault", (e, t) => {
	F.init(e, t), e._zod.optin = "defaulted", N(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => (n.direction === "backward" || e.value === void 0 && (e.value = t.defaultValue), t.innerType._zod.run(e, n));
}), c1 = /*@__PURE__*/ P("$ZodNonOptional", (e, t) => {
	F.init(e, t), N(e, "values", (e) => {
		let t = e.def.innerType._zod.values;
		return t ? new Set([...t].filter((e) => e !== void 0)) : void 0;
	}), e._zod.parse = (n, r) => {
		let i = t.innerType._zod.run(n, r);
		return i instanceof Promise ? i.then((t) => l1(t, e)) : l1(i, e);
	};
});
function l1(e, t) {
	return !e.issues.length && e.value === void 0 && e.issues.push({
		code: "invalid_type",
		expected: "nonoptional",
		input: e.value,
		inst: t
	}), e;
}
function u1(e, t, n, r) {
	return t.issues.length ? (e.value = n.catchValue({
		...t,
		value: e.value,
		error: { issues: t.issues.map((e) => pc(e, r, eu())) },
		input: e.value
	}), e) : (e.value = t.value, t.memo && (e.memo = !0), e);
}
var d1 = /*@__PURE__*/ P("$ZodCatch", (e, t) => {
	F.init(e, t), N(e, "optin", (e) => e.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional"), N(e, "optout", (e) => e.def.innerType._zod.optout), N(e, "values", (e) => e.def.innerType._zod.values), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		let r = t.innerType._zod.run({
			value: e.value,
			issues: []
		}, n);
		return r instanceof Promise ? r.then((r) => u1(e, r, t, n)) : u1(e, r, t, n);
	};
}), f1 = /*@__PURE__*/ P("$ZodPipe", (e, t) => {
	F.init(e, t), N(e, "values", (e) => e.def.in._zod.values), N(e, "optin", (e) => e.def.in._zod.optin), N(e, "optout", (e) => e.def.out._zod.optout), N(e, "propValues", (e) => e.def.in._zod.propValues), e._zod.parse = (e, n) => {
		if (n.direction === "backward") {
			let r = t.out._zod.run(e, n);
			return r instanceof Promise ? r.then((e) => p1(e, t.in, n)) : p1(r, t.in, n);
		}
		let r = t.in._zod.run(e, n);
		return r instanceof Promise ? r.then((e) => p1(e, t.out, n)) : p1(r, t.out, n);
	};
});
function p1(e, t, n) {
	return e.issues.some((e) => e.code !== "unrecognized_keys") ? (e.aborted = !0, e) : t._zod.run({
		value: e.value,
		issues: e.issues
	}, n);
}
var m1 = /*@__PURE__*/ P("$ZodReadonly", (e, t) => {
	F.init(e, t), N(e, "propValues", (e) => e.def.innerType._zod.propValues), N(e, "values", (e) => e.def.innerType._zod.values), N(e, "optin", (e) => e.def.innerType?._zod?.optin), N(e, "optout", (e) => e.def.innerType?._zod?.optout), e._zod.parse = (e, n) => {
		if (n.direction === "backward") return t.innerType._zod.run(e, n);
		let r = t.innerType._zod.run(e, n);
		return r instanceof Promise ? r.then(h1) : h1(r);
	};
});
function h1(e) {
	return e.memo || (e.value = Object.freeze(e.value)), e;
}
var g1 = /*@__PURE__*/ P("$ZodCustom", (e, t) => {
	rp.init(e, t), F.init(e, t), e._zod.parse = (e, t) => e, e._zod.check = (n) => {
		let r = n.value, i = t.fn(r);
		if (i instanceof Promise) return i.then((t) => _1(t, n, r, e));
		_1(i, n, r, e);
	};
});
function _1(e, t, n, r) {
	if (!e) {
		let e = {
			code: "custom",
			input: n,
			inst: r,
			path: [...r._zod.def.path ?? []],
			continue: !r._zod.def.abort
		};
		r._zod.def.params && (e.params = r._zod.def.params), t.issues.push(el(e));
	}
}
// node_modules/zod/v4/core/memoizer.js
var e0 = class extends Error {
	constructor() {
		super("Cannot parse a reference cycle that closes through a transform"), this.name = "ZodCyclicError";
	}
}, t0 = "~memo", n0 = [];
function r0(e) {
	return typeof e == "object" && !!e;
}
function i0(e) {
	return e.map((e) => e.path ? {
		...e,
		path: e.path.slice()
	} : { ...e });
}
var a0 = /*@__PURE__*/ new WeakMap(), o0 = 0, s0 = 1, c0 = 2;
function l0(e, t, n) {
	let r = a0.get(e);
	if (r !== void 0) return r ? c0 : o0;
	if (t.has(e)) return c0;
	t.add(e);
	let i = o0, a = (e) => {
		if (i !== c0 && e?._zod) {
			let r = l0(e, t, n);
			r > i && (i = r);
		}
	}, o = (e, r) => {
		let i = o0;
		for (let a of Reflect.ownKeys(e)) {
			let o = Object.getOwnPropertyDescriptor(e, a);
			if (r && !o.enumerable) continue;
			let s = o.get ? s0 : o.value?._zod ? l0(o.value, t, n) : o0;
			s > i && (i = s);
		}
		return i;
	}, s = (e) => {
		e > i && (i = e);
	}, c = e._zod.def;
	switch (c.type) {
		case "object": {
			let e = go(c);
			s(e ? o(e, !0) : s0), a(c.catchall);
			break;
		}
		case "array":
			a(c.element);
			break;
		case "tuple":
			for (let e of c.items) a(e);
			a(c.rest);
			break;
		case "record":
		case "map":
			a(c.keyType), a(c.valueType);
			break;
		case "set":
			a(c.valueType);
			break;
		case "union":
			for (let e of c.options) a(e);
			break;
		case "intersection":
			a(c.left), a(c.right);
			break;
		case "optional":
		case "nullable":
		case "default":
		case "prefault":
		case "catch":
		case "readonly":
		case "nonoptional":
		case "promise":
		case "success":
			a(c.innerType);
			break;
		case "pipe":
			a(c.in), a(c.out);
			break;
		case "function":
			a(c.input), a(c.output);
			break;
		case "lazy": {
			let r = c._cachedInner ?? (n ? e._zod.innerType : void 0);
			s(r ? l0(r, t, !1) : s0);
			break;
		}
		case "template_literal":
		case "string":
		case "number":
		case "int":
		case "boolean":
		case "bigint":
		case "symbol":
		case "undefined":
		case "null":
		case "void":
		case "never":
		case "any":
		case "unknown":
		case "date":
		case "nan":
		case "enum":
		case "literal":
		case "file":
		case "transform":
		case "custom": break;
		default: for (let e in c) {
			let t = Object.getOwnPropertyDescriptor(c, e);
			if (!t || t.get) continue;
			let n = t.value;
			if (n && typeof n == "object") {
				if (n._zod) a(n);
				else if (Array.isArray(n)) for (let e of n) a(e);
			}
		}
	}
	return t.delete(e), function(e, t) {
		return t !== s0 && a0.set(e, t === c0), t;
	}(e, i);
}
var u0, d0 = [], f0 = {
	alloc(e, t, n) {
		let r = u0;
		if (!r) return n;
		u0 = void 0;
		let i = {
			value: n,
			issues: null
		};
		return r.set(t.value, i), d0.push(i), n;
	},
	guard(e) {
		var t;
		(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
			let t = e._zod.parse, n = (e, n) => {
				if (n.direction !== "backward" && function(e, t) {
					let n = e[t0]?.backEdges;
					return n !== void 0 && r0(t) && n.has(t);
				}(n, e.value)) throw new e0();
				return t(e, n);
			};
			e._zod.parse = n, e._zod.run === t && (e._zod.run = n);
		});
	},
	attach(e) {
		var t;
		let n, r = !1, i, a;
		(t = e._zod).deferred ?? (t.deferred = []), e._zod.deferred.push(() => {
			let t = e._zod.parse, o = (s, c) => {
				if (n === void 0) {
					let i = l0(e, /* @__PURE__ */ new Set(), !1);
					if (i === o0) return e._zod.parse = t, e._zod.run === o && (e._zod.run = t), t(s, c);
					i === c0 || r ? n = !0 : r = !0;
				}
				let l = s.value;
				if (!r0(l)) return t(s, c);
				let u = c[t0], d;
				u || (u = {
					buckets: /* @__PURE__ */ new WeakMap(),
					backEdges: void 0
				}, c[t0] = u), i === c ? d = a : (d = function(e, t) {
					let n = e.buckets.get(t);
					return n || (n = /* @__PURE__ */ new WeakMap(), e.buckets.set(t, n)), n;
				}(u, e), i = c, a = d);
				let f = d.get(l);
				if (f) return s.value = f.value, f.issues ? f.issues.length && s.issues.push(...i0(f.issues)) : (s.memo = !0, u.backEdges ?? (u.backEdges = /* @__PURE__ */ new WeakSet()), u.backEdges.add(f.value)), s;
				u0 = d;
				let p = d0.length, m = t(s, c);
				u0 = void 0;
				let h = d0.length > p ? d0.pop() : void 0;
				return m instanceof Promise ? m.then((e) => (h && (h.issues = e.issues.length ? i0(e.issues) : n0), e)) : (h && (h.issues = m.issues.length ? i0(m.issues) : n0), m);
			};
			e._zod.parse = o, e._zod.run === t && (e._zod.run = o);
		});
	}
}, p0 = () => {
	let e = {
		string: {
			unit: "characters",
			verb: "to have"
		},
		file: {
			unit: "bytes",
			verb: "to have"
		},
		array: {
			unit: "items",
			verb: "to have"
		},
		set: {
			unit: "items",
			verb: "to have"
		},
		map: {
			unit: "entries",
			verb: "to have"
		}
	};
	function t(t) {
		return e[t] ?? null;
	}
	let n = {
		regex: "input",
		email: "email address",
		url: "URL",
		emoji: "emoji",
		uuid: "UUID",
		uuidv4: "UUIDv4",
		uuidv6: "UUIDv6",
		nanoid: "nanoid",
		guid: "GUID",
		cuid: "cuid",
		cuid2: "cuid2",
		ulid: "ULID",
		xid: "XID",
		ksuid: "KSUID",
		datetime: "ISO datetime",
		date: "ISO date",
		time: "ISO time",
		duration: "ISO duration",
		ipv4: "IPv4 address",
		ipv6: "IPv6 address",
		mac: "MAC address",
		cidrv4: "IPv4 range",
		cidrv6: "IPv6 range",
		base64: "base64-encoded string",
		base64url: "base64url-encoded string",
		json_string: "JSON string",
		e164: "E.164 number",
		currency_code: "currency code",
		credit_card: "credit card number",
		iban: "IBAN",
		jwt: "JWT",
		template_literal: "input"
	}, r = { nan: "NaN" };
	function i(e, t) {
		return e === "number" && typeof t == "number" && !Number.isFinite(t) ? String(t) : r[e] ?? e;
	}
	return (e) => {
		switch (e.code) {
			case "invalid_type": return `Invalid input: expected ${i(e.expected)}, received ${i(_c(e.input), e.input)}`;
			case "invalid_value": return e.values.length === 1 ? `Invalid input: expected ${ms(e.values[0])}` : `Invalid option: expected one of ${lo(e.values, "|")}`;
			case "too_big": {
				let n = e.exact ? "exactly " : e.inclusive ? "<=" : "<", r = t(e.origin);
				return r ? `Too big: expected ${e.origin ?? "value"} to have ${n}${e.maximum.toString()} ${r.unit ?? "elements"}` : `Too big: expected ${e.origin ?? "value"} to be ${n}${e.maximum.toString()}`;
			}
			case "too_small": {
				let n = e.exact ? "exactly " : e.inclusive ? ">=" : ">", r = t(e.origin);
				return r ? `Too small: expected ${e.origin} to have ${n}${e.minimum.toString()} ${r.unit}` : `Too small: expected ${e.origin} to be ${n}${e.minimum.toString()}`;
			}
			case "invalid_format": {
				let t = e;
				return t.format === "starts_with" ? `Invalid string: must start with "${t.prefix}"` : t.format === "ends_with" ? `Invalid string: must end with "${t.suffix}"` : t.format === "includes" ? `Invalid string: must include "${t.includes}"` : t.format === "regex" ? `Invalid string: must match pattern ${t.pattern}` : `Invalid ${n[t.format] ?? e.format}`;
			}
			case "not_multiple_of": return `Invalid number: must be a multiple of ${e.divisor}`;
			case "unrecognized_keys": return `Unrecognized key${e.keys.length > 1 ? "s" : ""}: ${lo(e.keys, ", ")}`;
			case "invalid_key": return `Invalid key in ${e.origin}`;
			case "invalid_union": return e.options && Array.isArray(e.options) && e.options.length > 0 ? `Invalid discriminator value. Expected ${e.options.map((e) => `'${e}'`).join(" | ")}` : e.inclusive === !1 ? "Invalid input: more than one option matched" : "Invalid input";
			case "invalid_element": return `Invalid value in ${e.origin}`;
			default: return "Invalid input";
		}
	};
}, m0, h0 = class {
	constructor() {
		this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map();
	}
	add(e, ...t) {
		let n = t[0];
		return this._map.set(e, n), n && typeof n == "object" && "id" in n && this._idmap.set(n.id, e), this;
	}
	clear() {
		return this._map = /* @__PURE__ */ new WeakMap(), this._idmap = /* @__PURE__ */ new Map(), this;
	}
	remove(e) {
		let t = this._map.get(e);
		return t && typeof t == "object" && "id" in t && this._idmap.delete(t.id), this._map.delete(e), this;
	}
	get(e) {
		let t = e._zod.parent;
		if (t) {
			let n = { ...this.get(t) ?? {} };
			delete n.id;
			let r = {
				...n,
				...this._map.get(e)
			};
			return Object.keys(r).length ? r : void 0;
		}
		return this._map.get(e);
	}
	has(e) {
		return this._map.has(e);
	}
};
(m0 = globalThis).__zod_globalRegistry ?? (m0.__zod_globalRegistry = new h0());
var g0 = globalThis.__zod_globalRegistry;
// node_modules/zod/v4/core/api.js
function _0(e) {
	return e.checks &&= [...e.checks], e;
}
// @__NO_SIDE_EFFECTS__
function ev(e, t) {
	return new op({
		check: "less_than",
		...M(t),
		value: e,
		inclusive: !1
	});
}
// @__NO_SIDE_EFFECTS__
function tv(e, t) {
	return new op({
		check: "less_than",
		...M(t),
		value: e,
		inclusive: !0
	});
}
// @__NO_SIDE_EFFECTS__
function nv(e, t) {
	return new sp({
		check: "greater_than",
		...M(t),
		value: e,
		inclusive: !1
	});
}
// @__NO_SIDE_EFFECTS__
function rv(e, t) {
	return new sp({
		check: "greater_than",
		...M(t),
		value: e,
		inclusive: !0
	});
}
// @__NO_SIDE_EFFECTS__
function iv(e, t) {
	return new cp({
		check: "multiple_of",
		...M(t),
		value: e
	});
}
// @__NO_SIDE_EFFECTS__
function av(e, t) {
	return new up({
		check: "max_length",
		...M(t),
		maximum: e
	});
}
// @__NO_SIDE_EFFECTS__
function ov(e, t) {
	return new dp({
		check: "min_length",
		...M(t),
		minimum: e
	});
}
// @__NO_SIDE_EFFECTS__
function sv(e, t) {
	return new fp({
		check: "length_equals",
		...M(t),
		length: e
	});
}
// @__NO_SIDE_EFFECTS__
function cv(e) {
	return new nm({
		check: "overwrite",
		tx: e
	});
}
// @__NO_SIDE_EFFECTS__
function lv(e, t) {
	let n = /* @__PURE__ */ function(e, t) {
		let n = new rp({
			check: "custom",
			...M(t)
		});
		return n._zod.check = e, n;
	}((t) => (t.addIssue = (e) => {
		if (typeof e == "string") t.issues.push(el(e, t.value, n._zod.def));
		else {
			let r = e;
			r.fatal && (r.continue = !1), r.code ??= "custom", "input" in r || (r.input = t.value), r.inst ??= n, r.continue ??= !n._zod.def.abort, t.issues.push(el(r));
		}
	}, e(t.value, t)), t);
	return n;
}
// node_modules/zod/v4/core/to-json-schema.js
function uv(e, ...t) {
	for (let n of t) for (let t of Reflect.ownKeys(n)) Object.prototype.propertyIsEnumerable.call(n, t) && ho(e, t, n[t]);
	return e;
}
function dv(e) {
	let t = e?.target ?? "draft-2020-12";
	return t === "draft-4" && (t = "draft-04"), t === "draft-7" && (t = "draft-07"), {
		processors: e.processors ?? {},
		metadataRegistry: e?.metadata ?? g0,
		target: t,
		unrepresentable: e?.unrepresentable ?? "throw",
		override: e?.override ?? (() => {}),
		io: e?.io ?? "output",
		counter: 0,
		seen: /* @__PURE__ */ new Map(),
		sharedDefsExtractedFor: void 0,
		sharedEmitDoneFor: void 0,
		cycles: e?.cycles ?? "ref",
		reused: e?.reused ?? "inline",
		intersections: [],
		deferred: [],
		external: e?.external ?? void 0
	};
}
function fv(e, t, n, r, i) {
	let a = typeof t.unrepresentable == "function" ? t.unrepresentable({
		zodSchema: e,
		path: r.path,
		message: i
	}) : t.unrepresentable;
	if (a === "any") return !1;
	if (a === void 0 || a === "throw") throw Error(i);
	return Object.assign(n, a), !0;
}
function pv(e, t, n = {
	path: [],
	schemaPath: []
}) {
	var r;
	let i = e._zod.def, a = t.seen.get(e);
	if (a) return a.count++, n.schemaPath.includes(e) && (a.cycle = n.path), a.schema;
	let o = {
		schema: {},
		count: 1,
		cycle: void 0,
		path: n.path
	};
	t.seen.set(e, o), t.sharedDefsExtractedFor = void 0, t.sharedEmitDoneFor = void 0;
	let s = e._zod.toJSONSchema?.();
	if (s) o.schema = s;
	else {
		let r = {
			...n,
			schemaPath: [...n.schemaPath, e],
			path: n.path
		};
		if (e._zod.processJSONSchema) e._zod.processJSONSchema(t, o.schema, r);
		else {
			let n = o.schema, a = t.processors[i.type];
			if (!a) throw Error(`[toJSONSchema]: Non-representable type encountered: ${i.type}`);
			a(e, t, n, r);
		}
		let a = e._zod.parent;
		a && (o.ref ||= a, pv(a, t, r), t.seen.get(a).isParent = !0);
	}
	let c = t.metadataRegistry.get(e);
	return c && uv(o.schema, c), t.io === "input" && ay(e) && (delete o.schema.examples, delete o.schema.default), t.io === "input" && "_prefault" in o.schema && ((r = o.schema).default ?? (r.default = o.schema._prefault)), delete o.schema._prefault, t.seen.get(e).schema;
}
function mv(e) {
	return e.replace(/~/g, "~0").replace(/\//g, "~1");
}
function hv(e, t) {
	let n = e.seen.get(t);
	if (!n) throw Error("Unprocessed schema. This is a bug in Zod.");
	if (e.external && e.sharedDefsExtractedFor === e.external) return;
	let r = /* @__PURE__ */ new Map();
	for (let t of e.seen.entries()) {
		let n = e.metadataRegistry.get(t[0])?.id;
		if (n) {
			let e = r.get(n);
			if (e && e !== t[0]) throw Error(`Duplicate schema id "${n}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
			r.set(n, t[0]);
		}
	}
	let i = (t) => {
		let r = e.target === "draft-2020-12" ? "$defs" : "definitions";
		if (e.external) {
			let n = e.external.registry.get(t[0])?.id, i = e.external.uri ?? ((e) => e);
			if (n) return { ref: i(n) };
			let a = t[1].defId ?? t[1].schema.id ?? `schema${e.counter++}`;
			return t[1].defId = a, {
				defId: a,
				ref: `${i("__shared")}#/${r}/${mv(a)}`
			};
		}
		let i = `#/${r}/`;
		if (t[1] === n && !t[1].schema.id) return { ref: "#" };
		let a = t[1].schema.id ?? `__schema${e.counter++}`;
		return {
			defId: a,
			ref: i + mv(a)
		};
	}, a = (e) => {
		if (e[1].schema.$ref) return;
		let t = e[1], { ref: n, defId: r } = i(e);
		t.def = { ...t.schema }, r && (t.defId = r);
		let a = t.schema;
		for (let e in a) delete a[e];
		a.$ref = n;
	};
	if (e.cycles === "throw") for (let t of e.seen.entries()) {
		let e = t[1];
		if (e.cycle) throw Error(`Cycle detected: #/${e.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
	}
	for (let n of e.seen.entries()) {
		let r = n[1];
		if (t === n[0]) a(n);
		else {
			if (e.external) {
				let r = e.external.registry.get(n[0])?.id;
				if (t !== n[0] && r) {
					a(n);
					continue;
				}
			}
			(e.metadataRegistry.get(n[0])?.id || r.cycle || r.count > 1 && e.reused === "ref") && a(n);
		}
	}
	e.external && (e.sharedDefsExtractedFor = e.external);
}
function gv(e) {
	let t = e.anyOf;
	if (!Array.isArray(t) || t.length === 0 || e.type !== void 0) return;
	let n = [];
	for (let e of t) {
		if (!e || typeof e != "object") return;
		gv(e);
		let t = Object.keys(e);
		if (t.length !== 1 || t[0] !== "type") return;
		let r = e.type;
		for (let e of Array.isArray(r) ? r : [r]) {
			if (typeof e != "string") return;
			n.includes(e) || n.push(e);
		}
	}
	delete e.anyOf, e.type = n.length === 1 ? n[0] : n;
}
var _v = /* @__PURE__ */ new Set([
	"type",
	"properties",
	"required",
	"additionalProperties"
]), ey = ["oneOf", "anyOf"];
function ty(e) {
	let t = e.additionalProperties;
	return t === void 0 || t === !1 || typeof t != "object" || !t ? null : Object.keys(t).length ? t : null;
}
function ny(e) {
	let t = [];
	for (let n of e) {
		if (typeof n != "object" || n.type !== "object") return null;
		for (let e in n) if (!_v.has(e)) return null;
		t.push(n);
	}
	let n = {}, r = /* @__PURE__ */ new Set();
	for (let e of t) {
		for (let r in e.properties) {
			if (Object.prototype.hasOwnProperty.call(n, r)) continue;
			let e = [];
			for (let n of t) {
				let t = n.properties?.[r] ?? ty(n);
				t != null && (e.some((e) => JSON.stringify(e) === JSON.stringify(t)) || e.push(t));
			}
			ho(n, r, e.length === 1 ? e[0] : ny(e) ?? { allOf: e });
		}
		for (let t of e.required ?? []) r.add(t);
	}
	let i = {
		type: "object",
		properties: n
	};
	if (r.size && (i.required = [...r]), t.every((e) => e.additionalProperties === !1)) i.additionalProperties = !1;
	else {
		let e = [];
		for (let n of t) {
			let t = ty(n);
			t && !e.some((e) => JSON.stringify(e) === JSON.stringify(t)) && e.push(t);
		}
		e.length === 1 ? i.additionalProperties = e[0] : e.length > 1 && (i.additionalProperties = { allOf: e });
	}
	return i;
}
function ry(e) {
	let t = e.allOf;
	if (!Array.isArray(t) || t.length < 2) return;
	for (let t of _v) if (t in e) return;
	let n = t.filter((e) => ey.some((t) => Array.isArray(e[t]))), r = null;
	if (!n.length) r = ny(t);
	else {
		let e = n[0], i = ey.find((t) => Array.isArray(e[t]));
		if (Object.keys(e).length !== 1) return;
		let a = t.filter((t) => t !== e), o = e[i].map((e) => ny([...a, e]));
		if (o.some((e) => !e)) return;
		r = { [i]: o };
	}
	r && (delete e.allOf, uv(e, r));
}
function iy(e, t) {
	let n = e.seen.get(t);
	if (!n) throw Error("Unprocessed schema. This is a bug in Zod.");
	let r = (t) => {
		let n = e.seen.get(t);
		if (n.ref === null) return;
		let i = n.def ?? n.schema, a = { ...i }, o = n.ref;
		if (n.ref = null, o) {
			r(o);
			let n = e.seen.get(o), s = n.schema;
			if (s.$ref && (e.target === "draft-07" || e.target === "draft-04" || e.target === "openapi-3.0") ? (i.allOf = i.allOf ?? [], i.allOf.push(s)) : uv(i, s), uv(i, a), t._zod.parent === o) for (let e in i) e !== "$ref" && e !== "allOf" && (e in a || delete i[e]);
			if (s.$ref && n.def) for (let e in i) e !== "$ref" && e !== "allOf" && e in n.def && JSON.stringify(i[e]) === JSON.stringify(n.def[e]) && delete i[e];
		}
		let s = t._zod.parent;
		if (s && s !== o) {
			r(s);
			let t = e.seen.get(s);
			if (t?.schema.$ref && (i.$ref = t.schema.$ref, t.def)) for (let e in i) e !== "$ref" && e !== "allOf" && e in t.def && JSON.stringify(i[e]) === JSON.stringify(t.def[e]) && delete i[e];
		}
		e.override({
			zodSchema: t,
			jsonSchema: i,
			path: n.path ?? []
		});
	};
	if (!e.external || e.sharedEmitDoneFor !== e.external) {
		for (let t of [...e.seen.entries()].reverse()) r(t[0]);
		if (e.target !== "openapi-3.0") for (let t of e.seen.entries()) gv(t[1].def ?? t[1].schema);
		for (let t of e.deferred) t();
		if (e.intersections.length) {
			let t = /* @__PURE__ */ new Map();
			for (let n of e.seen.values()) for (let e of [n.schema, n.def]) {
				let n = e?.allOf;
				if (!Array.isArray(n)) continue;
				let r = t.get(n);
				r ? r.push(e) : t.set(n, [e]);
			}
			for (let n of e.intersections) for (let e of t.get(n) ?? []) ry(e);
		}
	}
	let i = {};
	if (e.target === "draft-2020-12" ? i.$schema = "https://json-schema.org/draft/2020-12/schema" : e.target === "draft-07" ? i.$schema = "http://json-schema.org/draft-07/schema#" : e.target === "draft-04" ? i.$schema = "http://json-schema.org/draft-04/schema#" : e.target, e.external?.uri) {
		let n = e.external.registry.get(t)?.id;
		if (!n) throw Error("Schema is missing an `id` property");
		i.$id = e.external.uri(n);
	}
	uv(i, n.defId ? n.schema : n.def ?? n.schema);
	let a = e.metadataRegistry.get(t)?.id;
	a !== void 0 && i.id === a && delete i.id;
	let o = e.external?.defs ?? {};
	if (!e.external || e.sharedEmitDoneFor !== e.external) for (let t of e.seen.entries()) {
		let e = t[1];
		e.def && e.defId && (e.def.id === e.defId && delete e.def.id, ho(o, e.defId, e.def));
	}
	e.external && (e.sharedEmitDoneFor = e.external), e.external || Object.keys(o).length > 0 && (e.target === "draft-2020-12" ? i.$defs = o : i.definitions = o);
	try {
		let n = JSON.parse(JSON.stringify(i));
		return Object.defineProperty(n, "~standard", {
			value: {
				...t["~standard"],
				jsonSchema: {
					input: sy(t, "input", e.processors),
					output: sy(t, "output", e.processors)
				}
			},
			enumerable: !1,
			writable: !1
		}), n;
	} catch {
		throw Error("Error converting schema to JSON.");
	}
}
function ay(e, t) {
	let n = t ?? { seen: /* @__PURE__ */ new Set() };
	if (n.seen.has(e)) return !1;
	n.seen.add(e);
	let r = e._zod.def;
	if (r.type === "transform") return !0;
	if (r.type === "array") return ay(r.element, n);
	if (r.type === "set") return ay(r.valueType, n);
	if (r.type === "lazy") return ay(r.getter(), n);
	if (r.type === "promise" || r.type === "optional" || r.type === "nonoptional" || r.type === "nullable" || r.type === "readonly" || r.type === "default" || r.type === "prefault" || r.type === "catch") return ay(r.innerType, n);
	if (r.type === "intersection") return ay(r.left, n) || ay(r.right, n);
	if (r.type === "record" || r.type === "map") return ay(r.keyType, n) || ay(r.valueType, n);
	if (r.type === "pipe") return e._zod.traits.has("$ZodCodec") ? !0 : ay(r.in, n) || ay(r.out, n);
	if (r.type === "object") {
		for (let e in r.shape) if (ay(r.shape[e], n)) return !0;
		return !1;
	}
	if (r.type === "union") {
		for (let e of r.options) if (ay(e, n)) return !0;
		return !1;
	}
	if (r.type === "tuple") {
		for (let e of r.items) if (ay(e, n)) return !0;
		return !!(r.rest && ay(r.rest, n));
	}
	return !1;
}
var oy = (e, t = {}) => (n) => {
	let r = dv({
		...n,
		processors: t
	});
	return pv(e, r), hv(r, e), iy(r, e);
}, sy = (e, t, n = {}) => (r) => {
	let { libraryOptions: i, target: a } = r ?? {}, o = dv({
		...i ?? {},
		target: a,
		io: t,
		processors: n
	});
	return pv(e, o), hv(o, e), iy(o, e);
}, cy = (e, t, n) => {
	(e[t] === void 0 || n > e[t]) && (e[t] = n);
}, ly = (e, t, n) => {
	(e[t] === void 0 || n < e[t]) && (e[t] = n);
}, uy = (e, t) => {
	cy(e, "minimum", t), ly(e, "maximum", t);
}, dy = (e, t) => {
	e.multipleOf ??= [], e.multipleOf.includes(t) || e.multipleOf.push(t);
}, fy = (e, t) => {
	e.patterns ??= /* @__PURE__ */ new Set(), e.patterns.add(t);
}, py = (e, t) => {
	e.mime = e.mime ? e.mime.filter((e) => t.includes(e)) : [...t];
}, my = (e, t) => {
	e.format = t, t.includes("int") && (e.isInt = !0);
}, hy = (e, t) => cy(e, "minimum", t.minimum), gy = (e, t) => ly(e, "maximum", t.maximum), _y = (e) => (t, n) => {
	my(t, n.format);
	let [r, i] = e[n.format];
	cy(t, "minimum", r), ly(t, "maximum", i);
}, e2 = {
	greater_than: (e, t) => cy(e, t.inclusive ? "minimum" : "exclusiveMinimum", t.value),
	less_than: (e, t) => ly(e, t.inclusive ? "maximum" : "exclusiveMaximum", t.value),
	multiple_of: (e, t) => dy(e, t.value),
	number_format: _y(hs),
	bigint_format: _y(gs),
	min_length: hy,
	max_length: gy,
	length_equals: (e, t) => uy(e, t.length),
	min_size: hy,
	max_size: gy,
	size_equals: (e, t) => uy(e, t.size),
	string_format: (e, t) => {
		my(e, t.format), t.pattern && fy(e, t.pattern), (t.format === "base64" || t.format === "base64url") && (e.contentEncoding = t.format), (t.local || t.precision === -1) && (e.laxFormat = !0);
	},
	mime_type: (e, t) => py(e, t.mime)
};
function t2(e) {
	let t = {}, n = e._zod.def, r = e._zod.traits.has("$ZodCheck") ? [e, ...n.checks ?? []] : n.checks ?? [];
	for (let e of r) e2[e._zod.def.check]?.(t, e._zod.def);
	let i = e._zod.bag;
	i.minimum !== void 0 && cy(t, "minimum", i.minimum), i.exclusiveMinimum !== void 0 && cy(t, "exclusiveMinimum", i.exclusiveMinimum), i.maximum !== void 0 && ly(t, "maximum", i.maximum), i.exclusiveMaximum !== void 0 && ly(t, "exclusiveMaximum", i.exclusiveMaximum), i.multipleOf !== void 0 && dy(t, i.multipleOf), i.format !== void 0 && (t.format ??= i.format, i.format.includes("int") && (t.isInt = !0)), i.mime && py(t, i.mime);
	for (let e of i.patterns ?? []) fy(t, e);
	return t;
}
var n2 = {
	guid: "uuid",
	url: "uri",
	datetime: "date-time",
	json_string: "json-string",
	regex: ""
}, r2 = /* @__PURE__ */ new Map([[rg, sf], [ag, cf]]), i2 = (e) => r2.get(e) ?? e, a2 = (e, t, n, r) => {
	let i = n;
	i.type = "string";
	let { minimum: a, maximum: o, format: s, patterns: c, contentEncoding: l, laxFormat: u } = t2(e);
	if (typeof a == "number" && (i.minLength = a), typeof o == "number" && (i.maxLength = o), s && (i.format = n2[s] ?? s, i.format === "" && delete i.format, s === "time" || u) && delete i.format, l && (i.contentEncoding = l), c && c.size > 0) {
		let e = [...c].map(i2);
		e.length === 1 ? i.pattern = e[0].source : e.length > 1 && (i.allOf = [...e.map((e) => ({
			...t.target === "draft-07" || t.target === "draft-04" || t.target === "openapi-3.0" ? { type: "string" } : {},
			pattern: e.source
		}))]);
	}
}, o2 = (e, t, n, r) => {
	let i = n, { minimum: a, maximum: o, multipleOf: s, exclusiveMaximum: c, exclusiveMinimum: l, isInt: u } = t2(e);
	i.type = u ? "integer" : "number";
	let d = typeof l == "number" && l >= (a ?? -1e400), f = typeof c == "number" && c <= (o ?? 1e400), p = t.target === "draft-04" || t.target === "openapi-3.0";
	if (d ? p ? (i.minimum = l, i.exclusiveMinimum = !0) : i.exclusiveMinimum = l : typeof a == "number" && (i.minimum = a), f ? p ? (i.maximum = c, i.exclusiveMaximum = !0) : i.exclusiveMaximum = c : typeof o == "number" && (i.maximum = o), s) {
		let n = /* @__PURE__ */ new Set();
		for (let a of s) Number.isFinite(a) && a !== 0 ? n.add(Math.abs(a)) : fv(e, t, i, r, `A multipleOf divisor of ${a} cannot be represented in JSON Schema`);
		let [a, ...o] = n;
		a !== void 0 && (i.multipleOf = a), o.length && (i.allOf = [...i.allOf ?? [], ...o.map((e) => ({ multipleOf: e }))]);
	}
}, s2 = (e, t, n, r) => {
	n.type = "boolean";
}, c2 = (e, t, n, r) => {
	n.not = {};
}, l2 = (e, t, n, r) => {
	let i = co(e._zod.def.entries);
	i.length === 0 ? n.not = {} : (i.every((e) => typeof e == "number") && (n.type = "number"), i.every((e) => typeof e == "string") && (n.type = "string"), n.enum = i);
}, u2 = (e, t, n, r) => {
	let i = e._zod.def;
	if (i.values.length === 0) {
		n.not = {};
		return;
	}
	let a = [];
	for (let o of i.values) if (o === void 0) {
		if (fv(e, t, n, r, "Literal `undefined` cannot be represented in JSON Schema")) return;
	} else if (typeof o == "bigint") {
		if (fv(e, t, n, r, "BigInt literals cannot be represented in JSON Schema")) return;
		a.push(Number(o));
	} else a.push(o);
	if (a.length !== 0) {
		if (a.length === 1) {
			let e = a[0];
			n.type = e === null ? "null" : typeof e, t.target === "draft-04" || t.target === "openapi-3.0" ? n.enum = [e] : n.const = e;
		} else a.every((e) => typeof e == "number") && (n.type = "number"), a.every((e) => typeof e == "string") && (n.type = "string"), a.every((e) => typeof e == "boolean") && (n.type = "boolean"), a.every((e) => e === null) && (n.type = "null"), n.enum = a;
	}
}, d2 = (e, t, n, r) => {
	fv(e, t, n, r, "Custom types cannot be represented in JSON Schema");
}, f2 = (e, t, n, r) => {
	fv(e, t, n, r, "Transforms cannot be represented in JSON Schema");
}, p2 = (e, t, n, r) => {
	let i = n, a = e._zod.def, { minimum: o, maximum: s } = t2(e);
	typeof o == "number" && (i.minItems = o), typeof s == "number" && (i.maxItems = s), i.type = "array", i.items = pv(a.element, t, {
		...r,
		path: [...r.path, "items"]
	});
};
function m2(e) {
	let t = e._zod.def;
	return t.type === "pipe" && t.in._zod.traits.has("$ZodTransform") ? m2(t.out) : t.type === "catch" ? m2(t.innerType) : e._zod.optin;
}
var h2 = (e, t, n, r) => {
	let i = n, a = e._zod.def, o = a.shape;
	if (Object.getOwnPropertySymbols(o).length && fv(e, t, i, r, "Symbol keys cannot be represented in JSON Schema")) return;
	i.type = "object", i.properties = {};
	for (let e in o) ho(i.properties, e, pv(o[e], t, {
		...r,
		path: [
			...r.path,
			"properties",
			e
		]
	}));
	let s = [];
	for (let e of Object.keys(o)) {
		let n = a.shape[e];
		(t.io === "input" ? m2(n) === void 0 : n._zod.optout === void 0) && s.push(e);
	}
	s.length > 0 && (i.required = s), a.catchall?._zod.def.type === "never" ? i.additionalProperties = !1 : a.catchall ? a.catchall && (i.additionalProperties = pv(a.catchall, t, {
		...r,
		path: [...r.path, "additionalProperties"]
	})) : t.io === "output" && (i.additionalProperties = !1);
}, g2 = (e, t, n, r) => {
	let i = e._zod.def, a = i.inclusive === !1, o = i.options.map((e, n) => pv(e, t, {
		...r,
		path: [
			...r.path,
			a ? "oneOf" : "anyOf",
			n
		]
	}));
	a ? n.oneOf = o : n.anyOf = o;
}, _2 = (e, t, n, r) => {
	let i = e._zod.def, a = pv(i.left, t, {
		...r,
		path: [
			...r.path,
			"allOf",
			0
		]
	}), o = pv(i.right, t, {
		...r,
		path: [
			...r.path,
			"allOf",
			1
		]
	}), s = (e) => "allOf" in e && Object.keys(e).length === 1, c = [...s(a) ? a.allOf : [a], ...s(o) ? o.allOf : [o]];
	n.allOf = c, t.intersections.push(c);
};
function e4(e, t, n) {
	if (t.$ref) {
		if (n.has(t)) return t;
		n.add(t);
		let r = e.get(t)?.def;
		if (!r) return t;
		let i = e4(e, r, n);
		return i === r ? t : i;
	}
	for (let r of ["anyOf", "oneOf"]) {
		let i = t[r];
		if (!Array.isArray(i)) continue;
		let a = i.map((t) => e4(e, t, n));
		a.some((e, t) => e !== i[t]) && (t = {
			...t,
			[r]: a
		});
	}
	let r = Array.isArray(t.type) ? t.type : [t.type], i = !r.includes("string") && r.some((e) => e === "number" || e === "integer"), a = t.enum ?? (t.const === void 0 ? void 0 : [t.const]);
	if (!i && !a?.some((e) => typeof e == "number")) return t;
	let { minimum: o, maximum: s, exclusiveMinimum: c, exclusiveMaximum: l, multipleOf: u, format: d, id: f, ...p } = t;
	return p.enum ? p.enum = p.enum.map((e) => typeof e == "number" ? String(e) : e) : typeof p.const == "number" && (p.const = String(p.const)), i && (p.type = "string", a || (p.pattern = (r.includes("number") ? _f : gf).source)), p;
}
var t4 = /* @__PURE__ */ new WeakMap();
function n4(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e.seen.values()) n.def && !t.has(n.schema) && t.set(n.schema, n);
	let n = /* @__PURE__ */ new Map();
	for (let r of t4.get(e) ?? []) {
		let i = e.seen.get(r), a = (i?.def ?? i?.schema)?.propertyNames;
		if (!a || a === !0 || n.has(a)) continue;
		let o = e4(t, a, /* @__PURE__ */ new Set());
		o !== a && n.set(a, o);
	}
	if (n.size) for (let t of e.seen.values()) for (let e of [t.schema, t.def]) {
		let t = e && n.get(e.propertyNames);
		t && (e.propertyNames = t);
	}
}
var r4 = (e, t, n, r) => {
	let i = n, a = e._zod.def;
	i.type = "object";
	let o = a.keyType, s = t2(o).patterns;
	if (a.mode === "loose" && s && s.size > 0) {
		let e = pv(a.valueType, t, {
			...r,
			path: [
				...r.path,
				"patternProperties",
				"*"
			]
		});
		i.patternProperties = {};
		for (let t of s) ho(i.patternProperties, i2(t).source, e);
	} else {
		if (t.target === "draft-07" || t.target === "draft-2020-12") {
			i.propertyNames = pv(a.keyType, t, {
				...r,
				path: [...r.path, "propertyNames"]
			});
			let n = t4.get(t);
			n || (n = [], t4.set(t, n), t.deferred.push(() => n4(t))), n.push(e);
		}
		i.additionalProperties = pv(a.valueType, t, {
			...r,
			path: [...r.path, "additionalProperties"]
		});
	}
	let c = o._zod.values, l = t.io === "input" && m2(a.valueType) !== void 0;
	if (c && !a.partial && !l) {
		let e = [...c].filter((e) => typeof e == "string" || typeof e == "number");
		e.length > 0 && (i.required = e.map(String));
	}
}, i4 = (e, t, n, r) => {
	let i = e._zod.def, a = pv(i.innerType, t, r), o = t.seen.get(e);
	t.target === "openapi-3.0" ? (o.ref = i.innerType, n.nullable = !0) : n.anyOf = [a, { type: "null" }];
}, a4 = (e, t, n, r) => {
	let i = e._zod.def;
	pv(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
}, o4 = Symbol();
function s4(e, t, n, r, i) {
	let a = !1, o = JSON.stringify(e, (e, t) => typeof t == "bigint" ? (a = !0, null) : t);
	return a ? (fv(t, n, r, i, "BigInt defaults cannot be represented in JSON Schema"), o4) : JSON.parse(o);
}
var c4 = (e, t, n, r) => {
	let i = e._zod.def;
	pv(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
	let o = s4(i.defaultValue, e, t, n, r);
	o !== o4 && (n.default = o);
}, l4 = (e, t, n, r) => {
	let i = e._zod.def;
	pv(i.innerType, t, r);
	let a = t.seen.get(e);
	if (a.ref = i.innerType, t.io !== "input") return;
	let o = s4(i.defaultValue, e, t, n, r);
	o !== o4 && (n._prefault = o);
}, u4 = (e, t, n, r) => {
	let i = e._zod.def;
	pv(i.innerType, t, r);
	let a = t.seen.get(e), o;
	a.ref = i.innerType;
	try {
		o = i.catchValue(void 0);
	} catch {
		fv(e, t, n, r, "Dynamic catch values are not supported in JSON Schema");
		return;
	}
	n.default = o;
}, d4 = (e, t, n, r) => {
	let i = e._zod.def, a = i.in._zod.traits.has("$ZodTransform"), o = t.io === "input" ? a ? i.out : i.in : i.out;
	pv(o, t, r);
	let s = t.seen.get(e);
	s.ref = o;
}, f4 = (e, t, n, r) => {
	let i = e._zod.def;
	pv(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType, n.readOnly = !0;
}, p4 = (e, t, n, r) => {
	let i = e._zod.def;
	pv(i.innerType, t, r);
	let a = t.seen.get(e);
	a.ref = i.innerType;
}, m4 = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function h4(e, t, n) {
	Object.defineProperty(e, t, {
		configurable: !0,
		enumerable: !1,
		get() {
			let e = n(this);
			return Object.defineProperty(this, t, {
				value: e,
				configurable: !0,
				writable: !0
			}), e;
		},
		set(e) {
			Object.defineProperty(this, t, {
				value: e,
				configurable: !0,
				writable: !0
			});
		}
	});
}
var g4 = /*@__PURE__*/ P("ZodError", (e, t) => {
	iu.init(e, t), e.name = "ZodError";
	let n = Object.getPrototypeOf(e);
	m4.has(n) || (m4.add(n), h4(n, "format", (e) => (t) => su(e, t)), h4(n, "flatten", (e) => (t) => ou(e, t)), h4(n, "addIssue", (e) => (t) => {
		e.issues.push(t), e.message = JSON.stringify(e.issues, uo, 2);
	}), h4(n, "addIssues", (e) => (t) => {
		e.issues.push(...t), e.message = JSON.stringify(e.issues, uo, 2);
	}), Object.defineProperty(n, "isEmpty", {
		configurable: !0,
		enumerable: !1,
		get() {
			return this.issues.length === 0;
		}
	}));
}, void 0, { Parent: Error }), _4 = /* @__PURE__ */ lu(g4), e3 = /* @__PURE__ */ uu(g4), t3 = /* @__PURE__ */ du(g4), n3 = /* @__PURE__ */ pu(g4), r3 = /* @__PURE__ */ td(g4), i3 = /* @__PURE__ */ nd(g4), a3 = /* @__PURE__ */ rd(g4), o3 = /* @__PURE__ */ id(g4), s3 = /* @__PURE__ */ ad(g4), c3 = /* @__PURE__ */ od(g4), l3 = /* @__PURE__ */ sd(g4), u3 = /* @__PURE__ */ cd(g4);
function d3() {
	_l.memoizer || eu({ memoizer: f0 });
}
var L = /*@__PURE__*/ P("ZodType", (e, t) => (_l.localeError || eu({ localeError: p0() }), F.init(e, t), e.def = t, e.type = t.type, e), {
	check(...e) {
		let t = this.def;
		return this.clone(is(t, { checks: [...t.checks ?? [], ...e.map((e) => typeof e == "function" ? { _zod: {
			check: e,
			def: { check: "custom" },
			onattach: []
		} } : e)] }), { parent: !0 });
	},
	with(...e) {
		return this.check(...e);
	},
	clone(e, t) {
		return ps(this, e, t);
	},
	brand() {
		return this;
	},
	register(e, t) {
		return e.add(this, t), this;
	},
	refine(e, t) {
		return this.check(nx(e, t));
	},
	superRefine(e, t) {
		return this.check(function(e, t) {
			return /* @__PURE__ */ lv(e, t);
		}(e, t));
	},
	overwrite(e) {
		return this.check(/* @__PURE__ */ cv(e));
	},
	optional() {
		return c8(this);
	},
	exactOptional() {
		return function(e) {
			return new l8({
				type: "optional",
				innerType: e
			});
		}(this);
	},
	nullable() {
		return d8(this);
	},
	nullish() {
		return c8(d8(this));
	},
	nonoptional(e) {
		return function(e, t) {
			return new m8({
				type: "nonoptional",
				innerType: e,
				...M(t)
			});
		}(this, e);
	},
	array() {
		return db(this);
	},
	or(e) {
		return hb([this, e]);
	},
	and(e) {
		return function(e, t) {
			return new _b({
				type: "intersection",
				left: e,
				right: t
			});
		}(this, e);
	},
	transform(e) {
		return _8(this, function(e) {
			return new o8({
				type: "transform",
				transform: e
			});
		}(e));
	},
	default(e) {
		return function(e, t) {
			return new f8({
				type: "default",
				innerType: e,
				get defaultValue() {
					return typeof t == "function" ? t() : us(t);
				}
			});
		}(this, e);
	},
	prefault(e) {
		return function(e, t) {
			return new p8({
				type: "prefault",
				innerType: e,
				get defaultValue() {
					return typeof t == "function" ? t() : us(t);
				}
			});
		}(this, e);
	},
	catch(e) {
		return function(e, t) {
			return new h8({
				type: "catch",
				innerType: e,
				catchValue: typeof t == "function" ? t : function(e) {
					let t = () => e;
					return t[ul] = !0, t;
				}(t)
			});
		}(this, e);
	},
	pipe(e) {
		return _8(this, e);
	},
	readonly() {
		return function(e) {
			return new ex({
				type: "readonly",
				innerType: e
			});
		}(this);
	},
	describe(e) {
		let t = this.clone();
		return g0.add(t, { description: e }), t;
	},
	meta(...e) {
		if (e.length === 0) return g0.get(this);
		let t = this.clone();
		return g0.add(t, e[0]), t;
	},
	isOptional() {
		return this.safeParse(void 0).success;
	},
	isNullable() {
		return this.safeParse(null).success;
	},
	apply(e, ...t) {
		return t.length === 0 ? e(this) : e(this, ...t);
	},
	get "~standard"() {
		return rl(this, "~standard", {
			...sm(this),
			jsonSchema: {
				input: sy(this, "input"),
				output: sy(this, "output")
			}
		});
	},
	set "~standard"(e) {
		nl(this, "~standard", e);
	},
	parse: function e(t, n) {
		return _4(this, t, n, { callee: e });
	},
	parseAsync: async function e(t, n) {
		return await e3(this, t, n, { callee: e });
	},
	safeParse(e, t) {
		return t3(this, e, t);
	},
	async safeParseAsync(e, t) {
		return n3(this, e, t);
	},
	get spa() {
		return this?.safeParseAsync;
	},
	set spa(e) {
		nl(this, "spa", e);
	},
	validate(e, t) {
		return gu(this, e, t);
	},
	validateAsync(e, t) {
		return ed(this, e, t);
	},
	encode: function e(t, n) {
		return r3(this, t, n, { callee: e });
	},
	decode: function e(t, n) {
		return i3(this, t, n, { callee: e });
	},
	encodeAsync: async function e(t, n) {
		return await a3(this, t, n, { callee: e });
	},
	decodeAsync: async function e(t, n) {
		return await o3(this, t, n, { callee: e });
	},
	safeEncode(e, t) {
		return s3(this, e, t);
	},
	safeDecode(e, t) {
		return c3(this, e, t);
	},
	async safeEncodeAsync(e, t) {
		return l3(this, e, t);
	},
	async safeDecodeAsync(e, t) {
		return u3(this, e, t);
	},
	toJSONSchema(e) {
		return oy(this, {})(e);
	},
	get description() {
		return g0.get(this)?.description;
	},
	get _def() {
		return this._zod.def;
	}
}), f3 = /*@__PURE__*/ P("_ZodString", (e, t) => {
	cm.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => a2(e, t, n, r);
}, /*@__PURE__*/ il({
	format: (e) => t2(e).format ?? null,
	minLength: (e) => t2(e).minimum ?? null,
	maxLength: (e) => t2(e).maximum ?? null
}, {
	regex(...e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new mp({
				check: "string_format",
				format: "regex",
				...M(t),
				pattern: e
			});
		}(...e));
	},
	includes(...e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new _p({
				check: "string_format",
				format: "includes",
				...M(t),
				includes: e
			});
		}(...e));
	},
	startsWith(...e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new em({
				check: "string_format",
				format: "starts_with",
				...M(t),
				prefix: e
			});
		}(...e));
	},
	endsWith(...e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new tm({
				check: "string_format",
				format: "ends_with",
				...M(t),
				suffix: e
			});
		}(...e));
	},
	min(...e) {
		return this.check(/* @__PURE__ */ ov(...e));
	},
	max(...e) {
		return this.check(/* @__PURE__ */ av(...e));
	},
	length(...e) {
		return this.check(/* @__PURE__ */ sv(...e));
	},
	nonempty(...e) {
		return this.check(/* @__PURE__ */ ov(1, ...e));
	},
	lowercase(e) {
		return this.check(/* @__PURE__ */ function(e) {
			return new hp({
				check: "string_format",
				format: "lowercase",
				...M(e)
			});
		}(e));
	},
	uppercase(e) {
		return this.check(/* @__PURE__ */ function(e) {
			return new gp({
				check: "string_format",
				format: "uppercase",
				...M(e)
			});
		}(e));
	},
	trim() {
		return this.check(/* @__PURE__ */ cv((e) => e.trim()));
	},
	normalize(...e) {
		return this.check(/* @__PURE__ */ function(e) {
			return /* @__PURE__ */ cv((t) => t.normalize(e));
		}(...e));
	},
	toLowerCase() {
		return this.check(/* @__PURE__ */ cv((e) => e.toLowerCase()));
	},
	toUpperCase() {
		return this.check(/* @__PURE__ */ cv((e) => e.toUpperCase()));
	},
	slugify() {
		return this.check(/* @__PURE__ */ cv((e) => e.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "")));
	}
})), p3 = /*@__PURE__*/ P("ZodString", (e, t) => {
	cm.init(e, t), f3.init(e, t);
}, {
	email(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "email",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(e6, e));
	},
	url(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "url",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(r6, e));
	},
	jwt(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "jwt",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(eb, e));
	},
	emoji(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "emoji",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(i6, e));
	},
	guid(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "guid",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(t6, e));
	},
	uuid(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "uuid",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(n6, e));
	},
	uuidv4(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "uuid",
				check: "string_format",
				abort: !1,
				version: "v4",
				...M(t)
			});
		}(n6, e));
	},
	uuidv6(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "uuid",
				check: "string_format",
				abort: !1,
				version: "v6",
				...M(t)
			});
		}(n6, e));
	},
	uuidv7(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "uuid",
				check: "string_format",
				abort: !1,
				version: "v7",
				...M(t)
			});
		}(n6, e));
	},
	nanoid(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "nanoid",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(a6, e));
	},
	cuid(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "cuid",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(o6, e));
	},
	cuid2(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "cuid2",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(s6, e));
	},
	ulid(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "ulid",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(c6, e));
	},
	base64(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "base64",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(h6, e));
	},
	base64url(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "base64url",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(g6, e));
	},
	xid(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "xid",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(l6, e));
	},
	ksuid(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "ksuid",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(u6, e));
	},
	ipv4(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "ipv4",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(d6, e));
	},
	ipv6(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "ipv6",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(f6, e));
	},
	cidrv4(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "cidrv4",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(p6, e));
	},
	cidrv6(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "cidrv6",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(m6, e));
	},
	e164(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "e164",
				check: "string_format",
				abort: !1,
				...M(t)
			});
		}(_6, e));
	},
	datetime(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "datetime",
				check: "string_format",
				offset: !1,
				local: !1,
				precision: null,
				...M(t)
			});
		}(m3, e));
	},
	date(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "date",
				check: "string_format",
				...M(t)
			});
		}(h3, e));
	},
	time(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "time",
				check: "string_format",
				precision: null,
				...M(t)
			});
		}(g3, e));
	},
	duration(e) {
		return this.check(/* @__PURE__ */ function(e, t) {
			return new e({
				type: "string",
				format: "duration",
				check: "string_format",
				...M(t)
			});
		}(_3, e));
	}
});
function R(e) {
	return /* @__PURE__ */ function(e, t) {
		return new e(_0({
			type: "string",
			...M(t)
		}));
	}(p3, e);
}
var z = /*@__PURE__*/ P("ZodStringFormat", (e, t) => {
	I.init(e, t), f3.init(e, t);
}), m3 = /*@__PURE__*/ P("ZodISODateTime", (e, t) => {
	lh.init(e, t), z.init(e, t);
}), h3 = /*@__PURE__*/ P("ZodISODate", (e, t) => {
	uh.init(e, t), z.init(e, t);
}), g3 = /*@__PURE__*/ P("ZodISOTime", (e, t) => {
	dh.init(e, t), z.init(e, t);
}), _3 = /*@__PURE__*/ P("ZodISODuration", (e, t) => {
	fh.init(e, t), z.init(e, t);
}), e6 = /*@__PURE__*/ P("ZodEmail", (e, t) => {
	dm.init(e, t), z.init(e, t);
}), t6 = /*@__PURE__*/ P("ZodGUID", (e, t) => {
	lm.init(e, t), z.init(e, t);
}), n6 = /*@__PURE__*/ P("ZodUUID", (e, t) => {
	um.init(e, t), z.init(e, t);
}), r6 = /*@__PURE__*/ P("ZodURL", (e, t) => {
	th.init(e, t), z.init(e, t);
}), i6 = /*@__PURE__*/ P("ZodEmoji", (e, t) => {
	nh.init(e, t), z.init(e, t);
}), a6 = /*@__PURE__*/ P("ZodNanoID", (e, t) => {
	rh.init(e, t), z.init(e, t);
}), o6 = /*@__PURE__*/ P("ZodCUID", (e, t) => {
	ih.init(e, t), z.init(e, t);
}), s6 = /*@__PURE__*/ P("ZodCUID2", (e, t) => {
	ah.init(e, t), z.init(e, t);
}), c6 = /*@__PURE__*/ P("ZodULID", (e, t) => {
	oh.init(e, t), z.init(e, t);
}), l6 = /*@__PURE__*/ P("ZodXID", (e, t) => {
	sh.init(e, t), z.init(e, t);
}), u6 = /*@__PURE__*/ P("ZodKSUID", (e, t) => {
	ch.init(e, t), z.init(e, t);
}), d6 = /*@__PURE__*/ P("ZodIPv4", (e, t) => {
	ph.init(e, t), z.init(e, t);
}), f6 = /*@__PURE__*/ P("ZodIPv6", (e, t) => {
	gh.init(e, t), z.init(e, t);
}), p6 = /*@__PURE__*/ P("ZodCIDRv4", (e, t) => {
	_h.init(e, t), z.init(e, t);
}), m6 = /*@__PURE__*/ P("ZodCIDRv6", (e, t) => {
	tg.init(e, t), z.init(e, t);
}), h6 = /*@__PURE__*/ P("ZodBase64", (e, t) => {
	ig.init(e, t), z.init(e, t);
}), g6 = /*@__PURE__*/ P("ZodBase64URL", (e, t) => {
	sg.init(e, t), z.init(e, t);
}), _6 = /*@__PURE__*/ P("ZodE164", (e, t) => {
	cg.init(e, t), z.init(e, t);
}), eb = /*@__PURE__*/ P("ZodJWT", (e, t) => {
	ug.init(e, t), z.init(e, t);
}), tb = /*@__PURE__*/ P("ZodNumber", (e, t) => {
	dg.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => o2(e, t, n, r), e.isFinite = !0;
}, /*@__PURE__*/ il({
	minValue: (e) => {
		let { minimum: t, exclusiveMinimum: n } = t2(e);
		return Math.max(t ?? -1e400, n ?? -1e400);
	},
	maxValue: (e) => {
		let { maximum: t, exclusiveMaximum: n } = t2(e);
		return Math.min(t ?? 1e400, n ?? 1e400);
	},
	isInt: (e) => {
		let { isInt: t, multipleOf: n } = t2(e);
		return !!t || !!n?.some(Number.isSafeInteger);
	},
	format: (e) => t2(e).format ?? null
}, {
	gt(e, t) {
		return this.check(/* @__PURE__ */ nv(e, t));
	},
	gte(e, t) {
		return this.check(/* @__PURE__ */ rv(e, t));
	},
	min(e, t) {
		return this.check(/* @__PURE__ */ rv(e, t));
	},
	lt(e, t) {
		return this.check(/* @__PURE__ */ ev(e, t));
	},
	lte(e, t) {
		return this.check(/* @__PURE__ */ tv(e, t));
	},
	max(e, t) {
		return this.check(/* @__PURE__ */ tv(e, t));
	},
	int(e) {
		return this.check(ib(e));
	},
	safe(e) {
		return this.check(ib(e));
	},
	positive(e) {
		return this.check(/* @__PURE__ */ nv(0, e));
	},
	nonnegative(e) {
		return this.check(/* @__PURE__ */ rv(0, e));
	},
	negative(e) {
		return this.check(/* @__PURE__ */ ev(0, e));
	},
	nonpositive(e) {
		return this.check(/* @__PURE__ */ tv(0, e));
	},
	multipleOf(e, t) {
		return this.check(/* @__PURE__ */ iv(e, t));
	},
	step(e, t) {
		return this.check(/* @__PURE__ */ iv(e, t));
	},
	finite() {
		return this;
	}
}));
function nb(e) {
	return /* @__PURE__ */ function(e, t) {
		return new e(_0({
			type: "number",
			checks: [],
			...M(t)
		}));
	}(tb, e);
}
var rb = /*@__PURE__*/ P("ZodNumberFormat", (e, t) => {
	fg.init(e, t), tb.init(e, t);
});
function ib(e) {
	return /* @__PURE__ */ function(e, t) {
		return new e({
			type: "number",
			check: "number_format",
			abort: !1,
			format: "safeint",
			...M(t)
		});
	}(rb, e);
}
var ab = /*@__PURE__*/ P("ZodBoolean", (e, t) => {
	pg.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => s2(e, t, n, r);
});
function ob(e) {
	return /* @__PURE__ */ function(e, t) {
		return new e({
			type: "boolean",
			...M(t)
		});
	}(ab, e);
}
var sb = /*@__PURE__*/ P("ZodUnknown", (e, t) => {
	mg.init(e, t), L.init(e, t), e._zod.processJSONSchema = (e, t, n) => void 0;
});
function cb() {
	return /* @__PURE__ */ function(e) {
		return new e({ type: "unknown" });
	}(sb);
}
var lb = /*@__PURE__*/ P("ZodNever", (e, t) => {
	hg.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => c2(e, t, n, r);
}), ub = /*@__PURE__*/ P("ZodArray", (e, t) => {
	d3(), t_.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => p2(e, t, n, r), e.element = t.element;
}, {
	min(e, t) {
		return this.check(/* @__PURE__ */ ov(e, t));
	},
	nonempty(e) {
		return this.check(/* @__PURE__ */ ov(1, e));
	},
	max(e, t) {
		return this.check(/* @__PURE__ */ av(e, t));
	},
	length(e, t) {
		return this.check(/* @__PURE__ */ sv(e, t));
	},
	unwrap() {
		return this.element;
	}
});
function db(e, t) {
	return /* @__PURE__ */ function(e, t, n) {
		return new e({
			type: "array",
			element: t,
			...M(n)
		});
	}(ub, e, t);
}
var fb = /*@__PURE__*/ P("ZodObject", (e, t) => {
	d3(), s_.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => h2(e, t, n, r), ll(e, "shape", (e) => e._zod.def.shape, !1);
}, {
	keyof() {
		return r8(Object.keys(this._zod.def.shape));
	},
	catchall(e) {
		return this.clone(is(this._zod.def, { catchall: e }));
	},
	passthrough() {
		return this.clone(is(this._zod.def, { catchall: cb() }));
	},
	loose() {
		return this.clone(is(this._zod.def, { catchall: cb() }));
	},
	strict() {
		return this.clone(is(this._zod.def, { catchall: function(e) {
			return /* @__PURE__ */ function(e, t) {
				return new e({
					type: "never",
					...M(t)
				});
			}(lb, e);
		}() }));
	},
	strip() {
		return this.clone(is(this._zod.def, { catchall: void 0 }));
	},
	extend(e) {
		return nc(this, e);
	},
	safeExtend(e) {
		return function(e, t) {
			if (!ls(t)) throw Error("Invalid input to safeExtend: expected a plain object");
			return ps(e, is(e._zod.def, { shape: rc(e, t) }));
		}(this, e);
	},
	merge(e) {
		return ic(this, e);
	},
	pick(e) {
		return _s(this, e);
	},
	omit(e) {
		return tc(this, e);
	},
	partial(...e) {
		return ac(s8, this, e[0]);
	},
	exactPartial(...e) {
		return ac(l8, this, e[0], "exactPartial");
	},
	required(...e) {
		return oc(m8, this, e[0]);
	}
});
function pb(e, t) {
	return new fb({
		type: "object",
		shape: e ?? {},
		...M(t)
	});
}
var mb = /*@__PURE__*/ P("ZodUnion", (e, t) => {
	l_.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => g2(e, t, n, r), e.options = t.options;
});
function hb(e, t) {
	return new mb({
		type: "union",
		options: e,
		...M(t)
	});
}
var gb = /*@__PURE__*/ P("ZodDiscriminatedUnion", (e, t) => {
	mb.init(e, t), d_.init(e, t);
}), _b = /*@__PURE__*/ P("ZodIntersection", (e, t) => {
	f_.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => _2(e, t, n, r);
}), e8 = /*@__PURE__*/ P("ZodRecord", (e, t) => {
	d3(), h_.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => r4(e, t, n, r), e.keyType = t.keyType, e.valueType = t.valueType;
});
function t8(e, t, n) {
	return !t || !t._zod ? new e8({
		type: "record",
		keyType: R(),
		valueType: e,
		...M(t)
	}) : new e8({
		type: "record",
		keyType: e,
		valueType: t,
		...M(n)
	});
}
var n8 = /*@__PURE__*/ P("ZodEnum", (e, t) => {
	g_.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => l2(e, t, n, r), e.enum = t.entries, e.options = [...e._zod.values];
	let n = new Set(Object.keys(t.entries));
	e.extract = (e, r) => {
		let i = {};
		for (let r of e) if (n.has(r)) i[r] = t.entries[r];
		else throw Error(`Key ${r} not found in enum`);
		return new n8({
			...t,
			checks: [],
			...M(r),
			entries: i
		});
	}, e.exclude = (e, r) => {
		let i = { ...t.entries };
		for (let t of e) if (n.has(t)) delete i[t];
		else throw Error(`Key ${t} not found in enum`);
		return new n8({
			...t,
			checks: [],
			...M(r),
			entries: i
		});
	};
});
function r8(e, t) {
	return new n8({
		type: "enum",
		entries: Array.isArray(e) ? Object.fromEntries(e.map((e) => [e, e])) : e,
		...M(t)
	});
}
var i8 = /*@__PURE__*/ P("ZodLiteral", (e, t) => {
	__.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => u2(e, t, n, r), e.values = new Set(t.values), Object.defineProperty(e, "value", { get() {
		if (t.values.length > 1) throw Error("This schema contains multiple valid literal values. Use `.values` instead.");
		return t.values[0];
	} });
});
function a8(e, t) {
	return new i8({
		type: "literal",
		values: Array.isArray(e) ? e : [e],
		...M(t)
	});
}
var o8 = /*@__PURE__*/ P("ZodTransform", (e, t) => {
	d3(), e1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => f2(e, t, n, r), e._zod.parse = (n, r) => {
		if (r.direction === "backward") throw new gl(e.constructor.name);
		n.addIssue = (r) => {
			if (typeof r == "string") n.issues.push(el(r, n.value, t));
			else {
				let t = r;
				t.fatal && (t.continue = !1), t.code ??= "custom", "input" in t || (t.input = n.value), t.inst ??= e, n.issues.push(el(t));
			}
		};
		let i = t.transform(n.value, n);
		return i instanceof Promise ? i.then((e) => (n.value = e, n)) : (n.value = i, n);
	};
}), s8 = /*@__PURE__*/ P("ZodOptional", (e, t) => {
	n1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => p4(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function c8(e) {
	return new s8({
		type: "optional",
		innerType: e
	});
}
var l8 = /*@__PURE__*/ P("ZodExactOptional", (e, t) => {
	r1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => p4(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
}), u8 = /*@__PURE__*/ P("ZodNullable", (e, t) => {
	i1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => i4(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
});
function d8(e) {
	return new u8({
		type: "nullable",
		innerType: e
	});
}
var f8 = /*@__PURE__*/ P("ZodDefault", (e, t) => {
	a1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => c4(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeDefault = e.unwrap;
}), p8 = /*@__PURE__*/ P("ZodPrefault", (e, t) => {
	s1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => l4(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
}), m8 = /*@__PURE__*/ P("ZodNonOptional", (e, t) => {
	c1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => a4(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
}), h8 = /*@__PURE__*/ P("ZodCatch", (e, t) => {
	d1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => u4(e, t, n, r), e.unwrap = () => e._zod.def.innerType, e.removeCatch = e.unwrap;
}), g8 = /*@__PURE__*/ P("ZodPipe", (e, t) => {
	f1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => d4(e, t, n, r), e.in = t.in, e.out = t.out;
});
function _8(e, t) {
	return new g8({
		type: "pipe",
		in: e,
		out: t
	});
}
var ex = /*@__PURE__*/ P("ZodReadonly", (e, t) => {
	m1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => f4(e, t, n, r), e.unwrap = () => e._zod.def.innerType;
}), tx = /*@__PURE__*/ P("ZodCustom", (e, t) => {
	g1.init(e, t), L.init(e, t), e._zod.processJSONSchema = (t, n, r) => d2(e, t, n, r);
});
function nx(e, t = {}) {
	return /* @__PURE__ */ function(e, t, n) {
		return new e({
			type: "custom",
			check: "custom",
			fn: t,
			...M(n)
		});
	}(tx, e, t);
}
// src/engine/types/ids.ts
var rx = [
	"WAKE",
	"EXPLORE",
	"INTERACT",
	"ACTIVITIES",
	"COUNT",
	"SLEEP",
	"DREAM"
], ix = R().regex(/^[a-z0-9_]+$/, "ids use lowercase letters, digits and _"), ax = r8(rx), ox = hb([
	R(),
	nb(),
	ob()
]), sx = db(cb()), cx = pb({
	status: r8([
		"draft",
		"review",
		"final"
	]).optional(),
	notes: R().optional(),
	tags: db(R()).optional()
}).optional(), lx = R().regex(/^[a-z0-9_]+#[A-Za-z0-9_.]+$/, "knot references look like \"file#knot\""), ux = pb({
	id: ix,
	name: R().min(1),
	asset: R().min(1),
	look: t8(R(), ox).optional(),
	personality: R(),
	traits: db(R()),
	initialGoals: db(R()),
	initialConcerns: db(R()),
	initialKnowledge: t8(R(), ox).optional(),
	inkFile: R().min(1),
	inkBindings: t8(R(), R()).optional(),
	conversations: db(pb({
		knot: lx,
		conditions: sx.optional(),
		priority: nb().optional()
	})),
	dreamAssociations: db(R()),
	defaultLocation: R().nullable(),
	meta: cx
}), dx = pb({
	id: ix,
	type: r8([
		"mandatory_story",
		"conditional_story",
		"conversation",
		"village_event",
		"ambient",
		"activity",
		"dream",
		"morning",
		"octopus_intervention"
	]),
	description: R().min(1),
	triggers: db(r8([
		"phaseEnter",
		"countBeat",
		"refusal",
		"conversationEnd",
		"arrive",
		"talk",
		"idle"
	])).min(1),
	dayMin: nb().int().optional(),
	dayMax: nb().int().optional(),
	phases: db(ax).optional(),
	conditions: sx,
	priority: nb(),
	weight: nb().positive().optional(),
	essential: ob().optional(),
	location: R().optional(),
	characters: db(R()).optional(),
	content: function(e, t, n) {
		return new gb({
			type: "union",
			options: t,
			discriminator: e,
			...M(n)
		});
	}("kind", [
		pb({
			kind: a8("ink"),
			knot: lx
		}),
		pb({
			kind: a8("command"),
			command: pb({ type: R() }).loose()
		}),
		pb({ kind: a8("none") })
	]),
	effectsOnStart: sx.optional(),
	effects: sx,
	once: ob().optional(),
	leavable: ob().optional(),
	repeat: pb({
		max: nb().int().positive().optional(),
		cooldownSeqs: nb().int().positive().optional()
	}).optional(),
	meta: cx
}), fx = pb({
	key: ix,
	description: R(),
	initial: ox.optional()
}), px = pb({
	id: ix,
	name: R(),
	asset: R(),
	unlockedByDefault: ob(),
	adjacent: db(R()),
	anytime: ob().optional()
}), mx = pb({
	id: ix,
	name: R(),
	asset: R(),
	kind: r8([
		"item",
		"building",
		"material"
	]),
	dreamIngredient: R().optional()
}), hx = pb({
	id: ix,
	dayMin: nb().int(),
	dayMax: nb().int().optional(),
	target: nb().int().positive(),
	line: db(R()).min(1),
	conditions: sx.optional(),
	priority: nb().optional()
}), gx = pb({
	initial: ax,
	initialDay: nb().int(),
	initialSkin: R().optional(),
	freeMovement: db(ax),
	transitions: db(pb({
		from: ax,
		to: ax,
		on: r8([
			"auto",
			"goToSleep",
			"countingComplete",
			"dreamComplete",
			"morningDone"
		]),
		conditions: sx,
		blockedMessage: R().optional(),
		effects: sx.optional(),
		advancesDay: ob().optional()
	}))
}), _x = /* @__PURE__ */ new Set([
	"happy",
	"excited",
	"calm",
	"worried",
	"sad",
	"cross",
	"skeptical",
	"afraid"
]), e5 = /* @__PURE__ */ new Set([
	"auto",
	"glass",
	"down",
	"crossed",
	"hip",
	"hips",
	"together",
	"up",
	"shrug",
	"think",
	"wave"
]);
function t5(e, t, n) {
	let r = [], i = (e, t) => r.push({
		level: "error",
		where: e,
		message: t
	}), a = (e, t) => r.push({
		level: "warning",
		where: e,
		message: t
	});
	for (let e of t?.problems ?? []) a("content", e);
	let o = (e, t, n) => {
		t.forEach((t, r) => {
			let a = e.safeParse(t);
			if (!a.success) for (let e of a.error.issues) i(n(t, r), `${e.path.join(".") || "(root)"}: ${e.message}`);
		});
	}, s = (e, t, n) => `${n} ${e?.id ?? e?.key ?? `#${t + 1}`}`;
	o(ux, e.characters, (e, t) => s(e, t, "character")), o(dx, e.events, (e, t) => s(e, t, "event")), o(fx, e.flags, (e, t) => s(e, t, "flag")), o(fx, e.counters, (e, t) => s(e, t, "counter")), o(px, e.locations, (e, t) => s(e, t, "location")), o(mx, e.objects, (e, t) => s(e, t, "object")), o(hx, e.countingNights, (e, t) => s(e, t, "counting night")), o(gx, [e.phases], () => "world/phases.json");
	let c = (e, n) => {
		let r = /* @__PURE__ */ new Map();
		for (let e of n) r.set(e, (r.get(e) ?? 0) + 1);
		for (let [n, a] of r) a > 1 && i(`${e} ${n}`, `defined ${a} times${t?.origin[`${e}:${n}`] ? ` (in ${t.origin[`${e}:${n}`].join(", ")})` : ""}`);
	};
	c("character", e.characters.map((e) => e.id)), c("event", e.events.map((e) => e.id)), c("flag", e.flags.map((e) => e.key)), c("counter", e.counters.map((e) => e.key)), c("location", e.locations.map((e) => e.id)), c("countingNight", e.countingNights.map((e) => e.id));
	let l = new Set(e.characters.map((e) => e.id)), u = new Set(e.events.map((e) => e.id)), d = new Set(e.flags.map((e) => e.key)), f = new Set(e.counters.map((e) => e.key)), p = new Set(e.locations.map((e) => e.id)), m = new Set(e.countingNights.flatMap((e) => e.line)), h = (e, t) => {
		let n = "", r = 3;
		for (let i of t) {
			let t = n5(e, i);
			t < r && ([n, r] = [i, t]);
		}
		return n ? ` (did you mean "${n}"?)` : "";
	}, g = (e, t, n, r) => {
		n !== void 0 && !r.has(n) && i(e, `${t} "${n}" does not exist${h(n, r)}`);
	}, ee = /* @__PURE__ */ new Set(), _ = n ?? aa(e.ink);
	for (let e of Object.values(_)) {
		for (let t of e.errors) i(`dialogue/${e.file}.ink`, t.replace(/^ERROR: /, ""));
		for (let t of e.warnings) a(`dialogue/${e.file}.ink`, t.replace(/^WARNING: /, ""));
		for (let t of e.unknownExternals) i(`dialogue/${e.file}.ink`, `EXTERNAL ${t} is not a function the engine offers`);
	}
	let v = new Set(e.characters.flatMap((e) => Object.keys(e.inkBindings ?? {})));
	for (let e of Object.values(_)) for (let t of e.vars) v.has(t) || a(`dialogue/${e.file}.ink`, `VAR ${t} has no binding in any character's inkBindings, so it keeps its default`);
	for (let [t, n] of Object.entries(e.ink)) {
		let e = n.replace(/^\s*\/\/.*$/gm, "");
		for (let n of e.matchAll(/set_flag\(\s*"([^"]+)"/g)) ee.add(n[1]), g(`dialogue/${t}.ink`, "flag", n[1], d);
		for (let n of e.matchAll(/inc\(\s*"([^"]+)"/g)) g(`dialogue/${t}.ink`, "counter", n[1], f);
		for (let n of e.matchAll(/(?:change_relationship|remember|know|set_refusing)\(\s*"([^"]+)"/g)) g(`dialogue/${t}.ink`, "character", n[1], l);
		for (let n of e.matchAll(/trigger_event\(\s*"([^"]+)"/g)) g(`dialogue/${t}.ink`, "event", n[1], u);
		for (let n of e.matchAll(/\bget\(\s*"([^"]*)"/g)) {
			let [e, r] = n[1].split(".");
			ma(n[1]) ? e === "flags" ? g(`dialogue/${t}.ink`, "flag", r, d) : e === "counters" ? g(`dialogue/${t}.ink`, "counter", r, f) : e === "characters" && g(`dialogue/${t}.ink`, "character", r, l) : i(`dialogue/${t}.ink`, `"${n[1]}" is not a readable state path`);
		}
		let r = n.split("\n");
		r.forEach((e, n) => {
			for (let r of e.replace(/\/\/.*/, "").matchAll(/#\s*(mood|pose)\b\s*:?([^#\]}]*)/g)) g(`dialogue/${t}.ink:${n + 1}`, r[1], r[2].trim(), r[1] === "mood" ? _x : e5);
		}), r.forEach((e, n) => {
			if (e.trim().startsWith("//") || !/#\s*timeout:/.test(e)) return;
			let i = r.slice(n + 1, n + 12).join("\n");
			/#default\b/.test(i) || a(`dialogue/${t}.ink:${n + 1}`, "timeout without a #default choice: the last choice will be used on silence");
		});
	}
	let te = (e) => {
		let [t, n] = e.split("#"), r = _[t];
		return !!r && r.knots.includes(n.split(".")[0]);
	}, y = (t, n) => {
		let r = n.split("#")[0];
		r in e.ink ? _[r]?.json && !te(n) && i(t, `knot "${n}" not found in ${r}.ink${h(n.split("#")[1], new Set(_[r].knots))}`) : i(t, `dialogue file "${r}.ink" is missing`);
	}, ne = (e, t) => {
		if (!t || typeof t != "object" || !(t.type in no)) return i(e, `unsupported condition type "${t?.type}"`);
		switch (t.type) {
			case "flag": return g(e, "flag", t.key, d);
			case "number":
				if (!ma(t.key)) return i(e, `"${t.key}" is not a readable state path`);
				t.key.startsWith("counters.") && g(e, "counter", t.key.slice(9), f), t.key.startsWith("flags.") && g(e, "flag", t.key.slice(6), d);
				return;
			case "eventHappened":
			case "eventNotHappened": return g(e, "event", t.event, u);
			case "relationship":
			case "characterKnows": return g(e, "character", t.character, l);
			case "refusingToJump": return t.character === "anyone" ? void 0 : g(e, "character", t.character, l);
			case "all":
			case "any": return t.of.forEach((t) => ne(e, t));
			case "not": return ne(e, t.condition);
		}
	}, re = (e, t) => {
		if (!t || typeof t != "object" || !(t.type in so)) return i(e, `unsupported effect type "${t?.type}"`);
		switch (t.type) {
			case "setFlag": return ee.add(t.key), g(e, "flag", t.key, d);
			case "incrementCounter": return g(e, "counter", t.key, f);
			case "changeRelationship":
			case "addCharacterMemory":
			case "setCharacterKnowledge":
			case "setCharacterAvailability":
			case "setRefusing": return g(e, "character", t.character, l);
			case "queueEvent": return g(e, "event", t.event, u);
			case "unlockLocation": return g(e, "location", t.location, p);
			case "removeFromLine": return g(e, "counting-line sheep", t.character, m);
		}
	};
	for (let t of e.events) {
		let e = `event ${t.id}`;
		(t.conditions ?? []).forEach((t) => ne(e, t)), (t.effects ?? []).forEach((t) => re(e, t)), (t.effectsOnStart ?? []).forEach((t) => re(e, t)), t.characters?.forEach((t) => g(e, "character", t, l)), t.location && g(e, "location", t.location, p), t.content?.kind === "ink" && y(e, t.content.knot), t.dayMin !== void 0 && t.dayMax !== void 0 && t.dayMin > t.dayMax && i(e, `dayMin ${t.dayMin} is after dayMax ${t.dayMax}`), (t.essential || t.type === "mandatory_story") && t.weight !== void 0 && a(e, "weight is ignored on essential events: they are chosen by priority only");
	}
	for (let t of e.characters) {
		let n = `character ${t.id}`;
		t.inkFile in e.ink || i(n, `dialogue file "${t.inkFile}.ink" is missing`), t.conversations?.forEach((e) => {
			y(n, e.knot), (e.conditions ?? []).forEach((e) => ne(n, e));
		});
		for (let [e, r] of Object.entries(t.inkBindings ?? {})) ma(r) || i(n, `binding ${e} -> "${r}" is not a readable state path`);
		t.defaultLocation && g(n, "location", t.defaultLocation, p);
	}
	for (let t of e.countingNights) for (let e of t.line) e !== "flock" && !l.has(e) && !/^[a-z_]+$/.test(e) && i(`counting night ${t.id}`, `"${e}" is not a sheep id`);
	for (let t of e.phases.transitions ?? []) (t.conditions ?? []).forEach((e) => ne(`phase ${t.from}->${t.to}`, e)), (t.effects ?? []).forEach((e) => re(`phase ${t.from}->${t.to}`, e));
	for (let t of e.phases.transitions ?? []) t.to === "SLEEP" && t.from !== "COUNT" && i("world/phases.json", `${t.from} -> SLEEP skips counting; only COUNT may lead to SLEEP`), t.to === "DREAM" && t.from !== "SLEEP" && i("world/phases.json", `${t.from} -> DREAM skips sleep; only SLEEP may lead to DREAM`), t.from === "COUNT" && t.on !== "countingComplete" && i("world/phases.json", `COUNT may only end with countingComplete, not ${t.on}`);
	e.countingNights.length === 0 && i("world/counting.json", "no counting nights defined; COUNT could never start");
	let ie = /* @__PURE__ */ new Set(), ae = (e) => {
		e?.type === "flag" && ie.add(e.key), (e?.type === "all" || e?.type === "any") && e.of.forEach(ae), e?.type === "not" && ae(e.condition);
	};
	e.events.forEach((e) => (e.conditions ?? []).forEach(ae)), e.phases.transitions?.forEach((e) => (e.conditions ?? []).forEach(ae));
	for (let t of ie) !ee.has(t) && d.has(t) && e.flags.find((e) => e.key === t)?.initial === void 0 && a(`flag ${t}`, "is read by conditions but never set by any effect or ink call");
	let b = r.filter((e) => e.level === "error");
	return {
		ok: b.length === 0,
		errors: b,
		warnings: r.filter((e) => e.level === "warning"),
		compiledInk: _
	};
}
function n5(e, t) {
	if (Math.abs(e.length - t.length) > 3) return 99;
	let n = Array.from({ length: e.length + 1 }, (e, n) => [n, ...Array(t.length).fill(0)]);
	for (let e = 1; e <= t.length; e++) n[0][e] = e;
	for (let r = 1; r <= e.length; r++) for (let i = 1; i <= t.length; i++) n[r][i] = Math.min(n[r - 1][i] + 1, n[r][i - 1] + 1, n[r - 1][i - 1] + (e[r - 1] === t[i - 1] ? 0 : 1));
	return n[e.length][t.length];
}
// node_modules/inkjs/dist/ink.mjs
var B = class e {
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
}, r5, V, H, i5;
function U(e, t) {
	return e instanceof t ? c5(e) : null;
}
function W(e, t) {
	if (e instanceof t) return c5(e);
	throw Error(`${e} is not of type ${t}`);
}
function a5(e) {
	return e.hasValidName && e.name ? e : null;
}
function o5(e) {
	return e === void 0 ? null : e;
}
function s5(e) {
	return typeof e == "object" && typeof e.Equals == "function";
}
function c5(e, t) {
	return e;
}
B.parentId = "^", function(e) {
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
}(B ||= {}), function(e) {
	function t(e, t) {
		if (!e) throw t !== void 0 && console.warn(t), console.trace && console.trace(), /* @__PURE__ */ Error("");
	}
	e.AssertType = function(e, n, r) {
		t(e instanceof n, r);
	}, e.Assert = t;
}(r5 ||= {});
var l5 = class extends Error {};
function G(e) {
	throw new l5(`${e} is null or undefined`);
}
var u5 = class {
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
			if (this.parent == null) this._path = new B();
			else {
				let e = [], t = this, n = U(t.parent, X);
				for (; n !== null;) {
					let r = a5(t);
					if (r != null && r.hasValidName) {
						if (r.name === null) return G("namedChild.name");
						e.unshift(new B.Component(r.name));
					} else e.unshift(new B.Component(n.content.indexOf(t)));
					t = n, n = U(n.parent, X);
				}
				this._path = new B(e);
			}
		}
		return this._path;
	}
	ResolvePath(e) {
		if (e === null) return G("path");
		if (e.isRelative) {
			let t = U(this, X);
			return t === null && (r5.Assert(this.parent !== null, "Can't resolve relative path because we don't have a parent"), t = U(this.parent, X), r5.Assert(t !== null, "Expected parent to be a container"), r5.Assert(e.GetComponent(0).isParent), e = e.tail), t === null ? G("nearestContainer") : t.ContentAtPath(e);
		}
		{
			let t = this.rootContentContainer;
			return t === null ? G("contentContainer") : t.ContentAtPath(e);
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
		for (let e = 0; e < i; ++e) a.push(B.Component.ToParent());
		for (let t = r + 1; t < e.componentCount; ++t) a.push(e.GetComponent(t));
		return new B(a, !0);
	}
	CompactPathString(e) {
		let t = null, n = null;
		return e.isRelative ? (n = e.componentsString, t = this.path.PathByAppendingPath(e).componentsString) : (n = this.ConvertPathToRelative(e).componentsString, t = e.componentsString), n.length < t.length ? n : t;
	}
	get rootContentContainer() {
		let e = this;
		for (; e.parent;) e = e.parent;
		return U(e, X);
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
}, d5 = class {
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
}, K = class e {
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
}, f5 = class e extends Map {
	constructor() {
		if (super(arguments[0] instanceof e ? arguments[0] : []), this.origins = null, this._originNames = [], arguments[0] instanceof e) {
			let e = arguments[0], t = e.originNames;
			t !== null && (this._originNames = t.slice()), e.origins !== null && (this.origins = e.origins.slice());
		} else if (typeof arguments[0] == "string") {
			let e = arguments[0], t = arguments[1];
			if (this.SetInitialOriginName(e), t.listDefinitions === null) return G("originStory.listDefinitions");
			let n = t.listDefinitions.TryListGetDefinition(e, null);
			if (!n.exists) throw Error("InkList origin could not be found in story when constructing new list: " + e);
			if (n.result === null) return G("def.result");
			this.origins = [n.result];
		} else if (typeof arguments[0] == "object" && arguments[0].hasOwnProperty("Key") && arguments[0].hasOwnProperty("Value")) {
			let e = arguments[0];
			this.Add(e.Key, e.Value);
		}
	}
	static FromString(t, n) {
		if (t == null || t == "") return new e();
		let r = n.listDefinitions?.FindSingleItemListWithName(t);
		if (r) return r.value === null ? G("listValue.value") : new e(r.value);
		throw Error("Could not find the InkListItem from the string '" + t + "' to create an InkList because it doesn't exist in the original list definition in ink.");
	}
	AddItem(t) {
		let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : null;
		if (t instanceof K) {
			let e = t;
			if (e.originName == null) return void this.AddItem(e.itemName);
			if (this.origins === null) return G("this.origins");
			for (let t of this.origins) if (t.name == e.originName) {
				let n = t.TryGetValueForItem(e, 0);
				if (n.exists) return void this.Add(e, n.result);
				throw Error("Could not add the item " + e + " to this list because it doesn't exist in the original list definition in ink.");
			}
			throw Error("Failed to add item to list because the item was from a new list definition that wasn't previously known to this list. Only items from previously known lists can be used, so that the int value can be found.");
		}
		if (t !== null) {
			let r = t, i = null;
			if (this.origins === null) return G("this.origins");
			for (let e of this.origins) {
				if (r === null) return G("itemName");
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
				let e = new K(i.name, r), t = i.ValueForItem(e);
				this.Add(e, t);
			}
		}
	}
	ContainsItemNamed(e) {
		for (let [t] of this) if (K.fromSerializedKey(t).itemName == e) return !0;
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
				let t = K.fromSerializedKey(e);
				if (t.originName === null) return G("item.originName");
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
			Key: K.Null,
			Value: 0
		};
		for (let [t, n] of this) {
			let r = K.fromSerializedKey(t);
			(e.Key.isNull || n > e.Value) && (e = {
				Key: r,
				Value: n
			});
		}
		return e;
	}
	get minItem() {
		let e = {
			Key: K.Null,
			Value: 0
		};
		for (let [t, n] of this) {
			let r = K.fromSerializedKey(t);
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
			let e = K.fromSerializedKey(n);
			this.ContainsKey(e) || t.Add(e, r);
		}
		return t;
	}
	get all() {
		let t = new e();
		if (this.origins != null) for (let e of this.origins) for (let [n, r] of e.items) {
			let e = K.fromSerializedKey(n);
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
			let r = K.fromSerializedKey(t);
			e.push({
				Key: r,
				Value: n
			});
		}
		return e.sort(((e, t) => e.Key.originName === null ? G("x.Key.originName") : t.Key.originName === null ? G("y.Key.originName") : e.Value == t.Value ? e.Key.originName.localeCompare(t.Key.originName) : e.Value < t.Value ? -1 : +(e.Value > t.Value))), e;
	}
	get singleItem() {
		for (let e of this.orderedItems) return e.Key;
		return null;
	}
	toString() {
		let e = this.orderedItems, t = new d5();
		for (let n = 0; n < e.length; n++) {
			n > 0 && t.Append(", ");
			let r = e[n].Key;
			if (r.itemName === null) return G("item.itemName");
			t.Append(r.itemName);
		}
		return t.toString();
	}
	valueOf() {
		return NaN;
	}
}, p5 = class extends Error {
	constructor(e) {
		super(e), this.useEndLineNumber = !1, this.message = e, this.name = "StoryException";
	}
};
function m5(e, t, n) {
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
var h5 = class e extends u5 {
	static Create(e, t) {
		if (t) {
			if (t === V.Int && Number.isInteger(Number(e))) return new J(Number(e));
			if (t === V.Float && !isNaN(e)) return new _5(Number(e));
		}
		return typeof e == "boolean" ? new g5(!!e) : typeof e == "string" ? new Y(String(e)) : Number.isInteger(Number(e)) ? new J(Number(e)) : isNaN(e) ? e instanceof B ? new e7(W(e, B)) : e instanceof f5 ? new n7(W(e, f5)) : null : new _5(Number(e));
	}
	Copy() {
		return W(e.Create(this.valueObject), u5);
	}
	BadCastException(e) {
		return new p5("Can't cast " + this.valueObject + " from " + this.valueType + " to " + e);
	}
}, q = class extends h5 {
	constructor(e) {
		super(), this.value = e;
	}
	get valueObject() {
		return this.value;
	}
	toString() {
		return this.value === null ? G("Value.value") : this.value.toString();
	}
}, g5 = class extends q {
	constructor(e) {
		super(e || !1);
	}
	get isTruthy() {
		return !!this.value;
	}
	get valueType() {
		return V.Bool;
	}
	Cast(e) {
		if (this.value === null) return G("Value.value");
		if (e == this.valueType) return this;
		if (e == V.Int) return new J(+!!this.value);
		if (e == V.Float) return new _5(+!!this.value);
		if (e == V.String) return new Y(this.value ? "true" : "false");
		throw this.BadCastException(e);
	}
	toString() {
		return this.value ? "true" : "false";
	}
}, J = class extends q {
	constructor(e) {
		super(e || 0);
	}
	get isTruthy() {
		return this.value != 0;
	}
	get valueType() {
		return V.Int;
	}
	Cast(e) {
		if (this.value === null) return G("Value.value");
		if (e == this.valueType) return this;
		if (e == V.Bool) return new g5(this.value !== 0);
		if (e == V.Float) return new _5(this.value);
		if (e == V.String) return new Y("" + this.value);
		throw this.BadCastException(e);
	}
}, _5 = class extends q {
	constructor(e) {
		super(e || 0);
	}
	get isTruthy() {
		return this.value != 0;
	}
	get valueType() {
		return V.Float;
	}
	Cast(e) {
		if (this.value === null) return G("Value.value");
		if (e == this.valueType) return this;
		if (e == V.Bool) return new g5(this.value !== 0);
		if (e == V.Int) return new J(this.value);
		if (e == V.String) return new Y("" + this.value);
		throw this.BadCastException(e);
	}
}, Y = class extends q {
	constructor(e) {
		if (super(e || ""), this._isNewline = this.value == "\n", this._isInlineWhitespace = !0, this.value === null) return G("Value.value");
		this.value.length > 0 && this.value.split("").every(((e) => e == " " || e == "	" || (this._isInlineWhitespace = !1, !1)));
	}
	get valueType() {
		return V.String;
	}
	get isTruthy() {
		return this.value === null ? G("Value.value") : this.value.length > 0;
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
		if (e == V.Int) {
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
			if (t.exists) return new J(t.result);
			throw this.BadCastException(e);
		}
		if (e == V.Float) {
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
			if (t.exists) return new _5(t.result);
			throw this.BadCastException(e);
		}
		throw this.BadCastException(e);
	}
}, e7 = class extends q {
	constructor() {
		super(arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null);
	}
	get valueType() {
		return V.DivertTarget;
	}
	get targetPath() {
		return this.value === null ? G("Value.value") : this.value;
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
}, t7 = class e extends q {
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
		return this.value === null ? G("Value.value") : this.value;
	}
	set variableName(e) {
		this.value = e;
	}
	get valueType() {
		return V.VariablePointer;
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
}, n7 = class e extends q {
	get isTruthy() {
		return this.value === null ? G("this.value") : this.value.Count > 0;
	}
	get valueType() {
		return V.List;
	}
	Cast(e) {
		if (this.value === null) return G("Value.value");
		if (e == V.Int) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new J(0) : new J(e.Value);
		}
		if (e == V.Float) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new _5(0) : new _5(e.Value);
		}
		if (e == V.String) {
			let e = this.value.maxItem;
			return e.Key.isNull ? new Y("") : new Y(e.Key.toString());
		}
		if (e == this.valueType) return this;
		throw this.BadCastException(e);
	}
	constructor(e, t) {
		super(null), e || t ? e instanceof f5 ? this.value = new f5(e) : e instanceof K && typeof t == "number" && (this.value = new f5({
			Key: e,
			Value: t
		})) : this.value = new f5();
	}
	static RetainListOriginsForAssignment(t, n) {
		let r = U(t, e), i = U(n, e);
		return i && i.value === null ? G("newList.value") : r && r.value === null ? G("oldList.value") : void (r && i && i.value.Count == 0 && i.value.SetInitialOriginNames(r.value.originNames));
	}
};
{
	let e = V ||= {};
	e[e.Bool = -1] = "Bool", e[e.Int = 0] = "Int", e[e.Float = 1] = "Float", e[e.List = 2] = "List", e[e.String = 3] = "String", e[e.DivertTarget = 4] = "DivertTarget", e[e.VariablePointer = 5] = "VariablePointer";
}
var r7 = class e {
	constructor() {
		this.obj = null, this.approximate = !1;
	}
	get correctObj() {
		return this.approximate ? null : this.obj;
	}
	get container() {
		return this.obj instanceof X ? this.obj : null;
	}
	copy() {
		let t = new e();
		return t.obj = this.obj, t.approximate = this.approximate, t;
	}
}, X = class e extends u5 {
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
			let r = W(n, u5);
			e.set(t, r);
		}
		for (let t of this.content) {
			let n = a5(t);
			n != null && n.hasValidName && e.delete(n.name);
		}
		return e.size == 0 && (e = null), e;
	}
	set namedOnlyContent(e) {
		let t = this.namedOnlyContent;
		if (t != null) for (let [e] of t) this.namedContent.delete(e);
		if (e != null) for (let [, t] of e) {
			let e = a5(t);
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
		for (; n instanceof e;) n.content.length > 0 && (t.push(new B.Component(0)), n = n.content[0]);
		return new B(t);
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
		let t = a5(e);
		t != null && t.hasValidName && this.AddToNamedContentOnly(t);
	}
	AddToNamedContentOnly(e) {
		if (r5.AssertType(e, u5, "Can only add Runtime.Objects to a Runtime.Container"), W(e, u5).parent = this, e.name === null) return G("namedContentObj.name");
		this.namedContent.set(e.name, e);
	}
	ContentAtPath(t) {
		let n = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 0, r = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : -1;
		r == -1 && (r = t.length);
		let i = new r7();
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
			let l = U(c, e);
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
			if (e.name === null) return G("component.name");
			let t = m5(this.namedContent, e.name, null);
			return t.exists ? W(t.result, u5) : null;
		}
	}
	BuildStringOfHierarchy() {
		let t;
		if (arguments.length == 0) return t = new d5(), this.BuildStringOfHierarchy(t, 0, null), t.toString();
		t = arguments[0];
		let n = arguments[1], r = arguments[2];
		function i() {
			for (let e = 0; e < 4 * n; ++e) t.Append(" ");
		}
		i(), t.Append("["), this.hasValidName && t.AppendFormat(" ({0})", this.name), this == r && t.Append("  <---"), t.AppendLine(), n++;
		for (let a = 0; a < this.content.length; ++a) {
			let o = this.content[a];
			o instanceof e ? o.BuildStringOfHierarchy(t, n, r) : (i(), o instanceof Y ? (t.Append("\""), t.Append(o.toString().replace("\n", "\\n")), t.Append("\"")) : t.Append(o.toString())), a != this.content.length - 1 && t.Append(","), o instanceof e || o != r || t.Append("  <---"), t.AppendLine();
		}
		let a = /* @__PURE__ */ new Map();
		for (let [e, t] of this.namedContent) this.content.indexOf(W(t, u5)) >= 0 || a.set(e, t);
		if (a.size > 0) {
			i(), t.AppendLine("-- named: --");
			for (let [, i] of a) r5.AssertType(i, e, "Can only print out named Containers"), i.BuildStringOfHierarchy(t, n, r), t.AppendLine();
		}
		n--, i(), t.Append("]");
	}
};
(function(e) {
	var t;
	(t = e.CountFlags ||= {})[t.Start = 0] = "Start", t[t.Visits = 1] = "Visits", t[t.Turns = 2] = "Turns", t[t.CountStartOnly = 4] = "CountStartOnly";
})(X ||= {});
var i7 = class extends u5 {
	toString() {
		return "Glue";
	}
}, Z = class e extends u5 {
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
})(Z ||= {}), function(e) {
	e[e.Tunnel = 0] = "Tunnel", e[e.Function = 1] = "Function", e[e.FunctionEvaluationFromGame = 2] = "FunctionEvaluationFromGame";
}(H ||= {});
var Q = class e {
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
		return this.isNull ? null : this.index >= 0 ? this.container.path.PathByAppendingComponent(new B.Component(this.index)) : this.container.path;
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
}, a7 = class e extends u5 {
	get targetPath() {
		if (this._targetPath != null && this._targetPath.isRelative) {
			let e = this.targetPointer.Resolve();
			e && (this._targetPath = e.path);
		}
		return this._targetPath;
	}
	set targetPath(e) {
		this._targetPath = e, this._targetPointer = Q.Null;
	}
	get targetPointer() {
		if (this._targetPointer.isNull) {
			let e = this.ResolvePath(this._targetPath).obj;
			if (this._targetPath === null) return G("this._targetPath");
			if (this._targetPath.lastComponent === null) return G("this._targetPath.lastComponent");
			if (this._targetPath.lastComponent.isIndex) {
				if (e === null) return G("targetObj");
				this._targetPointer.container = e.parent instanceof X ? e.parent : null, this._targetPointer.index = this._targetPath.lastComponent.index;
			} else this._targetPointer = Q.StartOf(e instanceof X ? e : null);
		}
		return this._targetPointer.copy();
	}
	get targetPathString() {
		return this.targetPath == null ? null : this.CompactPathString(this.targetPath);
	}
	set targetPathString(e) {
		this.targetPath = e == null ? null : new B(e);
	}
	get hasVariableTarget() {
		return this.variableDivertName != null;
	}
	constructor(e) {
		super(), this._targetPath = null, this._targetPointer = Q.Null, this.variableDivertName = null, this.pushesToStack = !1, this.stackPushType = 0, this.isExternal = !1, this.externalArgs = 0, this.isConditional = !1, this.pushesToStack = !1, e !== void 0 && (this.pushesToStack = !0, this.stackPushType = e);
	}
	Equals(t) {
		let n = t;
		return n instanceof e && this.hasVariableTarget == n.hasVariableTarget && (this.hasVariableTarget ? this.variableDivertName == n.variableDivertName : this.targetPath === null ? G("this.targetPath") : this.targetPath.Equals(n.targetPath));
	}
	toString() {
		if (this.hasVariableTarget) return "Divert(variable: " + this.variableDivertName + ")";
		if (this.targetPath == null) return "Divert(null)";
		{
			let e = new d5(), t = this.targetPath.toString();
			return e.Append("Divert"), this.isConditional && e.Append("?"), this.pushesToStack && (this.stackPushType == H.Function ? e.Append(" function") : e.Append(" tunnel")), e.Append(" -> "), e.Append(this.targetPathString), e.Append(" ("), e.Append(t), e.Append(")"), e.toString();
		}
	}
}, o7 = class extends u5 {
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
		return this._pathOnChoice === null ? G("ChoicePoint._pathOnChoice") : this.ResolvePath(this._pathOnChoice).container;
	}
	get pathStringOnChoice() {
		return this.pathOnChoice === null ? G("ChoicePoint.pathOnChoice") : this.CompactPathString(this.pathOnChoice);
	}
	set pathStringOnChoice(e) {
		this.pathOnChoice = new B(e);
	}
	get flags() {
		let e = 0;
		return this.hasCondition && (e |= 1), this.hasStartContent && (e |= 2), this.hasChoiceOnlyContent && (e |= 4), this.isInvisibleDefault && (e |= 8), this.onceOnly && (e |= 16), e;
	}
	set flags(e) {
		this.hasCondition = (1 & e) > 0, this.hasStartContent = (2 & e) > 0, this.hasChoiceOnlyContent = (4 & e) > 0, this.isInvisibleDefault = (8 & e) > 0, this.onceOnly = (16 & e) > 0;
	}
	toString() {
		return this.pathOnChoice === null ? G("ChoicePoint.pathOnChoice") : "Choice: -> " + this.pathOnChoice.toString();
	}
}, s7 = class extends u5 {
	get containerForCount() {
		return this.pathForCount === null ? null : this.ResolvePath(this.pathForCount).container;
	}
	get pathStringForCount() {
		return this.pathForCount === null ? null : this.CompactPathString(this.pathForCount);
	}
	set pathStringForCount(e) {
		this.pathForCount = e === null ? null : new B(e);
	}
	constructor() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		super(), this.pathForCount = null, this.name = e;
	}
	toString() {
		return this.name == null ? "read_count(" + this.pathStringForCount + ")" : "var(" + this.name + ")";
	}
}, c7 = class extends u5 {
	constructor(e, t) {
		super(), this.variableName = e || null, this.isNewDeclaration = !!t, this.isGlobal = !1;
	}
	toString() {
		return "VarAssign to " + this.variableName;
	}
}, l7 = class extends u5 {
	toString() {
		return "Void";
	}
}, $ = class e extends u5 {
	static CallWithName(t) {
		return new e(t);
	}
	static CallExistsWithName(e) {
		return this.GenerateNativeFunctionsIfNecessary(), this._nativeFunctions.get(e);
	}
	get name() {
		return this._name === null ? G("NativeFunctionCall._name") : this._name;
	}
	set name(t) {
		this._name = t, this._isPrototype || (e._nativeFunctions === null ? G("NativeFunctionCall._nativeFunctions") : this._prototype = e._nativeFunctions.get(this._name) || null);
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
			if (n instanceof l7) throw new p5("Attempting to perform " + this.name + " on a void value. Did you forget to \"return\" a value from a function you called here?");
			n instanceof n7 && (t = !0);
		}
		if (e.length == 2 && t) return this.CallBinaryListOperation(e);
		let n = this.CoerceValuesToSingleType(e), r = n[0].valueType;
		return r == V.Int || r == V.Float || r == V.String || r == V.DivertTarget || r == V.List ? this.CallType(n) : null;
	}
	CallType(t) {
		let n = W(t[0], q), r = n.valueType, i = n, a = t.length;
		if (a == 2 || a == 1) {
			if (this._operationFuncs === null) return G("NativeFunctionCall._operationFuncs");
			let o = this._operationFuncs.get(r);
			if (!o) {
				let e = V[r];
				throw new p5("Cannot perform operation " + this.name + " on " + e);
			}
			if (a == 2) {
				let e = W(t[1], q), n = o;
				if (i.value === null || e.value === null) return G("NativeFunctionCall.Call BinaryOp values");
				let r = n(i.value, e.value);
				return q.Create(r);
			}
			{
				let t = o;
				if (i.value === null) return G("NativeFunctionCall.Call UnaryOp value");
				let r = t(i.value);
				return this.name === e.Int ? q.Create(r, V.Int) : this.name === e.Float ? q.Create(r, V.Float) : q.Create(r, n.valueType);
			}
		}
		throw Error("Unexpected number of parameters to NativeFunctionCall: " + t.length);
	}
	CallBinaryListOperation(e) {
		if ((this.name == "+" || this.name == "-") && e[0] instanceof n7 && e[1] instanceof J) return this.CallListIncrementOperation(e);
		let t = W(e[0], q), n = W(e[1], q);
		if (!(this.name != "&&" && this.name != "||" || t.valueType == V.List && n.valueType == V.List)) {
			if (this._operationFuncs === null) return G("NativeFunctionCall._operationFuncs");
			let e = this._operationFuncs.get(V.Int);
			return e === null ? G("NativeFunctionCall.CallBinaryListOperation op") : new g5(function(e) {
				if (typeof e == "boolean") return e;
				throw Error(`${e} is not a boolean`);
			}(e(+!!t.isTruthy, +!!n.isTruthy)));
		}
		if (t.valueType == V.List && n.valueType == V.List) return this.CallType([t, n]);
		throw new p5("Can not call use " + this.name + " operation on " + V[t.valueType] + " and " + V[n.valueType]);
	}
	CallListIncrementOperation(e) {
		let t = W(e[0], n7), n = W(e[1], J), r = new f5();
		if (t.value === null) return G("NativeFunctionCall.CallListIncrementOperation listVal.value");
		for (let [e, i] of t.value) {
			let a = K.fromSerializedKey(e);
			if (this._operationFuncs === null) return G("NativeFunctionCall._operationFuncs");
			let o = this._operationFuncs.get(V.Int);
			if (n.value === null) return G("NativeFunctionCall.CallListIncrementOperation intVal.value");
			let s = o(i, n.value), c = null;
			if (t.value.origins === null) return G("NativeFunctionCall.CallListIncrementOperation listVal.value.origins");
			for (let e of t.value.origins) if (e.name == a.originName) {
				c = e;
				break;
			}
			if (c != null) {
				let e = c.TryGetItemWithValue(s, K.Null);
				e.exists && r.Add(e.result, s);
			}
		}
		return new n7(r);
	}
	CoerceValuesToSingleType(e) {
		let t = V.Int, n = null;
		for (let r of e) {
			let e = W(r, q);
			e.valueType > t && (t = e.valueType), e.valueType == V.List && (n = U(e, n7));
		}
		let r = [];
		if (V[t] == V[V.List]) for (let t of e) {
			let e = W(t, q);
			if (e.valueType == V.List) r.push(e);
			else {
				if (e.valueType != V.Int) throw new p5("Cannot mix Lists and " + V[e.valueType] + " values in this operation");
				{
					let t = parseInt(e.valueObject);
					if ((n = W(n, n7)).value === null) return G("NativeFunctionCall.CoerceValuesToSingleType specialCaseList.value");
					let i = n.value.originOfMaxItem;
					if (i === null) return G("NativeFunctionCall.CoerceValuesToSingleType list");
					let a = i.TryGetItemWithValue(t, K.Null);
					if (!a.exists) throw new p5("Could not find List item with the value " + t + " in " + i.name);
					{
						let e = new n7(a.result, t);
						r.push(e);
					}
				}
			}
		}
		else for (let n of e) {
			let e = W(n, q).Cast(t);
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
		this._nativeFunctions ?? (this._nativeFunctions = /* @__PURE__ */ new Map(), this.AddIntBinaryOp(this.Add, ((e, t) => e + t)), this.AddIntBinaryOp(this.Subtract, ((e, t) => e - t)), this.AddIntBinaryOp(this.Multiply, ((e, t) => e * t)), this.AddIntBinaryOp(this.Divide, ((e, t) => Math.floor(e / t))), this.AddIntBinaryOp(this.Mod, ((e, t) => e % t)), this.AddIntUnaryOp(this.Negate, ((e) => -e)), this.AddIntBinaryOp(this.Equal, ((e, t) => e == t)), this.AddIntBinaryOp(this.Greater, ((e, t) => e > t)), this.AddIntBinaryOp(this.Less, ((e, t) => e < t)), this.AddIntBinaryOp(this.GreaterThanOrEquals, ((e, t) => e >= t)), this.AddIntBinaryOp(this.LessThanOrEquals, ((e, t) => e <= t)), this.AddIntBinaryOp(this.NotEquals, ((e, t) => e != t)), this.AddIntUnaryOp(this.Not, ((e) => e == 0)), this.AddIntBinaryOp(this.And, ((e, t) => e != 0 && t != 0)), this.AddIntBinaryOp(this.Or, ((e, t) => e != 0 || t != 0)), this.AddIntBinaryOp(this.Max, ((e, t) => Math.max(e, t))), this.AddIntBinaryOp(this.Min, ((e, t) => Math.min(e, t))), this.AddIntBinaryOp(this.Pow, ((e, t) => e ** +t)), this.AddIntUnaryOp(this.Floor, e.Identity), this.AddIntUnaryOp(this.Ceiling, e.Identity), this.AddIntUnaryOp(this.Int, e.Identity), this.AddIntUnaryOp(this.Float, ((e) => e)), this.AddFloatBinaryOp(this.Add, ((e, t) => e + t)), this.AddFloatBinaryOp(this.Subtract, ((e, t) => e - t)), this.AddFloatBinaryOp(this.Multiply, ((e, t) => e * t)), this.AddFloatBinaryOp(this.Divide, ((e, t) => e / t)), this.AddFloatBinaryOp(this.Mod, ((e, t) => e % t)), this.AddFloatUnaryOp(this.Negate, ((e) => -e)), this.AddFloatBinaryOp(this.Equal, ((e, t) => e == t)), this.AddFloatBinaryOp(this.Greater, ((e, t) => e > t)), this.AddFloatBinaryOp(this.Less, ((e, t) => e < t)), this.AddFloatBinaryOp(this.GreaterThanOrEquals, ((e, t) => e >= t)), this.AddFloatBinaryOp(this.LessThanOrEquals, ((e, t) => e <= t)), this.AddFloatBinaryOp(this.NotEquals, ((e, t) => e != t)), this.AddFloatUnaryOp(this.Not, ((e) => e == 0)), this.AddFloatBinaryOp(this.And, ((e, t) => e != 0 && t != 0)), this.AddFloatBinaryOp(this.Or, ((e, t) => e != 0 || t != 0)), this.AddFloatBinaryOp(this.Max, ((e, t) => Math.max(e, t))), this.AddFloatBinaryOp(this.Min, ((e, t) => Math.min(e, t))), this.AddFloatBinaryOp(this.Pow, ((e, t) => e ** +t)), this.AddFloatUnaryOp(this.Floor, ((e) => Math.floor(e))), this.AddFloatUnaryOp(this.Ceiling, ((e) => Math.ceil(e))), this.AddFloatUnaryOp(this.Int, ((e) => Math.floor(e))), this.AddFloatUnaryOp(this.Float, e.Identity), this.AddStringBinaryOp(this.Add, ((e, t) => e + t)), this.AddStringBinaryOp(this.Equal, ((e, t) => e === t)), this.AddStringBinaryOp(this.NotEquals, ((e, t) => e !== t)), this.AddStringBinaryOp(this.Has, ((e, t) => e.includes(t))), this.AddStringBinaryOp(this.Hasnt, ((e, t) => !e.includes(t))), this.AddListBinaryOp(this.Add, ((e, t) => e.Union(t))), this.AddListBinaryOp(this.Subtract, ((e, t) => e.Without(t))), this.AddListBinaryOp(this.Has, ((e, t) => e.Contains(t))), this.AddListBinaryOp(this.Hasnt, ((e, t) => !e.Contains(t))), this.AddListBinaryOp(this.Intersect, ((e, t) => e.Intersect(t))), this.AddListBinaryOp(this.Equal, ((e, t) => e.Equals(t))), this.AddListBinaryOp(this.Greater, ((e, t) => e.GreaterThan(t))), this.AddListBinaryOp(this.Less, ((e, t) => e.LessThan(t))), this.AddListBinaryOp(this.GreaterThanOrEquals, ((e, t) => e.GreaterThanOrEquals(t))), this.AddListBinaryOp(this.LessThanOrEquals, ((e, t) => e.LessThanOrEquals(t))), this.AddListBinaryOp(this.NotEquals, ((e, t) => !e.Equals(t))), this.AddListBinaryOp(this.And, ((e, t) => e.Count > 0 && t.Count > 0)), this.AddListBinaryOp(this.Or, ((e, t) => e.Count > 0 || t.Count > 0)), this.AddListUnaryOp(this.Not, ((e) => +(e.Count == 0))), this.AddListUnaryOp(this.Invert, ((e) => e.inverse)), this.AddListUnaryOp(this.All, ((e) => e.all)), this.AddListUnaryOp(this.ListMin, ((e) => e.MinAsList())), this.AddListUnaryOp(this.ListMax, ((e) => e.MaxAsList())), this.AddListUnaryOp(this.Count, ((e) => e.Count)), this.AddListUnaryOp(this.ValueOfList, ((e) => e.maxItem.Value)), this.AddOpToNativeFunc(this.Equal, 2, V.DivertTarget, (e, t) => e.Equals(t)), this.AddOpToNativeFunc(this.NotEquals, 2, V.DivertTarget, (e, t) => !e.Equals(t)));
	}
	AddOpFuncForType(e, t) {
		this._operationFuncs ??= /* @__PURE__ */ new Map(), this._operationFuncs.set(e, t);
	}
	static AddOpToNativeFunc(t, n, r, i) {
		if (this._nativeFunctions === null) return G("NativeFunctionCall._nativeFunctions");
		let a = this._nativeFunctions.get(t);
		a || (a = new e(t, n), this._nativeFunctions.set(t, a)), a.AddOpFuncForType(r, i);
	}
	static AddIntBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, V.Int, t);
	}
	static AddIntUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, V.Int, t);
	}
	static AddFloatBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, V.Float, t);
	}
	static AddFloatUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, V.Float, t);
	}
	static AddStringBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, V.String, t);
	}
	static AddListBinaryOp(e, t) {
		this.AddOpToNativeFunc(e, 2, V.List, t);
	}
	static AddListUnaryOp(e, t) {
		this.AddOpToNativeFunc(e, 1, V.List, t);
	}
	toString() {
		return "Native \"" + this.name + "\"";
	}
};
$.Add = "+", $.Subtract = "-", $.Divide = "/", $.Multiply = "*", $.Mod = "%", $.Negate = "_", $.Equal = "==", $.Greater = ">", $.Less = "<", $.GreaterThanOrEquals = ">=", $.LessThanOrEquals = "<=", $.NotEquals = "!=", $.Not = "!", $.And = "&&", $.Or = "||", $.Min = "MIN", $.Max = "MAX", $.Pow = "POW", $.Floor = "FLOOR", $.Ceiling = "CEILING", $.Int = "INT", $.Float = "FLOAT", $.Has = "?", $.Hasnt = "!?", $.Intersect = "^", $.ListMin = "LIST_MIN", $.ListMax = "LIST_MAX", $.All = "LIST_ALL", $.Count = "LIST_COUNT", $.ValueOfList = "LIST_VALUE", $.Invert = "LIST_INVERT", $._nativeFunctions = null;
var u7 = class extends u5 {
	constructor(e) {
		super(), this.text = e.toString() || "";
	}
	toString() {
		return "# " + this.text;
	}
}, d7 = class e extends u5 {
	constructor() {
		super(...arguments), this.text = "", this.index = 0, this.threadAtGeneration = null, this.sourcePath = "", this.targetPath = null, this.isInvisibleDefault = !1, this.tags = null, this.originalThreadIndex = 0;
	}
	get pathStringOnChoice() {
		return this.targetPath === null ? G("Choice.targetPath") : this.targetPath.toString();
	}
	set pathStringOnChoice(e) {
		this.targetPath = new B(e);
	}
	Clone() {
		let t = new e();
		return t.text = this.text, t.sourcePath = this.sourcePath, t.index = this.index, t.targetPath = this.targetPath, t.originalThreadIndex = this.originalThreadIndex, t.isInvisibleDefault = this.isInvisibleDefault, this.threadAtGeneration !== null && (t.threadAtGeneration = this.threadAtGeneration.Copy()), t;
	}
}, f7 = class {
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
				let n = new K(this.name, e);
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
			result: new K(this.name, t),
			exists: !0
		};
		return {
			result: K.Null,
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
}, p7 = class {
	constructor(e) {
		this._lists = /* @__PURE__ */ new Map(), this._allUnambiguousListValueCache = /* @__PURE__ */ new Map();
		for (let t of e) {
			this._lists.set(t.name, t);
			for (let [e, n] of t.items) {
				let t = K.fromSerializedKey(e), r = new n7(t, n);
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
		if (e === null) return G("name");
		let t = this._allUnambiguousListValueCache.get(e);
		return t === void 0 ? null : t;
	}
}, m7 = class e {
	static JArrayToRuntimeObjList(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1], n = e.length;
		t && n--;
		let r = [];
		for (let t = 0; t < n; t++) {
			let n = e[t], i = this.JTokenToRuntimeObject(n);
			if (i === null) return G("runtimeObj");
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
		let r = U(n, X);
		if (r) return void this.WriteRuntimeContainer(t, r);
		let i = U(n, a7);
		if (i) {
			let e, n = "->";
			i.isExternal ? n = "x()" : i.pushesToStack && (i.stackPushType == H.Function ? n = "f()" : i.stackPushType == H.Tunnel && (n = "->t->")), e = i.hasVariableTarget ? i.variableDivertName : i.targetPathString, t.WriteObjectStart(), t.WriteProperty(n, e), i.hasVariableTarget && t.WriteProperty("var", !0), i.isConditional && t.WriteProperty("c", !0), i.externalArgs > 0 && t.WriteIntProperty("exArgs", i.externalArgs), t.WriteObjectEnd();
			return;
		}
		let a = U(n, o7);
		if (a) return t.WriteObjectStart(), t.WriteProperty("*", a.pathStringOnChoice), t.WriteIntProperty("flg", a.flags), void t.WriteObjectEnd();
		let o = U(n, g5);
		if (o) return void t.WriteBool(o.value);
		let s = U(n, J);
		if (s) return void t.WriteInt(s.value);
		let c = U(n, _5);
		if (c) return void t.WriteFloat(c.value);
		let l = U(n, Y);
		if (l) return void (l.isNewline ? t.Write("\n", !1) : (t.WriteStringStart(), t.WriteStringInner("^"), t.WriteStringInner(l.value), t.WriteStringEnd()));
		let u = U(n, n7);
		if (u) return void this.WriteInkList(t, u);
		let d = U(n, e7);
		if (d) return t.WriteObjectStart(), d.value === null ? G("divTargetVal.value") : (t.WriteProperty("^->", d.value.componentsString), void t.WriteObjectEnd());
		let f = U(n, t7);
		if (f) return t.WriteObjectStart(), t.WriteProperty("^var", f.value), t.WriteIntProperty("ci", f.contextIndex), void t.WriteObjectEnd();
		if (U(n, i7)) return void t.Write("<>");
		let p = U(n, Z);
		if (p) return void t.Write(e._controlCommandNames[p.commandType]);
		let m = U(n, $);
		if (m) {
			let e = m.name;
			e == "^" && (e = "L^"), t.Write(e);
			return;
		}
		let h = U(n, s7);
		if (h) {
			t.WriteObjectStart();
			let e = h.pathStringForCount;
			e == null ? t.WriteProperty("VAR?", h.name) : t.WriteProperty("CNT?", e), t.WriteObjectEnd();
			return;
		}
		let g = U(n, c7);
		if (g) {
			t.WriteObjectStart();
			let e = g.isGlobal ? "VAR=" : "temp=";
			t.WriteProperty(e, g.variableName), g.isNewDeclaration || t.WriteProperty("re", !0), t.WriteObjectEnd();
			return;
		}
		if (U(n, l7)) return void t.Write("void");
		let ee = U(n, u7);
		if (ee) return t.WriteObjectStart(), t.WriteProperty("#", ee.text), void t.WriteObjectEnd();
		let _ = U(n, d7);
		if (!_) throw Error("Failed to convert runtime object to Json token: " + n);
		this.WriteChoice(t, _);
	}
	static JObjectToDictionaryRuntimeObjs(e) {
		let t = /* @__PURE__ */ new Map();
		for (let n in e) if (e.hasOwnProperty(n)) {
			let r = this.JTokenToRuntimeObject(e[n]);
			if (r === null) return G("inkObject");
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
		if (typeof t == "number" && !isNaN(t) || typeof t == "boolean") return q.Create(t);
		if (typeof t == "string") {
			let n = t.toString(), r = /^([0-9]+.[0-9]+f)$/.exec(n);
			if (r) return new _5(parseFloat(r[0]));
			let i = n[0];
			if (i == "^") return new Y(n.substring(1));
			if (i == "\n" && n.length == 1) return new Y("\n");
			if (n == "<>") return new i7();
			for (let t = 0; t < e._controlCommandNames.length; ++t) if (n == e._controlCommandNames[t]) return new Z(t);
			if (n == "L^" && (n = "^"), $.CallExistsWithName(n)) return $.CallWithName(n);
			if (n == "->->") return Z.PopTunnel();
			if (n == "~ret") return Z.PopFunction();
			if (n == "void") return new l7();
		}
		if (typeof t == "object" && !Array.isArray(t)) {
			let e, n = t;
			if (n["^->"]) return e = n["^->"], new e7(new B(e.toString()));
			if (n["^var"]) {
				e = n["^var"];
				let t = new t7(e.toString());
				return "ci" in n && (e = n.ci, t.contextIndex = parseInt(e)), t;
			}
			let r = !1, i = !1, a = H.Function, o = !1;
			if ((e = n["->"]) ? r = !0 : (e = n["f()"]) ? (r = !0, i = !0, a = H.Function) : (e = n["->t->"]) ? (r = !0, i = !0, a = H.Tunnel) : (e = n["x()"]) && (r = !0, o = !0, i = !1, a = H.Function), r) {
				let t = new a7();
				t.pushesToStack = i, t.stackPushType = a, t.isExternal = o;
				let r = e.toString();
				return (e = n.var) ? t.variableDivertName = r : t.targetPathString = r, t.isConditional = !!n.c, o && (e = n.exArgs) && (t.externalArgs = parseInt(e)), t;
			}
			if (e = n["*"]) {
				let t = new o7();
				return t.pathStringOnChoice = e.toString(), (e = n.flg) && (t.flags = parseInt(e)), t;
			}
			if (e = n["VAR?"]) return new s7(e.toString());
			if (e = n["CNT?"]) {
				let t = new s7();
				return t.pathStringForCount = e.toString(), t;
			}
			let s = !1, c = !1;
			if ((e = n["VAR="]) ? (s = !0, c = !0) : (e = n["temp="]) && (s = !0, c = !1), s) {
				let t = new c7(e.toString(), !n.re);
				return t.isGlobal = c, t;
			}
			if (n["#"] !== void 0) return e = n["#"], new u7(e.toString());
			if (e = n.list) {
				let t = e, r = new f5();
				if (e = n.origins) {
					let t = e;
					r.SetInitialOriginNames(t);
				}
				for (let e in t) if (t.hasOwnProperty(e)) {
					let n = t[e], i = new K(e), a = parseInt(n);
					r.Add(i, a);
				}
				return new n7(r);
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
		if (e.WriteArrayStart(), t === null) return G("container");
		for (let n of t.content) this.WriteRuntimeObject(e, n);
		let r = t.namedOnlyContent, i = t.countFlags, a = t.name != null && !n, o = r != null || i > 0 || a;
		if (o && e.WriteObjectStart(), r != null) for (let [t, n] of r) {
			let r = t, i = U(n, X);
			e.WritePropertyStart(r), this.WriteRuntimeContainer(e, i, !0), e.WritePropertyEnd();
		}
		i > 0 && e.WriteIntProperty("#f", i), a && e.WriteProperty("#n", t.name), o ? e.WriteObjectEnd() : e.WriteNull(), e.WriteArrayEnd();
	}
	static JArrayToContainer(e) {
		let t = new X();
		t.content = this.JArrayToRuntimeObjList(e, !0);
		let n = e[e.length - 1];
		if (n != null) {
			let e = /* @__PURE__ */ new Map();
			for (let r in n) if (r == "#f") t.countFlags = parseInt(n[r]);
			else if (r == "#n") t.name = n[r].toString();
			else {
				let t = this.JTokenToRuntimeObject(n[r]), i = U(t, X);
				i && (i.name = r), e.set(r, t);
			}
			t.namedOnlyContent = e;
		}
		return t;
	}
	static JObjectToChoice(e) {
		let t = new d7();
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
		if (n === null) return G("rawList");
		e.WriteObjectStart(), e.WritePropertyStart("list"), e.WriteObjectStart();
		for (let [t, r] of n) {
			let n = K.fromSerializedKey(t), i = r;
			if (n.itemName === null) return G("item.itemName");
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
				let n = K.fromSerializedKey(t);
				if (n.itemName === null) return G("item.itemName");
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
			let o = new f7(r, a);
			n.push(o);
		}
		return new p7(n);
	}
};
m7._controlCommandNames = (() => {
	let e = [];
	e[Z.CommandType.EvalStart] = "ev", e[Z.CommandType.EvalOutput] = "out", e[Z.CommandType.EvalEnd] = "/ev", e[Z.CommandType.Duplicate] = "du", e[Z.CommandType.PopEvaluatedValue] = "pop", e[Z.CommandType.PopFunction] = "~ret", e[Z.CommandType.PopTunnel] = "->->", e[Z.CommandType.BeginString] = "str", e[Z.CommandType.EndString] = "/str", e[Z.CommandType.NoOp] = "nop", e[Z.CommandType.ChoiceCount] = "choiceCnt", e[Z.CommandType.Turns] = "turn", e[Z.CommandType.TurnsSince] = "turns", e[Z.CommandType.ReadCount] = "readc", e[Z.CommandType.Random] = "rnd", e[Z.CommandType.SeedRandom] = "srnd", e[Z.CommandType.VisitIndex] = "visit", e[Z.CommandType.SequenceShuffleIndex] = "seq", e[Z.CommandType.StartThread] = "thread", e[Z.CommandType.Done] = "done", e[Z.CommandType.End] = "end", e[Z.CommandType.ListFromInt] = "listInt", e[Z.CommandType.ListRange] = "range", e[Z.CommandType.ListRandom] = "lrnd", e[Z.CommandType.BeginTag] = "#", e[Z.CommandType.EndTag] = "/#";
	for (let t = 0; t < Z.CommandType.TOTAL_VALUES; ++t) if (e[t] == null) throw Error("Control command not accounted for in serialisation");
	return e;
})();
var h7 = class e {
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
		r5.Assert(this._threads.length == 1, "Shouldn't be directly setting the current thread when we have a stack of them"), this._threads.length = 0, this._threads.push(e);
	}
	get canPop() {
		return this.callStack.length > 1;
	}
	constructor() {
		if (this._threadCounter = 0, this._startOfRoot = Q.Null, arguments[0] instanceof a9) {
			let e = arguments[0];
			this._startOfRoot = Q.StartOf(e.rootContentContainer), this.Reset();
		} else {
			let e = arguments[0];
			this._threads = [];
			for (let t of e._threads) this._threads.push(t.Copy());
			this._threadCounter = e._threadCounter, this._startOfRoot = e._startOfRoot.copy();
		}
	}
	Reset() {
		this._threads = [], this._threads.push(new e.Thread()), this._threads[0].callstack.push(new e.Element(H.Tunnel, this._startOfRoot));
	}
	SetJsonToken(t, n) {
		this._threads.length = 0;
		let r = t.threads;
		for (let t of r) {
			let r = t, i = new e.Thread(r, n);
			this._threads.push(i);
		}
		this._threadCounter = parseInt(t.threadCounter), this._startOfRoot = Q.StartOf(n.rootContentContainer);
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
		return this.currentElement.type == H.FunctionEvaluationFromGame;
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
		let n = m5(this.callStack[t - 1].temporaryVariables, e, null);
		return n.exists ? n.result : null;
	}
	SetTemporaryVariable(e, t, n) {
		let r = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : -1;
		r == -1 && (r = this.currentElementIndex + 1);
		let i = this.callStack[r - 1];
		if (!n && !i.temporaryVariables.get(e)) throw Error("Could not find temporary variable to set: " + e);
		let a = m5(i.temporaryVariables, e, null);
		a.exists && n7.RetainListOriginsForAssignment(a.result, t), i.temporaryVariables.set(e, t);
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
		let e = new d5();
		for (let t = 0; t < this._threads.length; t++) {
			let n = this._threads[t], r = t == this._threads.length - 1;
			e.AppendFormat("=== THREAD {0}/{1} {2}===\n", t + 1, this._threads.length, r ? "(current) " : "");
			for (let t = 0; t < n.callstack.length; t++) {
				n.callstack[t].type == H.Function ? e.Append("  [FUNCTION] ") : e.Append("  [TUNNEL] ");
				let r = n.callstack[t].currentPointer;
				if (!r.isNull) {
					if (e.Append("<SOMEWHERE IN "), r.container === null) return G("pointer.container");
					e.Append(r.container.path.toString()), e.AppendLine(">");
				}
			}
		}
		return e.toString();
	}
};
{
	let e = h7 ||= {};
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
			if (this.threadIndex = 0, this.previousPointer = Q.Null, this.callstack = [], arguments[0] && arguments[1]) {
				let e = arguments[0], n = arguments[1];
				this.threadIndex = parseInt(e.threadIndex);
				let r = e.callstack;
				for (let e of r) {
					let r, i = e, a = parseInt(i.type), o = Q.Null, s = i.cPath;
					if (s !== void 0) {
						r = s.toString();
						let e = n.ContentAtPath(new B(r));
						if (o.container = e.container, o.index = parseInt(i.idx), e.obj == null) throw Error("When loading state, internal story location couldn't be found: " + r + ". Has the story changed since this save data was created?");
						e.approximate && (o.container === null ? n.Warning("When loading state, exact internal story location couldn't be found: '" + r + "' and it may not be recoverable. Has the story changed since this save data was created?") : n.Warning("When loading state, exact internal story location couldn't be found: '" + r + "', so it was approximated to '" + o.container.path.toString() + "' to recover. Has the story changed since this save data was created?"));
					}
					let c = !!i.exp, l = new t(a, o, c), u = i.temp;
					u === void 0 ? l.temporaryVariables.clear() : l.temporaryVariables = m7.JObjectToDictionaryRuntimeObjs(u), this.callstack.push(l);
				}
				let i = e.previousContentObject;
				if (i !== void 0) {
					let e = new B(i.toString());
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
					if (t.currentPointer.container === null) return G("el.currentPointer.container");
					e.WriteProperty("cPath", t.currentPointer.container.path.componentsString), e.WriteIntProperty("idx", t.currentPointer.index);
				}
				e.WriteProperty("exp", t.inExpressionEvaluation), e.WriteIntProperty("type", t.type), t.temporaryVariables.size > 0 && (e.WritePropertyStart("temp"), m7.WriteDictionaryRuntimeObjs(e, t.temporaryVariables), e.WritePropertyEnd()), e.WriteObjectEnd();
			}
			if (e.WriteArrayEnd(), e.WritePropertyEnd(), e.WriteIntProperty("threadIndex", this.threadIndex), !this.previousPointer.isNull) {
				let t = this.previousPointer.Resolve();
				if (t === null) return G("this.previousPointer.Resolve()");
				e.WriteProperty("previousContentObject", t.path.toString());
			}
			e.WriteObjectEnd();
		}
	}
	e.Thread = n;
}
var g7 = class e extends class {} {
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
			if (this._defaultGlobalVariables.get(e) === void 0) throw new p5("Cannot assign to a variable (" + e + ") that hasn't been declared in the story");
			let n = q.Create(t);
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
		if (this.patch === null) return G("this.patch");
		for (let [e, t] of this.patch.globals) this._globalVariables.set(e, t);
		if (this._changedVariablesForBatchObs !== null) for (let e of this.patch.changedVariables) this._changedVariablesForBatchObs.add(e);
		this.patch = null;
	}
	SetJsonToken(e) {
		this._globalVariables.clear();
		for (let [t, n] of this._defaultGlobalVariables) {
			let r = e[t];
			if (r !== void 0) {
				let e = m7.JTokenToRuntimeObject(r);
				if (e === null) return G("tokenInkObject");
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
			t.WritePropertyStart(i), m7.WriteRuntimeObject(t, a), t.WritePropertyEnd();
		}
		t.WriteObjectEnd();
	}
	RuntimeObjectsEqual(e, t) {
		if (e === null) return G("obj1");
		if (t === null) return G("obj2");
		if (e.constructor !== t.constructor) return !1;
		let n = U(e, g5);
		if (n !== null) return n.value === W(t, g5).value;
		let r = U(e, J);
		if (r !== null) return r.value === W(t, J).value;
		let i = U(e, _5);
		if (i !== null) return i.value === W(t, _5).value;
		let a = U(e, q), o = U(t, q);
		if (a !== null && o !== null) return s5(a.valueObject) && s5(o.valueObject) ? a.valueObject.Equals(o.valueObject) : a.valueObject === o.valueObject;
		throw Error("FastRoughDefinitelyEquals: Unsupported runtime object type: " + e.constructor.name);
	}
	GetVariableWithName(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : -1, n = this.GetRawVariableWithName(e, t), r = U(n, t7);
		return r !== null && (n = this.ValueAtVariablePointer(r)), n;
	}
	TryGetDefaultVariableValue(e) {
		let t = m5(this._defaultGlobalVariables, e, null);
		return t.exists ? t.result : null;
	}
	GlobalVariableExistsWithName(e) {
		return this._globalVariables.has(e) || this._defaultGlobalVariables !== null && this._defaultGlobalVariables.has(e);
	}
	GetRawVariableWithName(e, t) {
		if (t == 0 || t == -1) {
			let t = null;
			if (this.patch !== null && (t = this.patch.TryGetGlobal(e, null), t.exists) || (t = m5(this._globalVariables, e, null), t.exists) || this._defaultGlobalVariables !== null && (t = m5(this._defaultGlobalVariables, e, null), t.exists)) return t.result;
			if (this._listDefsOrigin === null) return G("VariablesState._listDefsOrigin");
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
		if (n === null) return G("name");
		let r = -1, i = !1;
		if (i = e.isNewDeclaration ? e.isGlobal : this.GlobalVariableExistsWithName(n), e.isNewDeclaration) {
			let e = U(t, t7);
			e !== null && (t = this.ResolveVariablePointer(e));
		} else {
			let e = null;
			do
				(e = U(this.GetRawVariableWithName(n, r), t7)) != null && (n = e.variableName, r = e.contextIndex, i = r == 0);
			while (e != null);
		}
		i ? this.SetGlobal(n, t) : this._callStack.SetTemporaryVariable(n, t, e.isNewDeclaration, r);
	}
	SnapshotDefaultGlobals() {
		this._defaultGlobalVariables = new Map(this._globalVariables);
	}
	RetainListOriginsForAssignment(e, t) {
		let n = W(e, n7), r = W(t, n7);
		n.value && r.value && r.value.Count == 0 && r.value.SetInitialOriginNames(n.value.originNames);
	}
	SetGlobal(e, t) {
		let n = null;
		if (this.patch === null && (n = m5(this._globalVariables, e, null)), this.patch !== null && ((n = this.patch.TryGetGlobal(e, null)).exists || (n = m5(this._globalVariables, e, null))), n7.RetainListOriginsForAssignment(n.result, t), e === null) return G("variableName");
		if (this.patch === null ? this._globalVariables.set(e, t) : this.patch.SetGlobal(e, t), this.variableChangedEvent !== null && n !== null && t !== n.result) {
			if (this._batchObservingVariableChanges) {
				if (this._changedVariablesForBatchObs === null) return G("this._changedVariablesForBatchObs");
				this.patch === null ? this._changedVariablesForBatchObs !== null && this._changedVariablesForBatchObs.add(e) : this.patch.AddChangedVariable(e);
			} else this.variableChangedEvent(e, t);
		}
	}
	ResolveVariablePointer(e) {
		let t = e.contextIndex;
		return t == -1 && (t = this.GetContextIndexOfVariableNamed(e.variableName)), U(this.GetRawVariableWithName(e.variableName, t), t7) ?? new t7(e.variableName, t);
	}
	GetContextIndexOfVariableNamed(e) {
		return this.GlobalVariableExistsWithName(e) ? 0 : this._callStack.currentElementIndex;
	}
	ObserveVariableChange(e) {
		this.variableChangedEventCallbacks.push(e);
	}
};
g7.dontSaveDefaultValues = !0;
var _7 = class {
	constructor(e) {
		this.seed = e % 0x7fffffff, this.seed <= 0 && (this.seed += 0x7ffffffe);
	}
	next() {
		return this.seed = 48271 * this.seed % 0x7fffffff;
	}
	nextFloat() {
		return (this.next() - 1) / 0x7ffffffe;
	}
}, e9 = class {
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
}, t9 = class e {
	static TextToDictionary(t) {
		return new e.Reader(t).ToDictionary();
	}
	static TextToArray(t) {
		return new e.Reader(t).ToArray();
	}
};
{
	let e = t9 ||= {};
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
var n9 = class {
	constructor() {
		let e = arguments[0], t = arguments[1];
		if (this.name = e, this.callStack = new h7(t), arguments[2]) {
			let e = arguments[2];
			this.callStack.SetJsonToken(e.callstack, t), this.outputStream = m7.JArrayToRuntimeObjList(e.outputStream), this.currentChoices = m7.JArrayToRuntimeObjList(e.currentChoices);
			let n = e.choiceThreads;
			n !== void 0 && this.LoadFlowChoiceThreads(n, t);
		} else this.outputStream = [], this.currentChoices = [];
	}
	WriteJson(e) {
		e.WriteObjectStart(), e.WriteProperty("callstack", ((e) => this.callStack.WriteJson(e))), e.WriteProperty("outputStream", ((e) => m7.WriteListRuntimeObjs(e, this.outputStream)));
		let t = !1;
		for (let n of this.currentChoices) {
			if (n.threadAtGeneration === null) return G("c.threadAtGeneration");
			n.originalThreadIndex = n.threadAtGeneration.threadIndex, this.callStack.ThreadWithIndex(n.originalThreadIndex) === null && (t || (t = !0, e.WritePropertyStart("choiceThreads"), e.WriteObjectStart()), e.WritePropertyStart(n.originalThreadIndex), n.threadAtGeneration.WriteJson(e), e.WritePropertyEnd());
		}
		t && (e.WriteObjectEnd(), e.WritePropertyEnd()), e.WriteProperty("currentChoices", ((e) => {
			e.WriteArrayStart();
			for (let t of this.currentChoices) m7.WriteChoice(e, t);
			e.WriteArrayEnd();
		})), e.WriteObjectEnd();
	}
	LoadFlowChoiceThreads(e, t) {
		for (let n of this.currentChoices) {
			let r = this.callStack.ThreadWithIndex(n.originalThreadIndex);
			if (r !== null) n.threadAtGeneration = r.Copy();
			else {
				let r = e[`${n.originalThreadIndex}`];
				n.threadAtGeneration = new h7.Thread(r, t);
			}
		}
	}
}, r9 = class e {
	ToJson() {
		let e = new t9.Writer();
		return this.WriteJson(e), e.toString();
	}
	toJson() {
		let e = arguments.length > 0 && arguments[0] !== void 0 && arguments[0];
		return this.ToJson(e);
	}
	LoadJson(e) {
		let t = t9.TextToDictionary(e);
		this.LoadJsonObj(t), this.onDidLoadState !== null && this.onDidLoadState();
	}
	VisitCountAtPathString(e) {
		let t;
		if (this._patch !== null) {
			let n = this.story.ContentAtPath(new B(e)).container;
			if (n === null) throw Error("Content at path not found: " + e);
			if ((t = this._patch.TryGetVisitCount(n, 0)).exists) return t.result;
		}
		return (t = m5(this._visitCounts, e, null)).exists ? t.result : 0;
	}
	VisitCountForContainer(e) {
		if (e === null) return G("container");
		if (!e.visitsShouldBeCounted) return this.story.Error("Read count for target (" + e.name + " - on " + e.debugMetadata + ") unknown. The story may need to be compiled with countAllVisits flag (-c)."), 0;
		if (this._patch !== null) {
			let t = this._patch.TryGetVisitCount(e, 0);
			if (t.exists) return t.result;
		}
		let t = e.path.toString(), n = m5(this._visitCounts, t, null);
		return n.exists ? n.result : 0;
	}
	IncrementVisitCountForContainer(e) {
		if (this._patch !== null) {
			let t = this.VisitCountForContainer(e);
			t++, this._patch.SetVisitCount(e, t);
			return;
		}
		let t = e.path.toString(), n = m5(this._visitCounts, t, null);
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
		let t = e.path.toString(), n = m5(this._turnIndices, t, 0);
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
		return e.isNull ? null : e.path === null ? G("pointer.path") : e.path.toString();
	}
	get previousPathString() {
		let e = this.previousPointer;
		return e.isNull ? null : e.path === null ? G("previousPointer.path") : e.path.toString();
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
			let e = new d5(), t = !1;
			for (let n of this.outputStream) {
				let r = U(n, Y);
				if (t || r === null) {
					let e = U(n, Z);
					e !== null && (e.commandType == Z.CommandType.BeginTag ? t = !0 : e.commandType == Z.CommandType.EndTag && (t = !1));
				} else e.Append(r.value);
			}
			this._currentText = this.CleanOutputWhitespace(e.toString()), this._outputStreamTextDirty = !1;
		}
		return this._currentText;
	}
	CleanOutputWhitespace(e) {
		let t = new d5(), n = -1, r = 0;
		for (let i = 0; i < e.length; i++) {
			let a = e.charAt(i), o = a == " " || a == "	";
			o && n == -1 && (n = i), o || (a != "\n" && n > 0 && n != r && t.Append(" "), n = -1), a == "\n" && (r = i + 1), o || t.Append(a);
		}
		return t.toString();
	}
	get currentTags() {
		if (this._outputStreamTagsDirty) {
			this._currentTags = [];
			let e = !1, t = new d5();
			for (let n of this.outputStream) {
				let r = U(n, Z);
				if (r != null) {
					if (r.commandType == Z.CommandType.BeginTag) {
						if (e && t.Length > 0) {
							let e = this.CleanOutputWhitespace(t.toString());
							this._currentTags.push(e), t.Clear();
						}
						e = !0;
					} else if (r.commandType == Z.CommandType.EndTag) {
						if (t.Length > 0) {
							let e = this.CleanOutputWhitespace(t.toString());
							this._currentTags.push(e), t.Clear();
						}
						e = !1;
					}
				} else if (e) {
					let e = U(n, Y);
					e !== null && t.Append(e.value);
				} else {
					let e = U(n, u7);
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
		this.kInkSaveStateVersion = 10, this.kMinCompatibleLoadVersion = 8, this.onDidLoadState = null, this._currentErrors = null, this._currentWarnings = null, this.divertedPointer = Q.Null, this._currentTurnIndex = 0, this.storySeed = 0, this.previousRandom = 0, this.didSafeExit = !1, this._currentText = null, this._currentTags = null, this._outputStreamTextDirty = !0, this._outputStreamTagsDirty = !0, this._patch = null, this._aliveFlowNames = null, this._namedFlows = null, this.kDefaultFlowName = "DEFAULT_FLOW", this._aliveFlowNamesDirty = !0, this.story = e, this._currentFlow = new n9(this.kDefaultFlowName, e), this.OutputStreamDirty(), this._aliveFlowNamesDirty = !0, this._evaluationStack = [], this._variablesState = new g7(this.callStack, e.listDefinitions), this._visitCounts = /* @__PURE__ */ new Map(), this._turnIndices = /* @__PURE__ */ new Map(), this.currentTurnIndex = -1;
		let t = (/* @__PURE__ */ new Date()).getTime();
		this.storySeed = new _7(t).next() % 100, this.previousRandom = 0, this.GoToStart();
	}
	GoToStart() {
		this.callStack.currentElement.currentPointer = Q.StartOf(this.story.mainContentContainer);
	}
	SwitchFlow_Internal(e) {
		if (e === null) throw Error("Must pass a non-null string to Story.SwitchFlow");
		if (this._namedFlows === null && (this._namedFlows = /* @__PURE__ */ new Map(), this._namedFlows.set(this.kDefaultFlowName, this._currentFlow)), e === this._currentFlow.name) return;
		let t, n = m5(this._namedFlows, e, null);
		n.exists ? t = n.result : (t = new n9(e, this.story), this._namedFlows.set(e, t), this._aliveFlowNamesDirty = !0), this._currentFlow = t, this.variablesState.callStack = this._currentFlow.callStack, this.OutputStreamDirty();
	}
	SwitchToDefaultFlow_Internal() {
		this._namedFlows !== null && this.SwitchFlow_Internal(this.kDefaultFlowName);
	}
	RemoveFlow_Internal(e) {
		if (e === null) throw Error("Must pass a non-null string to Story.DestroyFlow");
		if (e === this.kDefaultFlowName) throw Error("Cannot destroy default flow");
		if (this._currentFlow.name === e && this.SwitchToDefaultFlow_Internal(), this._namedFlows === null) return G("this._namedFlows");
		this._namedFlows.delete(e), this._aliveFlowNamesDirty = !0;
	}
	CopyAndStartPatching(t) {
		let n = new e(this.story);
		if (n._patch = new e9(this._patch), n._currentFlow.name = this._currentFlow.name, n._currentFlow.callStack = new h7(this._currentFlow.callStack), n._currentFlow.outputStream.push(...this._currentFlow.outputStream), n.OutputStreamDirty(), t) for (let e of this._currentFlow.currentChoices) n._currentFlow.currentChoices.push(e.Clone());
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
		if (e.WriteObjectEnd(), e.WritePropertyEnd(), e.WriteProperty("currentFlowName", this._currentFlow.name), e.WriteProperty("variablesState", ((e) => this.variablesState.WriteJson(e))), e.WriteProperty("evalStack", ((e) => m7.WriteListRuntimeObjs(e, this.evaluationStack))), !this.divertedPointer.isNull) {
			if (this.divertedPointer.path === null) return G("divertedPointer");
			e.WriteProperty("currentDivertTarget", this.divertedPointer.path.componentsString);
		}
		e.WriteProperty("visitCounts", ((e) => m7.WriteIntDictionary(e, this._visitCounts))), e.WriteProperty("turnIndices", ((e) => m7.WriteIntDictionary(e, this._turnIndices))), e.WriteIntProperty("turnIdx", this.currentTurnIndex), e.WriteIntProperty("storySeed", this.storySeed), e.WriteIntProperty("previousRandom", this.previousRandom), e.WriteIntProperty("inkSaveVersion", this.kInkSaveStateVersion), e.WriteIntProperty("inkFormatVersion", a9.inkVersionCurrent), e.WriteObjectEnd();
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
				let n = t, i = r, a = new n9(n, this.story, i);
				if (Object.keys(e).length === 1) this._currentFlow = new n9(n, this.story, i);
				else {
					if (this._namedFlows === null) return G("this._namedFlows");
					this._namedFlows.set(n, a);
				}
			}
			if (this._namedFlows != null && this._namedFlows.size > 1) {
				let e = t.currentFlowName;
				this._currentFlow = this._namedFlows.get(e);
			}
		} else {
			this._namedFlows = null, this._currentFlow.name = this.kDefaultFlowName, this._currentFlow.callStack.SetJsonToken(t.callstackThreads, this.story), this._currentFlow.outputStream = m7.JArrayToRuntimeObjList(t.outputStream), this._currentFlow.currentChoices = m7.JArrayToRuntimeObjList(t.currentChoices);
			let e = t.choiceThreads;
			this._currentFlow.LoadFlowChoiceThreads(e, this.story);
		}
		this.OutputStreamDirty(), this._aliveFlowNamesDirty = !0, this.variablesState.SetJsonToken(t.variablesState), this.variablesState.callStack = this._currentFlow.callStack, this._evaluationStack = m7.JArrayToRuntimeObjList(t.evalStack);
		let i = t.currentDivertTarget;
		if (i != null) {
			let e = new B(i.toString());
			this.divertedPointer = this.story.PointerAtPath(e);
		}
		this._visitCounts = m7.JObjectToIntDictionary(t.visitCounts), this._turnIndices = m7.JObjectToIntDictionary(t.turnIndices), this.currentTurnIndex = parseInt(t.turnIdx), this.storySeed = parseInt(t.storySeed), this.previousRandom = parseInt(t.previousRandom);
	}
	ResetErrors() {
		this._currentErrors = null, this._currentWarnings = null;
	}
	ResetOutput() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		this.outputStream.length = 0, e !== null && this.outputStream.push(...e), this.OutputStreamDirty();
	}
	PushToOutputStream(e) {
		let t = U(e, Y);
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
		if (t === null) return G("single.value");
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
				let e = new Y(t.substring(0, n));
				o.push(e);
			}
			o.push(new Y("\n")), s = r + 1;
		}
		if (i != -1 && (c = a), c > s) {
			let e = t.substring(s, c);
			o.push(new Y(e));
		}
		if (i != -1 && a > r && (o.push(new Y("\n")), i < t.length - 1)) {
			let e = t.length - i - 1, n = new Y(t.substring(i + 1, i + 1 + e));
			o.push(n);
		}
		return o;
	}
	PushToOutputStreamIndividual(e) {
		let t = U(e, i7), n = U(e, Y), r = !0;
		if (t) this.TrimNewlinesFromOutputStream(), r = !0;
		else if (n) {
			let e = -1, t = this.callStack.currentElement;
			t.type == H.Function && (e = t.functionStartInOutputStream);
			let i = -1;
			for (let t = this.outputStream.length - 1; t >= 0; t--) {
				let n = this.outputStream[t], r = n instanceof Z ? n : null;
				if ((n instanceof i7 ? n : null) != null) {
					i = t;
					break;
				}
				if (r != null && r.commandType == Z.CommandType.BeginString) {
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
						if (n.type != H.Function) break;
						n.functionStartInOutputStream = -1;
					}
				}
			} else n.isNewline && (!this.outputStreamEndsInNewline && this.outputStreamContainsContent || (r = !1));
		}
		if (r) {
			if (e === null) return G("obj");
			this.outputStream.push(e), this.OutputStreamDirty();
		}
	}
	TrimNewlinesFromOutputStream() {
		let e = -1, t = this.outputStream.length - 1;
		for (; t >= 0;) {
			let n = this.outputStream[t], r = U(n, Z), i = U(n, Y);
			if (r != null || i != null && i.isNonWhitespace) break;
			i != null && i.isNewline && (e = t), t--;
		}
		if (e >= 0) for (t = e; t < this.outputStream.length;) U(this.outputStream[t], Y) ? this.outputStream.splice(t, 1) : t++;
		this.OutputStreamDirty();
	}
	RemoveExistingGlue() {
		for (let e = this.outputStream.length - 1; e >= 0; e--) {
			let t = this.outputStream[e];
			if (t instanceof i7) this.outputStream.splice(e, 1);
			else if (t instanceof Z) break;
		}
		this.OutputStreamDirty();
	}
	get outputStreamEndsInNewline() {
		if (this.outputStream.length > 0) for (let e = this.outputStream.length - 1; e >= 0 && !(this.outputStream[e] instanceof Z); e--) {
			let t = this.outputStream[e];
			if (t instanceof Y) {
				if (t.isNewline) return !0;
				if (t.isNonWhitespace) break;
			}
		}
		return !1;
	}
	get outputStreamContainsContent() {
		for (let e of this.outputStream) if (e instanceof Y) return !0;
		return !1;
	}
	get inStringEvaluation() {
		for (let e = this.outputStream.length - 1; e >= 0; e--) {
			let t = U(this.outputStream[e], Z);
			if (t instanceof Z && t.commandType == Z.CommandType.BeginString) return !0;
		}
		return !1;
	}
	PushEvaluationStack(e) {
		let t = U(e, n7);
		if (t) {
			let e = t.value;
			if (e === null) return G("rawList");
			if (e.originNames != null) {
				e.origins ||= [], e.origins.length = 0;
				for (let t of e.originNames) {
					if (this.story.listDefinitions === null) return G("StoryState.story.listDefinitions");
					let n = this.story.listDefinitions.TryListGetDefinition(t, null);
					if (n.result === null) return G("StoryState def.result");
					e.origins.indexOf(n.result) < 0 && e.origins.push(n.result);
				}
			}
		}
		if (e === null) return G("obj");
		this.evaluationStack.push(e);
	}
	PopEvaluationStack(e) {
		if (e === void 0) return o5(this.evaluationStack.pop());
		if (e > this.evaluationStack.length) throw Error("trying to pop too many objects");
		return o5(this.evaluationStack.splice(this.evaluationStack.length - e, e));
	}
	PeekEvaluationStack() {
		return this.evaluationStack[this.evaluationStack.length - 1];
	}
	ForceEnd() {
		this.callStack.Reset(), this._currentFlow.currentChoices.length = 0, this.currentPointer = Q.Null, this.previousPointer = Q.Null, this.didSafeExit = !0;
	}
	TrimWhitespaceFromFunctionEnd() {
		r5.Assert(this.callStack.currentElement.type == H.Function);
		let e = this.callStack.currentElement.functionStartInOutputStream;
		e == -1 && (e = 0);
		for (let t = this.outputStream.length - 1; t >= e; t--) {
			let e = this.outputStream[t], n = U(e, Y), r = U(e, Z);
			if (n != null) {
				if (r || !n.isNewline && !n.isInlineWhitespace) break;
				this.outputStream.splice(t, 1), this.OutputStreamDirty();
			}
		}
	}
	PopCallStack() {
		let e = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : null;
		this.callStack.currentElement.type == H.Function && this.TrimWhitespaceFromFunctionEnd(), this.callStack.Pop(e);
	}
	SetChosenPath(e, t) {
		this._currentFlow.currentChoices.length = 0;
		let n = this.story.PointerAtPath(e);
		n.isNull || n.index != -1 || (n.index = 0), this.currentPointer = n, t && this.currentTurnIndex++;
	}
	StartFunctionEvaluationFromGame(e, t) {
		this.callStack.Push(H.FunctionEvaluationFromGame, this.evaluationStack.length), this.callStack.currentElement.currentPointer = Q.StartOf(e), this.PassArgumentsToEvaluationStack(t);
	}
	PassArgumentsToEvaluationStack(e) {
		if (e !== null) for (let t = 0; t < e.length; t++) {
			if (!(typeof e[t] == "number" || typeof e[t] == "string" || typeof e[t] == "boolean" || e[t] instanceof f5)) throw Error("ink arguments when calling EvaluateFunction / ChoosePathStringWithParameters must benumber, string, bool or InkList. Argument was " + (o5(e[t]) === null ? "null" : e[t].constructor.name));
			this.PushEvaluationStack(q.Create(e[t]));
		}
	}
	TryExitFunctionEvaluationFromGame() {
		return this.callStack.currentElement.type == H.FunctionEvaluationFromGame && (this.currentPointer = Q.Null, this.didSafeExit = !0, !0);
	}
	CompleteFunctionEvaluationFromGame() {
		if (this.callStack.currentElement.type != H.FunctionEvaluationFromGame) throw Error("Expected external function evaluation to be complete. Stack trace: " + this.callStack.callStackTrace);
		let e = this.callStack.currentElement.evaluationStackHeightWhenPushed, t = null;
		for (; this.evaluationStack.length > e;) {
			let e = this.PopEvaluationStack();
			t === null && (t = e);
		}
		if (this.PopCallStack(H.FunctionEvaluationFromGame), t) {
			if (t instanceof l7) return null;
			let e = W(t, q);
			return e.valueType == V.DivertTarget ? "-> " + e.valueObject.toString() : e.valueObject;
		}
		return null;
	}
	AddError(e, t) {
		t ? (this._currentWarnings ??= [], this._currentWarnings.push(e)) : (this._currentErrors ??= [], this._currentErrors.push(e));
	}
	OutputStreamDirty() {
		this._outputStreamTextDirty = !0, this._outputStreamTagsDirty = !0;
	}
}, i9 = class {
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
})(i5 ||= {}), Number.isInteger || (Number.isInteger = function(e) {
	return typeof e == "number" && isFinite(e) && e > -0x20000000000000 && e < 0x20000000000000 && Math.floor(e) === e;
});
var a9 = class e extends u5 {
	get currentChoices() {
		let e = [];
		if (this._state === null) return G("this._state");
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
		if (arguments[0] instanceof X) t = arguments[0], arguments[1] !== void 0 && (n = arguments[1]), this._mainContentContainer = t;
		else if (typeof arguments[0] == "string") {
			let e = arguments[0];
			r = t9.TextToDictionary(e);
		} else r = arguments[0];
		if (n != null && (this._listDefinitions = new p7(n)), this._externals = /* @__PURE__ */ new Map(), r !== null) {
			let t = r, n = t.inkVersion;
			if (n == null) throw Error("ink version number not found. Are you sure it's a valid .ink.json file?");
			let i = parseInt(n);
			if (i > e.inkVersionCurrent) throw Error("Version of ink used to build story was newer than the current version of the engine");
			if (i < this.inkVersionMinimumCompatible) throw Error("Version of ink used to build story is too old to be loaded by this version of the engine");
			i != e.inkVersionCurrent && console.warn(`WARNING: Version of ink ${e.inkVersionCurrent} used to build story doesn't match current version of engine (${i}). Non-critical, but recommend synchronising.`);
			let a, o = t.root;
			if (o == null) throw Error("Root node for ink not found. Are you sure it's a valid .ink.json file?");
			(a = t.listDefs) && (this._listDefinitions = m7.JTokenToListDefinitions(a)), this._mainContentContainer = W(m7.JTokenToRuntimeObject(o), X), this.ResetState();
		}
	}
	ToJson(t) {
		let n = !1;
		if ((t ||= (n = !0, new t9.Writer())).WriteObjectStart(), t.WriteIntProperty("inkVersion", e.inkVersionCurrent), t.WriteProperty("root", ((e) => m7.WriteRuntimeContainer(e, this._mainContentContainer))), this._listDefinitions != null) {
			t.WritePropertyStart("listDefs"), t.WriteObjectStart();
			for (let e of this._listDefinitions.lists) {
				t.WritePropertyStart(e.name), t.WriteObjectStart();
				for (let [n, r] of e.items) {
					let e = K.fromSerializedKey(n), i = r;
					t.WriteIntProperty(e.itemName, i);
				}
				t.WriteObjectEnd(), t.WritePropertyEnd();
			}
			t.WriteObjectEnd(), t.WritePropertyEnd();
		}
		if (t.WriteObjectEnd(), n) return t.toString();
	}
	ResetState() {
		this.IfAsyncWeCant("ResetState"), this._state = new r9(this), this._state.variablesState.ObserveVariableChange(this.VariableStateDidChangeEvent.bind(this)), this.ResetGlobals();
	}
	ResetErrors() {
		if (this._state === null) return G("this._state");
		this._state.ResetErrors();
	}
	ResetCallstack() {
		if (this.IfAsyncWeCant("ResetCallstack"), this._state === null) return G("this._state");
		this._state.ForceEnd();
	}
	ResetGlobals() {
		if (this._mainContentContainer.namedContent.get("global decl")) {
			let e = this.state.currentPointer.copy();
			this.ChoosePath(new B("global decl"), !1), this.ContinueInternal(), this.state.currentPointer = e;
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
		let n = new i9();
		n.Start();
		let r = !1;
		this._sawLookaheadUnsafeFunctionAfterNewline = !1;
		do {
			try {
				r = this.ContinueSingleStep();
			} catch (e) {
				if (!(e instanceof p5)) throw e;
				this.AddError(e.message, void 0, e.useEndLineNumber);
				break;
			}
			if (r || this._asyncContinueActive && n.ElapsedMilliseconds > e) break;
		} while (this.canContinue);
		n.Stop();
		let i = null;
		if (!r && this.canContinue || (this._stateSnapshotAtLastNewline !== null && this.RestoreStateSnapshot(), this.canContinue || (this.state.callStack.canPopThread && this.AddError("Thread available to pop, threads should always be flat by the end of evaluation?"), this.state.generatedChoices.length != 0 || this.state.didSafeExit || this._temporaryEvaluationContainer != null || (this.state.callStack.CanPop(H.Tunnel) ? this.AddError("unexpectedly reached end of content. Do you need a '->->' to return from a tunnel?") : this.state.callStack.CanPop(H.Function) ? this.AddError("unexpectedly reached end of content. Do you need a '~ return'?") : this.state.callStack.canPop ? this.AddError("unexpectedly reached end of content for unknown reason. Please debug compiler!") : this.AddError("ran out of content. Do you need a '-> DONE' or '-> END'?"))), this.state.didSafeExit = !1, this._sawLookaheadUnsafeFunctionAfterNewline = !1, this._recursiveContinueCount == 1 && (i = this._state.variablesState.CompleteVariableObservation()), this._asyncContinueActive = !1, this.onDidContinue !== null && this.onDidContinue()), this._recursiveContinueCount--, this._profiler != null && this._profiler.PostContinue(), this.state.hasError || this.state.hasWarning) {
			if (this.onError === null) {
				let e = new d5();
				throw e.Append("Ink had "), this.state.hasError && (e.Append(`${this.state.currentErrors.length}`), e.Append(this.state.currentErrors.length == 1 ? " error" : " errors"), this.state.hasWarning && e.Append(" and ")), this.state.hasWarning && (e.Append(`${this.state.currentWarnings.length}`), e.Append(this.state.currentWarnings.length == 1 ? " warning" : " warnings"), this.state.hasWarning && e.Append(" and ")), e.Append(". It is strongly suggested that you assign an error handler to story.onError. The first issue was: "), e.Append(this.state.hasError ? this.state.currentErrors[0] : this.state.currentWarnings[0]), new p5(e.toString());
			}
			if (this.state.hasError) for (let e of this.state.currentErrors) this.onError(e, i5.Error);
			if (this.state.hasWarning) for (let e of this.state.currentWarnings) this.onError(e, i5.Warning);
			this.ResetErrors();
		}
		i != null && Object.keys(i).length > 0 && this._state.variablesState.NotifyObservers(i);
	}
	ContinueSingleStep() {
		if (this._profiler != null && this._profiler.PreStep(), this.Step(), this._profiler != null && this._profiler.PostStep(), this.canContinue || this.state.callStack.elementIsEvaluateFromGame || this.TryFollowDefaultInvisibleChoice(), this._profiler != null && this._profiler.PreSnapshot(), !this.state.inStringEvaluation) {
			if (this._stateSnapshotAtLastNewline !== null) {
				if (this._stateSnapshotAtLastNewline.currentTags === null) return G("this._stateAtLastNewline.currentTags");
				if (this.state.currentTags === null) return G("this.state.currentTags");
				let t = this.CalculateNewlineOutputStateChange(this._stateSnapshotAtLastNewline.currentText, this.state.currentText, this._stateSnapshotAtLastNewline.currentTags.length, this.state.currentTags.length);
				if (t == e.OutputStateChange.ExtendedBeyondNewline || this._sawLookaheadUnsafeFunctionAfterNewline) return this.RestoreStateSnapshot(), !0;
				t == e.OutputStateChange.NewlineRemoved && this.DiscardSnapshot();
			}
			this.state.outputStreamEndsInNewline && (this.canContinue ? this._stateSnapshotAtLastNewline ?? this.StateSnapshot() : this.DiscardSnapshot());
		}
		return this._profiler != null && this._profiler.PostSnapshot(), !1;
	}
	CalculateNewlineOutputStateChange(t, n, r, i) {
		if (t === null) return G("prevText");
		if (n === null) return G("currText");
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
		let e = new d5();
		for (; this.canContinue;) e.Append(this.Continue());
		return e.toString();
	}
	ContentAtPath(e) {
		return this.mainContentContainer.ContentAtPath(e);
	}
	KnotContainerWithName(e) {
		let t = this.mainContentContainer.namedContent.get(e);
		return t instanceof X ? t : null;
	}
	PointerAtPath(e) {
		if (e.length == 0) return Q.Null;
		let t = new Q(), n = e.length, r = null;
		return e.lastComponent === null ? G("path.lastComponent") : (e.lastComponent.isIndex ? (n = e.length - 1, r = this.mainContentContainer.ContentAtPath(e, void 0, n), t.container = r.container, t.index = e.lastComponent.index) : (r = this.mainContentContainer.ContentAtPath(e), t.container = r.container, t.index = -1), r.obj == null || r.obj == this.mainContentContainer && n > 0 ? this.Error("Failed to find content at path '" + e + "', and no approximation of it was possible.") : r.approximate && this.Warning("Failed to find content at path '" + e + "', so it was approximated to: '" + r.obj.path + "'."), t);
	}
	StateSnapshot() {
		this._stateSnapshotAtLastNewline = this._state, this._state = this._state.CopyAndStartPatching(!1);
	}
	RestoreStateSnapshot() {
		this._stateSnapshotAtLastNewline === null && G("_stateSnapshotAtLastNewline"), this._stateSnapshotAtLastNewline.RestoreAfterPatch(), this._state = this._stateSnapshotAtLastNewline, this._stateSnapshotAtLastNewline = null, this._asyncSaving || this._state.ApplyAnyPatch();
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
		let n = U(t.Resolve(), X);
		for (; n && (this.VisitContainer(n, !0), n.content.length != 0);) t = Q.StartOf(n), n = U(t.Resolve(), X);
		this.state.currentPointer = t.copy(), this._profiler != null && this._profiler.Step(this.state.callStack);
		let r = t.Resolve(), i = this.PerformLogicAndFlowControl(r);
		if (this.state.currentPointer.isNull) return;
		i && (e = !1);
		let a = U(r, o7);
		if (a) {
			let t = this.ProcessChoice(a);
			t && this.state.generatedChoices.push(t), r = null, e = !1;
		}
		if (r instanceof X && (e = !1), e) {
			let e = U(r, t7);
			if (e && e.contextIndex == -1) {
				let t = this.state.callStack.ContextForVariableNamed(e.variableName);
				r = new t7(e.variableName, t);
			}
			this.state.inExpressionEvaluation ? this.state.PushEvaluationStack(r) : this.state.PushToOutputStream(r);
		}
		this.NextContent();
		let o = U(r, Z);
		o && o.commandType == Z.CommandType.StartThread && this.state.callStack.PushThread();
	}
	VisitContainer(e, t) {
		e.countingAtStartOnly && !t || (e.visitsShouldBeCounted && this.state.IncrementVisitCountForContainer(e), e.turnIndexShouldBeCounted && this.state.RecordTurnIndexVisitToContainer(e));
	}
	VisitChangedContainersDueToDivert() {
		let e = this.state.previousPointer.copy(), t = this.state.currentPointer.copy();
		if (t.isNull || t.index == -1) return;
		if (this._prevContainers.length = 0, !e.isNull) {
			let t = U(e.Resolve(), X) || U(e.container, X);
			for (; t;) this._prevContainers.push(t), t = U(t.parent, X);
		}
		let n = t.Resolve();
		if (n == null) return;
		let r = U(n.parent, X), i = !0;
		for (; r && (this._prevContainers.indexOf(r) < 0 || r.countingAtStartOnly);) {
			let e = r.content.length > 0 && n == r.content[0] && i;
			e || (i = !1), this.VisitContainer(r, e), n = r, r = U(r.parent, X);
		}
	}
	PopChoiceStringAndTags(e) {
		let t = W(this.state.PopEvaluationStack(), Y);
		for (; this.state.evaluationStack.length > 0 && U(this.state.PeekEvaluationStack(), u7) != null;) {
			let t = U(this.state.PopEvaluationStack(), u7);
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
		let a = new d7();
		return a.targetPath = e.pathOnChoice, a.sourcePath = e.path.toString(), a.isInvisibleDefault = e.isInvisibleDefault, a.threadAtGeneration = this.state.callStack.ForkThread(), a.tags = i.reverse(), a.text = (n + r).replace(/^[ \t]+|[ \t]+$/g, ""), a;
	}
	IsTruthy(e) {
		if (e instanceof q) {
			let t = e;
			if (t instanceof e7) {
				let e = t;
				return this.Error("Shouldn't use a divert target (to " + e.targetPath + ") as a conditional value. Did you intend a function call 'likeThis()' or a read count check 'likeThis'? (no arrows)"), !1;
			}
			return t.isTruthy;
		}
		return !1;
	}
	PerformLogicAndFlowControl(e) {
		if (e == null) return !1;
		if (e instanceof a7) {
			let t = e;
			if (t.isConditional) {
				let e = this.state.PopEvaluationStack();
				if (!this.IsTruthy(e)) return !0;
			}
			if (t.hasVariableTarget) {
				let e = t.variableDivertName, n = this.state.variablesState.GetVariableWithName(e);
				if (n == null) this.Error("Tried to divert using a target from a variable that could not be found (" + e + ")");
				else if (!(n instanceof e7)) {
					let t = U(n, J), r = "Tried to divert to a target from a variable, but the variable (" + e + ") didn't contain a divert target, it ";
					t instanceof J && t.value == 0 ? r += "was empty/null (the value 0)." : r += "contained '" + n + "'.", this.Error(r);
				}
				let r = W(n, e7);
				this.state.divertedPointer = this.PointerAtPath(r.targetPath);
			} else {
				if (t.isExternal) return this.CallExternalFunction(t.targetPathString, t.externalArgs), !0;
				this.state.divertedPointer = t.targetPointer.copy();
			}
			return t.pushesToStack && this.state.callStack.Push(t.stackPushType, void 0, this.state.outputStream.length), this.state.divertedPointer.isNull && !t.isExternal && (t && t.debugMetadata && t.debugMetadata.sourceName != null ? this.Error("Divert target doesn't exist: " + t.debugMetadata.sourceName) : this.Error("Divert resolution failed: " + t)), !0;
		}
		if (e instanceof Z) {
			let t = e;
			switch (t.commandType) {
				case Z.CommandType.EvalStart:
					this.Assert(!1 === this.state.inExpressionEvaluation, "Already in expression evaluation?"), this.state.inExpressionEvaluation = !0;
					break;
				case Z.CommandType.EvalEnd:
					this.Assert(!0 === this.state.inExpressionEvaluation, "Not in expression evaluation mode"), this.state.inExpressionEvaluation = !1;
					break;
				case Z.CommandType.EvalOutput:
					if (this.state.evaluationStack.length > 0) {
						let e = this.state.PopEvaluationStack();
						if (!(e instanceof l7)) {
							let t = new Y(e.toString());
							this.state.PushToOutputStream(t);
						}
					}
					break;
				case Z.CommandType.NoOp: break;
				case Z.CommandType.Duplicate:
					this.state.PushEvaluationStack(this.state.PeekEvaluationStack());
					break;
				case Z.CommandType.PopEvaluatedValue:
					this.state.PopEvaluationStack();
					break;
				case Z.CommandType.PopFunction:
				case Z.CommandType.PopTunnel:
					let e = t.commandType == Z.CommandType.PopFunction ? H.Function : H.Tunnel, n = null;
					if (e == H.Tunnel) {
						let e = this.state.PopEvaluationStack();
						(n = U(e, e7)) === null && this.Assert(e instanceof l7, "Expected void if ->-> doesn't override target");
					}
					if (this.state.TryExitFunctionEvaluationFromGame()) break;
					if (this.state.callStack.currentElement.type == e && this.state.callStack.canPop) this.state.PopCallStack(), n && (this.state.divertedPointer = this.PointerAtPath(n.targetPath));
					else {
						let t = /* @__PURE__ */ new Map();
						t.set(H.Function, "function return statement (~ return)"), t.set(H.Tunnel, "tunnel onwards statement (->->)");
						let n = t.get(this.state.callStack.currentElement.type);
						this.state.callStack.canPop || (n = "end of flow (-> END or choice)");
						let r = "Found " + t.get(e) + ", when expected " + n;
						this.Error(r);
					}
					break;
				case Z.CommandType.BeginString:
					this.state.PushToOutputStream(t), this.Assert(!0 === this.state.inExpressionEvaluation, "Expected to be in an expression when evaluating a string"), this.state.inExpressionEvaluation = !1;
					break;
				case Z.CommandType.BeginTag:
					this.state.PushToOutputStream(t);
					break;
				case Z.CommandType.EndTag:
					if (this.state.inStringEvaluation) {
						let e = [], t = 0;
						for (let n = this.state.outputStream.length - 1; n >= 0; --n) {
							let r = this.state.outputStream[n];
							t++;
							let i = U(r, Z);
							if (i != null) {
								if (i.commandType == Z.CommandType.BeginTag) break;
								this.Error("Unexpected ControlCommand while extracting tag from choice");
								break;
							}
							r instanceof Y && e.push(r);
						}
						this.state.PopFromOutputStream(t);
						let n = new d5();
						for (let t of e.reverse()) n.Append(t.toString());
						let r = new u7(this.state.CleanOutputWhitespace(n.toString()));
						this.state.PushEvaluationStack(r);
					} else this.state.PushToOutputStream(t);
					break;
				case Z.CommandType.EndString: {
					let e = [], t = [], n = 0;
					for (let r = this.state.outputStream.length - 1; r >= 0; --r) {
						let i = this.state.outputStream[r];
						n++;
						let a = U(i, Z);
						if (a && a.commandType == Z.CommandType.BeginString) break;
						i instanceof u7 && t.push(i), i instanceof Y && e.push(i);
					}
					this.state.PopFromOutputStream(n);
					for (let e of t) this.state.PushToOutputStream(e);
					e = e.reverse();
					let r = new d5();
					for (let t of e) r.Append(t.toString());
					this.state.inExpressionEvaluation = !0, this.state.PushEvaluationStack(new Y(r.toString()));
					break;
				}
				case Z.CommandType.ChoiceCount:
					let r = this.state.generatedChoices.length;
					this.state.PushEvaluationStack(new J(r));
					break;
				case Z.CommandType.Turns:
					this.state.PushEvaluationStack(new J(this.state.currentTurnIndex + 1));
					break;
				case Z.CommandType.TurnsSince:
				case Z.CommandType.ReadCount:
					let i = this.state.PopEvaluationStack();
					if (!(i instanceof e7)) {
						let e = "";
						i instanceof J && (e = ". Did you accidentally pass a read count ('knot_name') instead of a target ('-> knot_name')?"), this.Error("TURNS_SINCE / READ_COUNT expected a divert target (knot, stitch, label name), but saw " + i + e);
						break;
					}
					let a, o = W(i, e7), s = U(this.ContentAtPath(o.targetPath).correctObj, X);
					s == null ? (a = t.commandType == Z.CommandType.TurnsSince ? -1 : 0, this.Warning("Failed to find container for " + t.toString() + " lookup at " + o.targetPath.toString())) : a = t.commandType == Z.CommandType.TurnsSince ? this.state.TurnsSinceForContainer(s) : this.state.VisitCountForContainer(s), this.state.PushEvaluationStack(new J(a));
					break;
				case Z.CommandType.Random: {
					let e = U(this.state.PopEvaluationStack(), J), t = U(this.state.PopEvaluationStack(), J);
					if (t == null || t instanceof J == 0) return this.Error("Invalid value for minimum parameter of RANDOM(min, max)");
					if (e == null || e instanceof J == 0) return this.Error("Invalid value for maximum parameter of RANDOM(min, max)");
					if (e.value === null) return G("maxInt.value");
					if (t.value === null) return G("minInt.value");
					let n = e.value - t.value + 1;
					(!isFinite(n) || n > 2 ** 53 - 1) && (n = 2 ** 53 - 1, this.Error("RANDOM was called with a range that exceeds the size that ink numbers can use.")), n <= 0 && this.Error("RANDOM was called with minimum as " + t.value + " and maximum as " + e.value + ". The maximum must be larger");
					let r = new _7(this.state.storySeed + this.state.previousRandom).next(), i = r % n + t.value;
					this.state.PushEvaluationStack(new J(i)), this.state.previousRandom = r;
					break;
				}
				case Z.CommandType.SeedRandom:
					let c = U(this.state.PopEvaluationStack(), J);
					if (c == null || c instanceof J == 0) return this.Error("Invalid value passed to SEED_RANDOM");
					if (c.value === null) return G("minInt.value");
					this.state.storySeed = c.value, this.state.previousRandom = 0, this.state.PushEvaluationStack(new l7());
					break;
				case Z.CommandType.VisitIndex:
					let l = this.state.VisitCountForContainer(this.state.currentPointer.container) - 1;
					this.state.PushEvaluationStack(new J(l));
					break;
				case Z.CommandType.SequenceShuffleIndex:
					let u = this.NextSequenceShuffleIndex();
					this.state.PushEvaluationStack(new J(u));
					break;
				case Z.CommandType.StartThread: break;
				case Z.CommandType.Done:
					this.state.callStack.canPopThread ? this.state.callStack.PopThread() : (this.state.didSafeExit = !0, this.state.currentPointer = Q.Null);
					break;
				case Z.CommandType.End:
					this.state.ForceEnd();
					break;
				case Z.CommandType.ListFromInt:
					let d = U(this.state.PopEvaluationStack(), J), f = W(this.state.PopEvaluationStack(), Y);
					if (d === null) throw new p5("Passed non-integer when creating a list element from a numerical value.");
					let p = null;
					if (this.listDefinitions === null) return G("this.listDefinitions");
					let m = this.listDefinitions.TryListGetDefinition(f.value, null);
					if (!m.exists) throw new p5("Failed to find LIST called " + f.value);
					{
						if (d.value === null) return G("minInt.value");
						let e = m.result.TryGetItemWithValue(d.value, K.Null);
						e.exists && (p = new n7(e.result, d.value));
					}
					p ??= new n7(), this.state.PushEvaluationStack(p);
					break;
				case Z.CommandType.ListRange:
					let h = U(this.state.PopEvaluationStack(), q), g = U(this.state.PopEvaluationStack(), q), ee = U(this.state.PopEvaluationStack(), n7);
					if (ee === null || g === null || h === null) throw new p5("Expected list, minimum and maximum for LIST_RANGE");
					if (ee.value === null) return G("targetList.value");
					let _ = ee.value.ListWithSubRange(g.valueObject, h.valueObject);
					this.state.PushEvaluationStack(new n7(_));
					break;
				case Z.CommandType.ListRandom: {
					let e = this.state.PopEvaluationStack();
					if (e === null) throw new p5("Expected list for LIST_RANDOM");
					let t = e.value, n = null;
					if (t === null) throw G("list");
					if (t.Count == 0) n = new f5();
					else {
						let e = new _7(this.state.storySeed + this.state.previousRandom).next(), r = e % t.Count, i = t.entries();
						for (let e = 0; e <= r - 1; e++) i.next();
						let a = i.next().value, o = {
							Key: K.fromSerializedKey(a[0]),
							Value: a[1]
						};
						if (o.Key.originName === null) return G("randomItem.Key.originName");
						n = new f5(o.Key.originName, this), n.Add(o.Key, o.Value), this.state.previousRandom = e;
					}
					this.state.PushEvaluationStack(new n7(n));
					break;
				}
				default: this.Error("unhandled ControlCommand: " + t);
			}
			return !0;
		}
		if (e instanceof c7) {
			let t = e, n = this.state.PopEvaluationStack();
			return this.state.variablesState.Assign(t, n), !0;
		}
		if (e instanceof s7) {
			let t = e, n = null;
			if (t.pathForCount != null) {
				let e = t.containerForCount;
				n = new J(this.state.VisitCountForContainer(e));
			} else n = this.state.variablesState.GetVariableWithName(t.name), n ??= (this.Warning("Variable not found: '" + t.name + "'. Using default value of 0 (false). This can happen with temporary variables if the declaration hasn't yet been hit. Globals are always given a default value on load if a value doesn't exist in the save state."), new J(0));
			return this.state.PushEvaluationStack(n), !0;
		}
		if (e instanceof $) {
			let t = e, n = this.state.PopEvaluationStack(t.numberOfParameters), r = t.Call(n);
			return this.state.PushEvaluationStack(r), !0;
		}
		return !1;
	}
	ChoosePathString(e) {
		let t = !(arguments.length > 1 && arguments[1] !== void 0) || arguments[1], n = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : [];
		if (this.IfAsyncWeCant("call ChoosePathString right now"), this.onChoosePathString !== null && this.onChoosePathString(e, n), t) this.ResetCallstack();
		else if (this.state.callStack.currentElement.type == H.Function) {
			let t = "", n = this.state.callStack.currentElement.currentPointer.container;
			throw n != null && (t = "(" + n.path.toString() + ") "), /* @__PURE__ */ Error("Story was running a function " + t + "when you called ChoosePathString(" + e + ") - this is almost certainly not not what you want! Full stack trace: \n" + this.state.callStack.callStackTrace);
		}
		this.state.PassArgumentsToEvaluationStack(n), this.ChoosePath(new B(e));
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
		return this.onMakeChoice !== null && this.onMakeChoice(n), n.threadAtGeneration === null ? G("choiceToChoose.threadAtGeneration") : n.targetPath === null ? G("choiceToChoose.targetPath") : (this.state.callStack.currentThread = n.threadAtGeneration, void this.ChoosePath(n.targetPath));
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
		let a = new d5();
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
		this.state.callStack.Push(H.Tunnel), this._temporaryEvaluationContainer = e, this.state.GoToStart();
		let n = this.state.evaluationStack.length;
		return this.Continue(), this._temporaryEvaluationContainer = null, this.state.callStack.elements.length > t && this.state.PopCallStack(), this.state.evaluationStack.length > n ? this.state.PopEvaluationStack() : null;
	}
	CallExternalFunction(e, t) {
		if (e === null) return G("funcName");
		let n = this._externals.get(e), r = null, i = n !== void 0;
		if (i && !n.lookAheadSafe && this._state.inStringEvaluation && this.Error("External function " + e + " could not be called because 1) it wasn't marked as lookaheadSafe when BindExternalFunction was called and 2) the story is in the middle of string generation, either because choice text is being generated, or because you have ink like \"hello {func()}\". You can work around this by generating the result of your function into a temporary variable before the string or choice gets generated: ~ temp x = " + e + "()"), i && !n.lookAheadSafe && this._stateSnapshotAtLastNewline !== null) return void (this._sawLookaheadUnsafeFunctionAfterNewline = !0);
		if (!i) {
			if (this.allowExternalFunctionFallbacks) return r = this.KnotContainerWithName(e), this.Assert(r !== null, "Trying to call EXTERNAL function '" + e + "' which has not been bound, and fallback ink function could not be found."), this.state.callStack.Push(H.Function, void 0, this.state.outputStream.length), void (this.state.divertedPointer = Q.StartOf(r));
			this.Assert(!1, "Trying to call EXTERNAL function '" + e + "' which has not been bound (and ink fallbacks disabled).");
		}
		let a = [];
		for (let e = 0; e < t; ++e) {
			let e = W(this.state.PopEvaluationStack(), q).valueObject;
			a.push(e);
		}
		a.reverse();
		let o = n.function(a), s = null;
		o == null ? s = new l7() : (s = q.Create(o), this.Assert(s !== null, "Could not create ink value from returned object of type " + typeof o)), this.state.PushEvaluationStack(s);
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
		if (arguments[0] instanceof X && (e = arguments[0]), arguments[0] instanceof u5 && (t = arguments[0]), e === null && t === null) {
			if (this.ValidateExternalBindings(this._mainContentContainer, n), this._hasValidatedExternals = !0, n.size == 0) this._hasValidatedExternals = !0;
			else {
				let e = "Error: Missing function binding for external";
				e += n.size > 1 ? "s" : "", e += ": '", e += Array.from(n).join("', '"), e += "' ", e += this.allowExternalFunctionFallbacks ? ", and no fallback ink function found." : " (ink fallbacks disabled)", this.Error(e);
			}
		} else if (e != null) {
			for (let t of e.content) t != null && t.hasValidName || this.ValidateExternalBindings(t, n);
			for (let [, t] of e.namedContent) this.ValidateExternalBindings(U(t, u5), n);
		} else if (t != null) {
			let e = U(t, a7);
			if (e && e.isExternal) {
				let t = e.targetPathString;
				if (t === null) return G("name");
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
			if (!(t instanceof q)) throw Error("Tried to get the value of a variable that isn't a standard type");
			let r = W(t, q);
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
		let t = new B(e), n = this.ContentAtPath(t).container;
		if (n === null) return G("flowContainer");
		for (;;) {
			let e = n.content[0];
			if (!(e instanceof X)) break;
			n = e;
		}
		let r = !1, i = null;
		for (let e of n.content) {
			let t = U(e, Z);
			if (t != null) t.commandType == Z.CommandType.BeginTag ? r = !0 : t.commandType == Z.CommandType.EndTag && (r = !1);
			else {
				if (!r) break;
				{
					let t = U(e, Y);
					t === null ? this.Error("Tag contained non-text content. Only plain text is allowed when using globalTags or TagsAtContentPath. If you want to evaluate dynamic content, you need to use story.Continue().") : (i === null && (i = []), t.value !== null && i.push(t.value));
				}
			}
		}
		return i;
	}
	BuildStringOfHierarchy() {
		let e = new d5();
		return this.mainContentContainer.BuildStringOfHierarchy(e, 0, this.state.currentPointer.Resolve()), e.toString();
	}
	BuildStringOfContainer(e) {
		let t = new d5();
		return e.BuildStringOfHierarchy(t, 0, this.state.currentPointer.Resolve()), t.toString();
	}
	NextContent() {
		if (this.state.previousPointer = this.state.currentPointer.copy(), !(!this.state.divertedPointer.isNull && (this.state.currentPointer = this.state.divertedPointer.copy(), this.state.divertedPointer = Q.Null, this.VisitChangedContainersDueToDivert(), !this.state.currentPointer.isNull)) && !this.IncrementContentPointer()) {
			let e = !1;
			this.state.callStack.CanPop(H.Function) ? (this.state.PopCallStack(H.Function), this.state.inExpressionEvaluation && this.state.PushEvaluationStack(new l7()), e = !0) : this.state.callStack.canPopThread ? (this.state.callStack.PopThread(), e = !0) : this.state.TryExitFunctionEvaluationFromGame(), e && !this.state.currentPointer.isNull && this.NextContent();
		}
	}
	IncrementContentPointer() {
		let e = !0, t = this.state.callStack.currentElement.currentPointer.copy();
		if (t.index++, t.container === null) return G("pointer.container");
		for (; t.index >= t.container.content.length;) {
			e = !1;
			let n = U(t.container.parent, X);
			if (n instanceof X == 0) break;
			let r = n.content.indexOf(t.container);
			if (r == -1) break;
			if (t = new Q(n, r), t.index++, e = !0, t.container === null) return G("pointer.container");
		}
		return e || (t = Q.Null), this.state.callStack.currentElement.currentPointer = t.copy(), e;
	}
	TryFollowDefaultInvisibleChoice() {
		let e = this._state.currentChoices, t = e.filter(((e) => e.isInvisibleDefault));
		if (t.length == 0 || e.length > t.length) return !1;
		let n = t[0];
		return n.targetPath === null ? G("choice.targetPath") : n.threadAtGeneration === null ? G("choice.threadAtGeneration") : (this.state.callStack.currentThread = n.threadAtGeneration, this._stateSnapshotAtLastNewline !== null && (this.state.callStack.currentThread = this.state.callStack.ForkThread()), this.ChoosePath(n.targetPath, !1), !0);
	}
	NextSequenceShuffleIndex() {
		let e = U(this.state.PopEvaluationStack(), J);
		if (!(e instanceof J)) return this.Error("expected number of elements in sequence for shuffle index"), 0;
		let t = this.state.currentPointer.container;
		if (t === null) return G("seqContainer");
		if (e.value === null) return G("numElementsIntVal.value");
		let n = e.value, r = W(this.state.PopEvaluationStack(), J).value;
		if (r === null) return G("seqCount");
		let i = r / n, a = r % n, o = t.path.toString(), s = 0;
		for (let e = 0, t = o.length; e < t; e++) s += o.charCodeAt(e) || 0;
		let c = s + i + this.state.storySeed, l = new _7(Math.floor(c)), u = [];
		for (let e = 0; e < n; ++e) u.push(e);
		for (let e = 0; e <= a; ++e) {
			let t = l.next() % u.length, n = u[t];
			if (u.splice(t, 1), e == a) return n;
		}
		throw Error("Should never reach here");
	}
	Error(e) {
		let t = arguments.length > 1 && arguments[1] !== void 0 && arguments[1], n = new p5(e);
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
a9.inkVersionCurrent = 21, function(e) {
	var t;
	(t = e.OutputStateChange ||= {})[t.NoChange = 0] = "NoChange", t[t.ExtendedBeyondNewline = 1] = "ExtendedBeyondNewline", t[t.NewlineRemoved = 2] = "NewlineRemoved";
}(a9 ||= {});
// src/engine/dialogue/whatIf.ts
function o9(e, t) {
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
// src/engine/dialogue/route.ts
var s9 = (e) => Number(e?.find((e) => e.startsWith("ln:"))?.slice(3) ?? 0);
function c9(e, t, n, r = () => !1, { held: i = {}, read: a = () => void 0 } = {}, o = 3e3) {
	let s = new a9(e), c = {}, l = (e) => i[e] ?? c[e] ?? a(e) ?? 0, u = {
		get: l,
		set_flag: (e, t) => void (c = {
			...c,
			[`flags.${e}`]: t
		}),
		inc: (e, t) => void (c = {
			...c,
			[`counters.${e}`]: Number(l(`counters.${e}`)) + t
		}),
		change_relationship: (e, t) => void (c = {
			...c,
			[`characters.${e}.relationship`]: Number(l(`characters.${e}.relationship`)) + t
		}),
		know: (e, t, n) => void (c = {
			...c,
			[`characters.${e}.knowledge.${t}`]: n
		})
	};
	for (let e of Object.keys(ta)) s.BindExternalFunction(e, (...t) => u[e]?.(...t) ?? null);
	let d = o9(s, () => i);
	s.onError = () => {};
	let f = [], p = /* @__PURE__ */ new Set(), m = s.state.ToJson(), h = 0, g = (e, t) => {
		for (let i = 0; s.canContinue; i++) {
			let a = s.Continue(), o = s9(s.currentTags);
			if (o === n) return {
				knot: e,
				picks: t,
				asks: !1
			};
			if (o && r(o, e) || i > 500 || a === null) return null;
		}
		let i = s.currentChoices.map((e) => s9(e.tags));
		if (i.includes(n)) return {
			knot: e,
			picks: t,
			asks: !0
		};
		let a = s.state.ToJson(), { flows: o, variablesState: l } = JSON.parse(a), u = JSON.stringify(o).match(/"temp":\{[^}]*\}/g), d = JSON.stringify([
			i,
			l,
			u,
			c
		]);
		if (p.has(d)) return null;
		p.add(d);
		for (let n = 0; n < i.length; n++) f.push({
			knot: e,
			picks: [...t, n],
			state: a,
			mem: c,
			pick: n
		});
		return null;
	};
	try {
		for (let e of t) {
			s.state.LoadJson(m), d(), c = {}, s.ChoosePathString(e);
			let t = g(e, []);
			if (t) return t;
		}
		for (; f.length && h++ < o;) {
			let e = f;
			f = [];
			for (let t of e) {
				s.state.LoadJson(t.state), c = t.mem, s.ChooseChoiceIndex(t.pick);
				let e = g(t.knot, t.picks);
				if (e) return e;
			}
		}
	} catch {}
	return null;
}
// src/engine/dialogue/terms.ts
var l9 = String.raw`(?:get\(\s*"([\w.]+)"\s*\)|([A-Za-z_]\w*))`, u9 = RegExp(`^(not\\s+|!\\s*)?${l9}$`), d9 = RegExp(`^${l9}\\s*(>=|<|==)\\s*(-?\\d+(?:\\.\\d+)?|true|false)$`);
function f9(e) {
	let t = e.match(u9);
	if (t) return {
		path: t[2] ?? t[3],
		op: t[1] ? "off" : "on"
	};
	let n = e.match(d9);
	if (!n) return null;
	let r = n[1] ?? n[2];
	return n[4] === "true" || n[4] === "false" ? n[3] === "==" ? {
		path: r,
		op: n[4] === "true" ? "on" : "off"
	} : null : {
		path: r,
		op: n[3],
		value: Number(n[4])
	};
}
function p9(e) {
	if (!e.trim()) return {
		mode: "and",
		terms: []
	};
	let t = e.split(/\s+and\s+|\s*&&\s*/), n = e.split(/\s+or\s+|\s*\|\|\s*/);
	if (t.length > 1 && n.length > 1) return null;
	let r = (n.length > 1 ? n : t).map((e) => f9(e.trim()));
	return r.every((e) => e !== null) ? {
		mode: n.length > 1 ? "or" : "and",
		terms: r
	} : null;
}
function m9({ mode: e, terms: t }) {
	return t.map(({ path: e, op: t, value: n }) => {
		let r = e.includes(".") ? `get("${e}")` : e;
		return t === "on" ? r : t === "off" ? `not ${r}` : `${r} ${t} ${n ?? 1}`;
	}).join(` ${e} `);
}
function h9(e) {
	let t = p9(e);
	if (t?.terms.length !== 1) return `not (${e})`;
	let [n] = t.terms, r = {
		on: "off",
		off: "on",
		">=": "<",
		"<": ">="
	}[n.op];
	return r ? m9({
		mode: "and",
		terms: [{
			...n,
			op: r
		}]
	}) : `not (${e})`;
}
function g9(e) {
	let t = p9(e);
	if (!t) return {};
	let n = (e) => e.startsWith("counters.") || e.endsWith(".relationship"), r = ({ path: e, op: t, value: r = 1 }) => t === "on" ? !n(e) || 1 : t === "off" ? n(e) ? 0 : !1 : t === "<" ? r - 1 : r;
	return Object.fromEntries((t.mode === "or" ? t.terms.slice(0, 1) : t.terms).map((e) => [e.path, r(e)]));
}
function _9(e) {
	let t = e.trim().replace(/^~\s*/, ""), n = t.match(/^set_flag\(\s*"(\w+)"\s*,\s*(true|false)\s*\)$/);
	return n ? {
		kind: "flag",
		key: n[1],
		value: n[2] === "true"
	} : (n = t.match(/^(inc|change_relationship)\(\s*"(\w+)"\s*,\s*(-?\d+)\s*\)$/)) ? {
		kind: n[1] === "inc" ? "count" : "like",
		key: n[2],
		value: Number(n[3])
	} : (n = t.match(/^([A-Za-z_]\w*)\s*=\s*(true|false|-?\d+)$/)) ? {
		kind: "var",
		key: n[1],
		value: n[2] === "true" || n[2] !== "false" && Number(n[2])
	} : null;
}
function eS({ kind: e, key: t, value: n }) {
	let r = {
		flag: "set_flag",
		count: "inc",
		like: "change_relationship",
		var: ""
	}[e];
	return r ? `~ ${r}("${t}", ${n})` : `~ ${t} = ${n}`;
}
// src/level/dev.ts
function tS(e, t) {
	let n = Object.fromEntries(Object.entries(t).filter(([e]) => !e.includes("/"))), r = {
		...e.content,
		ink: {
			...e.content.ink,
			...n
		}
	};
	for (let n of ["flags", "counters"]) try {
		t[`world/${n}`] && (r[n] = JSON.parse(t[`world/${n}`]));
	} catch (t) {
		return {
			...e,
			problems: [`world/${n}.json: ${t.message}`]
		};
	}
	let i = { ...e.compiledInk }, a = { ...e.compiledInk };
	for (let [e, t] of Object.entries(n)) i[e] = ia(e, t), i[e].json && (a[e] = ia(e, da(t)));
	let { errors: o } = t5(r, void 0, i);
	return {
		content: r,
		compiledInk: a,
		problems: o.map((e) => `${e.where}: ${e.message}`)
	};
}
export { _x as MOODS, e5 as POSES, c9 as findRoute, h9 as negate, la as parseInk, ha as readPath, p9 as readTerms, _9 as readThen, tS as rewrite, g9 as satisfy, ua as writeLine, m9 as writeTerms, eS as writeThen };
