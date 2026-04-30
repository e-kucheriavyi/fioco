// INTERNALS

function _createInternals() {
	const globalRefs = new Map()

	const regRef = (r) => {
		globalRefs.set(r.uuid, r)
	}

	const getRef = (uuid) => {
		return globalRefs.get(uuid)
	}

	const clearRef = (uuid) => {
		globalRefs.delete(uuid)
	}

	const internals = {
		globalRefs,
		regRef,
		getRef,
		clearRef,
	}

	return internals
}

export const FIOCO_INTERNALS = _createInternals()

/// PUBLIC

export function ref(initialValue) {
	let _uuid = crypto.randomUUID()
	let _value = initialValue

	const _broadcast = (newValue) => {
		document.dispatchEvent(new CustomEvent(_uuid, { detail: newValue }))
	}

	const r = {
		get value() {
			return _value
		},
		set value(newValue) {
			_value = newValue
			_broadcast(_value)
		},
		isRef: true,
		uuid: _uuid,
		sub(listener) {
			document.addEventListener(_uuid, listener)
		},
		unsub(listener) {
			document.removeEventListener(_uuid, listener)
		},
		toString() {
			return _uuid
		},
	}

	FIOCO_INTERNALS.regRef(r)

	return r
}

export function callback(fn) {
	const _uuid = crypto.randomUUID()

	function c(...args) {
		fn(...args)
	}

	c.uuid = _uuid
	c.toString = () => _uuid

	FIOCO_INTERNALS.regRef(c)

	return c
}

/**
 * @param {HTMLElement} el
 * @returns {object} attrs of the element
*/
export function attrs(el) {
	const res = {}
	const _attrs = el.getAttributeNames()
	for (let i = 0; i < _attrs.length; i++) {
		const attrName = _attrs[i]
		const attrValue = el.getAttribute(attrName)
	
		const reactiveAttr = FIOCO_INTERNALS.getRef(attrValue)
		if (reactiveAttr !== undefined) {
			res[attrName] = reactiveAttr
			continue
		}

		if (attrValue === "true") {
			res[attrName] = true
			continue
		}

		if (attrValue === "false") {
			res[attrName] = false
			continue
		}

		const n = Number(attrValue)

		if (!Number.isNaN(n)) {
			res[attrName] = n
			continue
		}

		res[attrName] = attrValue
	}
	return res
}

export function computed(fn) {
	const _uuid = crypto.randomUUID()

	const c = {
		get value() {
			return fn()
		},
		toString() {
			return _uuid
		},
		uuid: _uuid,
	}

	FIOCO_INTERNALS.regRef(c)

	return c
}

/**
 * @param {HTMLElement} node
 */
function patchNode(node) {
	const attrNames = node.getAttributeNames()

	for (const name of attrNames) {
		if (name.startsWith("@")) {
			const c = FIOCO_INTERNALS.getRef(node.getAttribute(name))
			if (c === undefined) {
				continue
			}
			const e = name.replace("@", "")
			console.log(e, c)

			node.addEventListener(e, (ev) => { console.log(e, ev); c(ev) })
			continue
		}
	}

	for (const child of node.children) {
		patchNode(child)
	}
}

export function render(el, fn) {
	el._render = () => {
		const c = document.createElement("div")
		c.innerHTML = fn()

		if (el._style !== "") {
			c.innerHTML = `${c.innerHTML}<style>${el._style}</style>`
		}

		patchNode(c)

		el._shadow.replaceChildren(...c.children)
	}
}

export function onMount(el, fn) {
	el._onMount = fn
}

export function onDestroy(el, fn) {
	el._onDestroy = fn
}

export function onUpdate(el, fn) {
	el._onUpdate = fn
}

export function watch(el, d) {
	d.forEach((dep) => {
		el._sub(dep.uuid)
	})
}

export function style(el, s) {
	el._style = s
}

export function dispatch(el, e, payload = null) {
	el.dispatchEvent(new CustomEvent(e, { detail: payload, bubbles: true }))
}

export function defineComponent(name, factory) {
	class Component extends HTMLElement {
		name = name
		_style = ""
		_subs = []

		constructor() {
			super()
			this._uuid = crypto.randomUUID()
			this._shadow = this.attachShadow({ mode: "open" })
			factory(this)
			this._render()
		}

		_listener() {
			this._update()
		}

		_update() {
			if (this._onUpdate) {
				this._onUpdate()
			}
			if (this._render) {
				this._render()
			}
		}

		_sub(uuid) {
			this._subs.push(uuid)
			document.addEventListener(uuid, (e) => { this._listener(e) })
		}

		_unsub(uuid) {
			document.removeEventListener(uuid, (e) => { this._listener(e) })
		}

		_unsubAll() {
			for (const uuid in this._subs) {
				this._unsub(uuid)
			}
		}

		connectedCallback() {
			if (this._onMount) {
				this._onMount()
			}
		}

		disconnectedCallback() {
			if (this._onDestroy) {
				this._onDestroy()
			}

			this._unsubAll()
		}
	}

	customElements.define(name, Component)
}

