// ============================================
// SECTION LOADER
// Har bir bo'lim `sections/` papkasida alohida HTML fayl.
// Tartib shu yerda belgilanadi — tartibni o'zgartirish uchun massivni tahrirlang.
// ============================================
const SECTIONS = [
	'sections/header.html',
	'sections/hero.html',
	'sections/about.html',
	'sections/experience.html',
	'sections/crowd-links.html',
	'sections/use-cases.html',
	'sections/how-we-create.html',
	'sections/how-it-works.html',
	'sections/geography.html',
	'sections/results.html',
	'sections/why-us.html',
	'sections/case-study.html',
	'sections/pricing.html',
	'sections/faq.html',
	'sections/contact.html',
	'sections/upsell.html',
	'sections/footer.html',
]

async function fetchSection(url) {
	const res = await fetch(url)
	if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`)
	const html = await res.text()
	if (!html.trim()) throw new Error(`${url} → bo'sh fayl`)
	return { url, html }
}

async function loadSections() {
	const app = document.getElementById('app')
	const parser = new DOMParser()
	const frag = document.createDocumentFragment()

	// Parallel yuklaymiz lekin natijalar tartibda bo'ladi
	const results = await Promise.allSettled(SECTIONS.map(fetchSection))

	results.forEach((r, i) => {
		if (r.status === 'rejected') {
			console.error(`[loader] ${SECTIONS[i]} yuklanmadi:`, r.reason)
			return
		}
		// DOMParser bilan parse qilamiz — MutationObserver (Tailwind JIT) appendChild'ni
		// ishonchliroq ushlaydi, innerHTML dan ko'ra
		const doc = parser.parseFromString(r.value.html, 'text/html')
		while (doc.body.firstChild) {
			frag.appendChild(doc.body.firstChild)
		}
		console.log(`[loader] ✓ ${r.value.url}`)
	})

	app.appendChild(frag)
	console.log(
		`[loader] ${SECTIONS.length} ta fayldan ${app.children.length} ta node joylashtirildi`,
	)

	initInteractivity()
}

// ============================================
// INTERACTIVITY (bo'limlar yuklangandan keyin chaqiriladi)
// ============================================
function initInteractivity() {
	initMobileMenu()
	initFaqAccordion()
	initHeaderScroll()
	initSmoothScroll()
	initLangSwitcher()
}

function initMobileMenu() {
	const btn = document.getElementById('mobile-menu-btn')
	const menu = document.getElementById('mobile-menu')
	const icon = document.getElementById('menu-icon')
	if (!btn || !menu || !icon) return

	const OPEN_ICON = 'M6 18L18 6M6 6l12 12'
	const CLOSE_ICON = 'M4 6h16M4 12h16M4 18h16'

	btn.addEventListener('click', () => {
		const isOpen = !menu.classList.contains('hidden')
		if (isOpen) {
			menu.classList.add('hidden')
			icon.setAttribute('d', CLOSE_ICON)
		} else {
			menu.classList.remove('hidden')
			icon.setAttribute('d', OPEN_ICON)
		}
	})

	menu.querySelectorAll('a').forEach(link => {
		link.addEventListener('click', () => {
			menu.classList.add('hidden')
			icon.setAttribute('d', CLOSE_ICON)
		})
	})
}

function initFaqAccordion() {
	const container = document.getElementById('faq-container')
	if (!container) return

	// Event delegation — har bir `.faq-toggle` uchun alohida listener qo'shmaymiz
	container.addEventListener('click', e => {
		const btn = e.target.closest('.faq-toggle')
		if (!btn) return
		const item = btn.closest('.faq-item')
		const wasActive = item.classList.contains('active')

		container.querySelectorAll('.faq-item.active').forEach(el => {
			el.classList.remove('active')
		})
		if (!wasActive) item.classList.add('active')
	})
}

function initHeaderScroll() {
	const header = document.getElementById('header')
	if (!header) return

	// const onScroll = () => {
	// 	header.classList.toggle('header-scrolled', window.scrollY > 10)
	// }
	// window.addEventListener('scroll', onScroll, { passive: true })
	// onScroll()
}

function initLangSwitcher() {
	const switcher = document.getElementById('lang-switcher')
	if (!switcher) return

	const currentLabel = switcher.querySelector('[data-lang-current]')
	const trigger = document.getElementById('lang-trigger')
	const dropdown = document.getElementById('lang-dropdown')
	const arrow = document.getElementById('lang-arrow')

	if (!dropdown || !trigger) return

	let hideTimeout = null

	const showDropdown = () => {
		clearTimeout(hideTimeout)
		dropdown.classList.remove('opacity-0', 'invisible', 'translate-y-1')
		dropdown.classList.add('opacity-100', 'visible', 'translate-y-0')
		arrow?.classList.add('rotate-180')
		trigger.setAttribute('aria-expanded', 'true')
	}

	const hideDropdown = () => {
		hideTimeout = setTimeout(() => {
			dropdown.classList.add('opacity-0', 'invisible', 'translate-y-1')
			dropdown.classList.remove('opacity-100', 'visible', 'translate-y-0')
			arrow?.classList.remove('rotate-180')
			trigger.setAttribute('aria-expanded', 'false')
		}, 100) // Kichik delay - sichqoncha dropdown ga o'tishi uchun
	}

	// Hover events
	switcher.addEventListener('mouseenter', showDropdown)
	switcher.addEventListener('mouseleave', hideDropdown)

	// Focus events (accessibility)
	trigger.addEventListener('focus', showDropdown)
	switcher.addEventListener('focusout', e => {
		if (!switcher.contains(e.relatedTarget)) {
			hideDropdown()
		}
	})

	// Til tanlash
	switcher.querySelectorAll('[data-lang-option]').forEach(opt => {
		opt.addEventListener('click', () => {
			const lang = opt.dataset.langOption
			switcher.dataset.lang = lang
			currentLabel.textContent = opt.textContent.trim()
			hideDropdown()
			// TODO: bu yerga haqiqiy til almashish mantig'i (i18n / route) ulanadi
		})
	})
}

function initSmoothScroll() {
	document.querySelectorAll('a[href^="#"]').forEach(anchor => {
		anchor.addEventListener('click', e => {
			const href = anchor.getAttribute('href')
			if (href === '#') return
			const target = document.querySelector(href)
			if (!target) return
			e.preventDefault()
			target.scrollIntoView({ behavior: 'smooth' })
		})
	})
}

// ============================================
// BOOT
// ============================================
function boot() {
	loadSections().catch(err => {
		console.error('[loader] kritik xato:', err)
		document.getElementById('app').innerHTML =
			'<div style="padding:2rem;text-align:center;color:#b91c1c">Sahifa yuklanmadi. Saytni lokal serverda (http://) oching, `file://` orqali fetch ishlamaydi. Tafsilotlar uchun DevTools → Console.</div>'
	})
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', boot)
} else {
	boot()
}
