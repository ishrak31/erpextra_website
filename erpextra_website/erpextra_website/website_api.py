import frappe

WEBSITE_SHELL_CACHE_KEY = "erpextra_website:website_shell"

# Used when Website Settings top bar / footer tables are empty.
DEFAULT_NAV_LINKS = [
	{"label": "Platform", "url": "/platform"},
	{"label": "Industries", "url": "/industries"},
	{"label": "Modules", "url": "/modules"},
	{"label": "How We Work", "url": "/how-we-work"},
	{"label": "Clients", "url": "/clients"},
	{"label": "Partners", "url": "/partners"},
	{"label": "Resources", "url": "/resources"},
]

DEFAULT_FOOTER_ITEMS = [
	{"label": "Platform", "url": "/platform", "parent_label": "Features"},
	{"label": "Modules", "url": "/modules", "parent_label": "Features"},
	{"label": "Industries", "url": "/industries", "parent_label": "Features"},
	{"label": "How We Work", "url": "/how-we-work", "parent_label": "Company"},
	{"label": "Clients", "url": "/clients", "parent_label": "Company"},
	{"label": "Partners", "url": "/partners", "parent_label": "Company"},
	{"label": "Resources", "url": "/resources", "parent_label": "Company"},
]

DEFAULT_NAVBAR = {
	"brand_name": "ERPEXTRA",
	"contact_text": "Contact Us",
	"contact_url": "/request-a-demo",
	"demo_text": "Request Demo",
	"demo_url": "/request-a-demo",
}

DEFAULT_FOOTER = {
	"company_name": "ERPEXTRA",
	"short_description": "One system for finance, supply chain, sales, and service.",
	"company_email": "info@erpextra.com",
	"company_phone_number": "+880 1700 000 000",
	"privacy_policy_url": "/privacy-policy",
	"terms_of_service_url": "#",
	"copyright_message": "© 2026 ERPEXTRA. All rights reserved.",
}


def clear_website_shell_cache(*args, **kwargs):
	frappe.cache.delete_value(WEBSITE_SHELL_CACHE_KEY)


def _parse_json_field(value):
	if not value:
		return {}
	if isinstance(value, (dict, list)):
		return value
	try:
		return frappe.parse_json(value)
	except Exception:
		return {}


def _get_site_settings():
	defaults = {
		"enable_chatbot": True,
		"default_meta_image": "",
		"social_links": {
			"linkedin": "",
			"twitter": "",
			"youtube": "",
			"facebook": "",
			"github": "",
		},
	}
	if not frappe.db.exists("DocType", "ERPEXTRA Site Setting"):
		return defaults
	try:
		doc = frappe.get_cached_doc("ERPEXTRA Site Setting")
		return {
			"enable_chatbot": bool(doc.enable_chatbot if doc.enable_chatbot is not None else 1),
			"default_meta_image": doc.default_meta_image or "",
			"social_links": {
				"linkedin": doc.social_linkedin or "",
				"twitter": doc.social_twitter or "",
				"youtube": doc.social_youtube or "",
				"facebook": doc.social_facebook or "",
				"github": doc.social_github or "",
			},
		}
	except Exception:
		return defaults


def _build_website_shell():
	settings = frappe.get_cached_doc("Website Settings")

	nav_links = []
	for item in settings.top_bar_items or []:
		if item.label and item.url and not item.parent_label:
			nav_links.append(
				{
					"label": item.label,
					"url": item.url,
					"open_in_new_tab": bool(getattr(item, "open_in_new_tab", 0)),
				}
			)

	footer_items = []
	for item in settings.footer_items or []:
		if item.label and item.url:
			footer_items.append(
				{
					"label": item.label,
					"url": item.url,
					"parent_label": item.parent_label or "",
				}
			)

	navbar = _parse_json_field(settings.navbar_template_values)
	footer = _parse_json_field(settings.footer_template_values)

	return {
		"navbar": {**DEFAULT_NAVBAR, **navbar},
		"footer": {**DEFAULT_FOOTER, **footer},
		"nav_links": nav_links or list(DEFAULT_NAV_LINKS),
		"footer_items": footer_items or list(DEFAULT_FOOTER_ITEMS),
		"brand_html": settings.brand_html,
		"copyright": settings.copyright,
		"site_settings": _get_site_settings(),
	}


@frappe.whitelist(allow_guest=True)
def get_website_shell():
	"""Navbar, footer, nav links, and site settings from Website Settings (cached)."""
	return frappe.cache.get_value(WEBSITE_SHELL_CACHE_KEY, generator=_build_website_shell)


@frappe.whitelist(allow_guest=True)
def get_web_page(route=None, preview_token=None):
	"""Return a published Web Page (or an unpublished page with a valid signed preview_token)."""
	if not route or route in ("/", ""):
		route = "erpextra"

	route = str(route).strip("/")

	allow_unpublished = False
	if preview_token:
		from erpextra_website.erpextra_website.admin.common import verify_preview_token

		allow_unpublished = verify_preview_token(preview_token, route)

	filters = {"route": route}
	if not allow_unpublished:
		filters["published"] = 1

	name = frappe.db.get_value("Web Page", filters, "name")
	if not name:
		fallback_filters = {"name": route}
		if not allow_unpublished:
			fallback_filters["published"] = 1
		name = frappe.db.get_value("Web Page", fallback_filters, "name")

	if not name:
		frappe.throw(f"Page not found: {route}", frappe.DoesNotExistError)

	doc = frappe.get_doc("Web Page", name) if allow_unpublished else frappe.get_cached_doc("Web Page", name)
	blocks = []
	for block in doc.page_blocks or []:
		if getattr(block, "hide_block", 0):
			continue
		blocks.append(
			{
				"web_template": block.web_template,
				"values": _parse_json_field(block.web_template_values),
				"css_class": block.css_class,
				"section_id": block.section_id,
				"add_container": block.add_container,
				"add_top_padding": block.add_top_padding,
				"add_bottom_padding": block.add_bottom_padding,
				"add_border_at_top": block.add_border_at_top,
				"add_border_at_bottom": block.add_border_at_bottom,
				"add_shade": block.add_shade,
				"add_background_image": block.add_background_image,
				"background_image": block.background_image,
			}
		)

	return {
		"name": doc.name,
		"title": doc.title,
		"route": doc.route,
		"published": bool(doc.published),
		"is_preview": bool(allow_unpublished),
		"meta_title": doc.meta_title,
		"meta_description": doc.meta_description,
		"meta_image": doc.meta_image,
		"blocks": blocks,
	}


@frappe.whitelist(allow_guest=True, methods=["GET"])
def get_industry_details(industry_id=None):
	"""Deprecated alias kept for old links; use industry_api.get_industry."""
	from erpextra_website.erpextra_website.industry_api import get_industry

	return get_industry(slug=industry_id)
