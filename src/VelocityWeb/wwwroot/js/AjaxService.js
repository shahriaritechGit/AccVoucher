$(document).ready(function () {
    // Load companies when tasks tab becomes visible
    $('a[href="#tasks-tab"]').on('shown.bs.tab', function (e) {
        loadAllUserCompanies();
    });

    // Intercept form submit → confirmation
    $('#company-change-form').on('submit', function (e) {
        e.preventDefault();

        const selectedComcod = $('input[name="SelectedCompanyCode"]:checked').val();
        const currentComcod = getComcod();

        if (!selectedComcod) {
            showFallbackAlert('warning', 'Please select a company first.', 'Warning');
            return;
        }

        if (selectedComcod === currentComcod) {
            showFallbackAlert('info', 'This is already your active company.', 'Info');
            return;
        }

        Swal.fire({
            title: 'Switch Company?',
            text: 'This will update your session and refresh the page.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, Switch',
            cancelButtonText: 'Cancel'
        }).then((result) => {
            if (result.isConfirmed) {
                $('#change-company-btn')
                    .prop('disabled', true)
                    .html('<i class="mdi mdi-loading mdi-spin me-1"></i> Switching...');
                this.submit();
            }
        });
    });

    // Row click selects radio
    $(document).on('click', '.company-row', function (e) {
        if ($(e.target).is('input[type="radio"]') || $(e.target).is('img')) return;
        $(this).find('input[type="radio"]').prop('checked', true).trigger('change');
    });

    // Button state based on selection
    $(document).on('change', 'input[name="SelectedCompanyCode"]', function () {
        const selected = $('input[name="SelectedCompanyCode"]:checked').val();
        const btn = $('#change-company-btn');
        const current = getComcod();

        if (selected === current) {
            btn.prop('disabled', true)
                .html('<i class="mdi mdi-check-circle me-2"></i>Current Company');
        } else {
            btn.prop('disabled', false)
                .html('<i class="mdi mdi-swap-horizontal me-2"></i>Change Company');
        }
    }).trigger('change');
});

// Fetch ALL companies from API
function loadAllUserCompanies() {
    const container = $('#company-list-container');
    const userId = getUserId();

    if (!userId) {
        container.html('<p class="text-danger text-center">User not authenticated.</p>');
        return;
    }

    makeAjaxCall({
        baseUrl: getApiBaseUrl(),
        apiMethod: `SystemDefault/get-user-company?user_id=${userId}`,  // no &comcod= needed to get all
        callType: 'GET',
        showLoader: false,  // we have our own spinner
        successCallback: function (response) {
            if (response.Success && response.Data && Array.isArray(response.Data) && response.Data.length > 0) {
                renderCompanyList(response.Data);
            } else {
                container.html('<p class="text-muted text-center my-4">No companies available for this user.</p>');
            }
        },
        errorCallback: function () {
            container.html('<p class="text-danger text-center my-4">Failed to load companies. Please try again.</p>');
        }
    });
}

// Render the full list of companies
function renderCompanyList(companies) {
    const container = $('#company-list-container');
    container.empty();

    const currentComcod = getComcod();

    companies.forEach(company => {
        const isChecked = company.comcod === currentComcod ? 'checked' : '';

        // ────────────────────────────────────────────────
        // Logo logic – exactly as per your requirement
        // ────────────────────────────────────────────────
        let logoUrl = '/assets/images/Shared/NoPhoto.png'; // default fallback

        if (company.company_logo && company.company_logo.trim() !== '') {
            // Use the exact path returned by API (already starts with /Uploads/...)
            logoUrl = company.company_logo;
        } else if (company.favicon_logo && company.favicon_logo.trim() !== '') {
            logoUrl = company.favicon_logo;
        }

        const row = `
            <div class="d-flex align-items-center justify-content-between py-1 border-bottom company-row"
                 style="cursor: pointer;"
                 data-comcod="${company.comcod}">
                
                <div class="d-flex align-items-center flex-grow-1">
                    <img src="${logoUrl}"
                         alt="${company.company_name || 'Company'}"
                         class="rounded-circle me-2"
                         width="28" height="28"
                         style="object-fit: cover; border: 1px solid #dee2e6;"
                         onerror="this.src='/assets/images/Shared/NoPhoto.png';" />
                    
                    <div class="fw-medium text-truncate" style="max-width: 220px;">
                        ${company.company_name || 'Unnamed Company'}
                    </div>
                </div>

                <div class="form-check ms-1">
                    <input class="form-check-input"
                           type="radio"
                           name="SelectedCompanyCode"
                           id="company-${company.comcod}"
                           value="${company.comcod}"
                           ${isChecked}
                           required />
                </div>
            </div>
        `;

        container.append(row);
    });

    // Trigger initial button state
    $('input[name="SelectedCompanyCode"]').trigger('change');
}
// Centralized AJAX utility with storage for basic information

