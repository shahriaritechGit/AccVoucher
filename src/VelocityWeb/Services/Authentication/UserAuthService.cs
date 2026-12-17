using VelocityLib.DTOs.SystemConfig.CompanyInfo;            // DtoCompanyInfo

namespace VelocityWeb.Services.Authentication;

// Standalone simulation: there is no login, so the "logged-in user" comes from appsettings.json -> Simulation.
// Replace the bodies later if you add real authentication; callers will not change.
public class UserAuthService
{
    private readonly IConfiguration _config;                // Reads appsettings.json

    public UserAuthService(IConfiguration config)
    {
        _config = config;                                   // Keep configuration
    }

    public string GetComcod() => _config["Simulation:Comcod"] ?? string.Empty;          // Company code sent to the API
    public int? GetUserId() => int.TryParse(_config["Simulation:UserId"], out var id) ? id : null;   // User id (nullable like the original)
    public string GetUserName() => _config["Simulation:UserName"] ?? string.Empty;      // Shown in "Print Source"

    // Returns a list because the page model reads companyInfo?[0] (same shape as the original service)
    public List<DtoCompanyInfo>? GetCompanyInfo()
    {
        var c = _config.GetSection("Simulation:Company");   // company_name, addressline1, company_logo
        return new List<DtoCompanyInfo>
        {
            new()
            {
                comcod = GetComcod(),
                company_name = c["company_name"] ?? string.Empty,
                addressline1 = c["addressline1"] ?? string.Empty,
                company_logo = c["company_logo"] ?? string.Empty
            }
        };
    }
}
