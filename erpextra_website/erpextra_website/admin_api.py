"""Whitelisted ERPExtra Admin Panel API facade.

Security invariants:
- No endpoint uses allow_guest=True (except get_admin_session which safely reports unauthenticated state).
- Every endpoint checks role permissions against PERMISSION_MATRIX AND native Frappe DocType permissions.
- All mutating endpoints require HTTP POST.
"""

import frappe

from .admin import audit, catalog, dashboard, leads, media, navigation, pages, seo, settings, users
from .admin.common import handle_admin_call


# ---------------------------------------------------------------------------
# Session, Dashboard & Global Search
# ---------------------------------------------------------------------------


@frappe.whitelist(allow_guest=True, methods=["GET", "POST"])
def get_admin_session():
	"""Safe session bootstrap: tells the Vue router whether to show /admin or redirect to /login."""
	return {"ok": True, "data": dashboard.get_session_info()}


@frappe.whitelist(methods=["GET", "POST"])
def get_dashboard():
	return handle_admin_call(dashboard.get_dashboard_summary)


@frappe.whitelist(methods=["GET", "POST"])
def global_search(query=""):
	return handle_admin_call(dashboard.global_search, query=query)


# ---------------------------------------------------------------------------
# Leads Inbox
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def list_leads(filters=None, search="", order_by="creation desc", page=1, page_size=25):
	return handle_admin_call(leads.list_leads, filters=filters, search=search, order_by=order_by, page=page, page_size=page_size)


@frappe.whitelist(methods=["GET", "POST"])
def get_lead(lead_type, name):
	return handle_admin_call(leads.get_lead, lead_type=lead_type, name=name)


@frappe.whitelist(methods=["POST"])
def update_lead(lead_type, name, data=None, modified=None):
	return handle_admin_call(leads.update_lead, lead_type=lead_type, name=name, data=data, modified=modified)


@frappe.whitelist(methods=["POST"])
def bulk_update_leads(items=None, status="", assigned_to=None):
	return handle_admin_call(leads.bulk_update_leads, items=items, status=status, assigned_to=assigned_to)


@frappe.whitelist(methods=["POST"])
def delete_lead(lead_type, name):
	return handle_admin_call(leads.delete_lead, lead_type=lead_type, name=name)


@frappe.whitelist(methods=["POST"])
def export_leads_csv(filters=None, search=""):
	return handle_admin_call(leads.export_leads_csv, filters=filters, search=search)


# ---------------------------------------------------------------------------
# Pages & Block Editor
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def list_pages(filters=None, search="", order_by="modified desc", page=1, page_size=25):
	return handle_admin_call(pages.list_pages, filters=filters, search=search, order_by=order_by, page=page, page_size=page_size)


@frappe.whitelist(methods=["GET", "POST"])
def get_page(name):
	return handle_admin_call(pages.get_page, name=name)


@frappe.whitelist(methods=["GET", "POST"])
def list_web_templates():
	return handle_admin_call(pages.list_web_templates)


@frappe.whitelist(methods=["POST"])
def create_page(data=None):
	return handle_admin_call(pages.create_page, data=data)


@frappe.whitelist(methods=["POST"])
def save_page(name, data=None, modified=None):
	return handle_admin_call(pages.save_page, name=name, data=data, modified=modified)


@frappe.whitelist(methods=["POST"])
def duplicate_page(name, new_title="", new_route=""):
	return handle_admin_call(pages.duplicate_page, name=name, new_title=new_title, new_route=new_route)


@frappe.whitelist(methods=["POST"])
def delete_page(name):
	return handle_admin_call(pages.delete_page, name=name)


@frappe.whitelist(methods=["POST"])
def create_preview_token(name):
	return handle_admin_call(pages.create_preview_token, name=name)


# ---------------------------------------------------------------------------
# Catalog: Industry Groups, Industries, Demo Modules & Pricing
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def list_groups():
	return handle_admin_call(catalog.list_groups)


@frappe.whitelist(methods=["POST"])
def save_group(name=None, data=None, modified=None):
	return handle_admin_call(catalog.save_group, name=name, data=data, modified=modified)


@frappe.whitelist(methods=["POST"])
def delete_group(name):
	return handle_admin_call(catalog.delete_group, name=name)


@frappe.whitelist(methods=["GET", "POST"])
def list_industries(filters=None, search="", order_by="sort_order asc", page=1, page_size=50):
	return handle_admin_call(catalog.list_industries, filters=filters, search=search, order_by=order_by, page=page, page_size=page_size)


