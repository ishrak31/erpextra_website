"""Media Library API backed by Frappe File with magic-byte validation and usage protection."""

import os
import re

import frappe
from frappe import _

from .common import (
	AdminAPIError,
	check_rate_limit,
	paginate_params,
	require_admin_access,
	require_doc_permission,
	sanitize_rich_text,
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB

ALLOWED_EXTENSIONS = {
	".jpg": "image",
	".jpeg": "image",
	".png": "image",
	".gif": "image",
	".webp": "image",
	".svg": "image",
	".ico": "image",
	".pdf": "document",
}

SVG_FORBIDDEN_RE = re.compile(r"<\s*script|on\w+\s*=|javascript\s*:", re.IGNORECASE)


def _validate_magic_bytes(ext: str, content: bytes) -> bytes:
	"""Verify binary signature matches declared extension to prevent spoofed uploads."""
	if not content:
		raise AdminAPIError("validation", _("Uploaded file is empty."), status_code=422)

	if ext in (".jpg", ".jpeg"):
		if not content.startswith(b"\xff\xd8\xff"):
			raise AdminAPIError("validation", _("File content does not match JPEG format."), status_code=422)
	elif ext == ".png":
		if not content.startswith(b"\x89PNG\r\n\x1a\n"):
			raise AdminAPIError("validation", _("File content does not match PNG format."), status_code=422)
	elif ext == ".gif":
		if not (content.startswith(b"GIF87a") or content.startswith(b"GIF89a")):
			raise AdminAPIError("validation", _("File content does not match GIF format."), status_code=422)
	elif ext == ".webp":
		if not (len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP"):
			raise AdminAPIError("validation", _("File content does not match WebP format."), status_code=422)
	elif ext == ".ico":
		if not (content.startswith(b"\x00\x00\x01\x00") or content.startswith(b"\x89PNG\r\n\x1a\n")):
			raise AdminAPIError("validation", _("File content does not match ICO format."), status_code=422)
	elif ext == ".pdf":
		if not content.startswith(b"%PDF-"):
			raise AdminAPIError("validation", _("File content does not match PDF format."), status_code=422)
	elif ext == ".svg":
		try:
			text = content.decode("utf-8")
		except UnicodeDecodeError:
			raise AdminAPIError("validation", _("SVG must be valid UTF-8 text."), status_code=422)
		if "<svg" not in text.lower():
			raise AdminAPIError("validation", _("File content does not contain a valid <svg> root."), status_code=422)
		if SVG_FORBIDDEN_RE.search(text):
			raise AdminAPIError("validation", _("SVG contains disallowed script or event handler content."), status_code=422)
		return sanitize_rich_text(text).encode("utf-8")

	return content


def _scan_all_media_references() -> dict[str, list[dict]]:
	"""Build a map of file_url -> list of usage locations in batch (no N+1)."""
	refs: dict[str, list[dict]] = {}

	def _add(url: str | None, source: str, label: str, to: str):
		if not url:
			return
		clean = str(url).strip()
		if not clean:
			return
		entry = {"source": source, "label": label, "to": to}
		existing = refs.setdefault(clean, [])
		if entry not in existing:
			existing.append(entry)

	# 1. Web Pages (meta_image + blocks)
	pages = frappe.get_all("Web Page", fields=["name", "title", "meta_image"], limit_page_length=500)
	page_titles = {p.name: p.title or p.name for p in pages}
	for p in pages:
		if p.meta_image:
			_add(p.meta_image, "Web Page SEO", page_titles[p.name], f"/admin/pages/{p.name}")

	blocks = frappe.get_all(
		"Web Page Block",
		filters={"parenttype": "Web Page"},
		fields=["parent", "web_template", "background_image", "web_template_values"],
		limit_page_length=2000,
	)
	url_re = re.compile(r'/(?:files|private/files|assets)/[^"\'\s<>\\)]+')
	for b in blocks:
		title = page_titles.get(b.parent, b.parent)
		if b.background_image:
			_add(b.background_image, f"Page Block ({b.web_template})", title, f"/admin/pages/{b.parent}")
		if b.web_template_values:
			for match in url_re.findall(str(b.web_template_values)):
				_add(match, f"Page Block ({b.web_template})", title, f"/admin/pages/{b.parent}")

	# 2. Website Settings
	ws = frappe.get_doc("Website Settings")
	for fld, lbl in (("favicon", "Favicon"), ("banner_image", "Banner Image"), ("footer_logo", "Footer Logo")):
		val = getattr(ws, fld, None)
		if val:
			_add(val, "Website Settings", lbl, "/admin/settings")
	for blob_fld in ("navbar_template_values", "footer_template_values", "brand_html"):
		blob = getattr(ws, blob_fld, None)
		if blob:
			for match in url_re.findall(str(blob)):
				_add(match, "Website Settings", blob_fld, "/admin/navigation")

	# 3. ERPEXTRA Site Setting
	if frappe.db.exists("DocType", "ERPEXTRA Site Setting"):
		try:
			ss = frappe.get_doc("ERPEXTRA Site Setting")
			if ss.default_meta_image:
				_add(ss.default_meta_image, "Site Settings", "Default Meta Image", "/admin/settings")
		except Exception:
			pass

	return refs


def list_media(search="", file_type="all", page=1, page_size=30):
	require_admin_access("media", "read")
	require_doc_permission("File", "read")
	page_num, ps, offset = paginate_params(page, page_size)

	db_filters = {"is_folder": 0}
	or_filters = None
	q = (search or "").strip()
	if q:
		like = f"%{q}%"
		or_filters = {"file_name": ["like", like], "file_url": ["like", like]}

	files = frappe.get_list(
		"File",
		filters=db_filters,
		or_filters=or_filters,
		fields=["name", "file_name", "file_url", "file_size", "file_type", "is_private", "creation", "modified", "owner"],
		order_by="creation desc",
		limit_page_length=500,
	)

	refs = _scan_all_media_references()

	filtered = []
	for f in files:
		ext = os.path.splitext(f.file_name or f.file_url or "")[1].lower()
		kind = ALLOWED_EXTENSIONS.get(ext, "other")
		if file_type == "image" and kind != "image":
			continue
		if file_type == "document" and kind != "document":
			continue
		used_in = refs.get(f.file_url or "", [])
		filtered.append(
			{
				"name": f.name,
				"file_name": f.file_name or "",
				"file_url": f.file_url or "",
				"file_size": int(f.file_size or 0),
				"file_type": f.file_type or ext.lstrip(".").upper(),
				"kind": kind,
				"is_private": bool(f.is_private),
				"used_in": used_in,
				"usage_count": len(used_in),
				"creation": str(f.creation),
				"owner": f.owner or "",
			}
		)

	total = len(filtered)
	return {
		"ok": True,
		"data": {
			"rows": filtered[offset : offset + ps],
			"total": total,
			"page": page_num,
			"page_size": ps,
		},
	}


def upload_media(filename: str | None = None, content_bytes: bytes | None = None, is_private: int = 0):
	"""Upload a file via multipart form-data (or direct bytes in tests) with strict validation."""
	require_admin_access("media", "create")
	require_doc_permission("File", "create")
	check_rate_limit("media_upload", limit=30, window_seconds=60)

	if content_bytes is None:
		uploaded = frappe.request.files.get("file") if getattr(frappe.local, "request", None) else None
		if not uploaded:
			raise AdminAPIError("validation", _("No file uploaded."), status_code=422)
		filename = uploaded.filename or "upload"
		content_bytes = uploaded.read()

	safe_name = os.path.basename(str(filename or "upload")).strip()
	_, ext = os.path.splitext(safe_name)
	ext = ext.lower()
	if ext not in ALLOWED_EXTENSIONS:
		raise AdminAPIError(
			"validation",
			_("File type '{0}' is not allowed. Supported: {1}.").format(ext or "(none)", ", ".join(sorted(ALLOWED_EXTENSIONS))),
			status_code=422,
		)

	if len(content_bytes) > MAX_UPLOAD_BYTES:
		raise AdminAPIError(
			"validation",
			_("File exceeds the maximum allowed size of 10 MB."),
			status_code=422,
		)

	validated_bytes = _validate_magic_bytes(ext, content_bytes)

	doc = frappe.get_doc(
		{
			"doctype": "File",
			"file_name": safe_name,
			"is_private": int(bool(is_private)),
			"content": validated_bytes,
		}
	)
	doc.insert()
	frappe.db.commit()

	return {
		"ok": True,
		"data": {
			"name": doc.name,
			"file_name": doc.file_name,
			"file_url": doc.file_url,
			"file_size": int(doc.file_size or len(validated_bytes)),
			"kind": ALLOWED_EXTENSIONS.get(ext, "other"),
			"is_private": bool(doc.is_private),
			"used_in": [],
			"usage_count": 0,
			"creation": str(doc.creation),
		},
	}


def delete_media(name: str):
	require_admin_access("media", "delete")
	doc = frappe.get_doc("File", name)
	require_doc_permission(doc, "delete")

	refs = _scan_all_media_references()
	used_in = refs.get(doc.file_url or "", [])
	if used_in:
		locations = ", ".join(f"{u['label']} ({u['source']})" for u in used_in[:3])
		raise AdminAPIError(
			"conflict",
			_("Cannot delete '{0}' because it is currently used in: {1}.").format(doc.file_name, locations),
			status_code=409,
			meta={"used_in": used_in},
		)

	doc.delete()
	frappe.db.commit()
	return {"ok": True, "data": {"deleted": name}}
