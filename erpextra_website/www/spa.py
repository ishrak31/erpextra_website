import json
import os

import frappe
from frappe.utils import get_url

from erpextra_website.erpextra_website.industry_api import get_industry, is_valid_slug
from erpextra_website.erpextra_website.website_api import get_web_page, get_website_shell

no_cache = 1
sitemap = 0

_ASSET_VERSION_CACHE: dict[str, tuple[int, int, str]] = {}


def _get_frontend_asset_version() -> str:
	"""Return a cache-busting token derived from the built SPA bundle mtime/size."""
	try:
		entry_path = frappe.get_app_path("erpextra_website", "public", "frontend", "assets", "index.js")
		st = os.stat(entry_path)
		cached = _ASSET_VERSION_CACHE.get(entry_path)
		if cached and cached[0] == st.st_mtime_ns and cached[1] == st.st_size:
			return cached[2]
		token = f"{int(st.st_mtime)}-{st.st_size % 100000:05d}"
		_ASSET_VERSION_CACHE[entry_path] = (st.st_mtime_ns, st.st_size, token)
		return token
	except OSError:
		return "1"


def _safe_json_for_script(payload: object) -> str:
	"""Serialize JSON safely for inline <script> tags without HTML tag breakouts."""
	raw = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), default=str)
	return raw.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def _absolute_url(path_or_url: str | None) -> str:
	val = str(path_or_url or "").strip()
	if not val:
		return ""
	if val.startswith(("http://", "https://")):
		return val
	return get_url(val if val.startswith("/") else f"/{val}")


def _build_json_ld(seo: dict, req_path: str, shell: dict) -> str:
	footer = (shell or {}).get("footer") or {}
	site_settings = (shell or {}).get("site_settings") or {}
	social = site_settings.get("social_links") or {}
	same_as = [v for v in social.values() if isinstance(v, str) and v.startswith(("http://", "https://"))]

	base_url = get_url("/").rstrip("/") + "/"
	org = {
		"@type": "Organization",
		"@id": f"{base_url}#organization",
		"name": footer.get("company_name") or "ERPExtra",
		"url": base_url,
		"logo": _absolute_url("/assets/erpextra_website/frontend/images/erpextra-logo-badge.png"),
	}
	if footer.get("company_email"):
		org["email"] = footer["company_email"]
	if same_as:
		org["sameAs"] = same_as

	graph: list[dict] = [
		org,
		{
			"@type": "WebSite",
			"@id": f"{base_url}#website",
			"name": "ERPExtra",
			"url": base_url,
			"publisher": {"@id": f"{base_url}#organization"},
		},
		{
			"@type": "WebPage",
			"name": seo["title"],
			"description": seo["description"],
			"url": seo["canonical_url"],
			"isPartOf": {"@id": f"{base_url}#website"},
		},
	]

	if req_path.startswith("industries/") and seo.get("industry_title"):
		graph.append(
			{
				"@type": "BreadcrumbList",
				"itemListElement": [
					{"@type": "ListItem", "position": 1, "name": "Home", "item": base_url},
					{"@type": "ListItem", "position": 2, "name": "Industries", "item": get_url("/industries")},
					{"@type": "ListItem", "position": 3, "name": seo["industry_title"], "item": seo["canonical_url"]},
				],
			}
		)

	return _safe_json_for_script({"@context": "https://schema.org", "@graph": graph})


def _resolve_public_seo_and_boot(req_path: str) -> tuple[dict, dict, str]:
	try:
		shell = get_website_shell()
	except Exception:
		shell = {}

	footer = (shell or {}).get("footer") or {}
	site_settings = (shell or {}).get("site_settings") or {}

	default_desc = (
		footer.get("short_description")
		or "Unified enterprise operations across accounting, inventory, procurement, sales, and workforce management."
	)
	default_img = (
		site_settings.get("default_meta_image")
		or "/assets/erpextra_website/frontend/images/erpextra-logo-badge.png"
	)
	canonical_path = "/" if req_path in ("", "index", "spa", "erpextra") else f"/{req_path}"

	seo = {
		"title": "ERPExtra — Enterprise Operations Platform",
		"description": default_desc,
		"canonical_url": get_url(canonical_path),
		"og_type": "website",
		"og_image": _absolute_url(default_img),
		"industry_title": "",
	}

	boot: dict = {
		"website_shell": shell or None,
		"web_page": {},
		"industry": {},
	}

	parts = [p for p in req_path.split("/") if p]
	if len(parts) == 2 and parts[0] == "industries" and is_valid_slug(parts[1].lower()):
		slug = parts[1].lower()
		try:
			payload = get_industry(slug=slug)
			boot["industry"][slug] = payload
			ind = (payload or {}).get("industry") or {}
			seo["title"] = ind.get("meta_title") or f"{ind.get('title') or 'Industry'} ERP | ERPExtra"
			seo["description"] = ind.get("meta_description") or ind.get("tagline") or ind.get("summary") or default_desc
			seo["og_type"] = "article"
			seo["industry_title"] = ind.get("title") or ""
		except Exception:
			pass
	else:
		route_slug = "erpextra" if req_path in ("", "index", "spa", "erpextra") else req_path
		try:
			page_payload = get_web_page(route=route_slug)
			boot["web_page"][route_slug] = page_payload
			if page_payload:
				page_title = page_payload.get("meta_title") or page_payload.get("title")
				if route_slug == "erpextra":
					seo["title"] = page_payload.get("meta_title") or "ERPExtra — Enterprise Operations Platform"
				elif page_title:
					seo["title"] = page_title if "erpextra" in page_title.lower() else f"{page_title} | ERPExtra"
				if page_payload.get("meta_description"):
					seo["description"] = page_payload["meta_description"]
				if page_payload.get("meta_image"):
					seo["og_image"] = _absolute_url(page_payload["meta_image"])
		except Exception:
			pass

	json_ld = _build_json_ld(seo, req_path, shell)
	return seo, boot, json_ld


def get_context(context):
	context.no_header = 1
	context.no_footer = 1
	context.no_breadcrumbs = 1
	context.full_width = 1
	context.csrf_token = frappe.sessions.get_csrf_token()
	context.asset_version = _get_frontend_asset_version()

	req_path = ""
	if getattr(frappe.local, "request", None):
		req_path = (frappe.local.request.path or "").strip("/")

	is_admin = req_path == "admin" or req_path.startswith("admin/")
	is_preview = req_path == "preview" or req_path.startswith("preview/")
	context.is_admin_route = is_admin or is_preview

	if is_admin or is_preview:
		headers = getattr(frappe.local, "response_headers", None)
		if headers is None:
			frappe.local.response_headers = {}
			headers = frappe.local.response_headers
		headers["X-Robots-Tag"] = "noindex, nofollow"
		context.seo = {
			"title": "ERPExtra Admin" if is_admin else "Page Preview — ERPExtra",
			"description": "",
			"canonical_url": "",
			"og_type": "website",
			"og_image": "",
		}
		context.boot_json = "{}"
		context.json_ld = ""
	else:
		seo, boot, json_ld = _resolve_public_seo_and_boot(req_path)
		context.seo = seo
		context.boot_json = _safe_json_for_script(boot)
		context.json_ld = json_ld

	return context
