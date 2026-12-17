namespace VelocityLib.DTOs.SystemConfig.CompanyInfo;

// Company details printed in the report header (snake_case like every other Dto)
public class DtoCompanyInfo
{
    public string comcod { get; set; } = string.Empty;          // Company code
    public string company_name { get; set; } = string.Empty;    // Printed as report title line
    public string addressline1 { get; set; } = string.Empty;    // Printed under the company name
    public string company_logo { get; set; } = string.Empty;    // Web path of the logo, e.g. /assets/images/Shared/company-logo.png
}