@frappe.whitelist(methods=["GET", "POST"])
def get_industry(name):
	return handle_admin_call(catalog.get_industry_detail, name=name)


@frappe.whitelist(methods=["POST"])
def save_industry(name=None, data=None, modified=None):
	return handle_admin_call(catalog.save_industry, name=name, data=data, modified=modified)


@frappe.whitelist(methods=["POST"])
def delete_industry(name):
	return handle_admin_call(catalog.delete_industry, name=name)


@frappe.whitelist(methods=["GET", "POST"])
def get_coverage_matrix():
	return handle_admin_call(catalog.get_coverage_matrix)


@frappe.whitelist(methods=["GET", "POST"])
def list_modules():
	return handle_admin_call(catalog.list_modules)


@frappe.whitelist(methods=["POST"])
def save_module(name=None, data=None, modified=None):
	return handle_admin_call(catalog.save_module, name=name, data=data, modified=modified)


@frappe.whitelist(methods=["POST"])
def bulk_update_modules(updates=None):
	return handle_admin_call(catalog.bulk_update_modules, updates=updates)


@frappe.whitelist(methods=["POST"])
def delete_module(name):
	return handle_admin_call(catalog.delete_module, name=name)


# ---------------------------------------------------------------------------
# Navigation & Footer
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def get_navigation():
	return handle_admin_call(navigation.get_navigation)


@frappe.whitelist(methods=["POST"])
def save_navigation(data=None, modified=None):
	return handle_admin_call(navigation.save_navigation, data=data, modified=modified)


# ---------------------------------------------------------------------------
# Media Library
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def list_media(search="", file_type="all", page=1, page_size=30):
	return handle_admin_call(media.list_media, search=search, file_type=file_type, page=page, page_size=page_size)


@frappe.whitelist(methods=["POST"])
def upload_media(is_private=0):
	return handle_admin_call(media.upload_media, is_private=is_private)


@frappe.whitelist(methods=["POST"])
def delete_media(name):
	return handle_admin_call(media.delete_media, name=name)


# ---------------------------------------------------------------------------
# SEO & Redirects
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def get_seo_overview():
	return handle_admin_call(seo.get_seo_overview)


@frappe.whitelist(methods=["POST"])
def save_redirects(redirects=None, modified=None):
	return handle_admin_call(seo.save_redirects, redirects=redirects, modified=modified)


@frappe.whitelist(methods=["POST"])
def save_robots_txt(robots_txt="", modified=None):
	return handle_admin_call(seo.save_robots_txt, robots_txt=robots_txt, modified=modified)


# ---------------------------------------------------------------------------
# Site Settings & Cache
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def get_settings():
	return handle_admin_call(settings.get_settings)


@frappe.whitelist(methods=["POST"])
def save_settings(data=None):
	return handle_admin_call(settings.save_settings, data=data)


@frappe.whitelist(methods=["POST"])
def clear_site_cache():
	return handle_admin_call(settings.clear_site_cache)


# ---------------------------------------------------------------------------
# Users & Access (System Manager)
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def list_users(search="", role="", page=1, page_size=50):
	return handle_admin_call(users.list_users, search=search, role=role, page=page, page_size=page_size)


@frappe.whitelist(methods=["POST"])
def invite_user(data=None):
	return handle_admin_call(users.invite_user, data=data)


@frappe.whitelist(methods=["POST"])
def update_user_access(name, roles=None, enabled=None, modified=None):
	return handle_admin_call(users.update_user_access, name=name, roles=roles, enabled=enabled, modified=modified)


@frappe.whitelist(methods=["POST"])
def update_security_settings(enable_two_factor_auth=None):
	return handle_admin_call(users.update_security_settings, enable_two_factor_auth=enable_two_factor_auth)


# ---------------------------------------------------------------------------
# Audit Log & Version Restore
# ---------------------------------------------------------------------------


@frappe.whitelist(methods=["GET", "POST"])
def list_versions(doctype="", docname="", user="", page=1, page_size=25):
	return handle_admin_call(audit.list_versions, doctype=doctype, docname=docname, user=user, page=page, page_size=page_size)


@frappe.whitelist(methods=["POST"])
def restore_version(version_name):
	return handle_admin_call(audit.restore_version, version_name=version_name)
