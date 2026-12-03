app_name = "erpextra_website"
app_title = "Erpextra Website"
app_publisher = "Akash"
app_description = "This is ERPExtra."
app_email = "akash@gmail.com"
app_license = "mit"
app_logo_url = "/assets/erpextra_website/frontend/images/erpextra-logo-badge.png"

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page
# add_to_apps_screen = [
# 	{
# 		"name": "erpextra_website",
# 		"logo": "/assets/erpextra_website/logo.png",
# 		"title": "Erpextra Website",
# 		"route": "/erpextra_website",
# 		"has_permission": "erpextra_website.api.permission.has_app_permission"
# 	}
# ]

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
# app_include_css = "/assets/erpextra_website/css/erpextra_website.css"
app_include_js = "/assets/erpextra_website/js/tailored_demo_notify.js"

# Legacy Jinja site assets (SPA loads its own CSS/JS from /assets/.../frontend/)
# web_include_css = [...]
# web_include_js = [...]

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "erpextra_website/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "erpextra_website/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
home_page = "spa"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# automatically load and sync documents of this doctype from downstream apps
# importable_doctypes = [doctype_1]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "erpextra_website.utils.jinja_methods",
# 	"filters": "erpextra_website.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "erpextra_website.install.before_install"
# after_install = "erpextra_website.install.after_install"

# Uninstallation
# ------------

# before_uninstall = "erpextra_website.uninstall.before_uninstall"
# after_uninstall = "erpextra_website.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "erpextra_website.utils.before_app_install"
# after_app_install = "erpextra_website.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "erpextra_website.utils.before_app_uninstall"
# after_app_uninstall = "erpextra_website.utils.after_app_uninstall"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "erpextra_website.notifications.get_notification_config"

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# Document Events
# ---------------
# Hook on document methods and events

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
# 	}
# }

# Industry catalog/matrix caches embed module names, and SPA routes cache published Web Pages.
doc_events = {
	"EPPEXTRA Modules for Demo": {
		"on_update": "erpextra_website.erpextra_website.industry_api.clear_industry_cache",
		"on_trash": "erpextra_website.erpextra_website.industry_api.clear_industry_cache",
		"after_rename": "erpextra_website.erpextra_website.industry_api.clear_industry_cache",
	},
	"Web Page": {
		"on_update": "erpextra_website.utils.spa_resolver.clear_spa_routes_cache",
		"on_trash": "erpextra_website.utils.spa_resolver.clear_spa_routes_cache",
		"after_rename": "erpextra_website.utils.spa_resolver.clear_spa_routes_cache",
	},
	"Website Settings": {
		"on_update": "erpextra_website.erpextra_website.website_api.clear_website_shell_cache",
	},
	"ERPEXTRA Site Setting": {
		"on_update": "erpextra_website.erpextra_website.website_api.clear_website_shell_cache",
	},
}

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"erpextra_website.tasks.all"
# 	],
# 	"daily": [
# 		"erpextra_website.tasks.daily"
# 	],
# 	"hourly": [
# 		"erpextra_website.tasks.hourly"
# 	],
# 	"weekly": [
# 		"erpextra_website.tasks.weekly"
# 	],
# 	"monthly": [
# 		"erpextra_website.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "erpextra_website.install.before_tests"

# Extend DocType Class
# ------------------------------
#
# Specify custom mixins to extend the standard doctype controller.
# extend_doctype_class = {
# 	"Task": "erpextra_website.custom.task.CustomTaskMixin"
# }

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "erpextra_website.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "erpextra_website.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["erpextra_website.utils.before_request"]
# after_request = ["erpextra_website.utils.after_request"]

# Job Events
# ----------
# before_job = ["erpextra_website.utils.before_job"]
# after_job = ["erpextra_website.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"erpextra_website.auth.validate"
# ]

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

# Translation
# ------------
# List of apps whose translatable strings should be excluded from this app's translations.
# ignore_translatable_strings_from = []

# Live site content is managed via the /admin panel (DB is source of truth; seed JSONs remain in fixtures/).
fixtures = []


# SPA owns public marketing pages; keep context hook for any remaining Jinja pages.
update_website_context = "erpextra_website.utils.website.update_context"

website_path_resolver = "erpextra_website.utils.spa_resolver.resolve_path"

website_route_rules = [
	{"from_route": "/industries/<id>", "to_route": "spa"},
	{"from_route": "/admin", "to_route": "spa"},
	{"from_route": "/admin/<path:subpath>", "to_route": "spa"},
	{"from_route": "/preview/<path:subpath>", "to_route": "spa"},
]
