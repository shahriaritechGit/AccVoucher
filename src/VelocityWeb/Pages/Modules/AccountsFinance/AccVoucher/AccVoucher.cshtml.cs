using Microsoft.AspNetCore.Mvc;                             // IActionResult, JsonResult
using Microsoft.AspNetCore.Mvc.RazorPages;                  // PageModel
using VelocityLib.DTOs.AccountsFinance.AccVoucher;          // DtoAccVoucher
using VelocityWeb.Services.Authentication;                  // UserAuthService
using VelocityWeb.Services.Enum;                            // ApplicationDefaultSettings
using VelocityWeb.Services.Extension;                       // ApiClientService
using VelocityWeb.Services.Helper;                          // ReportServices, ReportHelper, AmountInWordsHelper, UserAgentService

namespace VelocityWeb.Pages.Modules.AccountsFinance.AccVoucher
{
    public class AccVoucherModel : PageModel
    {
        private const string VoucherEndpoint = "Accounts/get-accvoucher-info";   

        private const string VoucherListEndpoint = "Accounts/get-accvoucher-list";

        private readonly ApiClientService _apiClientService;    // Calls the standalone AccVoucher API
        private readonly ILogger<AccVoucherModel> _logger;      // Logging
        private readonly UserAuthService _userAuthService;      // comcod + company info
        private readonly UserAgentService _userAgentService;    // "Print Source" footer text
        private readonly IWebHostEnvironment _env;              // Locates the company logo file
        private readonly ReportServices _reportService;         // Renders RDLC -> PDF / Excel / Word

        public AccVoucherModel(
            ApiClientService apiClientService,
            ILogger<AccVoucherModel> logger,
            UserAuthService userAuthService,
            UserAgentService userAgentService,
            IWebHostEnvironment env,
            ReportServices reportService)
        {
            _apiClientService = apiClientService;
            _logger = logger;
            _userAuthService = userAuthService;
            _userAgentService = userAgentService;
            _env = env;
            _reportService = reportService;
        }

        // Plain page load: no server-side data, JS loads the voucher on demand
        public IActionResult OnGet() => Page();

        // GET /accounts-voucher-report?handler=Voucher&vouno=...   (called by callPageHandler in AccVoucher.js)
        public async Task<IActionResult> OnGetVoucherAsync(string vouno)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(vouno))
                    return new JsonResult(new { success = false, message = "Voucher number is required." });

                var comcod = _userAuthService.GetComcod();      // Company comes from the user session, never from the browser

                var apiResponse = await _apiClientService.GetAsync<List<DtoAccVoucher>>(VoucherEndpoint, new { comcod, vouno });

                var rows = apiResponse.Success && apiResponse.Data != null
                    ? apiResponse.Data.OrderBy(x => x.line_no).ToList()
                    : new List<DtoAccVoucher>();

                return new JsonResult(new { success = apiResponse.Success, data = rows, message = apiResponse.Message });   // message = API validation text
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Voucher load failed for {Vouno}", vouno);
                return new JsonResult(new { success = false, message = ex.Message });
            }
        }


        // GET /accounts-voucher-report?handler=VoucherList   (fills the dropdown, called by AccVoucher.js on page load)
        public async Task<IActionResult> OnGetVoucherListAsync()
        {
            try
            {
                var comcod = _userAuthService.GetComcod();      
                var apiResponse = await _apiClientService.GetAsync<List<DtoAccVoucherList>>(VoucherListEndpoint, new { comcod });

                return new JsonResult(new { success = apiResponse.Success, data = apiResponse.Data ?? new List<DtoAccVoucherList>(), message = apiResponse.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Voucher list load failed");
                return new JsonResult(new { success = false, message = ex.Message });
            }
        }

        // POST /accounts-voucher-report?handler=DownloadAccVoucher   (plain form post, opens/downloads the file)
        public async Task<IActionResult> OnPostDownloadAccVoucher(string vouno, string format = "PDF")
        {
            try
            {
                if (string.IsNullOrWhiteSpace(vouno)) return BadRequest("Voucher number is required.");

                var comcod = _userAuthService.GetComcod();

                var apiResponse = await _apiClientService.GetAsync<List<DtoAccVoucher>>(VoucherEndpoint, new { comcod, vouno });

                if (!apiResponse.Success)                       // Validation / not-found message from the API
                    return BadRequest(apiResponse.Message ?? "Failed to load voucher.");

                var lines = (apiResponse.Data ?? new List<DtoAccVoucher>()).OrderBy(x => x.line_no).ToList();
                if (!lines.Any()) return NotFound("Voucher data not found");

                var first = lines[0];                                           // Header values live on every row
                string inWord = AmountInWordsHelper.ToTaka(lines.Sum(x => x.dramt));   // "Ten Thousand Taka Only"
                string preparedBy = first.createdby ?? "";                      // Footer "Prepared By"

                var companyInfo = _userAuthService.GetCompanyInfo();
                string companyname = companyInfo?[0].company_name ?? "";
                string addressname = companyInfo?[0].addressline1 ?? "";
                string companylogo = companyInfo?[0].company_logo ?? "";
                string footer = _userAgentService.GetPrintSource() ?? "";

                // Convert the logo web path into a file:// URI the RDLC image can load
                string logoPath = Path.Combine(_env.WebRootPath, companylogo.TrimStart('/'));
                string logoUri = System.IO.File.Exists(logoPath) ? new Uri(logoPath).AbsoluteUri : string.Empty;

                // Names must match the <ReportParameter> names inside RptAccVoucher.rdlc EXACTLY
                var parameters = new Dictionary<string, string>
                {
                    { "SystemSign", ApplicationDefaultSettings.system_signature },
                    { "companyName", companyname },
                    { "addressName", addressname },
                    { "companyLogo", logoUri },
                    { "footer", footer },
                    { "inWord", inWord },
                    { "preparedBy", preparedBy },
                };

                // "Preview" = PDF shown inline in a new tab
                string fmt = (format ?? "PDF").Trim().ToUpperInvariant();
                bool inline = fmt == "PREVIEW";
                string renderFormat = fmt switch
                {
                    "EXCEL" or "EXCELOPENXML" => "EXCELOPENXML",
                    "WORD" or "WORDOPENXML" => "WORDOPENXML",
                    _ => "PDF"
                };

                var dataSets = new Dictionary<string, IEnumerable<object>> { { "DataSet1", lines } };

                byte[] bytes = await _reportService.GenerateReport(
                    module: "AccountsFinance",
                    reportFileName: "RptAccVoucher",
                    dataSets: dataSets,
                    parameters: parameters,
                    format: renderFormat,
                    enableExternalImages: true);

                string fileTitle = $"{first.voucher_type_desc} {first.voucher_number}".Trim();   // Download file name
                return ReportHelper.GetFileResult(bytes, renderFormat, fileTitle, inline: inline, response: Response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Voucher download failed for {Vouno}", vouno);
                return BadRequest($"Error processing request: {ex.Message}");
            }
        }
    }
}