/* ═══════════════════════════════════════════════════════════════════
   LoaderService - Extracted loader logic with CLARRA support
═══════════════════════════════════════════════════════════════════ */
const LoaderService = (() => {

    /* ── Inject CLARRA keyframe CSS once ──────────────────────────── */
    function _injectStyles() {
        if (document.getElementById('clarra-loader-css')) return;
        const style = document.createElement('style');
        style.id = 'clarra-loader-css';
        style.textContent = `
/* ── Shared overlay ── */
#vel-loader-overlay {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.55);
    z-index: 9998;
}

/* ── Shared card ── */
#vel-loader-card {
    position: fixed;
    top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    z-index: 9999;
    background: #fff;
    border-radius: 16px;
    padding: 28px 36px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.18);
    min-width: 180px;
    text-align: center;
}

/* ── CLARRA ring ── */
#clarra-ring-svg {
    width: 72px; height: 72px;
}
.cl-seg {
    opacity: 0.12;
}
.cl-seg-1 { animation: cl-seq 1.2s ease-in-out infinite 0.00s; stroke: #3b2f9e; }
.cl-seg-2 { animation: cl-seq 1.2s ease-in-out infinite 0.24s; stroke: #00b8e0; }
.cl-seg-3 { animation: cl-seq 1.2s ease-in-out infinite 0.48s; stroke: #29c4e8; }
.cl-seg-4 { animation: cl-seq 1.2s ease-in-out infinite 0.72s; stroke: #7ad5f2; }
.cl-seg-5 { animation: cl-seq 1.2s ease-in-out infinite 0.96s; stroke: #b3e8f8; }

@keyframes cl-seq {
    0%   { opacity: 0.12; }
    15%  { opacity: 1;    }
    40%  { opacity: 1;    }
    70%  { opacity: 0.12; }
    100% { opacity: 0.12; }
}

/* CLARRA label */
#clarra-brand-label {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.14em;
    color: #3b2f9e;
}
#clarra-sub-label {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 11px;
    color: #888;
    margin-top: -8px;
}
#clarra-sub-label::after {
    content: '';
    animation: cl-dots 1.2s steps(4, end) infinite;
}
@keyframes cl-dots {
    0%  { content: ''; }
    25% { content: '.'; }
    50% { content: '..'; }
    75% { content: '...'; }
}

/* ── Default spinner ── */
#vel-default-spinners {
    display: flex; gap: 8px; align-items: center;
}
.vel-sp {
    width: 2.2rem; height: 2.2rem;
    border-radius: 50%;
    display: inline-block;
    animation: vel-sp-grow 0.75s ease-in-out infinite alternate;
}
.vel-sp-1 { background: #0d6efd; animation-delay: 0s;    }
.vel-sp-2 { background: #6c757d; animation-delay: 0.15s; }
.vel-sp-3 { background: #198754; animation-delay: 0.30s; }
@keyframes vel-sp-grow {
    from { transform: scale(0.6); opacity: 0.5; }
    to   { transform: scale(1.0); opacity: 1;   }
}
#vel-default-text {
    font-family: Arial, Helvetica, sans-serif;
    font-size: 13px; font-weight: 500;
    color: #0d6efd;
}
        `;
        document.head.appendChild(style);
    }

    /* ── HTML builders ──────────────────────────────────────────────── */
    function _buildClarraHTML(message) {
        return `
        <svg id="clarra-ring-svg" viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path class="cl-seg cl-seg-1" d="M 63.57 31.14 A 28 28 0 1 0 8.41 40.86" stroke-width="9" stroke-linecap="round"/>
            <path class="cl-seg cl-seg-2" d="M 63.57 31.14 A 28 28 0 0 1 57.44 53.99" stroke-width="9" stroke-linecap="round"/>
            <path class="cl-seg cl-seg-3" d="M 53.99 57.44 A 28 28 0 0 1 36 64" stroke-width="9" stroke-linecap="round"/>
            <path class="cl-seg cl-seg-4" d="M 31.14 63.57 A 28 28 0 0 1 16.20 55.80" stroke-width="9" stroke-linecap="round"/>
            <path class="cl-seg cl-seg-5" d="M 12.97 52.06 A 28 28 0 0 1 8.41 40.86" stroke-width="9" stroke-linecap="round"/>
        </svg>
        <div id="clarra-brand-label">CLARRA</div>
        <div id="clarra-sub-label">${message || 'Processing'}</div>
        `;
    }

    function _buildDefaultHTML(message) {
        return `
        <div id="vel-default-spinners">
            <div class="vel-sp vel-sp-1"></div>
            <div class="vel-sp vel-sp-2"></div>
            <div class="vel-sp vel-sp-3"></div>
        </div>
        <div id="vel-default-text">${message || 'Processing your request...'}</div>
        `;
    }

    /* ── Reference counting ── */
    let _depth = 0;

    /* ── Public API ── */
    return {
        show(style = 'default', message = '', delay = 100) {
            _injectStyles();
            _depth++;
            const depth = _depth;

            const timer = setTimeout(() => {
                if (!document.getElementById('vel-loader-overlay')) {
                    const overlay = document.createElement('div');
                    overlay.id = 'vel-loader-overlay';
                    document.body.appendChild(overlay);

                    const card = document.createElement('div');
                    card.id = 'vel-loader-card';
                    card.innerHTML = style === 'clarra'
                        ? _buildClarraHTML(message)
                        : _buildDefaultHTML(message);
                    document.body.appendChild(card);

                    document.querySelectorAll('button, input, select, textarea, a').forEach(el => {
                        el.disabled = true;
                        el.style.cursor = 'not-allowed';
                    });
                }
            }, delay);

            return () => this._release(timer);
        },

        _release(timer) {
            clearTimeout(timer);
            _depth = Math.max(0, _depth - 1);
            if (_depth === 0) {
                document.getElementById('vel-loader-overlay')?.remove();
                document.getElementById('vel-loader-card')?.remove();
                document.querySelectorAll('button, input, select, textarea, a').forEach(el => {
                    el.disabled = false;
                    el.style.cursor = '';
                });
            }
        },

        showManual(style = 'default', message = '') {
            return this.show(style, message, 0);
        },

        forceHide() {
            _depth = 0;
            this._release(null);
        },
    };
})();

