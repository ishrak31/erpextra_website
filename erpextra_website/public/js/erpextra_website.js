(function () {
	"use strict";

	function applyTheme() {
		var theme = localStorage.getItem("erpextra-theme") || "dark";
		document.documentElement.setAttribute("data-erp-theme", theme);
		document.body.setAttribute("data-erp-theme", theme);
	}

	function setTheme(theme) {
		document.documentElement.setAttribute("data-erp-theme", theme);
		document.body.setAttribute("data-erp-theme", theme);
		localStorage.setItem("erpextra-theme", theme);
		document.dispatchEvent(
			new CustomEvent("erpextra-theme-change", { detail: { theme: theme } })
		);
	}

	function initThemeSync() {
		if (document.documentElement.dataset.erpThemeSync === "1") return;
		document.documentElement.dataset.erpThemeSync = "1";

		applyTheme();

		var themeObserver = new MutationObserver(function () {
			var theme = document.documentElement.getAttribute("data-erp-theme");
			if (theme) {
				document.body.setAttribute("data-erp-theme", theme);
			}
		});

		themeObserver.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["data-erp-theme"],
		});
	}

	function parseCounterTarget(el) {
		var raw = el.getAttribute("data-target") || "0";
		var cleaned = String(raw).replace(/[^0-9.]/g, "");
		var n = parseFloat(cleaned);
		return isNaN(n) ? 0 : n;
	}

	function animateCounter(el) {
		if (el.dataset.animated === "1") return;
		el.dataset.animated = "1";

		var target = parseCounterTarget(el);
		if (!target) {
			el.textContent = "0";
			return;
		}

		var suffix = el.getAttribute("data-suffix") || "";
		var prefix = el.getAttribute("data-prefix") || "";
		var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
		var duration = 1400;
		var start = null;

		function tick(now) {
			if (!start) start = now;
			var progress = Math.min((now - start) / duration, 1);
			var value = target * (1 - Math.pow(1 - progress, 3));
			el.textContent =
				prefix +
				(decimals > 0 ? value.toFixed(decimals) : Math.floor(value)) +
				suffix;

			if (progress < 1) {
				requestAnimationFrame(tick);
			}
		}

		requestAnimationFrame(tick);
	}

	function initStatCounters() {
		var counters = document.querySelectorAll(".erp-counter");
		if (!counters.length) return;

		function runCounter(counter) {
			animateCounter(counter);
		}

		if (!("IntersectionObserver" in window)) {
			counters.forEach(runCounter);
			return;
		}

		var observer = new IntersectionObserver(
			function (entries) {
				entries.forEach(function (entry) {
					if (!entry.isIntersecting) return;
					runCounter(entry.target);
					observer.unobserve(entry.target);
				});
			},
			{ threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
		);

		counters.forEach(function (counter) {
			if (counter.dataset.animated === "1") return;

			var rect = counter.getBoundingClientRect();
			if (rect.top < window.innerHeight && rect.bottom > 0) {
				runCounter(counter);
			} else {
				observer.observe(counter);
			}
		});
	}

	function initNavbar() {
		var body = document.body;
		var shell = document.getElementById("erpNavShell");
		var toggle = document.getElementById("erpThemeToggle");
		var menuBtn = document.getElementById("erpNavMenuBtn");
		var mobile = document.getElementById("erpNavMobile");
		if (!shell || shell.dataset.erpNavInit === "1") return;
		shell.dataset.erpNavInit = "1";

		if (document.querySelector(".erp-enterprise-banner") && body) {
			body.classList.add("erp-has-hero-banner");
		}

		var mobileLinks = mobile ? mobile.querySelectorAll("a") : [];
		var themeMediaQuery = window.matchMedia
			? window.matchMedia("(prefers-color-scheme: dark)")
			: null;

		function syncScrollState() {
			shell.classList.toggle("erp-nav-scrolled", window.scrollY > 48);
		}

		function closeMenu() {
			if (!menuBtn || !mobile) return;
			menuBtn.classList.remove("erp-nav-open");
			menuBtn.setAttribute("aria-expanded", "false");
			menuBtn.setAttribute("aria-label", "Open navigation menu");
			mobile.classList.remove("erp-nav-visible");
			mobile.hidden = true;
		}

		function toggleMenu() {
			if (!menuBtn || !mobile) return;
			var isOpen = menuBtn.classList.toggle("erp-nav-open");
			menuBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
			menuBtn.setAttribute(
				"aria-label",
				isOpen ? "Close navigation menu" : "Open navigation menu"
			);
			mobile.classList.toggle("erp-nav-visible", isOpen);
			mobile.hidden = !isOpen;
		}

		syncScrollState();
		window.addEventListener("scroll", syncScrollState, { passive: true });
		window.addEventListener("resize", function () {
			if (window.innerWidth > 1100) closeMenu();
		});

		if (toggle) {
			toggle.addEventListener("click", function () {
				var current =
					document.documentElement.getAttribute("data-erp-theme") || "dark";
				setTheme(current === "dark" ? "light" : "dark");
			});
		}

		if (menuBtn) menuBtn.addEventListener("click", toggleMenu);

		mobileLinks.forEach(function (link) {
			link.addEventListener("click", closeMenu);
		});

		if (themeMediaQuery) {
			themeMediaQuery.addEventListener("change", function (event) {
				if (!localStorage.getItem("erpextra-theme")) {
					setTheme(event.matches ? "dark" : "light");
				}
			});
		}
	}

	function initFaq() {
		var section = document.getElementById("erpFaqSection");
		if (!section) return;

		section.querySelectorAll(".erp-faq-trigger").forEach(function (button) {
			button.addEventListener("click", function () {
				var item = button.parentElement;
				var isActive = item.classList.contains("active");

				if (!isActive) {
					item.classList.add("active");
					button.setAttribute("aria-expanded", "true");
				} else {
					item.classList.remove("active");
					button.setAttribute("aria-expanded", "false");
				}
			});
		});
	}

	function initFeatureTabs() {
		var container = document.getElementById("erpFeatures");
		if (!container) return;

		var tabs = container.querySelectorAll(".erp-ft-tab");
		var panels = container.querySelectorAll(".erp-ft-panel");

		tabs.forEach(function (tab) {
			tab.addEventListener("click", function () {
				tabs.forEach(function (t) {
					t.classList.remove("active");
				});
				panels.forEach(function (p) {
					p.classList.remove("active");
				});

				tab.classList.add("active");
				var target = tab.getAttribute("data-target");
				if (!target) return;

				var targetId =
					"panel-" +
					target.replace(/ & /g, "-and-").replace(/ /g, "-").toLowerCase();
				var panel = document.getElementById(targetId);
				if (panel) panel.classList.add("active");
			});
		});
	}

	function initWhyGrid() {
		var grid = document.getElementById("erpWhyGrid");
		if (!grid) return;

		var count = grid.querySelectorAll(".erp-why-card").length;
		if (count <= 3) {
			grid.style.gridTemplateColumns = "repeat(" + count + ", 1fr)";
		} else if (count === 4) {
			grid.style.gridTemplateColumns = "repeat(2, 1fr)";
		} else if (count <= 6) {
			grid.style.gridTemplateColumns = "repeat(3, 1fr)";
		}
	}

	function initClientDirectory() {
		var section = document.getElementById("erpClientDirectory");
		if (!section) return;

		var tabs = Array.prototype.slice.call(section.querySelectorAll(".erp-cd-tab"));
		var cards = Array.prototype.slice.call(section.querySelectorAll(".erp-cd-card"));
		var seen = {};

		tabs.forEach(function (tab) {
			var key = tab.getAttribute("data-filter");
			if (key === "all") return;
			if (seen[key]) {
				tab.remove();
				return;
			}
			seen[key] = true;
		});

		tabs = Array.prototype.slice.call(section.querySelectorAll(".erp-cd-tab"));

		tabs.forEach(function (tab) {
			tab.addEventListener("click", function () {
				var filter = tab.getAttribute("data-filter");

				tabs.forEach(function (btn) {
					btn.classList.remove("active");
				});
				tab.classList.add("active");

				cards.forEach(function (card) {
					var matches =
						filter === "all" || card.getAttribute("data-industry") === filter;
					card.setAttribute("data-hidden", matches ? "false" : "true");
				});
			});
		});
	}

	function init() {
		initThemeSync();
		initNavbar();
		initStatCounters();
		initFaq();
		initFeatureTabs();
		initWhyGrid();
		initClientDirectory();
	}

	function boot() {
		if (boot._done) return;
		boot._done = true;
		init();
	}
	boot._done = false;

	if (typeof frappe !== "undefined" && frappe.ready) {
		frappe.ready(boot);
	}

	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", boot);
	} else {
		boot();
	}

	if (typeof window.jQuery !== "undefined") {
		window.jQuery(document).on("page-change", function () {
			initStatCounters();
		});
	}
})();
