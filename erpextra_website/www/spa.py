import frappe

no_cache = 1
sitemap = 0


def get_context(context):
	context.no_header = 1
	context.no_footer = 1
	context.no_breadcrumbs = 1
	context.full_width = 1
	context.csrf_token = frappe.sessions.get_csrf_token()

	req_path = ""
	if getattr(frappe.local, "request", None):
		req_path = (frappe.local.request.path or "").strip("/")

	is_admin = req_path == "admin" or req_path.startswith("admin/") or req_path.startswith("preview/")
	context.is_admin_route = is_admin
	if is_admin:
		headers = getattr(frappe.local, "response_headers", None)
		if headers is None:
			frappe.local.response_headers = {}
			headers = frappe.local.response_headers
		headers["X-Robots-Tag"] = "noindex, nofollow"

	return context
