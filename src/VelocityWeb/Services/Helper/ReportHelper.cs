using System.Net.Mime;                                      // ContentDisposition
using Microsoft.AspNetCore.Mvc;                             // FileContentResult, IActionResult

namespace VelocityWeb.Services.Helper;

public static class ReportHelper
{
    // Turns report bytes into an HTTP file response (inline = open in browser tab, otherwise download)
    public static IActionResult GetFileResult(byte[] bytes, string format, string fileName, bool inline, HttpResponse response)
    {
        var (contentType, ext) = (format ?? "PDF").ToUpperInvariant() switch
        {
            "EXCELOPENXML" => ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".xlsx"),
            "WORDOPENXML" => ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"),
            _ => ("application/pdf", ".pdf")
        };

        var safeName = string.Concat((fileName ?? "report").Select(c => char.IsLetterOrDigit(c) || c is ' ' or '-' or '_' ? c : '_')).Trim();   // Keep file names safe
        var disposition = new ContentDisposition { FileName = safeName + ext, Inline = inline };     // inline | attachment

        response.Headers["Content-Disposition"] = disposition.ToString();   // Tell the browser what to do
        return new FileContentResult(bytes, contentType);
    }
}