// Object to store configuration and user data
const authConfig = {
    apiBaseUrl: '',
    comcod: '',
    userId: null,
    accessToken: '',
    userInfo: null,
    companyInfo: null,
    userPages: null,
    tokenExpiresUtc: null,// NEW: Store token expiration time
    empId: null,           // string empid (e.g. "930100101007")
    empAutoId: null,       // long emp_auto_id
    userEmployeeInfo: null, // Full employee objectauthConfig.empId

    // ── Permission flags (UI-only hints, NOT security gates) ──
    permissions: {
        isOwner: false,
        canSave: false,
        canEdit: false,
        canDelete: false,
        canDownload: false,
        canApprove: false,
    }
};
/* ─── Token Heartbeat ─────────────────────────────────────────────────────
   Proactively refreshes the JWT 5 minutes before it expires.
   Runs silently in the background — user never sees a token-expired wall
   mid-action as long as the browser tab stays open.
   Started by initializeAuthConfig(); restarted by fetchToken() after each
   successful refresh so the cycle continues automatically.
─────────────────────────────────────────────────────────────────────────── */
const TokenHeartbeat = (() => {
    //debugger;
    let _timer = null;

    function _scheduleNext() {
        clearTimeout(_timer);
        if (!authConfig.tokenExpiresUtc) return;

        const expiresMs = Date.parse(authConfig.tokenExpiresUtc);
        const refreshAtMs = expiresMs - 5 * 60 * 1000;          // 5 min before expiry
        const delayMs = Math.max(refreshAtMs - Date.now(), 10_000); // minimum 10 s

        _timer = setTimeout(async () => {
            try {
                await fetchToken();   // updates authConfig + restarts heartbeat
            } catch {
                // fetchToken handles its own error alert + redirect on hard failure
            }
        }, delayMs);
    }

    return {
        start() { _scheduleNext(); },
        stop() { clearTimeout(_timer); _timer = null; }
    };
})();
// Initialize configuration with values from global variables or DOM
function initializeAuthConfig(config) {
    authConfig.apiBaseUrl = config.apiBaseUrl || window.apiBaseUrl || '';
    authConfig.comcod = config.comcod || $('#comcod').val() || '';
    authConfig.userId = config.userId || parseInt($('#userId').val()) || '';
    authConfig.userInfo = config.userInfo || null;
    authConfig.empId = config.empId || '';
    authConfig.empAutoId = config.empAutoId || 0;
    authConfig.userEmployeeInfo = config.userEmployeeInfo || null;
    authConfig.companyInfo = config.companyInfo || null;
    authConfig.userPages = config.userPages || null;

    const p = config.permissions || {};
    authConfig.permissions = {
        isOwner: p.isOwner ?? false,
        canSave: p.canSave ?? false,
        canEdit: p.canEdit ?? false,
        canDelete: p.canDelete ?? false,
        canDownload: p.canDownload ?? false,
        canApprove: p.canApprove ?? false,
    };

    if (!Object.getOwnPropertyDescriptor(window, 'appSettings')?.get) {
        Object.defineProperty(window, 'appSettings', {
            get: () => ({
                doubleValueFormat: authConfig.companyInfo?.value_format || '#,##0.00;(#,##0.00); '
            }),
            configurable: true
        });
    }

    TokenHeartbeat.start();   // starts background refresh cycle
}
// Getters for configuration
function getApiBaseUrl() {
    return authConfig.apiBaseUrl;
}

function getComcod() {
    return authConfig.comcod;
}

function getUserId() {
    return authConfig.userId;
}
function getUserAssignedEmployeeId() {
    return authConfig.empId;
}
function getUserEmployeeAutoId() {
    return authConfig.empAutoId;
}

function getUserEmployeeInfo() {
    return authConfig.userEmployeeInfo;
}
function getAccessToken() {
    return authConfig.accessToken;
}

function getUserInfo() {
    return authConfig.userInfo;
}

function getCompanyInfo() {
    return authConfig.companyInfo;
}

function getUserPages() {
    return authConfig.userPages;
}

// Fetch user pages asynchronously
function fetchUserPages(callback, errorCallback) {
    if (authConfig.userPages) {
        callback(authConfig.userPages);
        return;
    }

    makeAjaxCall({
        baseUrl: authConfig.apiBaseUrl,
        apiMethod: `/Modules/get-pages?is_active=true&comcod=${authConfig.comcod}`,
        callType: 'GET',
        showLoader: true,
        successCallback: function (response) {
            if (response.Success && response.Data) {
                authConfig.userPages = response.Data;
                callback(response.Data);
            } else {
                errorCallback && errorCallback(response);
                showFallbackAlert('error', response.Message || 'Failed to load user pages.', 'Error');
            }
        },
        errorCallback: function (xhr) {
            errorCallback && errorCallback(xhr);
            showFallbackAlert('error', xhr.responseJSON?.Message || 'Failed to load user pages.', 'Error');
        }
    });
}

