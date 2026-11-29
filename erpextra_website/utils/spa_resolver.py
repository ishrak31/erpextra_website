"""Resolve marketing routes and /admin routes to the Vue SPA instead of Jinja Web Pages."""

import frappe
from frappe.website.path_resolver import resolve_path as frappe_resolve_path

SPA_ROUTES_CACHE_KEY = "erpextra_website:spa_routes"

BASE_SPA_PAGES = frozenset(
	{
		"",
		"index",
		"erpextra",
		"platform",
		"industries",
		"modules",
		"how-we-work",
		"clients",
		"partners",
		"resources",
		"request-a-demo",
		"privacy-policy",
		"spa",
	}
)

RESERVED_PREFIXES = frozenset(
	{
		"api",
		"app",
		"assets",
		"desk",
		"files",
		"private",
		"login",
		"logout",
		"robots.txt",
		"sitemap.xml",
		"socket.io",
	}
)


def clear_spa_routes_cache(*args, **kwargs):
	"""Clear cached published SPA routes when Web Page documents change."""
	frappe.cache.delete_value(SPA_ROUTES_CACHE_KEY)


def _load_dynamic_spa_routes() -> set[str]:
	try:
		rows = frappe.get_all(
			"Web Page",
			filters={"published": 1},
			pluck="route",
			limit_page_length=500,
		)
	except Exception:
		return set()

	routes: set[str] = set()
	for r in rows or []:
		clean = str(r or "").strip("/")
		if clean:
			first = clean.split("/", 1)[0]
			if first not in RESERVED_PREFIXES and first != "admin":
				routes.add(clean)
	return routes


def get_spa_routes() -> set[str]:
	cached = frappe.cache.get_value(SPA_ROUTES_CACHE_KEY)
	if isinstance(cached, list):
		return set(cached) | set(BASE_SPA_PAGES)
	dynamic = _load_dynamic_spa_routes()
	frappe.cache.set_value(SPA_ROUTES_CACHE_KEY, sorted(dynamic))
	return dynamic | set(BASE_SPA_PAGES)


def resolve_path(path: str) -> str:
	clean = (path or "").strip("/")

	# Admin panel SPA routes (/admin and /admin/*)
	if clean == "admin" or clean.startswith("admin/"):
		return "spa"

	# Preview route for unpublished Web Pages (signed token validated in API)
	if clean == "preview" or clean.startswith("preview/"):
		return "spa"

	# Dynamic industry detail pages: /industries/<slug>
	parts = clean.split("/")
	if len(parts) == 2 and parts[0] == "industries" and parts[1] not in ("", "industry_details"):
		return "spa"

	if clean in BASE_SPA_PAGES:
		return "spa"

	first = parts[0] if parts else ""
	if first not in RESERVED_PREFIXES and clean in get_spa_routes():
		return "spa"

	return frappe_resolve_path(path)
