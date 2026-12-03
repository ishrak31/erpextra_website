"""Extend Frappe's sitemap.xml with the SPA root and all published Industry pages."""

from urllib import robotparser
from urllib.parse import quote

import frappe
from frappe.utils import get_url, nowdate
from frappe.www.sitemap import get_context as frappe_sitemap_get_context

no_cache = 1
base_template_path = "www/sitemap.xml"


def _get_robot_parser():
	robots_txt = frappe.get_single_value("Website Settings", "robots_txt")
	if not robots_txt:
		return None
	parser = robotparser.RobotFileParser()
	parser.parse(robots_txt.splitlines())
	return parser


def get_context(context):
	res = frappe_sitemap_get_context(context)
	links = list(res.get("links") or [])
	seen = {item["loc"] for item in links if item.get("loc")}
	robot_parser = _get_robot_parser()

	# Ensure the SPA homepage URL is present alongside /erpextra
	home_url = get_url("/").rstrip("/") + "/"
	if home_url not in seen and (not robot_parser or robot_parser.can_fetch("*", "/")):
		links.insert(0, {"loc": home_url, "lastmod": nowdate()})
		seen.add(home_url)

	if frappe.db.exists("DocType", "ERPEXTRA Industry"):
		industries = frappe.get_all(
			"ERPEXTRA Industry",
			filters={"published": 1, "coverage": ["in", ["Flagship", "Configured"]]},
			fields=["slug", "modified"],
			order_by="sort_order asc, title asc",
			limit=500,
		)
		for row in industries:
			if not row.slug:
				continue
			path = f"/industries/{quote(str(row.slug).strip('/'))}"
			if robot_parser and not robot_parser.can_fetch("*", path):
				continue
			loc = get_url(path)
			if loc in seen:
				continue
			seen.add(loc)
			lastmod = f"{row.modified:%Y-%m-%d}" if row.modified else nowdate()
			links.append({"loc": loc, "lastmod": lastmod})

	return {"links": links}