// Fetch current access token and expiration from server
async function fetchToken() {
    try {
        const response = await fetch('/access-token', {
            method: 'GET',
            headers: { 'Accept': 'application/json' },
            credentials: 'same-origin'
        });

        // Redirect to login means the refresh token itself expired (full session end)
        if (!response.ok || response.url.toLowerCase().includes('/login')) {
            window.location.href = '/Login';
            throw new Error('Session expired');
        }

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
            // Got HTML (login page redirect) instead of JSON
            window.location.href = '/Login';
            throw new Error('Session expired — non-JSON from /access-token');
        }

        const data = await response.json();
        authConfig.accessToken = data.accessToken;
        authConfig.tokenExpiresUtc = data.tokenExpiresUtc;

        // When SignInAsync runs server-side (stale token refresh), the antiforgery cookie
        // is regenerated. The server returns a paired fresh request token — update every
        // __RequestVerificationToken input on the page so subsequent POSTs don't get 400.
        if (data.antiforgeryToken) {
            document.querySelectorAll('input[name="__RequestVerificationToken"]')
                .forEach(el => { el.value = data.antiforgeryToken; });
        }

        TokenHeartbeat.start();   // reschedule with updated expiry
        return data;
    } catch (error) {
        console.error('fetchToken failed:', error);
        if (!window.location.pathname.toLowerCase().includes('/login')) {
            showFallbackAlert('error', 'Session expired. Please log in again.', 'Error');
            window.location.href = '/Login';
        }
        throw error;
    }
}

// ── Permission getters ──
function isOwner() { return authConfig.permissions.isOwner; }
function canSave() { return authConfig.permissions.canSave; }
function canEdit() { return authConfig.permissions.canEdit; }
function canDelete() { return authConfig.permissions.canDelete; }
function canDownload() { return authConfig.permissions.canDownload; }
function canApprove() { return authConfig.permissions.canApprove; }

// ── NEW: Helper — hide/show elements based on permission ──
// Usage: applyPermissionUI({ save: '#btnSave', delete: '#btnDelete' })
function applyPermissionUI(map = {}) {
    const actions = {
        save: canSave(),
        edit: canEdit(),
        delete: canDelete(),
        download: canDownload(),
        approve: canApprove(),
        owner: isOwner(),
    };

    Object.entries(map).forEach(([action, selector]) => {
        const allowed = actions[action] ?? false;
        $(selector).toggleClass('d-none', !allowed)
            .prop('disabled', !allowed);
    });
}

