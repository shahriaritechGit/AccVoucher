window.Utils = (function () {
    let appSettings = window.appSettings || {};

    // Number formatting
    function getFormat() {
        return window.appSettings?.doubleValueFormat || '#,##0.00;(#,##0.00); ';
    }

    function getDecimalPlaces(format) {
        const fmt = format || getFormat();
        const match = fmt.match(/\.(\d+)/);
        return match ? match[1].length : 0;
    }

    function formatNumber(value, format) {
        if (value === null || value === undefined || value === '') return '';

        const fmt = format || getFormat();
        const decimalPlaces = getDecimalPlaces(fmt);

        const num = parseFloat(value);
        if (isNaN(num)) return '';

        // ← Changed: zero returns empty string
        if (num === 0) {
            return '';
        }

        // Format absolute value
        const abs = Math.abs(num);
        const fixed = abs.toFixed(decimalPlaces);
        const [int, dec = ''] = fixed.split('.');
        const formatted = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',') +
            (decimalPlaces > 0 ? '.' + dec.padEnd(decimalPlaces, '0') : '');

        // Wrap negative values in parentheses
        return num < 0 ? `(${formatted})` : formatted;
    }

    // -----------------------------------------------------------------
    // DATE UTILITIES
    // -----------------------------------------------------------------

    const monthsMap = {
        jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
        jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
    };

    /**
     * Original function you already use in some places
     * Parses DD-MMM-YYYY format (e.g., "01-Dec-2025" or "1-Dec-2025")
     */
    function parseDateDDMMMYYYY(dateStr) {
        if (!dateStr || typeof dateStr !== 'string') return null;
        const trimmed = dateStr.trim();

        let match = trimmed.match(/^(\d{1,2})[-/]([A-Za-z]{3})[-/](\d{4})$/);
        if (match) {
            const [, dayStr, monthAbbr, yearStr] = match;
            const day = parseInt(dayStr, 10);
            const year = parseInt(yearStr, 10);
            const months = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
            const month = months[monthAbbr.charAt(0).toUpperCase() + monthAbbr.slice(1).toLowerCase()];
            if (month === undefined) return null;
            return new Date(Date.UTC(year, month, day));   // ← UTC
        }

        match = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); // Allow time part
        if (match) {
            const [, y, m, d] = match.map(Number);
            return new Date(Date.UTC(y, m - 1, d));
        }
        return null;
    }

    /**
     * Generic parseDate() used in moneycollection.js (e.g., Utils.parseDate($('#rcvDate').val()))
     * More flexible: supports DD-MMM-YYYY, spaces, slashes, and ISO format
     */
    function parseDate(dateStr) {
        if (!dateStr || typeof dateStr !== 'string') return null;
        const trimmed = dateStr.trim();
        if (trimmed === '') return null;

        // 1. Try ISO format first (YYYY-MM-DD) - common from datepickers
        let match = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (match) {
            const [, year, month, day] = match.map(Number);
            return new Date(Date.UTC(year, month - 1, day));
        }

        // 2. Flexible DD-MMM-YYYY with spaces, dashes, slashes
        match = trimmed.match(/^(\d{1,2})[\/\s-]([A-Za-z]{3,9})[\/\s-](\d{4})$/);
        if (match) {
            let [, dayStr, monthPart, yearStr] = match;
            const day = parseInt(dayStr, 10);
            const year = parseInt(yearStr, 10);
            const monthKey = monthPart.slice(0, 3).toLowerCase();
            const month = monthsMap[monthKey];
            if (month === undefined) return null;
            if (day < 1 || day > 31) return null;
            return new Date(Date.UTC(year, month, day));
        }

        // 3. Fallback: use built-in parser and normalize to UTC midnight
        const fallback = new Date(dateStr);
        if (!isNaN(fallback.getTime())) {
            return new Date(Date.UTC(fallback.getFullYear(), fallback.getMonth(), fallback.getDate()));
        }

        return null;
    }

    /**
     * Format → DD-MMM-YYYY (e.g., 21-Dec-2025)
     */
    function formatDateToDDMMMYYYY(date) {
        if (!date) return '';

        let d;
        if (typeof date === 'string') {
            const iso = date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (iso) {
                const [, y, m, day] = iso.map(Number);
                d = new Date(Date.UTC(y, m - 1, day));
            } else {
                // parseDateDDMMMYYYY which returns Date.UTC midnight (timezone-safe).
                // Never use new Date() on a non-ISO string — browser parses it as
                // local time, and getUTCDate() then returns the wrong day in UTC+N zones.
                d = parseDateDDMMMYYYY(date);
                if (!d) return ''; // unparseable string
            }
        } else {
            d = date; // already a Date object — caller must pass UTC-midnight Date
        }

        if (!d || isNaN(d.getTime())) return '';

        // HARD BLOCK — sentinel dates
        if ((d.getUTCFullYear() === 1900 || d.getUTCFullYear() === 1990) &&
            d.getUTCMonth() === 0 && d.getUTCDate() === 1) {
            return '';
        }

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        return `${String(d.getUTCDate()).padStart(2, '0')}-${months[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
    }

    /**
     * Format → DD-MMM-YY (e.g., 21-Dec-25)
     */
    function formatDateToDDMMMYY(date) {
        if (!date) return '';
        let d;
        if (typeof date === 'string') {
            const iso = date.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
            if (iso) {
                const [, y, m, day] = iso.map(Number);
                d = new Date(Date.UTC(y, m - 1, day));
            } else {
                d = new Date(date);
            }
        } else {
            d = date;
        }
        if (!d || isNaN(d.getTime())) return '';
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${String(d.getUTCDate()).padStart(2, '0')}-${months[d.getUTCMonth()]}-${String(d.getUTCFullYear()).slice(-2)}`;
    }

    /**
     * Format → DD-MMM-YYYY HH:MM AM/PM (e.g., 21-Dec-2025 03:20 PM)
     */
    function formatDateToDDMMMYYYYHHMMAMPM(date) {
        if (!date) return '';
        // Strip Z / offset so the browser parses the API's local-BD timestamp as local time
        const s = String(date).replace(/Z$/i, '').replace(/[+-]\d{2}:\d{2}$/, '').replace(' ', 'T');
        const d = new Date(s);
        if (isNaN(d.getTime())) return '';
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const day = String(d.getDate()).padStart(2, '0');
        const month = months[d.getMonth()];
        const year = d.getFullYear();
        let hours = d.getHours();
        const minutes = String(d.getMinutes()).padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12 || 12;
        const paddedHours = String(hours).padStart(2, '0');
        return `${day}-${month}-${year} ${paddedHours}:${minutes} ${ampm}`;
    }

    /**
     * Format → MMM yyyy (e.g., Jan 2026)
     */
    function formatDateToMMMYYYY(date) {
        if (!date) return '-';
        const d = new Date(date);
        if (isNaN(d.getTime())) return '-';
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${months[d.getMonth()]} ${d.getFullYear()}`;
    }
    /**
     * NEW: Safe formatter — NEVER shows 01-Jan-1900
     * Returns '-' for any invalid or 1900 date
     */
    function safeFormatDate(dateInput) {
        if (!dateInput) return '-';

        const dateStr = dateInput.toString().trim();

        // Immediate reject if string contains '1900'
        if (dateStr.includes('1900')) return '-';

        let date;
        try {
            date = new Date(dateStr);
        } catch (e) {
            return '-';
        }

        if (isNaN(date.getTime())) return '-';

        // Final check: year 1900
        if (date.getFullYear() === 1900) return '-';

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const day = String(date.getDate()).padStart(2, '0');
        const month = months[date.getMonth()];
        const year = date.getFullYear();

        return `${day}-${month}-${year}`;
    }
    function isDefaultSqlDate(dateInput) {
        if (!dateInput) return true;

        const d = new Date(dateInput);
        if (isNaN(d.getTime())) return true;

        const y = d.getFullYear();
        const m = d.getMonth();
        const day = d.getDate();

        // 01-Jan-1900 OR 01-Jan-1990
        return (
            (y === 1900 && m === 0 && day === 1) ||
            (y === 1990 && m === 0 && day === 1)
        );
    }
    /**
     * Convert almost any date string from UI (datepicker/manual) → yyyy-MM-dd ISO format
     * Safe fallback → returns empty string on failure
     * Handles: "01-Feb-2026", "1-Feb-2026", "01/Feb/2026", "2026-02-01", etc.
     */
    function toIsoDate(dateInput) {
        if (!dateInput) return '';

        const str = String(dateInput).trim();
        if (str === '') return '';

        // Already ISO? → return as-is (fast path)
        if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
            return str;
        }

        // Try to parse using your existing robust parseDate()
        const parsed = Utils.parseDate(str);
        if (!parsed || isNaN(parsed.getTime())) {
            console.warn(`toIsoDate: could not parse "${str}"`);
            return '';
        }

        // Format back to yyyy-MM-dd
        const y = parsed.getUTCFullYear();
        const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
        const d = String(parsed.getUTCDate()).padStart(2, '0');

        return `${y}-${m}-${d}`;
    }

    /**
     * Opposite: take yyyy-MM-dd and convert to your preferred display format DD-MMM-YYYY
     */
    function fromIsoToDDMMMYYYY(isoStr) {
        if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return '';
        const [y, m, d] = isoStr.split('-').map(Number);
        const date = new Date(Date.UTC(y, m - 1, d));
        if (isNaN(date.getTime())) return '';
        return Utils.formatDateToDDMMMYYYY(date);
    }
    /**
    * Close any offcanvas by ID
    * Usage: Utils.closeOffcanvas('offcanvasFilters')
    */
    function closeOffcanvas(offcanvasId) {
        const offcanvasEl = document.getElementById(offcanvasId);
        if (offcanvasEl) {
            const offcanvas = bootstrap.Offcanvas.getInstance(offcanvasEl) || new bootstrap.Offcanvas(offcanvasEl);
            offcanvas.hide();
        }
    }
    // Force consistent UTC date
    function toUTCDate(dateInput) {
        if (!dateInput) return null;
        const parsed = Utils.parseDateDDMMMYYYY(dateInput);
        if (!parsed) return null;
        return new Date(Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()));
    }
    function getLocalDateForSave(dateInput) {
        if (!dateInput) return "1900-01-01";

        const parsed = Utils.parseDateDDMMMYYYY(dateInput) || Utils.parseDate(dateInput);
        if (!parsed || isNaN(parsed.getTime())) return "1900-01-01";

        const y = parsed.getFullYear();
        const m = String(parsed.getMonth() + 1).padStart(2, '0');
        const d = String(parsed.getDate()).padStart(2, '0');

        return `${y}-${m}-${d}`;   // Pure local date string
    }
    // -----------------------------------------------------------------
    // TIMEZONE UTILITIES
    // -----------------------------------------------------------------

    function getUserTimeZone() {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    }

    /**
     * Convert UTC date → User local date (Date object)
     */
    function utcToUserDate(utcDate, timeZone) {
        if (!utcDate) return null;
        const tz = timeZone || getUserTimeZone();

        const date = new Date(utcDate);
        return new Date(
            date.toLocaleString('en-US', { timeZone: tz })
        );
    }

    /**
     * Convert user local date → UTC ISO string
     */
    function userDateToUtcIso(localDate) {
        if (!localDate) return null;
        const d = new Date(localDate);
        return new Date(
            d.getTime() - d.getTimezoneOffset() * 60000
        ).toISOString();
    }


    /**
    * Hiding Phone Number with *
    */
    function hidePhoneNumber(phone) {
        if (!phone) return "";

        const phoneStr = phone.toString();

        // if start with +880
        if (phoneStr.startsWith('+880')) {
            if (phoneStr.length >= 11) {
                const visiblePart = phoneStr.substring(0, 8); // +8801500
                const maskedLength = phoneStr.length - 8;
                const asterisks = '*'.repeat(maskedLength);
                return `${visiblePart}${asterisks}`;
            }
        }

        // else show first 5 characters + asterisks
        if (phoneStr.length > 5) {
            const visiblePart = phoneStr.substring(0, 5);
            const maskedLength = phoneStr.length - 5;
            const asterisks = '*'.repeat(maskedLength);
            return `${visiblePart}${asterisks}`;
        }

        return phoneStr;
    }
    /**
 * Convert any date (UTC or local) to clean YYYY-MM-DD local string (NO timezone shift)
 */
    function toLocalDateString(dateInput) {
        if (!dateInput) return "1900-01-01";

        let d;
        if (typeof dateInput === 'string' && dateInput.includes('T')) {
            d = new Date(dateInput);
        } else {
            d = Utils.parseDateDDMMMYYYY(dateInput) || new Date(dateInput);
        }

        if (isNaN(d.getTime())) return "1900-01-01";

        const y = d.getUTCFullYear();
        const m = String(d.getUTCMonth() + 1).padStart(2, '0');
        const day = String(d.getUTCDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    /**
     * Format for display only (safe)
     */
    function safeFormatDateForDisplay(dateInput) {
        if (!dateInput || Utils.isDefaultSqlDate(dateInput)) return '';

        let d;
        if (typeof dateInput === 'string' && dateInput.includes('T')) {
            d = new Date(dateInput);                    // ISO string
        } else {
            d = Utils.parseDateDDMMMYYYY(dateInput) || new Date(dateInput);
        }

        if (isNaN(d.getTime())) return '';

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${String(d.getUTCDate()).padStart(2, '0')}-${months[d.getUTCMonth()]}-${d.getUTCFullYear()}`;
    }
    function getDateForSave(selector) {
        const val = $(selector).val().trim();
        if (!val) return "1900-01-01";

        const parsed = Utils.parseDateDDMMMYYYY(val);
        if (!parsed || isNaN(parsed.getTime())) return "1900-01-01";

        return Utils.toLocalDateString(parsed);
    }

    // -----------------------------------------------------------------
    // VALIDATION UTILITIES — EMAIL & PHONE
    // -----------------------------------------------------------------

    /**
     * Validate an email address.
     * Standard, widely-used pattern: local-part@domain.tld
     * Deliberately NOT the full RFC 5322 grammar (that allows quoted strings,
     * comments, etc. that real-world forms never need and that confuse users
     * with false "valid" results on garbage input). This pattern matches what
     * virtually every production form validates against in practice.
     *
     * @param {string} email
     * @returns {boolean}
     */
    function isValidEmail(email) {
        if (!email || typeof email !== 'string') return false;
        const trimmed = email.trim();
        if (trimmed === '') return false;

        // local-part@domain - at least one dot in domain, 2+ letter TLD
        const pattern = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
        return pattern.test(trimmed);
    }

    /**
     * Country-code-aware phone rules.
     *
     * Each entry describes the NATIONAL SIGNIFICANT NUMBER (NSN) — the number
     * as used internationally, i.e. AFTER the country code AND after any
     * domestic trunk prefix ("0") have both been removed. This is the ITU
     * E.164 standard representation and is the same for every country here.
     *
     *   nationalLength : digit count of the NSN (no country code, no trunk 0)
     *   mobilePrefixes : optional — NSN must start with one of these
     *   trunkPrefix    : the domestic trunk digit(s) people dial locally
     *                    before the area/mobile code (almost always "0").
     *                    Omit entirely for countries with no trunk prefix
     *                    convention (e.g. USA/Canada, India mobiles).
     *
     * WHY THIS MATTERS (this is the bug that was here before): a number can
     * arrive in two equally valid shapes —
     *   (a) international, "+880 1712345678"  -> NSN is "1712345678" (10 digits, NO 0)
     *   (b) bare local,    "01712345678"        -> NSN is the same "1712345678",
     *                                              but written WITH a leading 0
     *                                              because that's how the trunk
     *                                              prefix is dialed domestically.
     * Both represent the exact same real phone number. A single fixed
     * "nationalLength" (and a mobilePrefix like "01") can only ever match ONE
     * of these two shapes — so genuinely valid international-format numbers
     * like "+8801747099226" were being rejected, because the code expected
     * an 11-digit NSN starting with "01" when the international form's NSN
     * is correctly 10 digits starting with "1" (no leading 0 — the 0 is a
     * trunk prefix, not part of the number, and E.164 never includes it).
     *
     * isValidPhone() below now normalizes BOTH shapes to the same canonical
     * NSN (no leading trunk 0) before checking length/prefix, so either form
     * validates correctly for every country in this table, not just the ones
     * where nationalLength happened to already match the trunk-prefix-less form.
     *
     * To add a country: add one entry here. Nothing else needs to change.
     */
    const PHONE_RULES = {
        '880': { country: 'Bangladesh', nationalLength: 10, mobilePrefixes: ['1'], trunkPrefix: '0' },   // bare: 01XXXXXXXXX (11) / intl: +880 1XXXXXXXXX (10)
        '91': { country: 'India', nationalLength: 10, mobilePrefixes: ['6', '7', '8', '9'] },       // mobiles never carry a trunk 0, bare or intl
        '1': { country: 'USA/Canada', nationalLength: 10 },
        '44': { country: 'UK', nationalLength: 10, mobilePrefixes: ['7'], trunkPrefix: '0' },    // bare: 07XXXXXXXXX (11) / intl: +44 7XXXXXXXXX (10)
        '971': { country: 'UAE', nationalLength: 9, mobilePrefixes: ['5'], trunkPrefix: '0' },    // bare: 05XXXXXXXX (10) / intl: +971 5XXXXXXXX (9)
        '966': { country: 'Saudi Arabia', nationalLength: 9, mobilePrefixes: ['5'], trunkPrefix: '0' },    // bare: 05XXXXXXXX (10) / intl: +966 5XXXXXXXX (9)
        '974': { country: 'Qatar', nationalLength: 8 },
        '968': { country: 'Oman', nationalLength: 8 },
        '965': { country: 'Kuwait', nationalLength: 8 },
        '973': { country: 'Bahrain', nationalLength: 8 },
        '60': { country: 'Malaysia', nationalLength: 9, mobilePrefixes: ['1'], trunkPrefix: '0' },    // bare: 01XXXXXXXX (10) / intl: +60 1XXXXXXXX (9)
        '65': { country: 'Singapore', nationalLength: 8 },
        '61': { country: 'Australia', nationalLength: 9, mobilePrefixes: ['4'], trunkPrefix: '0' },    // bare: 04XXXXXXXX (10) / intl: +61 4XXXXXXXX (9)
        '86': { country: 'China', nationalLength: 11, mobilePrefixes: ['1'] },                      // mobiles never carry a trunk 0, bare or intl
        '92': { country: 'Pakistan', nationalLength: 10, mobilePrefixes: ['3'], trunkPrefix: '0' }     // bare: 03XXXXXXXXX (11) / intl: +92 3XXXXXXXXX (10)
    };

    /**
     * Detect which PHONE_RULES entry a raw phone string's country code matches.
     * Tries the longest dial code first (e.g. "971" before "97") to avoid
     * mis-matching a 1-digit code against a longer one's prefix.
     *
     * @param {string} phone - raw input, e.g. "+880 1712-345678"
     * @returns {{code: string, rule: object}|null}
     */
    function detectCountryFromPhone(phone) {
        if (!phone) return null;
        const digitsOnly = phone.toString().replace(/[^\d+]/g, '');
        if (!digitsOnly.startsWith('+')) return null;

        const noPlus = digitsOnly.slice(1);
        const codes = Object.keys(PHONE_RULES).sort((a, b) => b.length - a.length);

        for (const code of codes) {
            if (noPlus.startsWith(code)) {
                return { code: code, rule: PHONE_RULES[code] };
            }
        }
        return null;
    }

    /**
     * Validate a phone number against its detected (or supplied) country's rule.
     *
     * Behavior:
     *  - If the number starts with "+<code>", that country's rule is used and
     *    the number is treated as INTERNATIONAL form (no trunk prefix expected
     *    — E.164 never includes it). "+880 1712345678" validates correctly.
     *  - If no "+<code>" prefix is present, defaultCountryCode (default '880')
     *    is assumed, and the number is treated as BARE LOCAL form — so if the
     *    country has a trunkPrefix (e.g. Bangladesh's "0"), it's expected and
     *    stripped before comparing against the same canonical NSN length/prefix
     *    rules. "01712345678" validates correctly without re-typing +880.
     *  - Either shape is accepted and normalized to the same check, so a
     *    number is not penalized for being written one way or the other.
     *  - mobilePrefixes (when defined) are enforced against the NORMALIZED
     *    national number (trunk 0 already removed either way).
     *
     * @param {string} phone
     * @param {string} [defaultCountryCode='880']
     * @returns {{valid: boolean, reason?: string, country?: string}}
     */
    function isValidPhone(phone, defaultCountryCode) {
        if (!phone || typeof phone !== 'string') return { valid: false, reason: 'empty' };
        const trimmed = phone.trim();
        if (trimmed === '') return { valid: false, reason: 'empty' };

        const detected = detectCountryFromPhone(trimmed);
        const code = detected ? detected.code : (defaultCountryCode || '880');
        const rule = detected ? detected.rule : PHONE_RULES[code];

        if (!rule) return { valid: false, reason: 'unknown_country_code' };

        // All digits, country code stripped if this was an international-form number.
        let digits = trimmed.replace(/\D/g, '');
        if (detected && digits.startsWith(code)) {
            digits = digits.slice(code.length);
        }

        // Normalize: if this was BARE LOCAL form (no detected "+<code>") and the
        // country has a trunk prefix, the user is expected to have typed it
        // (e.g. "01712345678") — strip it so both shapes compare against the
        // same canonical NSN. International form never carries the trunk
        // prefix in the first place, so nothing to strip in that case.
        if (!detected && rule.trunkPrefix && digits.startsWith(rule.trunkPrefix)) {
            digits = digits.slice(rule.trunkPrefix.length);
        }

        if (digits.length !== rule.nationalLength) {
            return { valid: false, reason: 'length', country: rule.country };
        }

        if (rule.mobilePrefixes && rule.mobilePrefixes.length > 0) {
            const matchesPrefix = rule.mobilePrefixes.some(p => digits.startsWith(p));
            if (!matchesPrefix) {
                return { valid: false, reason: 'prefix', country: rule.country };
            }
        }

        return { valid: true, country: rule.country };
    }


    // -----------------------------------------------------------------
    // PRINT UTILITIES
    // -----------------------------------------------------------------

    /**
     * Print one or more letter bodies in A4 pages via hidden iframe.
     * Each item must have a `msg_body` property (HTML string).
     * Usage: Utils.printLetters([{ msg_body: '<p>...</p>' }, ...])
     */
    function printLetters(items) {
        if (!items || !items.length) return;

        $('#_printFrame').remove();

        const pages = items.map((item, i) => `
        <div style="width:794px;height:1123px;overflow:hidden;padding:60px;box-sizing:border-box${i < items.length - 1 ? ';page-break-after:always' : ''}">
            <div class="lp">${item.msg_body || ''}</div>
        </div>`).join('');

        const $frame = $('<iframe id="_printFrame">').css({
            position: 'fixed', top: 0, left: 0,
            width: 0, height: 0, border: 'none'
        }).appendTo('body');

        const doc = $frame[0].contentWindow.document;
        doc.write(`<!DOCTYPE html><html><head>
        <style>
            @media print { @page { size:A4; margin:0; } }
            .lp { font-family:Arial;font-size:13px;line-height:1.6;color:#212529 }
        </style>
        <script>
            window.onload = function () {
                document.querySelectorAll('.lp').forEach(function (el) {
                    var s = Math.min(el.parentElement.clientHeight / el.scrollHeight,
                                     el.parentElement.clientWidth  / el.scrollWidth);
                    if (s < 1) { el.style.transform='scale('+s+')'; el.style.transformOrigin='top left'; }
                });
                window.print();
            };
        <\/script>
    </head><body style="margin:0">${pages}</body></html>`);
        doc.close();
    }
    /**
 * Format a Date, ISO string, or "HH:mm:ss" time-only string to 12-hour AM/PM.
 * Treats the time as UTC if it comes from the server as a UTC ISO string
 * (matches the pattern used elsewhere in this file, e.g. formatDateToDDMMMYYYYHHMMAMPM).
 *
 * Accepts:
 *   - ISO datetime string: "2026-06-28T08:49:00.000Z"
 *   - plain time string:   "08:49:00" or "08:49"
 *   - a Date object
 *   - a TimeSpan-like string from C# (e.g. "08:49:00")
 *
 * @param {string|Date} input
 * @param {boolean} [useUtc=true] - true if the time should be read as UTC (server times),
 *                                  false to use local wall-clock time on the value.
 * @returns {string} e.g. "08:49 AM", or '' if input is empty/invalid
 */
    function formatTimeToAMPM(input, useUtc = true) {
        if (!input) return '';

        let hours, minutes;

        if (input instanceof Date) {
            if (isNaN(input.getTime())) return '';
            hours = useUtc ? input.getUTCHours() : input.getHours();
            minutes = useUtc ? input.getUTCMinutes() : input.getMinutes();
        } else {
            const str = String(input).trim();
            if (str === '') return '';

            // Plain time-only string like "08:49:00" or "08:49" (no date part)
            const timeOnlyMatch = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
            if (timeOnlyMatch) {
                hours = parseInt(timeOnlyMatch[1], 10);
                minutes = parseInt(timeOnlyMatch[2], 10);
            } else {
                // ISO datetime with a T separator (e.g. "2026-11-01T08:50:00").
                // The DB stores local time — extract HH:MM directly to avoid any
                // browser timezone shift (new Date() without Z is parsed as UTC
                // in some engines, shifting the displayed time by the UTC offset).
                const isoMatch = str.match(/T(\d{2}):(\d{2})/);
                if (isoMatch) {
                    if (/^1900-01-01/.test(str)) return '';  // SQL default sentinel
                    hours = parseInt(isoMatch[1], 10);
                    minutes = parseInt(isoMatch[2], 10);
                } else {
                    // Fallback for other formats — honour useUtc as before
                    const d = new Date(str);
                    if (isNaN(d.getTime())) return '';
                    if (Utils.isDefaultSqlDate && Utils.isDefaultSqlDate(d)) return '';
                    hours = useUtc ? d.getUTCHours() : d.getHours();
                    minutes = useUtc ? d.getUTCMinutes() : d.getMinutes();
                }
            }
        }

        const ampm = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        const paddedHours = String(displayHours).padStart(2, '0');
        const paddedMinutes = String(minutes).padStart(2, '0');

        return `${paddedHours}:${paddedMinutes} ${ampm}`;
    }
    // -----------------------------------------------------------------
    // DURATION / TIME-SPAN UTILITIES  (h:mm, hours, minutes)
    // -----------------------------------------------------------------

    function _durPad2(n) { return String(n).padStart(2, '0'); }
    function _durNum(v) { const n = Number(v); return isNaN(n) ? 0 : n; }

    /**
     * minutes → "H:MM"  (e.g. 200 → "3:20"). Null/NaN-safe → "0:00".
     */
    function minutesToHHMM(minutes) {
        const m = Math.max(0, Math.round(_durNum(minutes)));
        return Math.floor(m / 60) + ':' + _durPad2(m % 60);
    }

    /**
     * decimal hours → "H:MM"  (e.g. 198.67 → "198:40"). Null/NaN-safe → "0:00".
     */
    function hoursToHHMM(hours) {
        const h = Math.max(0, _durNum(hours));
        const whole = Math.floor(h);
        const mins = Math.round((h - whole) * 60);
        // guard rounding up to 60
        return (mins === 60) ? (whole + 1) + ':00' : whole + ':' + _durPad2(mins);
    }

    /**
     * minutes → decimal hours (e.g. 90 → 1.5).
     * @param {number} minutes
     * @param {number} [dp] - decimal places; omit for full precision.
     */
    function minutesToHours(minutes, dp) {
        const h = _durNum(minutes) / 60;
        return (dp == null) ? h : Number(h.toFixed(dp));
    }

    /**
     * "H:MM" or "HH:MM:SS" → total minutes  (e.g. "3:20" → 200). Safe → 0.
     */
    function hhmmToMinutes(text) {
        const p = String(text || '').split(':');
        if (p.length < 2) return 0;
        return _durNum(p[0]) * 60 + _durNum(p[1]);
    }

    /**
     * minutes → "Hh Mm"  (e.g. 200 → "3h 20m", 45 → "45m"). Safe → "0m".
     */
    function minutesToHM(minutes) {
        const m = Math.max(0, Math.round(_durNum(minutes)));
        const h = Math.floor(m / 60), r = m % 60;
        return (h > 0 ? h + 'h ' : '') + r + 'm';
    }
    /**
     * Convert decimal hours to a human-readable duration string.
     * Examples:
     *   1.2   → "1h 12m"
     *   0.75  → "45m"
     *   0     → "0"
     *   2.0   → "2h"
     *  -1.5   → "1h 30m"  (sign is stripped; caller handles the sign)
     *
     * @param {number} hours - decimal hours (can be negative)
     * @param {boolean} [showZero=false] - if true, returns "0", otherwise returns "–"
     * @returns {string}
     */
    function hoursToHuman(hours, showZero) {
        if (hours == null || isNaN(hours)) return showZero ? "0" : "–";
        const abs = Math.abs(hours);
        if (abs === 0) return showZero ? "0" : "–";

        const totalMinutes = Math.round(abs * 60);
        const h = Math.floor(totalMinutes / 60);
        const m = totalMinutes % 60;

        const parts = [];
        if (h > 0) parts.push(h + "h");
        if (m > 0) parts.push(m + "m");
        return parts.join(" ") || "0";
    }
    //encode url from any source
    function encodeParamsForUrl(obj) {
        return btoa($.param(obj))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    }
    //decode url from any source
    function decodeParamsForUrl(token) {
        let b64 = token.replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        return Object.fromEntries(new URLSearchParams(atob(b64)));
    }
    // Public API
    return {
        formatNumber: formatNumber,
        getDecimalPlaces: getDecimalPlaces,
        safeFormatDateForDisplay: safeFormatDateForDisplay,
        toLocalDateString: toLocalDateString,
        parseDateDDMMMYYYY: parseDateDDMMMYYYY,
        parseDate: parseDate,
        toUTCDate: toUTCDate,
        formatDateToDDMMMYYYY: formatDateToDDMMMYYYY,
        formatDateToDDMMMYY: formatDateToDDMMMYY,
        formatDateToDDMMMYYYYHHMMAMPM: formatDateToDDMMMYYYYHHMMAMPM,
        formatDateToMMMYYYY: formatDateToMMMYYYY,
        safeFormatDate: safeFormatDate,
        isDefaultSqlDate: isDefaultSqlDate,
        toIsoDate: toIsoDate,
        fromIsoToDDMMMYYYY: fromIsoToDDMMMYYYY,
        getLocalDateForSave: getLocalDateForSave,
        closeOffcanvas: closeOffcanvas,
        formatDate: safeFormatDate,
        getUserTimeZone: getUserTimeZone,
        utcToUserDate: utcToUserDate,
        userDateToUtcIso: userDateToUtcIso,
        hidePhoneNumber: hidePhoneNumber,
        getDateForSave: getDateForSave,
        isValidEmail: isValidEmail,
        isValidPhone: isValidPhone,
        detectCountryFromPhone: detectCountryFromPhone,
        PHONE_RULES: PHONE_RULES,
        printLetters: printLetters,
        formatTimeToAMPM: formatTimeToAMPM,
        minutesToHHMM: minutesToHHMM,
        hoursToHHMM: hoursToHHMM,
        minutesToHours: minutesToHours,
        hhmmToMinutes: hhmmToMinutes,
        hoursToHuman: hoursToHuman,
        minutesToHuman: minutesToHM,
        encodeParamsForUrl: encodeParamsForUrl,
        decodeParamsForUrl: decodeParamsForUrl
    };

})();