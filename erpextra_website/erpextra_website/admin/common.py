"""Shared RBAC, error model, concurrency, sanitization, rate limiting, and preview signing."""

import hashlib
import hmac
import re
import time

import frappe
from frappe import _
from frappe.utils import sanitize_html as frappe_sanitize_html

MANAGED_ADMIN_ROLES = (
	"System Manager",
	"Website Manager",
	"Website Editor",
	"Sales Rep",
)

# Single source of truth for role -> module -> action permissions.
PERMISSION_MATRIX = {
	"dashboard": {
		"read": {"System Manager", "Website Manager", "Website Editor", "Sales Rep"},
	},
	"leads": {
		"read": {"System Manager", "Website Manager", "Sales Rep"},
		"write": {"System Manager", "Website Manager", "Sales Rep"},
		"export": {"System Manager", "Website Manager", "Sales Rep"},
		"delete": {"System Manager", "Website Manager"},
	},
	"pages": {
		"read": {"System Manager", "Website Manager", "Website Editor"},
		"create": {"System Manager", "Website Manager", "Website Editor"},
		"write": {"System Manager", "Website Manager", "Website Editor"},
		"delete": {"System Manager", "Website Manager"},
	},
	"catalog": {
		"read": {"System Manager", "Website Manager", "Website Editor"},
		"create": {"System Manager", "Website Manager", "Website Editor"},
		"write": {"System Manager", "Website Manager", "Website Editor"},
		"delete": {"System Manager", "Website Manager"},
	},
	"navigation": {
		"read": {"System Manager", "Website Manager"},
		"write": {"System Manager", "Website Manager"},
	},
	"media": {
		"read": {"System Manager", "Website Manager", "Website Editor"},
		"create": {"System Manager", "Website Manager", "Website Editor"},
		"delete": {"System Manager", "Website Manager"},
	},
	"seo": {
		"read": {"System Manager", "Website Manager"},
		"write": {"System Manager", "Website Manager"},
	},
	"settings": {
		"read": {"System Manager", "Website Manager"},
		"write": {"System Manager", "Website Manager"},
		"manage_currencies": {"System Manager"},
	},
	"users": {
		"read": {"System Manager"},
		"write": {"System Manager"},
		"create": {"System Manager"},
	},
	"audit": {
		"read": {"System Manager", "Website Manager"},
		"restore": {"System Manager", "Website Manager"},
	},
}

RESERVED_ROUTES = frozenset(
	{
		"admin",
		"api",
		"app",
		"assets",
		"desk",
		"files",
		"industries",
		"login",
		"logout",
		"preview",
		"private",
		"robots.txt",
		"sitemap.xml",
		"socket.io",
		"spa",
	}
)

ROUTE_SEGMENT_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DANGEROUS_URL_RE = re.compile(r"^\s*(?:javascript|vbscript|data)\s*:", re.IGNORECASE)


class AdminAPIError(Exception):
	"""Structured API exception mapped to clean JSON responses."""

	def __init__(self, code: str, message: str, status_code: int = 400, field_errors: dict | None = None, meta: dict | None = None):
		super().__init__(message)
		self.code = code
		self.message = message
		self.status_code = status_code
		self.field_errors = field_errors or {}
		self.meta = meta or {}


def get_user_roles(user: str | None = None) -> set[str]:
	user = user or frappe.session.user
	if not user or user == "Guest":
		return set()
	roles = set(frappe.get_roles(user))
	if user == "Administrator":
		roles.add("System Manager")
	return roles


def compute_permissions(user: str | None = None) -> dict[str, dict[str, bool]]:
	roles = get_user_roles(user)
	out: dict[str, dict[str, bool]] = {}
	for module, actions in PERMISSION_MATRIX.items():
		out[module] = {action: bool(roles & allowed) for action, allowed in actions.items()}
	return out


def has_admin_access(user: str | None = None) -> bool:
	roles = get_user_roles(user)
	return bool(roles & set(MANAGED_ADMIN_ROLES))


