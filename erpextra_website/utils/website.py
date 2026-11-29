import frappe

# Inline critical theme paint + sync script (must run in <head> before body paints).
_THEME_BOOT = """<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&display=swap">
<style id="erp-theme-critical">
html,body,.page-content-wrapper,.page_content,main{background-color:#FFFFFF;color:#0C1216}
html[data-erp-theme="dark"],html[data-erp-theme="dark"] body,html[data-erp-theme="dark"] .page-content-wrapper,html[data-erp-theme="dark"] .page_content,html[data-erp-theme="dark"] main{background-color:#080D0A;color:#F4F7F5}
</style>
<script>
(function(){try{
var t=localStorage.getItem("erpextra-theme-v2");
if(t!=="dark"&&t!=="light"){t="light";}
document.documentElement.setAttribute("data-erp-theme",t);
document.addEventListener("DOMContentLoaded",function(){
if(document.body){document.body.setAttribute("data-erp-theme",t);}
});
}catch(e){document.documentElement.setAttribute("data-erp-theme","light");}})();
</script>"""


def update_context(context=None):
	settings = frappe.client_cache.get_doc("Website Settings")
	context.navbar_template_values = frappe.parse_json(settings.navbar_template_values or "{}")
	context.footer_template_values = frappe.parse_json(settings.footer_template_values or "{}")

	nav_links = []
	for item in settings.top_bar_items or []:
		if item.label and item.url and not item.parent_label:
			nav_links.append({"label": item.label, "url": item.url})
	context.erp_nav_links = nav_links

	# Inject before Frappe stylesheets (head.html renders head_html first).
	context.head_html = _THEME_BOOT + (context.get("head_html") or "")
