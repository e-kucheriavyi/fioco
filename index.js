import {
	defineComponent,
	ref,
	attrs,
	callback,
	render,
	computed,
	watch,
	onUpdate,
	dispatch,
	style,
} from "/fioco-wc.js"


defineComponent("todo-app", (el) => {
	const items = ref([
		{ name: "Initial data", done: true },
		{ name: "Form handling", done: false },
	])

	const counter = ref(0)

	watch(el, [items, counter])

	onUpdate(el, () => {
		console.log(el.name, "update", counter.value)
	})

	const c = computed(() => {
		return items.value.length
	})

	const handleForm = callback((data) => {
		console.log(data)
	})

	const handleUpdate = callback((data) => {
		console.log("handle update", data)
	})

	render(el, () => {
		const itemsMarkup = items.value.map((item) => {
			return `<todo-item name="${item.name}" done="${item.done}"></todo-item>`
		}).join("")

		return `<div class="col">
			<div>Items count: ${c.value}</div>
			<ul>
				${itemsMarkup}
			</ul>
			<todo-form></todo-form>
			<my-counter @update="${handleUpdate}" counter="${counter}"></my-counter>
		</div>`
	})

	style(el, `
		.col {
			display: flex;
			flex-direction: column;
			gap: 1rem;
		}
	`)
})

defineComponent("my-counter", (el) => {
	const { counter } = attrs(el)

	const onClick = callback(() => {
		counter.value += 1
		console.log("counter update", counter.value)
		dispatch(el, "update", { counter })
	})

	render(el, () => {
		return `<button @click="${onClick}">clicked: ${counter.value}</button>`
	})
})

defineComponent("todo-form", (el) => {
	const value = ref("")

	watch(el, [value])

	const handleSubmit = callback((e) => {
		e.preventDefault()
	})

	const handleInput = callback((e) => {
		console.log(e.data)
		value.value = `${value.value}${e.data}`
		console.log(value.value)
	})

	el.addEventListener("submit", handleSubmit)

	render(el, () => {
		return `<form @submit="${handleSubmit}">
			<input
				placeholder="Enter your item here"
				name="text"
				value="${value.value}"
				@input="${handleInput}"
			/>
			<button type="submit">Add</button>
		</form>`
	})
})

defineComponent("todo-item", (el) => {
	const { name, done } = attrs(el)

	render(el, () => {
		return `<li style="color: ${done ? 'green' : 'white'};">${name}</li>`
	})
})