def require_admin_access(module: str, action: str = "read") -> set[str]:
	user = frappe.session.user
	if not user or user == "Guest":
		raise AdminAPIError("unauthenticated", _("Please sign in to access the admin panel."), status_code=401)

	roles = get_user_roles(user)
	allowed = PERMISSION_MATRIX.get(module, {}).get(action, set())
	if not (roles & allowed):
		raise AdminAPIError(
			"permission",
			_("You do not have permission to perform this action ({0}:{1}).").format(module, action),
			status_code=403,
		)
	return roles


def require_doc_permission(doc_or_doctype, ptype: str = "read", doc=None):
	"""Enforce Frappe's native document permission check without bypassing."""
	if isinstance(doc_or_doctype, str):
		if not frappe.has_permission(doc_or_doctype, ptype=ptype, doc=doc):
			raise AdminAPIError(
				"permission",
				_("Insufficient permission ({0}) for {1}.").format(ptype, doc_or_doctype),
				status_code=403,
			)
	else:
		if not doc_or_doctype.has_permission(ptype):
			raise AdminAPIError(
				"permission",
				_("Insufficient permission ({0}) for {1}.").format(ptype, doc_or_doctype.doctype),
				status_code=403,
			)


def check_optimistic_concurrency(doc, expected_modified: str | None):
	"""Reject stale writes when the document changed after the editor loaded it."""
	if not expected_modified:
		return
	current = str(doc.modified or "").strip()
	expected = str(expected_modified).strip()
	if current and expected and current != expected:
		raise AdminAPIError(
			"conflict",
			_("This record was modified by {0} at {1}. Review changes before saving.").format(
				doc.modified_by or "another user", current
			),
			status_code=409,
			meta={
				"server_modified": current,
				"server_modified_by": doc.modified_by or "",
				"expected_modified": expected,
			},
		)


def parse_json_arg(value, default=None):
	if value is None or value == "":
		return {} if default is None else default
	if isinstance(value, (dict, list)):
		return value
	try:
		return frappe.parse_json(value)
	except Exception:
		raise AdminAPIError("validation", _("Invalid JSON payload."), status_code=422)


def paginate_params(page=1, page_size=25, max_size=100) -> tuple[int, int, int]:
	try:
		p = max(1, int(page or 1))
	except (TypeError, ValueError):
		p = 1
	try:
		ps = max(1, min(max_size, int(page_size or 25)))
	except (TypeError, ValueError):
		ps = 25
	return p, ps, (p - 1) * ps


def validate_route_slug(route: str, allow_existing_protected: bool = False) -> str:
	clean = str(route or "").strip().strip("/").lower()
	if not clean:
		raise AdminAPIError(
			"validation",
			_("Route is required."),
			status_code=422,
			field_errors={"route": _("Route cannot be empty.")},
		)
	if len(clean) > 120:
		raise AdminAPIError(
			"validation",
			_("Route must be 120 characters or fewer."),
			status_code=422,
			field_errors={"route": _("Maximum 120 characters.")},
		)

	segments = clean.split("/")
	for seg in segments:
		if not ROUTE_SEGMENT_RE.match(seg):
			raise AdminAPIError(
				"validation",
				_("Route segments must use lowercase letters, numbers, and single hyphens."),
				status_code=422,
				field_errors={"route": _("Use lowercase letters, numbers, hyphens, and slashes only.")},
			)

	first = segments[0]
	# "industries" root page already exists as a CMS page, allow updating it but block sub-paths or other reserved prefixes
	if first in RESERVED_ROUTES:
		if not (allow_existing_protected and clean == "industries"):
			raise AdminAPIError(
				"validation",
				_("Route prefix '{0}' is reserved by the application.").format(first),
				status_code=422,
				field_errors={"route": _("'{0}' is a reserved system path.").format(first)},
			)

	return clean


