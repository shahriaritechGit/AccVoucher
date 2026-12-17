using Microsoft.Reporting.NETCore;                          // LocalReport, ReportDataSource, ReportParameter

namespace VelocityWeb.Services.Helper;

// Renders an .rdlc file with data + parameters into PDF / Excel / Word bytes
public class ReportServices
{
    private readonly IWebHostEnvironment _env;              // Gives the application root folder

    public ReportServices(IWebHostEnvironment env)
    {
        _env = env;
    }

    public Task<byte[]> GenerateReport(
        string module,                                      // Sub-folder under /Reports, e.g. "AccountsFinance"
        string reportFileName,                              // "RptAccVoucher" (the .rdlc extension is optional)
        Dictionary<string, IEnumerable<object>> dataSets,   // Dataset name (must match the RDLC) -> rows
        Dictionary<string, string> parameters,              // Report parameter name (must match the RDLC) -> value
        string format,                                      // "PDF", "EXCELOPENXML" or "WORDOPENXML"
        bool enableExternalImages = false)                  // true lets the report load the company logo from a file:// path
    {
        var fileName = reportFileName.EndsWith(".rdlc", StringComparison.OrdinalIgnoreCase) ? reportFileName : reportFileName + ".rdlc";
        var path = Path.Combine(_env.ContentRootPath, "Reports", module, fileName);   // e.g. {root}/Reports/AccountsFinance/RptAccVoucher.rdlc

        if (!File.Exists(path))
            throw new FileNotFoundException($"Report definition not found: {path}");

        using var report = new LocalReport { EnableExternalImages = enableExternalImages };   // The report engine
        using var stream = File.OpenRead(path);
        report.LoadReportDefinition(stream);                // Read the .rdlc

        foreach (var ds in dataSets)
            report.DataSources.Add(new ReportDataSource(ds.Key, ds.Value));   // Bind rows to DataSet1

        report.SetParameters(parameters.Select(p => new ReportParameter(p.Key, p.Value ?? string.Empty)).ToList());   // Bind parameters

        return Task.FromResult(report.Render(format));      // Produce the file bytes
    }
}