// Centralized AJAX call function (now async with Promise)
async function makeAjaxCall(config) {
    const {
        baseUrl = authConfig.apiBaseUrl || window.apiBaseUrl || '',
        apiMethod,
        callType = 'GET',
        data = {},
        queryParams = null,       // ← NEW (optional, object)
        headers = {},
        showLoader = true,
        loaderStyle = 'clarra',
        loaderMessage = '',
        showConfirmation = false,
        confirmMessage = 'Are you sure you want to proceed?',
        confirmTitle = 'Confirm Action',
        successCallback,
        errorCallback,
        completeCallback,
        isFormData = false,
        timeout = 0,
        _retry = false
    } = config;

    // Proactive token refresh
    if (!authConfig.accessToken || !authConfig.tokenExpiresUtc ||
        Date.now() >= Date.parse(authConfig.tokenExpiresUtc) - 5 * 60 * 1000) {
        await fetchToken();
    }

    const accessToken = authConfig.accessToken;
    if (!accessToken) {
        showFallbackAlert('error', 'Authentication token is missing.', 'Error');
        throw new Error('Access token is missing');
    }

    // Build URL — attach queryParams if provided
    let url = `${baseUrl}${apiMethod}`;
    if (queryParams && typeof queryParams === 'object') {
        const qs = new URLSearchParams(
            Object.fromEntries(
                Object.entries(queryParams)
                    .filter(([, v]) => v !== null && v !== undefined && v !== '')
                    .map(([k, v]) => [k, String(v)])
            )
        ).toString();
        if (qs) url += (url.includes('?') ? '&' : '?') + qs;
    }

    const defaultHeaders = {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': '*/*',
        ...headers
    };

    return new Promise((resolve, reject) => {
        const proceedWithAjax = () => {
            let hideLoader = () => { };
            if (showLoader) hideLoader = LoaderService.show(loaderStyle, loaderMessage);

            const ajaxSettings = {
                url,
                type: callType,
                headers: defaultHeaders,
                timeout: timeout,
                success: function (response) {
                    if (successCallback) successCallback(response);
                    resolve(response);
                },
                error: async function (xhr) {
                    console.error(`AJAX error: ${url}`, xhr.status, xhr.statusText);

                    if (xhr.status === 401 && !_retry) {
                        try {
                            await fetchToken();
                            config._retry = true;
                            const retryResponse = await makeAjaxCall(config);
                            resolve(retryResponse);
                            return;
                        } catch (retryError) {
                            showFallbackAlert('error', 'Session expired. Please log in again.', 'Error');
                            window.location.href = '/Login';
                            if (errorCallback) errorCallback(retryError);
                            reject(retryError);
                            return;
                        }
                    }

                    let errorResponse = {
                        Success: false,
                        Message: xhr.responseJSON?.Message || `Request failed (${xhr.status})`,
                        Errors: [],
                        Data: null
                    };
                    if (xhr.responseJSON) errorResponse = { ...errorResponse, ...xhr.responseJSON };
                    else if (xhr.status === 0) errorResponse.Message = 'Network error: No connection';

                    if (successCallback) successCallback(errorResponse);
                    resolve(errorResponse);
                },
                complete: function () {
                    if (showLoader) hideLoader();
                    if (completeCallback) completeCallback();
                }
            };

            // Serialization — explicit per verb
            if (isFormData) {
                ajaxSettings.contentType = false;
                ajaxSettings.processData = false;
                ajaxSettings.data = data;
            } else if (callType === 'GET') {
                ajaxSettings.contentType = undefined;
                ajaxSettings.data = data;    // jQuery serialises for GET
            } else {
                // POST, PUT, DELETE — JSON body
                ajaxSettings.contentType = 'application/json';
                ajaxSettings.data = JSON.stringify(data);
            }

            $.ajax(ajaxSettings);
        };

        if (showConfirmation) {
            Swal.fire({
                title: confirmTitle, text: confirmMessage, icon: 'question',
                showCancelButton: true, confirmButtonText: 'Yes', cancelButtonText: 'No',
                position: 'center'
            }).then(result => {
                if (result.isConfirmed) proceedWithAjax();
                else reject(new Error('User cancelled the action'));
            });
        } else {
            proceedWithAjax();
        }
    });
}

//async function exportTableToExcel(tableId, fileName, removeColumnIndex = null) {
//    const table = document.getElementById(tableId);
//    if (!table) {
//        alert(`No table found with ID: ${tableId}`);
//        return;
//    }

//    const rows = table.querySelectorAll("tbody tr");
//    if (!rows.length) {
//        alert("No data available to export!");
//        return;
//    }

//    // Clone table to avoid changing the real one
//    const clonedTable = table.cloneNode(true);
  

//    // ✅ Remove unwanted column (like Action column)
//    if (removeColumnIndex !== null) {

//        const headerRow = clonedTable.querySelector("thead tr");
//        if (headerRow) {
//            const th = document.createElement("th");
//            th.textContent = "Voucher ID";
//            headerRow.insertBefore(th, headerRow.firstChild);
//        }

//        const bodyRows = clonedTable.querySelectorAll("tbody tr");
//        bodyRows.forEach(row => {
//            const vouid = row.getAttribute("data-vouid") || "";
//            const td = document.createElement("td");
//            td.textContent = vouid;
//            row.insertBefore(td, row.firstChild);
//        });

//        const headerRow2 = clonedTable.querySelector("thead tr");
//        if (headerRow2 && headerRow2.cells.length > removeColumnIndex) {
//            headerRow2.deleteCell(removeColumnIndex);
//        }
//        clonedTable.querySelectorAll("tbody tr").forEach(row => {
//            if (row.cells.length > removeColumnIndex) {
//                row.deleteCell(removeColumnIndex);
//            }
//        });
//    }

//    // ✅ Generate Excel file
//    const wb = XLSX.utils.table_to_book(clonedTable, { sheet: "Sheet1" });
//    XLSX.writeFile(wb, fileName);
//}

//async function exportDataTableToExcel(data, headers = [], fileName = "export.xlsx") {
//    // If data is missing, treat it as an empty array
//    data = data && Array.isArray(data) ? data : [];

//    // Always use provided headers or detect from data (if any)
//    let keys = headers.length
//        ? headers
//        : data.length > 0
//            ? Object.keys(data[0])
//            : [];

//    // Uppercase header row
//    const upperHeaders = keys.map(h => h.toUpperCase());

//    // Prepare sheet data
//    let sheetData = [];
//    if (data.length > 0 && !Array.isArray(data[0])) {
//        const rows = data.map(obj => keys.map(key => obj[key]));
//        sheetData = [upperHeaders, ...rows];
//    } else {
//        sheetData = [upperHeaders];
//    }

//    // Create and export Excel file
//    const ws = XLSX.utils.aoa_to_sheet(sheetData);
//    const wb = XLSX.utils.book_new();
//    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
//    XLSX.writeFile(wb, fileName);
//}

async function exportToExcel({
    tableId = null,
    data = null,
    headers = [],
    headerLabels = null,
    fileName = "export.xlsx",
    sheetName = "Sheet1",
    removeColumnIndex = null
} = {}) {

    if (typeof XLSX === "undefined") {
        showFallbackAlert('error', 'Excel library (SheetJS) is not loaded on this page.', 'Error');
        return;
    }

    const safeSheet = String(sheetName || "Sheet1").substring(0, 31); // Excel limit

    // Auto column width
    const getColWidths = (sheetData) => {
        return sheetData[0].map((_, colIdx) => {
            let maxLength = 10; // minimum width
            sheetData.forEach(row => {
                const cell = row[colIdx];
                if (cell != null) {
                    const cellLength = cell.toString().length;
                    if (cellLength > maxLength) maxLength = cellLength;
                }
            });
            return { wch: maxLength + 5 }; // padding
        });
    };

    // Style header: bold + grey background + center + wrapText
    const styleHeader = (ws, headerRow = 0) => {
        const range = XLSX.utils.decode_range(ws['!ref']);
        for (let C = range.s.c; C <= range.e.c; ++C) {
            const cellAddress = XLSX.utils.encode_cell({ r: headerRow, c: C });
            if (!ws[cellAddress]) continue;
            ws[cellAddress].s = {
                font: { bold: true },
                alignment: { horizontal: "center", vertical: "center", wrapText: true },
                fill: { fgColor: { rgb: "D9D9D9" } } // grey
            };
        }
    };

    // --- Export HTML table (unchanged) ---
    if (tableId) {
        const table = document.getElementById(tableId);
        if (!table) {
            showFallbackAlert('error', `No table found with ID: ${tableId}`, 'Error');
            return;
        }

        const rows = table.querySelectorAll("tbody tr");
        if (!rows.length) {
            showFallbackAlert('error', 'No data available to export!', 'Error');
            return;
        }

        const clonedTable = table.cloneNode(true);

        if (removeColumnIndex !== null) {
            const headerRow = clonedTable.querySelector("thead tr");
            if (headerRow) {
                const th = document.createElement("th");
                th.textContent = "Voucher ID";
                headerRow.insertBefore(th, headerRow.firstChild);
                if (headerRow.cells.length > removeColumnIndex + 1) {
                    headerRow.deleteCell(removeColumnIndex + 1);
                }
            }
            clonedTable.querySelectorAll("tbody tr").forEach(row => {
                const vouid = row.getAttribute("data-vouid") || "";
                const td = document.createElement("td");
                td.textContent = vouid;
                row.insertBefore(td, row.firstChild);
                if (row.cells.length > removeColumnIndex + 1) {
                    row.deleteCell(removeColumnIndex + 1);
                }
            });
        }

        const wb = XLSX.utils.table_to_book(clonedTable, { sheet: safeSheet });
        const ws = wb.Sheets[safeSheet];

        styleHeader(ws);
        const sheetData = XLSX.utils.sheet_to_json(ws, { header: 1 });
        ws['!cols'] = getColWidths(sheetData);

        XLSX.writeFile(wb, fileName);
        return;
    }

    // --- Export JS array (now supports verbatim headerLabels + sheetName) ---
    if (data && Array.isArray(data)) {
        const keys = headers.length ? headers : (data.length > 0 ? Object.keys(data[0]) : []);
        const displayRow = (headerLabels && headerLabels.length)
            ? headerLabels                       // as-is
            : keys.map(h => h.toUpperCase());    // legacy behaviour

        const sheetData = [
            displayRow,
            ...data.map(obj => keys.map(key => (obj[key] != null ? obj[key] : '')))
        ];

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(sheetData);

        styleHeader(ws);
        ws['!cols'] = getColWidths(sheetData);

        XLSX.utils.book_append_sheet(wb, ws, safeSheet);
        XLSX.writeFile(wb, fileName);
        return;
    }

    showFallbackAlert('error', 'No data or table found to export!', 'Error');
}
// Custom Export for Service Request Details - Uses headers order correctly
async function exportServiceDetailsToExcel({ data = null, headers = [], fileName = "export.xlsx" } = {}) {
    const getColWidths = (sheetData) => {
        return sheetData[0].map((_, colIdx) => {
            let maxLength = 10;
            sheetData.forEach(row => {
                const cell = row[colIdx];
                if (cell != null) {
                    const cellLength = cell.toString().length;
                    if (cellLength > maxLength) maxLength = cellLength;
                }
            });
            return { wch: maxLength + 6 }; // Increased padding for better readability
        });
    };

    // Enhanced header styling: bold, larger font, background, centered
    const styleHeader = (ws, headerRow = 0) => {
        const range = XLSX.utils.decode_range(ws['!ref']);
        for (let C = range.s.c; C <= range.e.c; ++C) {
            const cellAddress = XLSX.utils.encode_cell({ r: headerRow, c: C });
            if (!ws[cellAddress]) ws[cellAddress] = { v: '' };
            ws[cellAddress].s = {
                font: {
                    bold: true,
                    sz: 14,           // Font size 12 (slightly larger)
                    color: { rgb: "FFFFFF" }  // White text
                },
                fill: {
                    fgColor: { rgb: "1E88E5" }  // Nice blue background
                },
                alignment: {
                    horizontal: "center",
                    vertical: "center",
                    wrapText: true
                }
            };
        }
    };

    if (data && Array.isArray(data) && data.length > 0) {
        const columnKeys = headers.length > 0 ? headers : Object.keys(data[0]);

        const sheetData = [
            columnKeys,
            ...data.map(obj => columnKeys.map(key => {
                const value = obj[key];
                return value != null ? value : '';
            }))
        ];

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(sheetData);

        // Apply bold + styled header
        styleHeader(ws);

        // Auto-fit columns
        ws['!cols'] = getColWidths(sheetData);

        // Optional: Freeze header row
        ws['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft' };

        XLSX.utils.book_append_sheet(wb, ws, "Service Requests");
        XLSX.writeFile(wb, fileName);

        return;
    }

    showFallbackAlert('error', 'No data to export!', 'Error');
}
async function initDynamicMultiSelect(selector, options = [], selectedValues = [], config = {}) {
    const $select = $(selector);

    $select.empty();

    options.forEach(opt => {
        const value = opt.value ?? '';
        const text = opt.text ?? '';
        $select.append(`<option value="${value}">${text}</option>`);
    });

    if (selectedValues.length) {
        $select.val(selectedValues);
    }

    if ($select.data('multiselect')) {
        $select.multiselect('destroy');
    }

    const defaultConfig = {
        includeSelectAllOption: true,
        enableFiltering: true,
        maxHeight: 300,
        enableCaseInsensitiveFiltering: true,
        buttonClass: $select.attr('class') ?? 'btn btn-sm border',
        buttonWidth: '100%',
        nonSelectedText: 'Select',
        allSelectedText: 'All Selected',
        selectAllText: 'Select All',
        onChange: function (option, checked) {
            //console.log(`Selected values for ${selector}:`, $select.val());
        },
        onInitialized: function () {
            //console.log(`Multi-select initialized: ${selector}`);
        }
    };

    const finalConfig = Object.assign({}, defaultConfig, config);

    $select.multiselect(finalConfig);

    $select.multiselect('refresh');
}

/* ═══════════════════════════════════════════════════════════════════
   exportToExcelMultiSheet
   Writes multiple sheets into one .xlsx file using SheetJS (XLSX).
   Each sheet is built from a plain JS data array (same format as
   exportToExcel's data-array path).

   Usage:
     exportToExcelMultiSheet({
       fileName: "Attendance_Report_2026-08-01.xlsx",
       sheets: [
         { sheetName: "Details",   headers: [...], headerLabels: [...], data: [...] },
         { sheetName: "Time Grid", headers: [...], headerLabels: [...], data: [...] },
         { sheetName: "Daily Log", headers: [...], headerLabels: [...], data: [...] },
         { sheetName: "Summary",   headers: [...], headerLabels: [...], data: [...] }
       ]
     });
═══════════════════════════════════════════════════════════════════ */
async function exportToExcelMultiSheet({ fileName = "export.xlsx", sheets = [] } = {}) {
    if (typeof XLSX === "undefined") {
        showFallbackAlert('error', 'Excel library (SheetJS) is not loaded on this page.', 'Error');
        return;
    }
    if (!sheets || !sheets.length) {
        showFallbackAlert('info', 'Nothing to export.', 'Export');
        return;
    }

    // ── Shared helpers (same logic as exportToExcel) ──────────────────
    const _getColWidths = (sheetData) => {
        if (!sheetData || !sheetData[0]) return [];
        return sheetData[0].map((_, colIdx) => {
            let maxLen = 10;
            sheetData.forEach(row => {
                const cell = row[colIdx];
                if (cell != null) {
                    const len = cell.toString().length;
                    if (len > maxLen) maxLen = len;
                }
            });
            return { wch: maxLen + 5 };
        });
    };

    const _styleHeader = (ws) => {
        const range = XLSX.utils.decode_range(ws['!ref']);
        for (let C = range.s.c; C <= range.e.c; ++C) {
            const addr = XLSX.utils.encode_cell({ r: 0, c: C });
            if (!ws[addr]) continue;
            ws[addr].s = {
                font: { bold: true },
                alignment: { horizontal: "center", vertical: "center", wrapText: true },
                fill: { fgColor: { rgb: "D9D9D9" } }
            };
        }
    };

    // ── Build workbook ────────────────────────────────────────────────
    const wb = XLSX.utils.book_new();
    let sheetsAdded = 0;

    sheets.forEach(function (sheetCfg) {
        const { sheetName = "Sheet", headers = [], headerLabels = null, data = [] } = sheetCfg;

        // Skip truly empty sheets (no rows AND no headers) so the file isn't polluted.
        // We still include sheets with headers but 0 data rows so the column structure
        // is visible (Excel users will see the header and "no data" is self-explanatory).
        if (!headers.length && !data.length) return;

        const safeName = String(sheetName).substring(0, 31); // Excel 31-char sheet name limit
        const keys = headers.length ? headers : (data.length > 0 ? Object.keys(data[0]) : []);
        const displayRow = (headerLabels && headerLabels.length)
            ? headerLabels
            : keys.map(h => h.toUpperCase());

        const sheetData = [
            displayRow,
            ...data.map(obj => keys.map(key => (obj[key] != null ? obj[key] : '')))
        ];

        const ws = XLSX.utils.aoa_to_sheet(sheetData);
        _styleHeader(ws);
        ws['!cols'] = _getColWidths(sheetData);
        // Freeze header row
        ws['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activePane: 'bottomLeft' };

        // Avoid duplicate sheet names (Excel disallows them)
        let finalName = safeName;
        let suffix = 2;
        while (wb.SheetNames.includes(finalName)) {
            finalName = safeName.substring(0, 28) + '_' + suffix++;
        }

        XLSX.utils.book_append_sheet(wb, ws, finalName);
        sheetsAdded++;
    });

    if (sheetsAdded === 0) {
        showFallbackAlert('info', 'No data available to export.', 'Export');
        return;
    }

    XLSX.writeFile(wb, fileName);
}


/* ═══════════════════════════════════════════════════════════════════
   VelocityExport
   Shared export utilities used by report pages.
   attachExcelButton  : injects a top-right "Export Excel" button into
                        a DataTable's wrapper.
   Both functions are no-ops when XLSX (SheetJS) is absent so pages
   load cleanly even on layouts that don't include the library.
═══════════════════════════════════════════════════════════════════ */
const VelocityExport = (function () {

    /**
     * Attach a small green Excel button to the top-right of a DataTable.
     * @param {string}   tableId  - The HTML table's id (e.g. "attGrid")
     * @param {object}   opts
     * @param {Function} opts.onExport - Called when the button is clicked; must
     *                                   perform the actual export (no args passed).
     * @param {string}   [opts.label]  - Button text (default "Excel").
     */
    function attachExcelButton(tableId, opts) {
        if (typeof XLSX === "undefined") return; // SheetJS not loaded
        const { onExport, label = "Excel" } = opts || {};
        if (typeof onExport !== "function") return;

        // DataTables wraps each table in a <div id="tableId_wrapper">.
        // We place the button in the top-right (length/filter row).
        const wrapperId = tableId + "_wrapper";

        // Poll briefly — _dt() calls this synchronously right after DataTable() so
        // the wrapper should exist immediately.  If not (race), abort gracefully.
        const wrapper = document.getElementById(wrapperId);
        if (!wrapper) return;

        // Avoid duplicates if _dt() is called again on the same table.
        const btnId = "vel_excel_btn_" + tableId;
        const existing = document.getElementById(btnId);
        if (existing) existing.remove();

        const btn = document.createElement("button");
        btn.id = btnId;
        btn.type = "button";
        btn.className = "btn btn-sm btn-success";
        btn.style.cssText = "float:right;margin-bottom:4px;";
        btn.innerHTML = `<i class="mdi mdi-microsoft-excel me-1"></i>${label}`;
        btn.addEventListener("click", function () {
            try { onExport(); } catch (e) { console.error("VelocityExport: export failed", e); }
        });

        // Insert before the first child of the wrapper (the length/filter row div)
        // so the button sits in the same horizontal band as the length dropdown.
        const filterRow = wrapper.querySelector('.row.align-items-center.mb-2');
        if (filterRow) {
            // Append into the filter (right) column
            const filterCol = filterRow.querySelector('.col-sm-6:last-child');
            if (filterCol) {
                filterCol.style.display = "flex";
                filterCol.style.alignItems = "center";
                filterCol.style.gap = "6px";
                filterCol.appendChild(btn);
            } else {
                filterRow.appendChild(btn);
            }
        } else {
            wrapper.insertBefore(btn, wrapper.firstChild);
        }
    }

    return { attachExcelButton };
})();

/**
 * Call a Razor-Page handler (code-behind) with the same UX as makeAjaxCall
 * @param {Object} config - Same config as makeAjaxCall
 * @param {string} config.pageUrl - The page URL (e.g., '/sales-payment-schedule')
 * @param {string} config.handler - Handler name (e.g., 'RevenueItems')
 * @param {string} [config.callType='GET'] - GET/POST/PUT/DELETE
 * @param {Object} [config.data={}] - Payload (auto-stringified for non-GET)
 * @param {boolean} [config.showLoader=true]
 * @param {boolean} [config.showConfirmation=false]
 * @param {string} [config.confirmMessage]
 * @param {string} [config.confirmTitle]
 * @param {Function} [config.successCallback]
 * @param {Function} [config.errorCallback]
 * @param {Function} [config.completeCallback]
 * @returns {Promise<Object>} Response
 */
async function callPageHandler(config) {
    const {
        pageUrl,
        handler,
        callType = 'GET',
        data = {},
        showLoader = true,
        showConfirmation = false,
        loaderStyle = 'clarra',
        loaderMessage = '',
        confirmMessage = 'Are you sure you want to proceed?',
        confirmTitle = 'Confirm Action',
        successCallback,
        errorCallback,
        completeCallback,
        timeout = 0,
        _retry = false
    } = config;

    if (!pageUrl || !handler) {
        throw new Error('pageUrl and handler are required for callPageHandler');
    }

    // Build URL — handler name always goes in the query string (Razor Pages convention)
    const url = new URL(pageUrl, window.location.origin);
    url.searchParams.append('handler', handler);

    // queryParams → always appended to URL for ALL verbs
    // data on GET → also appended to URL (Razor Pages can't read GET body)
    // data on POST / PUT / DELETE → JSON body (handled below)
    const queryData = callType === 'GET'
        ? { ...(config.queryParams || {}), ...(config.data || {}) }   // GET: merge both (backward compat)
        : (config.queryParams || {});                                  // POST/PUT/DELETE: only queryParams in URL

    Object.entries(queryData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            url.searchParams.append(key, String(value));
        }
    });

    // Proactive token refresh — same guard as makeAjaxCall
    if (!authConfig.accessToken || !authConfig.tokenExpiresUtc ||
        Date.now() >= Date.parse(authConfig.tokenExpiresUtc) - 5 * 60 * 1000) {
        await fetchToken();
    }

    const accessToken = authConfig.accessToken;
    if (!accessToken) {
        showFallbackAlert('error', 'Authentication token is missing.', 'Error');
        throw new Error('Access token missing');
    }

    const headers = {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
        'RequestVerificationToken': document.querySelector('input[name="__RequestVerificationToken"]')?.value || ''
    };

    return new Promise((resolve, reject) => {
        const proceed = async () => {
            let hideLoader = () => { };
            if (showLoader) hideLoader = LoaderService.show(loaderStyle, loaderMessage);

            const ajaxConfig = {
                url: url.toString(),
                type: callType,
                headers: headers,
                timeout: timeout,
                success: function (response) {
                    if (successCallback) successCallback(response);
                    resolve(response);
                },
                error: async function (xhr) {
                    console.error(`Handler error: ${handler}`, xhr.status, xhr.responseJSON);

                    // Reactive: retry once on 401
                    if (xhr.status === 401 && !_retry) {
                        try {
                            await fetchToken();
                            config._retry = true;
                            const retryResp = await callPageHandler(config);
                            resolve(retryResp);
                            return;
                        } catch (e) {
                            showFallbackAlert('error', 'Session expired. Please log in again.', 'Error');
                            window.location.href = '/Login';
                            if (errorCallback) errorCallback(e);
                            reject(e);
                            return;
                        }
                    }

                    const errResp = {
                        Success: false,
                        Message: xhr.responseJSON?.Message || `Handler failed (${xhr.status})`,
                        Data: null
                    };

                    if (successCallback) successCallback(errResp);
                    resolve(errResp);
                },
                complete: function () {
                    if (showLoader) hideLoader();
                    if (completeCallback) completeCallback();
                }
            };

            // GET → no body; POST / PUT / DELETE → JSON body
            if (callType !== 'GET') {
                ajaxConfig.contentType = 'application/json';
                ajaxConfig.data = JSON.stringify(data);
            }

            $.ajax(ajaxConfig);
        };

        if (showConfirmation) {
            Swal.fire({
                title: confirmTitle,
                text: confirmMessage,
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Yes',
                cancelButtonText: 'No'
            }).then(result => {
                if (result.isConfirmed) proceed();
                else reject(new Error('User cancelled'));
            });
        } else {
            proceed();
        }
    });
}
function downloadFtpFile(base64Data, fileName) {
    const link = document.createElement('a');
    link.href = 'data:application/octet-stream;base64,' + base64Data;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Point window.VelocityExport to the IIFE — no second implementation
window.VelocityExport = VelocityExport;

// Convenience alias so callers using tableToExcel(tableId, fileName, sheetName) still work
window.VelocityExport.tableToExcel = function (tableId, fileName, sheetName) {
    exportToExcel({ tableId, fileName, sheetName });
};