def validate_safe_url(url: str, field: str = "url", allow_empty: bool = True) -> str:
	val = str(url or "").strip()
	if not val:
		if allow_empty:
			return ""
		raise AdminAPIError("validation", _("URL is required."), status_code=422, field_errors={field: _("Required.")})
	if DANGEROUS_URL_RE.match(val):
		raise AdminAPIError(
			"validation",
			_("Unsafe URL scheme is not allowed."),
			status_code=422,
			field_errors={field: _("Only http(s), mailto, tel, or relative paths are allowed.")},
		)
	return val


def sanitize_rich_text(value: str | None) -> str:
	if not value:
		return ""
	return frappe_sanitize_html(str(value), always_sanitize=True)


def check_rate_limit(bucket: str, limit: int = 30, window_seconds: int = 60):
	"""Fixed-window Redis rate limiter per user and action."""
	user = frappe.session.user or "Guest"
	window = int(time.time() // window_seconds)
	cache_key = f"erpextra_admin:rl:{bucket}:{user}:{window}"
	count = int(frappe.cache.get_value(cache_key) or 0) + 1
	frappe.cache.set_value(cache_key, count, expires_in_sec=window_seconds + 5)
	if count > limit:
		raise AdminAPIError(
			"rate_limited",
			_("Too many requests. Please wait a moment and try again."),
			status_code=429,
		)


def _preview_secret() -> bytes:
	secret = getattr(frappe.local.conf, "encryption_key", None) or getattr(frappe.local.conf, "db_password", None) or "erpextra-preview-secret"
	return str(secret).encode("utf-8")


def sign_preview_token(route: str, ttl_seconds: int = 1800) -> str:
	clean = str(route or "").strip("/").lower()
	exp = int(time.time()) + ttl_seconds
	payload = f"{clean}:{exp}"
	sig = hmac.new(_preview_secret(), payload.encode("utf-8"), hashlib.sha256).hexdigest()
	return f"{exp}.{sig}"


def verify_preview_token(token: str, route: str) -> bool:
	if not token or "." not in str(token):
		return False
	try:
		exp_str, sig = str(token).split(".", 1)
		exp = int(exp_str)
	except (ValueError, TypeError):
		return False
	if exp < int(time.time()):
		return False
	clean = str(route or "").strip("/").lower()
	payload = f"{clean}:{exp}"
	expected = hmac.new(_preview_secret(), payload.encode("utf-8"), hashlib.sha256).hexdigest()
	return hmac.compare_digest(sig, expected)


def _set_http_status(code: int):
	if getattr(frappe.local, "response", None) is not None:
		frappe.local.response["http_status_code"] = code


def handle_admin_call(fn, *args, **kwargs):
	"""Execute an admin handler and normalize errors into a consistent response contract."""
	try:
		return fn(*args, **kwargs)
	except AdminAPIError as err:
		_set_http_status(err.status_code)
		return {
			"ok": False,
			"error": {
				"code": err.code,
				"message": err.message,
				"field_errors": err.field_errors,
				"meta": err.meta,
			},
		}
	except frappe.DoesNotExistError as err:
		_set_http_status(404)
		return {
			"ok": False,
			"error": {
				"code": "not_found",
				"message": str(err) or _("Record not found."),
				"field_errors": {},
				"meta": {},
			},
		}
	except frappe.PermissionError as err:
		_set_http_status(403)
		return {
			"ok": False,
			"error": {
				"code": "permission",
				"message": str(err) or _("Permission denied."),
				"field_errors": {},
				"meta": {},
			},
		}
	except frappe.ValidationError as err:
		_set_http_status(422)
		return {
			"ok": False,
			"error": {
				"code": "validation",
				"message": str(err) or _("Validation failed."),
				"field_errors": {},
				"meta": {},
			},
		}
	except frappe.DuplicateEntryError as err:
		_set_http_status(409)
		return {
			"ok": False,
			"error": {
				"code": "conflict",
				"message": _("A record with this identifier already exists."),
				"field_errors": {},
				"meta": {"detail": str(err)},
			},
		}
